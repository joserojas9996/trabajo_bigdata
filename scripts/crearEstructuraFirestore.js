import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { demoSales, initialProducts, sellers } from '../src/demoData.js';

const projectId = process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT;
const databaseId = process.env.FIRESTORE_DATABASE_ID || '(default)';
const credentialPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || './serviceAccountKey.json';

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS && existsSync(resolve(credentialPath))) {
  process.env.GOOGLE_APPLICATION_CREDENTIALS = resolve(credentialPath);
}
if (!projectId) {
  console.error('Falta GOOGLE_CLOUD_PROJECT. Usa el ID del proyecto que aparece en Firebase Console.');
  process.exit(1);
}
if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error('No se encontró la cuenta de servicio. Guarda la clave JSON como serviceAccountKey.json en la raíz o define GOOGLE_APPLICATION_CREDENTIALS.');
  process.exit(1);
}

const app = initializeApp({ credential: applicationDefault(), projectId });
const db = getFirestore(app, databaseId);
const collectionNames = ['productos','ventas','vendedores','movimientos_inventario','estadisticas_productos','resumenes_ventas'];

async function ensureEmptyCollections() {
  for (const name of collectionNames) {
    const snapshot = await db.collection(name).limit(1).get();
    if (!snapshot.empty) throw new Error(`La colección "${name}" ya contiene información. Se canceló la carga para evitar duplicados.`);
  }
}

function buildInventoryMovements() {
  return initialProducts.map((p) => ({
    id: `INICIAL-${p.codigo}`, productoId: p.id, productoNombre: p.nombre,
    tipo: 'entrada', cantidad: p.stock, stockAnterior: 0, stockNuevo: p.stock,
    motivo: 'Carga inicial de inventario para demostración',
    fecha: Timestamp.fromDate(new Date(p.fechaRegistro))
  }));
}

function buildProductStats() {
  const totals = new Map();
  for (const sale of demoSales) for (const line of sale.productos) {
    const row = totals.get(line.productoId) || { productoId: line.productoId, nombre: line.nombre, unidadesVendidas: 0, ingresos: 0, numeroVentas: 0, ultimaVenta: null };
    row.unidadesVendidas += Number(line.cantidad || 0);
    row.ingresos += Number(line.subtotal || 0);
    row.numeroVentas += 1;
    if (!row.ultimaVenta || new Date(sale.fecha) > row.ultimaVenta) row.ultimaVenta = new Date(sale.fecha);
    totals.set(line.productoId, row);
  }
  return initialProducts.map((p) => {
    const row = totals.get(p.id) || { productoId:p.id, nombre:p.nombre, unidadesVendidas:0, ingresos:0, numeroVentas:0, ultimaVenta:null };
    return { id:p.id, ...row, ingresos:Number(row.ingresos.toFixed(2)), ultimaVenta:row.ultimaVenta ? Timestamp.fromDate(row.ultimaVenta) : null, actualizado:FieldValue.serverTimestamp() };
  });
}

function buildSalesSummaries() {
  const summaries = new Map();
  for (const sale of demoSales) for (const [dimension,value] of [['ciudad',sale.ciudad],['canal',sale.canal]]) {
    const safe = value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]/g,'_');
    const id = `${dimension}_${safe}`;
    const row = summaries.get(id) || { dimension, valor:value, operaciones:0, ingresos:0, unidades:0 };
    row.operaciones += 1; row.ingresos += Number(sale.total || 0);
    row.unidades += sale.productos.reduce((sum,line)=>sum+Number(line.cantidad||0),0);
    summaries.set(id,row);
  }
  return [...summaries.entries()].map(([id,row])=>({id,...row,ingresos:Number(row.ingresos.toFixed(2)),actualizado:FieldValue.serverTimestamp()}));
}

async function main() {
  await ensureEmptyCollections();
  const batch = db.batch();

  for (const p of initialProducts) {
    const {id,...data}=p;
    batch.set(db.collection('productos').doc(id),{...data,actualizado:FieldValue.serverTimestamp()});
  }
  for (const s of sellers) {
    const {id,...data}=s;
    batch.set(db.collection('vendedores').doc(id),{...data,activo:true,creado:FieldValue.serverTimestamp()});
  }
  for (const sale of demoSales) {
    const {id,...data}=sale;
    batch.set(db.collection('ventas').doc(id),{...data,fecha:Timestamp.fromDate(new Date(sale.fecha)),creado:FieldValue.serverTimestamp()});
  }
  for (const movement of buildInventoryMovements()) {
    const {id,...data}=movement;
    batch.set(db.collection('movimientos_inventario').doc(id),data);
  }
  for (const stat of buildProductStats()) {
    const {id,...data}=stat;
    batch.set(db.collection('estadisticas_productos').doc(id),data);
  }
  const summaries=buildSalesSummaries();
  for (const summary of summaries) {
    const {id,...data}=summary;
    batch.set(db.collection('resumenes_ventas').doc(id),data);
  }

  await batch.commit();
  console.log('Carga inicial completada.');
  console.log(`Proyecto: ${projectId} | Base: ${databaseId}`);
  console.log(`Productos: ${initialProducts.length} | Vendedores: ${sellers.length} | Ventas: ${demoSales.length}`);
  console.log(`Movimientos: ${initialProducts.length} | Estadísticas: ${initialProducts.length} | Resúmenes: ${summaries.length}`);
  console.log('Revisa Firebase Console > Firestore Database > Datos.');
}

main().catch((error)=>{ console.error('Error al inicializar Firestore:',error.message); process.exitCode=1; }).finally(async()=>{await app.delete();});

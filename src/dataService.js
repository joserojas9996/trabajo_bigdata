import { collection, getDocs, addDoc, doc, runTransaction, serverTimestamp, query, orderBy, limit, where } from 'firebase/firestore';
import { db } from './firebase';
import { demoSales, initialProducts, sellers } from './demoData';

const read = async (name) => {
  if (!db) return [];
  const snap = await getDocs(collection(db, name));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};

export async function loadDashboardData() {
  if (!db) return { products: initialProducts, sales: demoSales, sellers, demo: true };
  const [products, sales, sellerRows] = await Promise.all([
    read('productos'), read('ventas'), read('vendedores')
  ]);
  return { products, sales, sellers: sellerRows, demo: false };
}

export async function createSale({ items, ciudad, canal, vendedorId, vendedorNombre, metodoPago }) {
  if (!db) throw new Error('Configura Firebase en el archivo .env para guardar ventas reales.');
  if (globalThis.navigator?.onLine === false) throw new Error('Reconéctate a internet para registrar la venta.');
  if (!items?.length) throw new Error('Agrega al menos un producto a la venta.');
  const quantities = new Map();
  for (const {productoId,cantidad} of items) {
    const requested = (quantities.get(productoId) ?? 0) + cantidad;
    if (!Number.isSafeInteger(cantidad) || cantidad <= 0 || !Number.isSafeInteger(requested)) {
      throw new Error('La cantidad debe ser un entero positivo.');
    }
    quantities.set(productoId, requested);
  }
  const entries = [...quantities.entries()];
  return runTransaction(db, async tx => {
    const refs = entries.map(([productoId]) => doc(db, 'productos', productoId));
    const snapshots = [];
    for (const ref of refs) snapshots.push(await tx.get(ref));
    const lines = entries.map(([productoId,cantidad], i) => {
      if (!snapshots[i].exists()) throw new Error('Uno de los productos ya no existe.');
      const p = snapshots[i].data();
      if (!Number.isSafeInteger(p.stock) || p.stock < cantidad) throw new Error(`Stock insuficiente para ${p.nombre}.`);
      return { productoId, nombre: p.nombre, cantidad, precioUnitario: p.precioVenta, subtotal: p.precioVenta * cantidad };
    });
    const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
    const saleRef = doc(collection(db, 'ventas'));
    lines.forEach((line, i) => {
      const p = snapshots[i].data();
      tx.update(refs[i], { stock: p.stock - line.cantidad, actualizado: serverTimestamp() });
      const movementRef = doc(collection(db, 'movimientos_inventario'));
      tx.set(movementRef, { productoId: refs[i].id, productoNombre: p.nombre, tipo: 'salida', cantidad: line.cantidad, stockAnterior: p.stock, stockNuevo: p.stock-line.cantidad, motivo: 'Venta', ventaId: saleRef.id, fecha: serverTimestamp() });
    });
    tx.set(saleRef, { folio: `VTA-${Date.now()}`, fecha: serverTimestamp(), ciudad, canal, vendedorId, vendedorNombre, productos: lines, subtotal: total, total, metodoPago, estado: 'completada' });
    return saleRef.id;
  });
}

export async function moveStock({ productId, quantity, type, reason = 'Movimiento manual' }) {
  if (!db) throw new Error('Configura Firebase para guardar movimientos reales.');
  if (!Number.isInteger(quantity) || quantity <= 0) throw new Error('La cantidad debe ser un entero mayor que cero.');
  const productRef = doc(db, 'productos', productId);
  return runTransaction(db, async tx => {
    const snap = await tx.get(productRef);
    if (!snap.exists()) throw new Error('Producto no encontrado.');
    const product = snap.data();
    const next = type === 'entrada' ? product.stock + quantity : product.stock - quantity;
    if (next < 0) throw new Error('No hay stock suficiente para esa salida.');
    tx.update(productRef, { stock: next, actualizado: serverTimestamp() });
    const movementRef = doc(collection(db, 'movimientos_inventario'));
    tx.set(movementRef, { productoId: productId, productoNombre: product.nombre, tipo: type, cantidad: quantity, stockAnterior: product.stock, stockNuevo: next, motivo: reason, fecha: serverTimestamp() });
  });
}

export async function seedDemoData() {
  if (!db) throw new Error('Primero configura Firebase en .env.');
  const [existingProducts, existingSales] = await Promise.all([read('productos'), read('ventas')]);
  if (existingProducts.length || existingSales.length) throw new Error('La carga inicial se detuvo para evitar duplicar datos. La colección productos o ventas ya contiene documentos.');
  const { writeBatch } = await import('firebase/firestore');
  const { demoSales } = await import('./demoData');
  const batch = writeBatch(db);
  initialProducts.forEach(p => batch.set(doc(db, 'productos', p.id), { ...p, actualizado: serverTimestamp() }));
  sellers.forEach(s => batch.set(doc(db, 'vendedores', s.id), { ...s, activo: true }));
  demoSales.forEach(s => {
    const ref = doc(collection(db, 'ventas'));
    const { id, ...sale } = s;
    batch.set(ref, { ...sale, fecha: new Date(s.fecha), creado: serverTimestamp() });
  });
  await batch.commit();
  return { products: initialProducts.length, sales: demoSales.length };
}

export async function getLowStock() {
  if (!db) return initialProducts.filter(p => p.stock <= p.stockMinimo);
  const [products] = await Promise.all([read('productos')]);
  return products.filter(p => p.stock <= p.stockMinimo);
}

export async function getTopProducts() {
  if (!db) return aggregateProductStats(demoSales).slice(0,5);
  const sales = await read('ventas');
  return aggregateProductStats(sales).slice(0,5);
}

export async function getSlowProducts(days = 30) {
  const sales = db ? await read('ventas') : demoSales;
  const cutoff = Date.now() - days * 86400000;
  const last = new Map();
  sales.forEach(s => (s.productos || []).forEach(p => {
    const t = s.fecha?.toDate ? s.fecha.toDate().getTime() : new Date(s.fecha).getTime();
    last.set(p.productoId, Math.max(last.get(p.productoId) || 0, t));
  }));
  const products = db ? await read('productos') : initialProducts;
  return products.filter(p => !last.has(p.id) || last.get(p.id) < cutoff).map(p => ({ ...p, ultimaVenta: last.has(p.id) ? new Date(last.get(p.id)).toISOString() : null }));
}

export function aggregateProductStats(sales) {
  const map = new Map();
  sales.forEach(s => (s.productos || []).forEach(p => {
    const row = map.get(p.productoId) || { productoId:p.productoId, nombre:p.nombre, unidades:0, ingresos:0 };
    row.unidades += Number(p.cantidad || 0); row.ingresos += Number(p.subtotal || 0); map.set(p.productoId,row);
  }));
  return [...map.values()].sort((a,b)=>b.unidades-a.unidades);
}

export function groupSales(sales, key, labelKey = key) {
  const map = new Map();
  sales.forEach(s => {
    const id = s[key] || 'Sin dato';
    const row = map.get(id) || { id, nombre: s[labelKey] || id, operaciones:0, ingresos:0 };
    row.operaciones++; row.ingresos += Number(s.total || 0); map.set(id,row);
  });
  return [...map.values()].map(r=>({...r, ticketPromedio:r.ingresos/r.operaciones})).sort((a,b)=>b.ingresos-a.ingresos);
}

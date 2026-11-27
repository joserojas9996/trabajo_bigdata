export const cities = ['Tijuana', 'Mexicali', 'Ensenada', 'Tecate', 'Rosarito'];
export const channels = ['Tienda física', 'En línea', 'WhatsApp'];
export const sellers = [
  { id: 'VEN-001', nombre: 'Carlos Ramírez', ciudad: 'Tijuana' },
  { id: 'VEN-002', nombre: 'Ana López', ciudad: 'Mexicali' },
  { id: 'VEN-003', nombre: 'Miguel Torres', ciudad: 'Ensenada' },
  { id: 'VEN-004', nombre: 'Sofía García', ciudad: 'Tecate' },
  { id: 'VEN-005', nombre: 'Daniel Cruz', ciudad: 'Rosarito' }
];

export const initialProducts = [
  ['RES-001','Resistencia 220 Ohms','Componentes pasivos',3,150,30],
  ['RES-002','Resistencia 1k Ohm','Componentes pasivos',3,120,25],
  ['LED-001','LED rojo 5mm','Iluminación',5,80,20],
  ['LED-002','LED verde 5mm','Iluminación',5,65,20],
  ['CAP-001','Capacitor 100uF','Componentes pasivos',8,45,15],
  ['CAP-002','Capacitor  ceramic 10nF','Componentes pasivos',4,90,20],
  ['SEN-001','Sensor ultrasónico HC-SR04','Sensores',65,18,8],
  ['SEN-002','Sensor de temperatura DHT11','Sensores',85,12,6],
  ['ARD-001','Arduino Uno compatible','Placas',220,14,5],
  ['ARD-002','ESP32 DevKit','Placas',180,22,8],
  ['CAB-001','Cable jumper macho-macho','Cables',35,55,15],
  ['CAB-002','Cable USB tipo C','Cables',45,40,12],
  ['PRO-001','Protoboard 830 puntos','Prototipado',95,25,8],
  ['MOT-001','Motor DC 3-6V','Motores',38,30,10],
  ['MOT-002','Servomotor SG90','Motores',75,16,6],
  ['DIS-001','Display LCD 16x2','Pantallas',110,10,5],
  ['BAT-001','Batería 9V','Energía',48,28,10],
  ['REL-001','Módulo relevador 5V','Módulos',55,20,8],
  ['POT-001','Potenciómetro 10k','Componentes pasivos',12,50,15],
  ['BUZ-001','Buzzer activo 5V','Audio',22,35,10]
].map(([codigo,nombre,categoria,precioVenta,stock,stockMinimo],i)=>({
  id: codigo, codigo, nombre, categoria, precioCompra: +(precioVenta*.55).toFixed(2),
  precioVenta, stock, stockMinimo, unidad: 'pieza', activo: true,
  fechaRegistro: new Date(Date.now()-((i+5)*86400000)).toISOString()
}));

export const demoSales = Array.from({ length: 120 }, (_, i) => {
  const product = initialProducts[(i * 7 + (i % 4)) % initialProducts.length];
  const seller = sellers[i % sellers.length];
  const quantity = (i % 4) + 1;
  const daysAgo = i < 12 ? i : (i * 3) % 75;
  const date = new Date(Date.now() - daysAgo * 86400000 - (i % 12) * 3600000);
  const city = cities[(i * 3) % cities.length];
  const channel = channels[i % channels.length];
  const total = +(product.precioVenta * quantity).toFixed(2);
  return {
    id: `DEMO-${String(i+1).padStart(4,'0')}`, folio: `VTA-${String(i+1).padStart(4,'0')}`,
    fecha: date.toISOString(), ciudad: city, canal: channel,
    vendedorId: seller.id, vendedorNombre: seller.nombre,
    productos: [{ productoId: product.id, nombre: product.nombre, cantidad: quantity, precioUnitario: product.precioVenta, subtotal: total }],
    subtotal: total, total, metodoPago: ['Efectivo','Tarjeta','Transferencia'][i%3], estado: 'completada'
  };
});
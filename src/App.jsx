import { useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, BarChart3, Boxes, ChartNoAxesCombined, CircleDollarSign, ClipboardList, Database, LayoutDashboard, Package, Plus, RefreshCw, Search, ShoppingCart, TrendingUp, Truck, X } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { isFirebaseConfigured } from './firebase';
import { cities, channels, sellers, demoSales, initialProducts } from './demoData';
import { aggregateProductStats, createSale, groupSales, loadDashboardData, moveStock, seedDemoData } from './dataService';

const money = n => new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(n || 0);
const dateValue = v => v?.toDate ? v.toDate() : new Date(v);
const nav = [
  ['dashboard','Dashboard',LayoutDashboard],['inventory','Inventario',Package],['sales','Ventas',ShoppingCart],['reports','Consultas Big Data',ChartNoAxesCombined]
];

export default function App() {
  const [page,setPage] = useState('dashboard');
  const [data,setData] = useState({products:initialProducts,sales:demoSales,sellers,demo:true});
  const [loading,setLoading] = useState(false);
  const [notice,setNotice] = useState('');
  const [search,setSearch] = useState('');
  const [days,setDays] = useState(30);
  const [saleOpen,setSaleOpen] = useState(false);
  const [stockOpen,setStockOpen] = useState(null);
  const [saleForm,setSaleForm] = useState({ciudad:cities[0],canal:channels[0],vendedorId:sellers[0].id,metodoPago:'Efectivo'});
  const [cart,setCart] = useState([]);
  const [chosenProduct,setChosenProduct] = useState('');
  const [quantity,setQuantity] = useState(1);
  const [stockForm,setStockForm] = useState({tipo:'entrada',cantidad:1,motivo:'Reposición de mercancía'});

  const refresh = async () => {
    setLoading(true);
    try { setData(await loadDashboardData()); }
    catch(e) { setNotice(e.message); }
    finally { setLoading(false); }
  };
  useEffect(()=>{ refresh(); },[]);
  const salesTotal = data.sales.reduce((s,v)=>s+Number(v.total||0),0);
  const avgTicket = data.sales.length ? salesTotal/data.sales.length : 0;
  const lowStock = data.products.filter(p=>p.stock<=p.stockMinimo);
  const top = useMemo(()=>aggregateProductStats(data.sales).slice(0,5),[data.sales]);
  const citiesData = useMemo(()=>groupSales(data.sales,'ciudad'),[data.sales]);
  const channelsData = useMemo(()=>groupSales(data.sales,'canal'),[data.sales]);
  const sellersData = useMemo(()=>groupSales(data.sales,'vendedorNombre'),[data.sales]);
  const lastSales = [...data.sales].sort((a,b)=>dateValue(b.fecha)-dateValue(a.fecha)).slice(0,6);
  const filteredProducts = data.products.filter(p=>(p.nombre+' '+p.codigo+' '+p.categoria).toLowerCase().includes(search.toLowerCase()));

  const addToCart = () => {
    const p=data.products.find(x=>x.id===chosenProduct);
    if(!p || quantity<1) return;
    setCart(old=>{ const found=old.find(x=>x.productoId===p.id); return found ? old.map(x=>x.productoId===p.id?{...x,cantidad:x.cantidad+Number(quantity)}:x) : [...old,{productoId:p.id,nombre:p.nombre,cantidad:Number(quantity),precio:p.precioVenta}]; });
  };
  const submitSale = async e => {
    e.preventDefault();
    try {
      const seller=data.sellers.find(s=>s.id===saleForm.vendedorId)||sellers[0];
      await createSale({...saleForm,vendedorNombre:seller.nombre,items:cart});
      setNotice('Venta registrada correctamente en Firestore.'); setCart([]); setSaleOpen(false); await refresh();
    } catch(err) { setNotice(err.message); }
  };
  const submitStock = async e => {
    e.preventDefault();
    try { await moveStock({productId:stockOpen.id,quantity:Number(stockForm.cantidad),type:stockForm.tipo,reason:stockForm.motivo}); setNotice('Movimiento guardado correctamente.'); setStockOpen(null); await refresh(); }
    catch(err) { setNotice(err.message); }
  };
  const loadSeed = async () => {
    if(!confirm('Se crearán 20 productos, 5 vendedores y 120 ventas de demostración. Esta acción solo funciona si las colecciones productos y ventas están vacías. ¿Continuar?')) return;
    try { const r=await seedDemoData(); setNotice(`Carga completada: ${r.products} productos y ${r.sales} ventas.`); await refresh(); } catch(e) { setNotice(e.message); }
  };

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Boxes size={22}/></div><div><b>BigData</b><small>VENTAS & INVENTARIO</small></div></div>
      <div className="nav-label">MENÚ PRINCIPAL</div>
      <nav>{nav.map(([id,label,Icon])=><button key={id} className={page===id?'nav-item active':'nav-item'} onClick={()=>setPage(id)}><Icon size={18}/><span>{label}</span>{id==='reports'&&<span className="nav-tag">5</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="database-status"><span className={isFirebaseConfigured?'status-dot live':'status-dot'}/><div><b>{isFirebaseConfigured?'Firebase configurado':'Modo demostración'}</b><small>{isFirebaseConfigured?'Firestore conectado':'Falta configurar .env'}</small></div></div><small className="version">PROYECTO ACADÉMICO · 2026</small></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div><span className="eyebrow">SISTEMA DE ANÁLISIS COMERCIAL</span><h1>{nav.find(n=>n[0]===page)?.[1]}</h1></div><div className="top-actions"><span className={isFirebaseConfigured?'connection-pill':'connection-pill demo'}><span/> {isFirebaseConfigured?'Firestore':'Demo local'}</span><button className="icon-button" onClick={refresh} title="Actualizar"><RefreshCw size={17}/></button><div className="avatar">JD</div></div></header>
      <div className="content">
        {notice&&<div className="notice"><span>{notice}</span><button onClick={()=>setNotice('')}><X size={16}/></button></div>}
        {!isFirebaseConfigured&&<div className="demo-banner"><Database size={18}/><span><b>Vista previa activa.</b> Los datos mostrados son simulados y viven en memoria. Configura Firebase para guardar ventas e inventario permanentemente.</span></div>}
        {page==='dashboard'&&<Dashboard data={data} salesTotal={salesTotal} avgTicket={avgTicket} lowStock={lowStock} top={top} citiesData={citiesData} lastSales={lastSales} onSale={()=>setSaleOpen(true)} onSeed={loadSeed}/>}
        {page==='inventory'&&<section><div className="section-heading"><div><h2>Control de inventario</h2><p>Catálogo de componentes y disponibilidad actual.</p></div><button className="primary-button" onClick={loadSeed}><Plus size={16}/> Cargar datos iniciales</button></div><div className="toolbar"><div className="search-box"><Search size={17}/><input placeholder="Buscar producto, código o categoría..." value={search} onChange={e=>setSearch(e.target.value)}/></div><span className="muted">{filteredProducts.length} productos</span></div><ProductTable products={filteredProducts} onMove={setStockOpen}/></section>}
        {page==='sales'&&<section><div className="section-heading"><div><h2>Registro de ventas</h2><p>Consulta el historial y registra nuevas operaciones.</p></div><button className="primary-button" onClick={()=>setSaleOpen(true)}><Plus size={16}/> Nueva venta</button></div><div className="table-card"><table><thead><tr><th>FOLIO</th><th>FECHA</th><th>CIUDAD</th><th>CANAL</th><th>VENDEDOR</th><th>PRODUCTOS</th><th>TOTAL</th></tr></thead><tbody>{[...data.sales].sort((a,b)=>dateValue(b.fecha)-dateValue(a.fecha)).slice(0,30).map(s=><tr key={s.id}><td className="code">{s.folio}</td><td>{dateValue(s.fecha).toLocaleDateString('es-MX')}</td><td>{s.ciudad}</td><td>{s.canal}</td><td>{s.vendedorNombre}</td><td>{s.productos?.length||0}</td><td className="strong">{money(s.total)}</td></tr>)}</tbody></table></div></section>}
        {page==='reports'&&<Reports data={data} top={top} citiesData={citiesData} channelsData={channelsData} sellersData={sellersData} days={days} setDays={setDays}/>}
      </div>
    </main>
    {saleOpen&&<Modal title="Registrar nueva venta" onClose={()=>setSaleOpen(false)}><form onSubmit={submitSale} className="form-grid"><label>Ciudad<select value={saleForm.ciudad} onChange={e=>setSaleForm({...saleForm,ciudad:e.target.value})}>{cities.map(x=><option>{x}</option>)}</select></label><label>Canal<select value={saleForm.canal} onChange={e=>setSaleForm({...saleForm,canal:e.target.value})}>{channels.map(x=><option>{x}</option>)}</select></label><label>Vendedor<select value={saleForm.vendedorId} onChange={e=>setSaleForm({...saleForm,vendedorId:e.target.value})}>{data.sellers.map(s=><option value={s.id}>{s.nombre}</option>)}</select></label><label>Método de pago<select value={saleForm.metodoPago} onChange={e=>setSaleForm({...saleForm,metodoPago:e.target.value})}>{['Efectivo','Tarjeta','Transferencia'].map(x=><option>{x}</option>)}</select></label><div className="cart-add"><select value={chosenProduct} onChange={e=>setChosenProduct(e.target.value)}><option value="">Seleccionar producto</option>{data.products.map(p=><option value={p.id}>{p.nombre} · {money(p.precioVenta)}</option>)}</select><input type="number" min="1" value={quantity} onChange={e=>setQuantity(Number(e.target.value))}/><button type="button" className="secondary-button" onClick={addToCart}>Agregar</button></div><div className="cart-list">{cart.map(item=><div><span>{item.nombre} × {item.cantidad}</span><b>{money(item.precio*item.cantidad)}</b></div>)}</div><div className="cart-total"><span>Total</span><b>{money(cart.reduce((s,x)=>s+x.precio*x.cantidad,0))}</b></div><button className="primary-button full" disabled={!cart.length}>Guardar venta</button></form></Modal>}
    {stockOpen&&<Modal title={`Movimiento · ${stockOpen.nombre}`} onClose={()=>setStockOpen(null)}><form className="form-grid" onSubmit={submitStock}><label>Tipo<select value={stockForm.tipo} onChange={e=>setStockForm({...stockForm,tipo:e.target.value})}><option value="entrada">Entrada</option><option value="salida">Salida</option></select></label><label>Cantidad<input type="number" min="1" required value={stockForm.cantidad} onChange={e=>setStockForm({...stockForm,cantidad:e.target.value})}/></label><label className="span-two">Motivo<input value={stockForm.motivo} onChange={e=>setStockForm({...stockForm,motivo:e.target.value})}/></label><button className="primary-button full">Guardar movimiento</button></form></Modal>}
    {loading&&<div className="loading-overlay"><RefreshCw className="spin"/> Actualizando datos…</div>}
  </div>;
}

function Dashboard({data,salesTotal,avgTicket,lowStock,top,citiesData,lastSales,onSale,onSeed}) {
  return <><div className="welcome-row"><div><h2>Resumen general</h2><p>Indicadores principales de tu operación comercial.</p></div><div className="welcome-actions"><button className="secondary-button" onClick={onSeed}><Database size={16}/> Generar datos de prueba</button><button className="primary-button" onClick={onSale}><Plus size={16}/> Registrar venta</button></div></div>
    <div className="metrics-grid"><Metric icon={CircleDollarSign} label="Ingresos acumulados" value={money(salesTotal)} note="Suma de ventas registradas"/><Metric icon={ShoppingCart} label="Ventas realizadas" value={data.sales.length.toLocaleString('es-MX')} note="Operaciones almacenadas"/><Metric icon={Package} label="Productos en catálogo" value={data.products.length} note="Componentes registrados"/><Metric icon={AlertTriangle} label="Stock bajo" value={lowStock.length} note="Requieren reposición" warning/></div>
    <div className="dashboard-grid"><div className="panel chart-panel"><div className="panel-heading"><div><h3>Ventas por ciudad</h3><p>Ingresos acumulados por ubicación</p></div><span className="panel-icon"><BarChart3 size={18}/></span></div><ResponsiveContainer width="100%" height={250}><BarChart data={citiesData}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="nombre" tickLine={false} axisLine={false}/><YAxis tickLine={false} axisLine={false} tickFormatter={v=>'$'+v}/><Tooltip formatter={v=>money(v)}/><Bar dataKey="ingresos" fill="#6d7df5" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></div><div className="panel"><div className="panel-heading"><div><h3>Productos más vendidos</h3><p>Top 5 por unidades</p></div><TrendingUp size={18} className="muted"/></div><div className="ranking-list">{top.map((p,i)=><div className="ranking-row"><span className="rank">{String(i+1).padStart(2,'0')}</span><div className="rank-info"><b>{p.nombre}</b><small>{p.unidades} unidades</small></div><span className="rank-value">{p.unidades}</span></div>)}</div></div></div>
    <div className="panel"><div className="panel-heading"><div><h3>Ventas recientes</h3><p>Últimas operaciones registradas</p></div><span className="muted">{data.sales.length} registros totales</span></div><table><thead><tr><th>FOLIO</th><th>FECHA</th><th>CIUDAD</th><th>VENDEDOR</th><th>TOTAL</th></tr></thead><tbody>{lastSales.map(s=><tr><td className="code">{s.folio}</td><td>{dateValue(s.fecha).toLocaleDateString('es-MX')}</td><td>{s.ciudad}</td><td>{s.vendedorNombre}</td><td className="strong">{money(s.total)}</td></tr>)}</tbody></table></div>
  </>;
}
function Metric({icon:Icon,label,value,note,warning}) { return <div className="metric-card"><div className={warning?'metric-icon warning':'metric-icon'}><Icon size={19}/></div><span>{label}</span><strong>{value}</strong><small>{note}</small></div>; }
function ProductTable({products,onMove}) { return <div className="table-card"><table><thead><tr><th>PRODUCTO</th><th>CÓDIGO</th><th>CATEGORÍA</th><th>PRECIO</th><th>STOCK</th><th>STOCK MÍNIMO</th><th>ESTADO</th><th>ACCIÓN</th></tr></thead><tbody>{products.map(p=><tr key={p.id}><td className="strong">{p.nombre}</td><td className="code">{p.codigo}</td><td>{p.categoria}</td><td>{money(p.precioVenta)}</td><td className="strong">{p.stock}</td><td>{p.stockMinimo}</td><td><span className={p.stock<=p.stockMinimo?'badge danger':'badge success'}>{p.stock<=p.stockMinimo?'Stock bajo':'Disponible'}</span></td><td><button className="text-button" onClick={()=>onMove(p)}>Entrada / salida</button></td></tr>)}</tbody></table></div>; }
function Reports({data,top,citiesData,channelsData,sellersData,days,setDays}) {
  const cutoff=Date.now()-days*86400000;
  const last=new Map();
  data.sales.forEach(s=>(s.productos||[]).forEach(p=>{const t=dateValue(s.fecha).getTime();last.set(p.productoId,Math.max(last.get(p.productoId)||0,t));}));
  const slow=data.products.filter(p=>!last.has(p.id)||last.get(p.id)<cutoff);
  const low=data.products.filter(p=>p.stock<=p.stockMinimo);
  return <section><div className="section-heading"><div><h2>Consultas requeridas</h2><p>Indicadores y análisis para la evaluación de Big Data.</p></div><span className="report-count">5 consultas</span></div>
    <div className="report-grid">
      <ReportCard number="01" title="Productos con stock bajo" description="Existencias iguales o inferiores al stock mínimo."><div className="simple-list">{low.length?low.map(p=><div><span>{p.nombre}</span><b className="danger-text">{p.stock} / mín. {p.stockMinimo}</b></div>):<p className="empty">No hay productos con stock bajo.</p>}</div></ReportCard>
      <ReportCard number="02" title="Productos de bajo movimiento" description="Productos sin ventas durante el periodo seleccionado."><div className="inline-filter"><span>Sin ventas en</span><select value={days} onChange={e=>setDays(Number(e.target.value))}><option value="7">7 días</option><option value="15">15 días</option><option value="30">30 días</option><option value="60">60 días</option></select></div><div className="simple-list">{slow.length?slow.map(p=><div><span>{p.nombre}</span><b>{last.has(p.id)?new Date(last.get(p.id)).toLocaleDateString('es-MX'):'Nunca'}</b></div>):<p className="empty">Todos tuvieron movimiento.</p>}</div></ReportCard>
      <ReportCard number="03" title="Top 5 productos más vendidos" description="Orden descendente por unidades vendidas."><div className="simple-list">{top.map((p,i)=><div><span><i className="rank-mini">{i+1}</i>{p.nombre}</span><b>{p.unidades} uds.</b></div>)}</div></ReportCard>
      <ReportCard number="04" title="Ventas por ciudad y canal" description="Operaciones e ingresos agrupados por dimensión."><h4>Por ciudad</h4><div className="simple-list">{citiesData.map(r=><div><span>{r.nombre}</span><b>{money(r.ingresos)}</b></div>)}</div><h4>Por canal</h4><div className="simple-list">{channelsData.map(r=><div><span>{r.nombre}</span><b>{money(r.ingresos)}</b></div>)}</div></ReportCard>
      <ReportCard number="05" title="Ventas por vendedor" description="Ingresos y ticket promedio por responsable."><div className="simple-list">{sellersData.map(r=><div className="seller-report"><span>{r.nombre}<small>{r.operaciones} ventas</small></span><b>{money(r.ticketPromedio)}<small>ticket promedio</small></b></div>)}</div></ReportCard>
    </div>
  </section>;
}
function ReportCard({number,title,description,children}) { return <div className="panel report-card"><div className="report-title"><span>{number}</span><div><h3>{title}</h3><p>{description}</p></div></div>{children}</div>; }
function Modal({title,onClose,children}) { return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="modal"><div className="modal-heading"><h2>{title}</h2><button className="icon-button" onClick={onClose}><X size={18}/></button></div>{children}</div></div>; }

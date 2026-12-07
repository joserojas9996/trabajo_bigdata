import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Boxes, ChartNoAxesCombined, CircleDollarSign, Database, LayoutDashboard, Package, Plus, RefreshCw, Search, ShoppingCart, X } from 'lucide-react';
import { Panel, SalesTrend, ChannelShare, Comparison } from './Analytics';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, isFirebaseConfigured } from './firebase';
import AccessForm from './AccessForm';
import { cities, channels, sellers, demoSales, initialProducts } from './demoData';
import { aggregateProductStats, createSale, groupSales, loadDashboardData, moveStock } from './dataService';

const money = n => new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(n || 0);
const dateValue = v => v?.toDate ? v.toDate() : new Date(v);
const nav = [
  ['dashboard','Dashboard',LayoutDashboard],['inventory','Inventario',Package],['sales','Ventas',ShoppingCart],['reports','Consultas Big Data',ChartNoAxesCombined]
];

export default function App() {
  if (!auth) {
    return <Workspace initialData={{products:initialProducts,sales:demoSales,sellers,demo:true}}/>;
  }
  return <AuthenticatedWorkspace/>;
}

function AuthenticatedWorkspace() {
  const [user,setUser] = useState(undefined);
  const [authorized,setAuthorized] = useState(null);
  const [error,setError] = useState('');
  const [attempt,setAttempt] = useState(0);

  useEffect(() => onAuthStateChanged(auth, currentUser => {
    setAuthorized(null);
    setError('');
    setUser(currentUser);
  }), []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    loadDashboardData().then(data => {
      if (active) setAuthorized({uid:user.uid,data});
    }).catch(failure => {
      if (!active) return;
      setError(failure.code === 'permission-denied'
        ? 'Esta cuenta requiere autorización para consultar el inventario.'
        : 'No se pudo cargar el inventario. Intenta de nuevo.');
    });
    return () => { active = false; };
  }, [user, attempt]);

  if (user && authorized?.uid === user.uid) {
    return <Workspace key={user.uid} initialData={authorized.data}/>;
  }

  return <main className="login-screen">
    <section className="login-card" aria-labelledby="login-heading">
      <div className="brand-mark"><Boxes size={22}/></div>
      <h1 id="login-heading">{!user && user !== undefined ? 'Iniciar sesión' : 'Acceso al inventario'}</h1>
      {user === null && <AccessForm/>}
      {user === undefined && <p role="status">Verificando sesión…</p>}
      {user && !error && <p role="status">Cargando inventario…</p>}
      {user && error && <>
        <p className="notice error" role="alert">{error}</p>
        <div className="login-actions">
          <button className="primary-button" onClick={()=>{setError('');setAttempt(value=>value+1);}}>Reintentar</button>
          <button className="secondary-button" onClick={()=>signOut(auth)}>Cerrar sesión</button>
        </div>
      </>}
    </section>
  </main>;
}

function Workspace({initialData}) {
  const [page,setPage] = useState('inventory');
  const [data,setData] = useState(initialData);
  const [loading,setLoading] = useState(false);
  const [notice,setNotice] = useState('');
  const [search,setSearch] = useState('');
  const [days,setDays] = useState(30);
  const [noticeError,setNoticeError] = useState(false);
  const [salesPage,setSalesPage] = useState(1);
  const [working,setWorking] = useState(false);
  const [online,setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  const [accessDenied,setAccessDenied] = useState(false);
  const [saleOpen,setSaleOpen] = useState(false);
  const [stockOpen,setStockOpen] = useState(null);
  const [saleForm,setSaleForm] = useState({ciudad:cities[0],canal:channels[0],vendedorId:sellers[0].id,metodoPago:'Efectivo'});
  const [cart,setCart] = useState([]);
  const [chosenProduct,setChosenProduct] = useState('');
  const [quantity,setQuantity] = useState(1);
  const [stockForm,setStockForm] = useState({tipo:'entrada',cantidad:1,motivo:'Reposición de mercancía'});

  const refresh = async () => {
    setLoading(true);
    try {
      setData(await loadDashboardData());
      setAccessDenied(false);
    } catch(error) {
      setAccessDenied(error.code === 'permission-denied');
      if (error.code !== 'permission-denied') { setNoticeError(true); setNotice(error.message); }
    }
    finally { setLoading(false); }
  };
  const salesTotal = data.sales.reduce((s,v)=>s+Number(v.total||0),0);
  const avgTicket = data.sales.length ? salesTotal/data.sales.length : 0;
  const lowStock = data.products.filter(p=>p.stock<=p.stockMinimo);
  const top = useMemo(()=>aggregateProductStats(data.sales).slice(0,5),[data.sales]);
  const citiesData = useMemo(()=>groupSales(data.sales,'ciudad'),[data.sales]);
  const channelsData = useMemo(()=>groupSales(data.sales,'canal'),[data.sales]);
  const sellersData = useMemo(()=>groupSales(data.sales,'vendedorId','vendedorNombre'),[data.sales]);
  const lastSales = [...data.sales].sort((a,b)=>dateValue(b.fecha)-dateValue(a.fecha)).slice(0,6);
  const filteredProducts = data.products.filter(p=>(p.nombre+' '+p.codigo+' '+p.categoria).toLowerCase().includes(search.toLowerCase()));

  const addToCart = () => {
    const p=data.products.find(x=>x.id===chosenProduct);
    if (!p || !Number.isSafeInteger(quantity) || quantity < 1) return;
    const existing = cart.find(item => item.productoId === p.id);
    const requested = (existing?.cantidad ?? 0) + quantity;
    if (!Number.isSafeInteger(p.stock) || requested > p.stock) {
      setNoticeError(true);
      setNotice(`Stock insuficiente para ${p.nombre}. Disponibles: ${Math.max(0, p.stock || 0)}.`);
      return;
    }
    setNoticeError(false);
    setCart(existing
      ? cart.map(item => item.productoId === p.id ? {...item,cantidad:requested} : item)
      : [...cart,{productoId:p.id,nombre:p.nombre,cantidad:quantity,precio:p.precioVenta}]);
  };
  const submitSale = async e => {
    e.preventDefault();
    if (working) return;
    setWorking(true);
    setNoticeError(false);
    try {
      const seller=data.sellers.find(s=>s.id===saleForm.vendedorId)||sellers[0];
      await createSale({...saleForm,vendedorNombre:seller.nombre,items:cart});
      setNotice('Venta registrada correctamente en Firestore.'); setCart([]); setSalesPage(1); setSaleOpen(false); await refresh();
    } catch(err) { setNoticeError(true); setNotice(err.code === 'unavailable' ? 'No se pudo conectar con Firestore. Comprueba la conexión y vuelve a intentar.' : err.message); } finally { setWorking(false); }
  };
  const submitStock = async e => {
    e.preventDefault();
    if (working) return;
    setWorking(true);
    setNoticeError(false);
    try { await moveStock({productId:stockOpen.id,quantity:Number(stockForm.cantidad),type:stockForm.tipo,reason:stockForm.motivo}); setNotice('Movimiento guardado correctamente.'); setStockOpen(null); await refresh(); }
    catch(err) { setNoticeError(true); setNotice(err.message); } finally { setWorking(false); }
  };
  function openSale() {
    setNoticeError(false);
    setSaleOpen(true);
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Boxes size={22}/></div><div><b>BigData</b><small>VENTAS & INVENTARIO</small></div></div>
      <div className="nav-label">MENÚ PRINCIPAL</div>
      <nav>{nav.map(([id,label,Icon])=><button key={id} aria-label={label} aria-current={page===id ? "page" : undefined} className={page===id?'nav-item active':'nav-item'} onClick={()=>setPage(id)}><Icon size={18}/><span>{label}</span></button>)}</nav>
      <div className="sidebar-bottom"><div className="database-status"><span className={isFirebaseConfigured?'status-dot live':'status-dot'}/><div><b>{accessDenied?'Acceso restringido':isFirebaseConfigured?'Firebase configurado':'Modo demostración'}</b><small>{accessDenied?'Datos protegidos':isFirebaseConfigured?'Cloud Firestore':'Falta configurar .env'}</small></div></div><small className="version">PROYECTO ACADÉMICO · 2026</small></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div><span className="eyebrow">SISTEMA DE ANÁLISIS COMERCIAL</span><h1>{nav.find(n=>n[0]===page)?.[1]}</h1></div><div className="top-actions"><span className={isFirebaseConfigured && !accessDenied ? 'connection-pill' : 'connection-pill demo'}><span/> {accessDenied ? 'Acceso restringido' : isFirebaseConfigured ? 'Firestore' : 'Demo local'}</span>{auth && <button className="secondary-button" onClick={()=>signOut(auth)}>Cerrar sesión</button>}<button className="icon-button" onClick={refresh} title="Actualizar"><RefreshCw size={17}/></button></div></header>
      <div className="content">
        {!online && <div className="notice error" role="status">Sin conexión. El registro de ventas está deshabilitado.</div>}
        {notice&&<div className={noticeError ? "notice error" : "notice"} role="status"><span>{notice}</span><button onClick={()=>setNotice('')}><X size={16}/></button></div>}
        {!isFirebaseConfigured&&<div className="demo-banner"><Database size={18}/><span><b>Vista previa activa.</b> Los datos mostrados son simulados y viven en memoria. Configura Firebase para guardar ventas e inventario permanentemente.</span></div>}
        {accessDenied && <div className="demo-banner" role="status"><Database size={18}/>Esta cuenta requiere autorización para consultar inventario y ventas.</div>}
        {page==='dashboard' &&<Dashboard data={data} salesTotal={salesTotal} avgTicket={avgTicket} lowStock={lowStock} channelsData={channelsData} lastSales={lastSales} onSale={openSale} online={online}/>}
        {page==='inventory'&&<section><div className="section-heading"><div><h2>Control de inventario</h2><p>Catálogo de componentes y disponibilidad actual.</p></div></div><div className="toolbar"><div className="search-box"><Search size={17}/><input placeholder="Buscar producto, código o categoría..." value={search} onChange={e=>setSearch(e.target.value)}/></div><span className="muted">{filteredProducts.length} productos</span></div><ProductTable products={filteredProducts} onMove={product=>{setNoticeError(false);setStockOpen(product);}}/></section>}
        {page==='sales'&&<section><div className="section-heading"><div><h2>Registro de ventas</h2><p>{data.sales.length} ventas registradas</p></div><button className="primary-button" onClick={openSale} disabled={!online}><Plus size={16}/> Nueva venta</button></div><div className="table-card"><table><thead><tr><th>FOLIO</th><th>FECHA</th><th>CIUDAD</th><th>CANAL</th><th>VENDEDOR</th><th>PRODUCTOS</th><th>TOTAL</th></tr></thead><tbody>{[...data.sales].sort((a,b)=>dateValue(b.fecha)-dateValue(a.fecha)).slice((salesPage-1)*20,salesPage*20).map(s=><tr key={s.id}><td className="code">{s.folio}</td><td>{dateValue(s.fecha).toLocaleDateString('es-MX')}</td><td>{s.ciudad}</td><td>{s.canal}</td><td>{s.vendedorNombre}</td><td>{s.productos?.length||0}</td><td className="strong">{money(s.total)}</td></tr>)}</tbody></table></div><div className="pagination"><button className="secondary-button" disabled={salesPage<=1} onClick={()=>setSalesPage(salesPage-1)}>Anterior</button><span>Página {salesPage} de {Math.max(1,Math.ceil(data.sales.length/20))}</span><button className="secondary-button" disabled={salesPage*20>=data.sales.length} onClick={()=>setSalesPage(salesPage+1)}>Siguiente</button></div></section>}
        {page==='reports'&&<Reports data={data} top={top} citiesData={citiesData} channelsData={channelsData} sellersData={sellersData} days={days} setDays={setDays}/>}
      </div>
    </main>
    {saleOpen&&<Modal title="Registrar nueva venta" onClose={()=>setSaleOpen(false)}><form onSubmit={submitSale} className="form-grid"><label>Ciudad<select value={saleForm.ciudad} onChange={e=>setSaleForm({...saleForm,ciudad:e.target.value})}>{cities.map(x=><option key={x}>{x}</option>)}</select></label><label>Canal<select value={saleForm.canal} onChange={e=>setSaleForm({...saleForm,canal:e.target.value})}>{channels.map(x=><option key={x}>{x}</option>)}</select></label><label>Vendedor<select value={saleForm.vendedorId} onChange={e=>setSaleForm({...saleForm,vendedorId:e.target.value})}>{data.sellers.map(s=><option key={s.id} value={s.id}>{s.nombre}</option>)}</select></label><label>Método de pago<select value={saleForm.metodoPago} onChange={e=>setSaleForm({...saleForm,metodoPago:e.target.value})}>{['Efectivo','Tarjeta','Transferencia'].map(x=><option key={x}>{x}</option>)}</select></label><div className="cart-add"><select value={chosenProduct} onChange={e=>setChosenProduct(e.target.value)}><option value="">Seleccionar producto</option>{data.products.map(p=><option key={p.id} value={p.id} disabled={!Number.isSafeInteger(p.stock) || p.stock <= 0}>{p.nombre} · {Math.max(0, p.stock)} disponibles · {money(p.precioVenta)}</option>)}</select><input type="number" min="1" value={quantity} onChange={e=>setQuantity(Number(e.target.value))}/><button type="button" className="secondary-button" onClick={addToCart}>Agregar</button></div><div className="cart-list">{cart.map(item=><div key={item.productoId}><span>{item.nombre} × {item.cantidad}</span><b>{money(item.precio*item.cantidad)}</b><button type="button" className="text-button" aria-label={`Quitar ${item.nombre}`} onClick={()=>setCart(cart.filter(line=>line.productoId!==item.productoId))}>Quitar</button></div>)}</div><div className="cart-total"><span>Total</span><b>{money(cart.reduce((s,x)=>s+x.precio*x.cantidad,0))}</b></div>{noticeError && <p className="notice error span-two" role="alert">{notice}</p>}{!online && <p className="notice error span-two" role="status">Sin conexión. Reconéctate para guardar la venta.</p>}<button className="primary-button full" disabled={!online || !cart.length || working || !isFirebaseConfigured}>Guardar venta</button></form></Modal>}
    {stockOpen&&<Modal title={`Movimiento · ${stockOpen.nombre}`} onClose={()=>setStockOpen(null)}><form className="form-grid" onSubmit={submitStock}><label>Tipo<select value={stockForm.tipo} onChange={e=>setStockForm({...stockForm,tipo:e.target.value})}><option value="entrada">Entrada</option><option value="salida">Salida</option></select></label><label>Cantidad<input type="number" min="1" required value={stockForm.cantidad} onChange={e=>setStockForm({...stockForm,cantidad:e.target.value})}/></label><label className="span-two">Motivo<input value={stockForm.motivo} onChange={e=>setStockForm({...stockForm,motivo:e.target.value})}/></label>{noticeError && <p className="notice error span-two" role="alert">{notice}</p>}<button className="primary-button full" disabled={working || !isFirebaseConfigured}>Guardar movimiento</button></form></Modal>}
    {loading&&<div className="loading-overlay"><RefreshCw className="spin"/> Actualizando datos…</div>}
  </div>;
}

function Dashboard({data,salesTotal,avgTicket,lowStock,channelsData,lastSales,onSale,online}) {
  return <>
    <section className="overview">
      <div><h2>Resumen de ventas</h2><p>{data.sales.length} operaciones en el historial</p></div>
      <button className="primary-button" onClick={onSale} disabled={!online}><Plus size={16}/> Registrar venta</button>
    </section>
    <div className="metrics-grid">
      <Metric icon={CircleDollarSign} label="Ingresos acumulados" value={money(salesTotal)}/>
      <Metric icon={ShoppingCart} label="Ticket promedio" value={money(avgTicket)}/>
      <Metric icon={Package} label="Componentes en catálogo" value={data.products.length}/>
      <Metric icon={AlertTriangle} label="Componentes con stock bajo" value={lowStock.length} warning/>
    </div>
    <div className="overview-grid">
      <Panel title="Evolución diaria de ingresos" detail="Últimos 30 días · MXN"><SalesTrend sales={data.sales}/></Panel>
      <Panel title="Participación por canal" detail="Número de ventas"><ChannelShare rows={channelsData}/></Panel>
    </div>
    <Panel title="Ventas recientes">
      <div className="table-card"><table><thead><tr><th>FOLIO</th><th>FECHA</th><th>CIUDAD</th><th>VENDEDOR</th><th>TOTAL</th></tr></thead>
      <tbody>{lastSales.map(s=><tr key={s.id}><td className="code">{s.folio}</td><td>{dateValue(s.fecha).toLocaleDateString('es-MX')}</td><td>{s.ciudad}</td><td>{s.vendedorNombre}</td><td className="strong">{money(s.total)}</td></tr>)}</tbody></table></div>
    </Panel>
  </>;
}

function Metric({icon:Icon,label,value,warning}) {
  return <div className="metric-card"><div className={warning?'metric-icon warning':'metric-icon'}><Icon size={19}/></div><span>{label}</span><strong>{value}</strong></div>;
}

function ProductTable({products,onMove}) { return <div className="table-card"><table><thead><tr><th>PRODUCTO</th><th>CÓDIGO</th><th>CATEGORÍA</th><th>PRECIO</th><th>STOCK</th><th>STOCK MÍNIMO</th><th>ESTADO</th><th>ACCIÓN</th></tr></thead><tbody>{products.map(p=><tr key={p.id}><td className="strong">{p.nombre}</td><td className="code">{p.codigo}</td><td>{p.categoria}</td><td>{money(p.precioVenta)}</td><td className="strong">{p.stock}</td><td>{p.stockMinimo}</td><td><span className={p.stock<=p.stockMinimo?'badge danger':'badge success'}>{p.stock<=p.stockMinimo?'Stock bajo':'Disponible'}</span></td><td><button className="text-button" onClick={()=>onMove(p)}>Entrada / salida</button></td></tr>)}</tbody></table></div>; }
const reportOptions = [
  ['stock','Productos con stock bajo'],
  ['rotation','Productos de bajo movimiento'],
  ['top','Top 5 productos más vendidos'],
  ['location','Ventas por ciudad y canal'],
  ['seller','Ventas por vendedor y ticket promedio']
];

function Reports({data,top,citiesData,channelsData,sellersData,days,setDays}) {
  const [report,setReport] = useState('stock');
  const cutoff=Date.now()-days*86400000;
  const last=new Map();
  data.sales.forEach(s=>(s.productos||[]).forEach(p=>{const t=dateValue(s.fecha).getTime();last.set(p.productoId,Math.max(last.get(p.productoId)||0,t));}));
  const slow=data.products.filter(p=>!last.has(p.id)||last.get(p.id)<=cutoff)
    .sort((a,b)=>(last.get(a.id) ?? 0)-(last.get(b.id) ?? 0));
  const low=data.products.filter(p=>p.stock<=p.stockMinimo).sort((a,b)=>a.stock-b.stock);
  return <section className="analytics-reports">
    <div className="report-picker">
      <label htmlFor="report-select">Consulta</label>
      <select id="report-select" value={report} onChange={event=>setReport(event.target.value)}>
        {reportOptions.map(([id,label])=><option key={id} value={id}>{label}</option>)}
      </select>
    </div>
      {report==='stock' && <Panel title="Productos con stock bajo" detail="Stock actual y mínimo por componente">
        <Comparison rows={low} series={[["stock","Existencias","#dc7955"],["stockMinimo","Mínimo","#526dbe"]]}/>
        {low.length>0 && <p className="chart-key"><span>Existencias</span><span>Mínimo</span></p>}
      </Panel>}
      {report==='rotation' && <Panel title="Productos de bajo movimiento" detail="Fecha de la última venta por componente">
        <label className="days-filter">Sin ventas en los últimos <input type="number" min="1" max="3650" value={days} onChange={e=>setDays(e.target.value)}/> días</label>
        {Number(days)<1 || Number(days)>3650 || !Number.isInteger(Number(days)) ? <p className="empty">Escribe un número entero entre 1 y 3650.</p> : slow.length ?
          <div className="simple-list">{slow.map(p=><div key={p.id}><span>{p.nombre}</span><b>{last.has(p.id)?new Date(last.get(p.id)).toLocaleDateString('es-MX'):'Sin ventas'}</b></div>)}</div> :
          <p className="empty">Todos tuvieron ventas en este periodo.</p>}
      </Panel>}
      {report==='top' && <Panel title="Top 5 productos más vendidos" detail="Unidades vendidas en el historial" className="wide-report">
        <Comparison rows={top} series={[["unidades","Unidades"]]}/>
      </Panel>}
      {report==='location' && <Panel title="Ventas por ciudad y canal" detail="Ingresos por ciudad y número de operaciones por canal" className="wide-report">
        <div className="overview-grid">
          <div><h4>Ingresos por ciudad</h4><Comparison rows={citiesData} series={[["ingresos","Ingresos"]]} kind="money"/></div>
          <div><h4>Operaciones por canal</h4><ChannelShare rows={channelsData}/></div>
        </div>
      </Panel>}
      {report==='seller' && <Panel title="Ventas por vendedor" detail="Ticket promedio e indicadores del historial" className="wide-report">
        <div className="overview-grid seller-grid">
          <Comparison rows={sellersData} series={[["ticketPromedio","Ticket promedio"]]} kind="money"/>
          <div className="table-card"><table><thead><tr><th>VENDEDOR</th><th>VENTAS</th><th>INGRESOS</th><th>TICKET PROMEDIO</th></tr></thead><tbody>
            {sellersData.map(r=><tr key={r.id}><td>{r.nombre}</td><td>{r.operaciones}</td><td>{money(r.ingresos)}</td><td className="strong">{money(r.ticketPromedio)}</td></tr>)}
          </tbody></table></div>
        </div>
      </Panel>}
  </section>;
}
function Modal({title,onClose,children}) { return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><h2 id="modal-title">{title}</h2><button className="icon-button" aria-label="Cerrar" onClick={onClose}><X size={18}/></button></div>{children}</div></div>; }

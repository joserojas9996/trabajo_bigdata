import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const colors = ['#0f766e', '#f59e0b', '#526dbe', '#dc7955', '#779595'];
const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const dayLabel = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const saleDate = sale => sale.fecha?.toDate?.() ?? new Date(sale.fecha);

export function Panel({ title, detail, className = '', children }) {
  return <section className={'panel analytics-panel ' + className}>
    <header><h3>{title}</h3>{detail && <p>{detail}</p>}</header>
    {children}
  </section>;
}

export function SalesTrend({ sales }) {
  const salesByDay = new Map();
  const dates = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mazatlan', year: 'numeric', month: '2-digit', day: '2-digit' });
  for (const sale of sales) {
    const key = dates.format(saleDate(sale));
    salesByDay.set(key, (salesByDay.get(key) ?? 0) + Number(sale.total));
  }
  const now = new Date(dates.format(new Date()) + 'T00:00:00Z');
  const days = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(now);
    date.setUTCDate(date.getUTCDate() - 29 + index);
    return { nombre: dayLabel.format(date), ingresos: salesByDay.get(date.toISOString().slice(0, 10)) ?? 0 };
  });
  return <ResponsiveContainer width="100%" height={282}>
    <AreaChart data={days} margin={{ left: 12, right: 12, top: 16 }}>
      <defs><linearGradient id="sales-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={colors[0]} stopOpacity={0.3}/><stop offset="100%" stopColor={colors[0]} stopOpacity={0.02}/></linearGradient></defs>
      <CartesianGrid vertical={false} stroke="#e4eae7" />
      <XAxis dataKey="nombre" minTickGap={26} tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
      <YAxis width={54} tickLine={false} axisLine={false} tick={{ fontSize: 11 }} tickFormatter={value => '$' + value.toLocaleString('es-MX')} />
      <Tooltip formatter={value => [currency.format(value), 'Ingresos']} />
      <Area type="monotone" dataKey="ingresos" stroke={colors[0]} strokeWidth={2.5} fill="url(#sales-fill)" isAnimationActive={false} />
    </AreaChart>
  </ResponsiveContainer>;
}

export function ChannelShare({ rows }) {
  if (!rows.length) return <p className="empty">Aún no hay ventas.</p>;
  return <div className="channel-share">
    <ResponsiveContainer width="100%" height={184}>
      <PieChart><Pie data={rows} dataKey="operaciones" nameKey="nombre" innerRadius={52} outerRadius={80} paddingAngle={3} isAnimationActive={false}>
        {rows.map((row, i) => <Cell key={row.nombre} fill={colors[i % colors.length]} />)}
      </Pie><Tooltip formatter={value => [value, 'Ventas']} /></PieChart>
    </ResponsiveContainer>
    <ul className="channel-legend">{rows.map((row, i) => <li key={row.nombre}>
      <i style={{ background: colors[i % colors.length] }} /><span>{row.nombre}</span><b>{row.operaciones}</b>
    </li>)}</ul>
  </div>;
}

export function Comparison({ rows, series, kind = 'number' }) {
  if (!rows.length) return <p className="empty">Aún no hay resultados.</p>;
  const format = kind === 'money' ? value => currency.format(value) : value => value.toLocaleString('es-MX');
  return <ResponsiveContainer width="100%" height={Math.max(165, rows.length * (series.length > 1 ? 53 : 37) + 38)}>
    <BarChart data={rows} layout="vertical" margin={{ right: 14 }}>
      <CartesianGrid horizontal={false} stroke="#e4eae7" />
      <XAxis type="number" allowDecimals={kind === 'money'} tick={{ fontSize: 10 }} tickFormatter={kind === 'money' ? value => '$' + new Intl.NumberFormat('es-MX', { notation: 'compact' }).format(value) : format} />
      <YAxis type="category" dataKey="nombre" width={127} tickLine={false} axisLine={false} tick={{ fontSize: 11 }} tickFormatter={value => value.length > 21 ? value.slice(0, 19) + '…' : value} />
      <Tooltip formatter={(value, name) => [format(value), name]} />
      {series.map(([key, label, color], index) => <Bar key={key} dataKey={key} name={label} fill={color ?? colors[index]} barSize={13} radius={[0, 5, 5, 0]} isAnimationActive={false} />)}
    </BarChart>
  </ResponsiveContainer>;
}

import { useMemo, useRef, useState } from 'react';
import { generar, consultar, porMes, anterior, hallazgos, ticketsDelDia, aSql, aMongo, aDia, aIso, aTexto, semana, DIAS, PRODUCTOS, CANALES } from './almacen.js';

const entero = (n) => Math.round(n).toLocaleString('es-MX');
const pesos = (c) => `${entero(c / 100)} pts`;
const millones = (c) => (c >= 1e8 ? `${(c / 1e8).toLocaleString('es-MX', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} M pts` : pesos(c));
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const nombreMes = (m) => `${MES[+m.slice(5) - 1]} ${m.slice(0, 4)}`;
const ANIOS = Array.from({ length: 5 }, (_, i) => 2022 + i);
const rangoAnio = (a) => ({ desde: aDia(`${a}-01-01`), hasta: Math.min(DIAS - 1, aDia(`${a}-12-31`)) });

function medir(f) { const t = performance.now(); const r = f(); return [r, performance.now() - t]; }

function Historia({ meses, filtro, onRango }) {
  const W = 1000; const H = 220; const base = 196; const ref = useRef(null);
  const [arrastre, setArrastre] = useState(null); const [sobre, setSobre] = useState(null);
  const max = Math.max(1, ...meses.map((m) => m.valor)); const paso = W / meses.length;
  const x = (i) => i * paso + paso / 2; const y = (v) => base - (v / max) * 176;
  const linea = meses.map((m, i) => `${x(i).toFixed(1)},${y(m.valor).toFixed(1)}`).join(' ');
  const cual = (e) => { const r = ref.current.getBoundingClientRect(); return Math.max(0, Math.min(meses.length - 1, Math.floor(((e.clientX - r.left) / r.width) * meses.length))); };
  const i0 = meses.findIndex((m) => m.mes === aIso(filtro.desde).slice(0, 7)); const i1 = meses.findIndex((m) => m.mes === aIso(filtro.hasta).slice(0, 7));
  const [a, b] = arrastre ? [Math.min(...arrastre), Math.max(...arrastre)] : [i0, i1];
  const soltar = () => { if (arrastre) { onRango({ desde: aDia(`${meses[a].mes}-01`), hasta: b === meses.length - 1 ? DIAS - 1 : aDia(`${meses[b + 1].mes}-01`) - 1 }); setArrastre(null); } };
  return <div className="lienzo">
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Ventas por mes de 2022 a 2026. Arrastra para elegir un periodo."
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); const i = cual(e); setArrastre([i, i]); }}
      onPointerMove={(e) => { const i = cual(e); setSobre(i); if (arrastre) setArrastre([arrastre[0], i]); }}
      onPointerUp={soltar} onPointerCancel={() => setArrastre(null)} onPointerLeave={() => setSobre(null)}>
      <rect className="elegido" x={a * paso} y="0" width={(b - a + 1) * paso} height={base} />
      <polygon className="rio" points={`${x(0)},${base} ${linea} ${x(meses.length - 1)},${base}`} /><polyline className="orilla" points={linea} />
      {sobre !== null && <line className="guia" x1={x(sobre)} x2={x(sobre)} y1="0" y2={base} />}
    </svg>
    <div className="anios">{ANIOS.map((n) => <button type="button" key={n} aria-pressed={filtro.desde === rangoAnio(n).desde && filtro.hasta === rangoAnio(n).hasta} onClick={() => onRango(rangoAnio(n))}>{n}</button>)}</div>
    <p className="lectura-grafica">{sobre !== null ? `${nombreMes(meses[sobre].mes)}: ${millones(meses[sobre].valor)}` : 'Arrastra sobre la gráfica para elegir meses, o toca un año.'}</p>
  </div>;
}

function Calendario({ anio, porDia, desde, dia, onDia }) {
  const r = rangoAnio(anio); const valores = []; for (let d = r.desde; d <= r.hasta; d++) valores.push(porDia[d - desde] ?? 0);
  const max = Math.max(1, ...valores); const primero = semana(r.desde); const C = 18;
  return <svg className="calendario" viewBox={`0 0 ${54 * C} ${7 * C + 22}`} role="img" aria-label={`Ventas por día de ${anio}. Más claro significa más venta.`}>
    {MES.map((m, i) => { const d = aDia(`${anio}-${String(i + 1).padStart(2, '0')}-01`); return d <= r.hasta && <text key={m} x={Math.floor((d - r.desde + primero) / 7) * C + 2} y="13">{m}</text>; })}
    {valores.map((v, i) => { const d = r.desde + i; return <rect key={d} x={Math.floor((i + primero) / 7) * C} y={((i + primero) % 7) * C + 20} width={C - 3} height={C - 3} rx="2" style={{ fillOpacity: 0.08 + 0.92 * (v / max) }} className={d === dia ? 'elegido' : ''} onClick={() => onDia(d)}><title>{`${aTexto(d)}: ${pesos(v)}`}</title></rect>; })}
  </svg>;
}

function Barras({ nombres, valores, elegido, onElegir }) {
  const max = Math.max(1, ...valores); const orden = nombres.map((n, i) => [n, i]).sort((a, b) => valores[b[1]] - valores[a[1]]);
  return <ul className="barras">{orden.map(([n, i]) => <li key={n}><button type="button" aria-pressed={elegido === i} onClick={() => onElegir(elegido === i ? null : i)}><span>{n}</span><span className="dato">{millones(valores[i])}</span><span className="riel"><span className="nivel" style={{ width: `${(valores[i] / max) * 100}%` }} /></span></button></li>)}</ul>;
}

function Dia({ a, dia, filtro, onDia }) {
  const lista = useMemo(() => ticketsDelDia(a, dia, filtro), [a, dia, filtro.producto, filtro.canal]);
  const [folio, setFolio] = useState(null); const t = lista.find((x) => x.folio === folio) ?? lista[0];
  return <div className="panel"><div className="fila"><h2>Ventas del {aTexto(dia)}</h2><span><button type="button" disabled={dia <= 0} onClick={() => onDia(dia - 1)}>Día anterior</button> <button type="button" disabled={dia >= DIAS - 1} onClick={() => onDia(dia + 1)}>Día siguiente</button></span></div>
    {!t ? <p className="nota">Ese día no hubo ventas con los filtros elegidos.</p> : <div className="dos">
      <ul className="barras tickets">{lista.map((x) => <li key={x.folio}><button type="button" aria-pressed={x === t} onClick={() => setFolio(x.folio)}><span>Folio {entero(x.folio)}, {CANALES[x.canal].toLowerCase()}</span><span className="dato">{pesos(x.total)}</span></button></li>)}</ul>
      <table className="cuentas"><caption>Qué llevaba el folio {entero(t.folio)}</caption><tbody>{t.partidas.map((p) => <tr key={p.producto}><th scope="row">{p.cantidad} × {PRODUCTOS[p.producto]}</th><td>{pesos(p.importe)}</td></tr>)}<tr className="total"><th scope="row">Total</th><td>{pesos(t.total)}</td></tr></tbody></table>
    </div>}</div>;
}

export default function Tablero() {
  const [a] = useState(() => generar());
  const [filtro, setFiltro] = useState({ ...rangoAnio(2024), producto: null, canal: null });
  const [dia, setDia] = useState(aDia('2024-08-15')); const [lengua, setLengua] = useState('sql');
  const cambiar = (x) => setFiltro((f) => ({ ...f, ...x }));
  const todo = useMemo(() => consultar(a, { producto: filtro.producto, canal: filtro.canal }), [a, filtro.producto, filtro.canal]);
  const meses = useMemo(() => porMes(todo.porDia), [todo]);
  const [actual, ms] = useMemo(() => medir(() => consultar(a, filtro)), [a, filtro]);
  const antes = anterior(filtro); const previo = useMemo(() => (antes ? consultar(a, antes) : null), [a, filtro]);
  const cambio = previo?.total ? actual.total / previo.total - 1 : null; const anio = Math.min(2026, +aIso(filtro.hasta).slice(0, 4));
  const rango = (r) => { cambiar(r); setDia((d) => (d >= r.desde && d <= r.hasta ? d : r.hasta)); };
  return <div className="analitica">
    <div className="panel"><div className="fila"><h2>Cinco años de ventas</h2><span className="nota">{entero(a.ventas)} ventas, {entero(a.partidas)} partidas</span></div>
      <Historia meses={meses} filtro={filtro} onRango={rango} /></div>
    <dl className="signos"><div><dt>Del {aTexto(filtro.desde)} al {aTexto(filtro.hasta)}</dt><dd>{millones(actual.total)}</dd><dd>en ventas</dd></div>
      <div><dt>Contra el año anterior</dt><dd>{cambio === null ? 'Sin dato' : `${cambio >= 0 ? '+' : '−'}${Math.abs(cambio * 100).toFixed(1)} %`}</dd><dd>{previo ? `${millones(previo.total)} en las mismas fechas` : 'No hay historia previa'}</dd></div>
      <div><dt>Ventas atendidas</dt><dd>{entero(actual.tickets)}</dd><dd>{entero(actual.tickets / actual.porDia.length)} por día</dd></div>
      <div><dt>Venta promedio</dt><dd>{pesos(actual.tickets ? actual.total / actual.tickets : 0)}</dd><dd>por cliente atendido</dd></div>
      <div><dt>Tiempo de consulta</dt><dd>{ms < 1 ? 'Menos de 1 ms' : `${ms.toFixed(0)} ms`}</dd><dd>{entero(actual.leidas)} partidas leídas</dd></div></dl>
    <div className="tercios"><div className="panel"><h2>Producto</h2><Barras nombres={PRODUCTOS} valores={actual.porProducto} elegido={filtro.producto} onElegir={(producto) => cambiar({ producto })} /></div>
      <div className="columna"><div className="panel"><h2>Canal</h2><Barras nombres={CANALES} valores={actual.porCanal} elegido={filtro.canal} onElegir={(canal) => cambiar({ canal })} />
        {(filtro.producto !== null || filtro.canal !== null) && <button type="button" onClick={() => cambiar({ producto: null, canal: null })}>Quitar filtros</button>}</div>
      <div className="panel" aria-live="polite"><h2>Qué decirle a dirección</h2><ul>{hallazgos(a, filtro, actual, previo).map((h) => <li key={h}>{h}</li>)}</ul><p className="nota">Son reglas sobre los datos. Un modelo de IA puede redactarlas mejor, pero las cifras salen de aquí.</p></div></div></div>
    <div className="panel"><h2>Cada día de {anio}</h2><div className="tabla"><Calendario anio={anio} porDia={todo.porDia} desde={0} dia={dia} onDia={setDia} /></div><p className="nota">Más claro significa más venta. Toca un día para ver sus ventas.</p></div>
    <Dia a={a} dia={dia} filtro={filtro} onDia={setDia} />
    <div className="panel"><div className="fila"><h2>La consulta detrás de la gráfica</h2><span><button type="button" aria-pressed={lengua === 'sql'} onClick={() => setLengua('sql')}>SQL</button> <button type="button" aria-pressed={lengua === 'mongo'} onClick={() => setLengua('mongo')}>MongoDB</button></span></div>
      <pre tabIndex="0"><code>{lengua === 'sql' ? aSql(filtro) : `db.ventas.aggregate(${JSON.stringify(aMongo(filtro), null, 2)})`}</code></pre>
      <p className="nota">Cambia con tus filtros. Las pruebas del sitio ejecutan ambas consultas y confirman que dan el mismo total que el tablero.</p></div>
  </div>;
}

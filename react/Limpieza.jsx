import { useState } from 'react';
import { CRUDOS, limpiar } from './limpieza.js';
export default function Limpieza() {
  const [filas, setFilas] = useState(CRUDOS); const [listo, setListo] = useState(false); const r = limpiar(filas);
  const corregir = (fila, campo, valor) => setFilas((f) => f.map((x, i) => (i === fila ? { ...x, [campo]: valor } : x)));
  return <div className="dos"><div className="panel"><h3>Como llegan</h3><div className="tabla"><table><thead><tr><th scope="col">Folio</th><th scope="col">Fecha</th><th scope="col">Producto</th><th scope="col">Importe</th></tr></thead><tbody>{CRUDOS.map((x, i) => <tr key={i}><td>{x.folio}</td><td>{x.fecha}</td><td>{x.producto}</td><td>{x.importe}</td></tr>)}</tbody></table></div>
    <button type="button" className="lleno" onClick={() => { setFilas(CRUDOS); setListo(!listo); }}>{listo ? 'Empezar de nuevo' : 'Limpiar los datos'}</button></div>
    <div className="panel" aria-live="polite"><h3>Como se guardan</h3>{!listo ? <p className="nota">Siete capturas con formatos distintos, un folio repetido y errores de lectura. ¿Cuáles se pueden usar?</p> : <>
      <div className="tabla"><table><tbody>{r.validas.map((x) => <tr key={x.folio}><td>{x.folio}</td><td>{x.fecha.split('-').reverse().join('/')}</td><td>{x.producto}</td><td>{x.importe.toFixed(2)} pts</td></tr>)}</tbody></table></div>
      <p>{r.repetidas.length} folio repetido, descartado. {r.revisar.length ? `${r.revisar.length} necesitan a una persona:` : 'Todo lo dudoso quedó resuelto.'}</p>
      {r.revisar.map((x) => <form key={x.folio} className="corregir" onSubmit={(e) => { e.preventDefault(); corregir(x.fila, x.campo, new FormData(e.currentTarget).get('v')); }}><label htmlFor={x.folio}><strong>{x.folio}:</strong> {x.motivo}</label><input id={x.folio} name="v" defaultValue={x[x.campo]} /><button>Corregir</button></form>)}
      <p className="nota">Lo dudoso se aparta. Corregirlo por adivinanza dañaría todos los reportes.</p></>}</div></div>;
}

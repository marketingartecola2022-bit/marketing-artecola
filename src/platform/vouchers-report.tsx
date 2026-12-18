import {useEffect,useMemo,useState} from 'react';
import {Receipt,TrendingDown,TrendingUp,Store,UserRound,Gift,CalendarDays,AlertTriangle,ArrowRight,Clock,ListChecks,Info} from 'lucide-react';
import type {ReportsStore,Snapshot} from './reports-store';
import {num} from './util';

export const VOUCHERS_ADMIN_URL='https://tnickbryan2-prog.github.io/AfixAgencia/vouchers/admin.html';

type Row={t?:string;p?:string;act:number;prev:number;dias?:number};
export type VouchersWeek={semana_inicio:string;semana_fin:string;meta_promotora_mes:number;inicio_campana:string;total_historico:number;
 semanas:{wk:string;n:number}[];tiendas:Row[];promotoras:Row[];dias:{f:string;n:number}[];horas:{h:number;n:number}[];premios_sem:{z:string;n:number}[];
 stock:{p:string;z:string;rec:number;dev:number}[];entregados:{p:string;z:string;n:number}[];
 config:{tiendas:{tienda:string;promotoras:string[]}[];promotoras:string[];premios:string[];stock_minimo:number};
 analisis?:{resumen:string[];acciones:{accion:string;responsable:string;plazo:string;prioridad:string}[]};fuente?:string};

const D=(s:string,o:Intl.DateTimeFormatOptions={day:'numeric',month:'short'})=>new Intl.DateTimeFormat('es-PE',{...o,timeZone:'UTC'}).format(new Date(s+'T12:00:00Z'));
const pct=(a:number,b:number)=>b?Math.round((a-b)/b*100):a?100:0;
const short=(t:string)=>t.replace(/^Sodimac /,'');
// Solo deja pasar <b> del análisis; todo lo demás se muestra como texto.
const Rich=({s}:{s:string})=><>{s.split(/(<b>.*?<\/b>)/g).map((x,i)=>x.startsWith('<b>')?<b key={i}>{x.slice(3,-4)}</b>:<span key={i}>{x}</span>)}</>;

export function weekStats(d:VouchersWeek){
 const total=d.semanas.find(s=>s.wk===d.semana_inicio)?.n??d.tiendas.reduce((a,t)=>a+t.act,0);
 const prevWk=new Date(d.semana_inicio+'T12:00:00Z');prevWk.setUTCDate(prevWk.getUTCDate()-7);
 const prev=d.semanas.find(s=>s.wk===prevWk.toISOString().slice(0,10))?.n??d.tiendas.reduce((a,t)=>a+t.prev,0);
 const byStore=new Map(d.tiendas.map(t=>[t.t!,t]));
 const stores=d.config.tiendas.map(c=>({...(byStore.get(c.tienda)||{act:0,prev:0}),t:c.tienda,promotoras:c.promotoras}));
 d.tiendas.forEach(t=>{if(!stores.some(s=>s.t===t.t))stores.push({...t,t:t.t!,promotoras:[]});});
 const zero=stores.filter(s=>!s.act);
 return {total,prev,var:pct(total,prev),stores,zero,activeDays:d.dias.length};
}

export function prizeStock(d:VouchersWeek){
 const key=(p:string,z:string)=>p+'|'+z,st=new Map<string,number>();
 d.stock.forEach(s=>st.set(key(s.p,s.z),(st.get(key(s.p,s.z))||0)+s.rec-s.dev));
 d.entregados.forEach(e=>e.z.split(' + ').forEach(z=>{if(d.config.premios.includes(z))st.set(key(e.p,z),(st.get(key(e.p,z))||0)-e.n);}));
 return d.config.promotoras.map(p=>({p,items:d.config.premios.map(z=>({z,left:st.get(key(p,z))??0}))}));
}

export default function VouchersReport({store}:{store:ReportsStore}){
 const [weeks,setWeeks]=useState<{id:string;period_start:string|null;period_end:string|null}[]>([]),[snap,setSnap]=useState<Snapshot<VouchersWeek>|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 useEffect(()=>{(async()=>{try{const l=await store.list('vouchers_semanal');setWeeks(l);if(l[0])setSnap(await store.get(l[0].id));}catch(e:any){setError(String(e?.message||e));}finally{setLoading(false);}})();},[store]);
 const pick=async(id:string)=>{setLoading(true);try{setSnap(await store.get(id));}catch(e:any){setError(String(e?.message||e));}finally{setLoading(false);}};
 const d=snap?.data;
 const s=useMemo(()=>d&&weekStats(d),[d]),stock=useMemo(()=>d&&prizeStock(d),[d]);
 const head=<div className="page-heading"><div><div className="eyebrow">ACTIVACIONES · AFIX PVC EN SODIMAC</div><h1>Vouchers Sodimac</h1><p>Reporte semanal: vouchers por tienda y promotora, premios y acciones para el lunes.</p></div>
  <div className="heading-actions">{weeks.length>0&&<select className="week-select" aria-label="Semana" value={snap?.id||''} onChange={e=>pick(e.target.value)}>{weeks.map(w=><option key={w.id} value={w.id}>Semana {D(w.period_start!)} – {D(w.period_end!,{day:'numeric',month:'short',year:'numeric'})}</option>)}</select>}<a className="button primary" href={VOUCHERS_ADMIN_URL} target="_blank" rel="noreferrer">Panel de vouchers<ArrowRight size={15}/></a></div></div>;
 if(error)return <>{head}<div className="error-banner" role="alert"><AlertTriangle size={18}/>{error}</div></>;
 if(loading&&!d)return <>{head}<div className="loading-grid">{[1,2,3].map(n=><div className="skeleton" key={n}/>)}</div></>;
 if(!d||!s||!stock)return <>{head}<section className="panel gate"><Receipt size={40}/><h2>Aún no hay reportes semanales</h2><p>El reporte de cada lunes guardará aquí su resumen (solo cifras agregadas, sin datos de clientes).</p></section></>;
 const maxW=Math.max(...d.semanas.map(w=>w.n),1),maxH=Math.max(...d.horas.map(h=>h.n),1);
 const promos=[...new Set([...d.config.promotoras,...d.promotoras.filter(p=>p.act||p.prev).map(p=>p.p!)])].map(p=>{const r=d.promotoras.find(x=>x.p===p)||{act:0,prev:0,dias:0};return {p,...r,tiendas:d.config.tiendas.filter(t=>t.promotoras.includes(p)).length,out:!d.config.promotoras.includes(p)};});
 const days=Array.from({length:7},(_,i)=>{const x=new Date(d.semana_inicio+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+i);const f=x.toISOString().slice(0,10);return {f,n:d.dias.find(y=>y.f===f)?.n||0};});
 const maxD=Math.max(...days.map(x=>x.n),1),totalPrem=d.premios_sem.reduce((a,p)=>a+p.n,0);
 const negatives=stock.flatMap(p=>p.items.filter(i=>i.left<0).map(i=>({...i,p:p.p}))),lows=stock.flatMap(p=>p.items.filter(i=>i.left>=0&&i.left<=d.config.stock_minimo).map(i=>({...i,p:p.p})));
 return <>{head}
 <div className="report-period"><CalendarDays size={15}/>Semana del {D(d.semana_inicio,{day:'numeric',month:'long'})} al {D(d.semana_fin,{day:'numeric',month:'long',year:'numeric'})} · campaña desde el {D(d.inicio_campana,{day:'numeric',month:'long'})}</div>
 <div className="kpi-grid">
  <div className="kpi purple"><div className="kpi-top"><span>Vouchers de la semana</span><span className="kpi-icon"><Receipt size={19}/></span></div><strong>{num(s.total)}</strong><small className={s.var<0?'negative':'positive'}>{s.var<0?<TrendingDown size={12}/>:<TrendingUp size={12}/>} {s.var>0?'+':''}{s.var}% vs semana previa ({num(s.prev)})</small></div>
  <div className="kpi teal"><div className="kpi-top"><span>Acumulado de campaña</span><span className="kpi-icon"><TrendingUp size={19}/></span></div><strong>{num(d.total_historico)}</strong><small>{d.meta_promotora_mes?`Meta: ${num(d.meta_promotora_mes)} por promotora al mes`:'Meta mensual sin definir'}</small></div>
  <div className="kpi orange"><div className="kpi-top"><span>Tiendas sin vouchers</span><span className="kpi-icon"><Store size={19}/></span></div><strong>{s.zero.length}<span className="kpi-of"> / {s.stores.length}</span></strong><small>{s.zero.slice(0,2).map(z=>short(z.t)).join(' · ')}{s.zero.length>2?'…':''}</small></div>
  <div className="kpi blue"><div className="kpi-top"><span>Días con registros</span><span className="kpi-icon"><CalendarDays size={19}/></span></div><strong>{s.activeDays}<span className="kpi-of"> / 7</span></strong><small>Pico: {D(days.reduce((a,b)=>b.n>a.n?b:a).f,{weekday:'long',day:'numeric'})}</small></div>
 </div>
 {d.analisis&&<div className="report-insights"><section className="panel"><div className="panel-head"><div><h2>Resumen ejecutivo</h2><p>Lo que pasó en la semana</p></div></div><ul className="insight-list">{d.analisis.resumen.map((r,i)=><li key={i}><Rich s={r}/></li>)}</ul></section>
  <section className="panel"><div className="panel-head"><div><h2>Acciones para esta semana</h2><p>Responsable, plazo y prioridad</p></div><ListChecks size={18} className="muted"/></div><div className="action-list">{d.analisis.acciones.map((a,i)=><div key={i}><span className={'prio '+a.prioridad.toLowerCase()}>{a.prioridad}</span><div><strong>{a.accion}</strong><small>{a.responsable} · {a.plazo}</small></div></div>)}</div></section></div>}
 <div className="report-grid">
  <section className="panel"><div className="panel-head"><div><h2>Evolución semanal</h2><p>Vouchers por semana desde el inicio</p></div></div><div className="vbars">{d.semanas.map(w=><div key={w.wk} className={w.wk===d.semana_inicio?'is-current':''}><b>{w.n}</b><i style={{height:Math.max(4,w.n/maxW*130)}}/><span>{D(w.wk)}</span></div>)}</div></section>
  <section className="panel"><div className="panel-head"><div><h2>Días y horas</h2><p>Para ajustar turnos</p></div><Clock size={18} className="muted"/></div><div className="vbars compact">{days.map(x=><div key={x.f}><b>{x.n||''}</b><i className={x.n?'':'zero'} style={{height:Math.max(3,x.n/maxD*80)}}/><span>{D(x.f,{weekday:'short'})}</span></div>)}</div>
   <div className="hour-strip" aria-label="Vouchers por hora">{Array.from({length:12},(_,i)=>i+8).map(h=>{const n=d.horas.find(x=>x.h===h)?.n||0;return <div key={h} title={`${h}:00 · ${n} vouchers`}><i style={{opacity:n?.18+.82*n/maxH:.06}}/><span>{h}</span></div>;})}</div></section>
 </div>
 <div className="report-grid">
  <section className="panel"><div className="panel-head"><div><h2>Por promotora</h2><p>Semana actual vs previa · agencia Fuego</p></div><UserRound size={18} className="muted"/></div><div className="table-scroll"><table><thead><tr><th>Promotora</th><th className="number">Semana</th><th className="number">Previa</th><th className="number">Var.</th><th className="number">Días</th><th>Estado</th></tr></thead><tbody>
   {promos.map(p=>{const v=pct(p.act,p.prev);return <tr key={p.p}><td><strong>{p.p}</strong><small>{p.out?'Reemplazada':`${p.tiendas} ${p.tiendas===1?'tienda':'tiendas'} a cargo`}</small></td><td className="number"><strong>{p.act}</strong></td><td className="number">{p.prev}</td><td className={'number '+(v<0?'negative':v>0?'positive':'')}>{p.prev||p.act?(v>0?'+':'')+v+'%':'—'}</td><td className="number">{p.dias||0}</td><td>{p.out?<span className="muted">—</span>:!p.act?<span className="status danger"><i/>Sin registros</span>:v<=-30?<span className="status warning"><i/>Bajó</span>:<span className="status good"><i/>Activa</span>}</td></tr>;})}
  </tbody></table></div></section>
  <section className="panel"><div className="panel-head"><div><h2>Por tienda</h2><p>Una tienda en cero suele ser falta de visita, no de venta</p></div><Store size={18} className="muted"/></div><div className="store-bars">{[...s.stores].sort((a,b)=>b.act-a.act).map(t=><div key={t.t}><span title={t.t}>{short(t.t)}<small>{t.promotoras.join(', ')||'Sin asignar'}</small></span><div className="sb-track"><i style={{width:`${Math.max(t.act?4:0,t.act/Math.max(...s.stores.map(x=>x.act),1)*100)}%`}}/></div><b className={t.act?'':'negative'}>{t.act}</b><small className={t.act<t.prev?'negative':t.act>t.prev?'positive':'muted'}>{t.prev===t.act?'=':(t.act>t.prev?'+':'')+(t.act-t.prev)}</small></div>)}</div></section>
 </div>
 <div className="report-grid">
  <section className="panel"><div className="panel-head"><div><h2>Premios entregados en la semana</h2><p>{num(totalPrem)} giros registrados</p></div><Gift size={18} className="muted"/></div><div className="prize-list">{[...d.premios_sem].sort((a,b)=>b.n-a.n).map(p=><div key={p.z}><span>{p.z}</span><div className="sb-track"><i style={{width:`${p.n/totalPrem*100}%`}}/></div><b>{p.n}</b></div>)}</div></section>
  <section className="panel"><div className="panel-head"><div><h2>Stock de premios por promotora</h2><p>Recibido − devuelto − entregado (acumulado)</p></div>{negatives.length+lows.length>0&&<span className="count-badge">{negatives.length+lows.length} alertas</span>}</div>
   <div className="table-scroll"><table className="stock-matrix"><thead><tr><th>Promotora</th>{d.config.premios.map(z=><th key={z} className="number">{z.replace(' 2 oz','').replace('Adhesivo ','Adh. ')}</th>)}</tr></thead><tbody>{stock.map(r=><tr key={r.p}><td><strong>{r.p}</strong></td>{r.items.map(i=><td key={i.z} className="number"><span className={'stock-cell '+(i.left<0?'neg':i.left<=d.config.stock_minimo?'low':'')}>{i.left}</span></td>)}</tr>)}</tbody></table></div>
   {negatives.length>0&&<div className="alert-note"><Info size={15}/><span>Saldo negativo = se entregaron más premios de los que figuran como recibidos. Falta registrar entregas en el portal.</span></div>}</section>
 </div>
 <p className="source-line">Fuente: {d.fuente||'Portal de vouchers'}. Cifras agregadas, sin nombres ni teléfonos de clientes.</p>
 </>;
}

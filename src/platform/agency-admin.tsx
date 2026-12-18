import {useEffect,useMemo,useState} from 'react';
import {Inbox,Bot,CheckCircle2,AlertTriangle,Clock,X,Copy,Send,RotateCcw,Ban,CalendarDays,FolderCheck,Users,Search,Timer} from 'lucide-react';
import {STATUSES,OPEN,AGENTS,TYPES,code,typeLabel,deadline,daysLeft,briefText,type AgencyStore,type Req,type Status} from './agency';
import {StatusPill,Stepper} from './agency-request';
import {num,fmt} from './util';

const D=(s:string,o:Intl.DateTimeFormatOptions={day:'numeric',month:'short'})=>new Intl.DateTimeFormat('es-PE',{...o,timeZone:'UTC'}).format(new Date(s.slice(0,10)+'T12:00:00Z'));
const COLS:Status[]=['Recibida','Formalizada','Con el equipo IA','Por aprobar','Entregada'];
export const AGENCY_SUB=[['tablero','Tablero'],['calendario','Calendario'],['entregables','Entregables'],['equipo','Equipo IA']] as const;

function Due({r}:{r:Req}){if(!OPEN.includes(r.status))return null;const d=daysLeft(r);return <span className={'due '+(d<0?'late':d<=1?'soon':'')}><Timer size={11}/>{d<0?`Vencido ${-d} d`:d===0?'Vence hoy':`${d} d`}</span>;}

export default function AgencyAdmin({store,page='tablero'}:{store:AgencyStore;page?:string}){
 const [rows,setRows]=useState<Req[]>([]),[error,setError]=useState(''),[sel,setSel]=useState<Req|null>(null),[q,setQ]=useState(''),[area,setArea]=useState('Todas');
 const load=()=>store.all().then(r=>{setRows(r);setSel(s=>s&&r.find(x=>x.id===s.id)||null);}).catch(e=>setError(String(e?.message||e)));
 useEffect(()=>{load();},[]);
 const list=rows.filter(r=>(area==='Todas'||r.area===area)&&(r.title+' '+r.requester_name+' '+code(r.seq)).toLowerCase().includes(q.toLowerCase()));
 const month=new Date().toISOString().slice(0,7);
 const k=useMemo(()=>{const open=rows.filter(r=>OPEN.includes(r.status)),done=rows.filter(r=>r.status==='Entregada'&&r.delivered_at);
  const onTime=done.filter(r=>r.delivered_at!.slice(0,10)<=deadline(r)).length;
  const avg=done.length?done.reduce((a,r)=>a+(Date.parse(r.delivered_at!)-Date.parse(r.created_at))/864e5,0)/done.length:0;
  return {open:open.length,approve:rows.filter(r=>r.status==='Por aprobar').length,late:open.filter(r=>daysLeft(r)<0).length,soon:open.filter(r=>{const d=daysLeft(r);return d>=0&&d<=1;}).length,month:done.filter(r=>r.delivered_at!.startsWith(month)).length,onTime:done.length?Math.round(onTime/done.length*100):0,avg};},[rows]);
 const areas=['Todas',...new Set(rows.map(r=>r.area))];
 const head=<div className="page-heading"><div><div className="eyebrow">AGENCIA Y COMUNICACIÓN</div><h1>{({tablero:'Pedidos de piezas',calendario:'Calendario de entregas',entregables:'Entregables aprobados',equipo:'Equipo de agentes IA'} as any)[page]}</h1><p>Comunicados internos, DH y piezas de todas las áreas. El equipo de IA produce; solo tú apruebas.</p></div></div>;
 return <>{head}{error&&<div className="error-banner" role="alert"><AlertTriangle size={18}/>{error}</div>}
 {page==='tablero'&&<>
  <div className="kpi-grid">
   <div className="kpi purple"><div className="kpi-top"><span>Pedidos abiertos</span><span className="kpi-icon"><Inbox size={19}/></span></div><strong>{k.open}</strong><small>{rows.filter(r=>r.status==='Recibida').length} nuevos por revisar</small></div>
   <div className="kpi orange"><div className="kpi-top"><span>Esperan tu aprobación</span><span className="kpi-icon"><CheckCircle2 size={19}/></span></div><strong>{k.approve}</strong><small>Borradores listos del equipo IA</small></div>
   <div className="kpi blue"><div className="kpi-top"><span>Vencidos o por vencer</span><span className="kpi-icon"><Clock size={19}/></span></div><strong>{k.late+k.soon}</strong><small className={k.late?'negative':''}>{k.late} vencidos · {k.soon} vencen hoy o mañana</small></div>
   <div className="kpi teal"><div className="kpi-top"><span>Entregados este mes</span><span className="kpi-icon"><FolderCheck size={19}/></span></div><strong>{k.month}</strong><small>{k.onTime}% a tiempo · {k.avg.toFixed(1)} días en promedio</small></div>
  </div>
  <div className="filterbar board-filter panel"><div className="search-input"><Search size={17}/><input placeholder="Buscar pedido, solicitante o código…" value={q} onChange={e=>setQ(e.target.value)}/></div><select aria-label="Área" value={area} onChange={e=>setArea(e.target.value)}>{areas.map(a=><option key={a}>{a}</option>)}</select><span className="routine"><Bot size={15}/>El equipo IA procesa lo formalizado cada día a las 7:00 a.m.</span></div>
  <div className="kanban">{COLS.map(c=>{const items=list.filter(r=>c==='Con el equipo IA'?(r.status===c||r.status==='Cambios solicitados'):c==='Entregada'?(r.status==='Entregada'||r.status==='Rechazada'):r.status===c);return <section key={c} className={'kcol'+(c==='Por aprobar'?' attention':'')}><header><span>{c==='Con el equipo IA'?'Con el equipo IA':c==='Entregada'?'Cerrados':c}</span><b>{items.length}</b></header>
   {items.map(r=><button key={r.id} className="kcard" onClick={()=>setSel(r)}><div className="kcard-top"><small>{code(r.seq)}</small><Due r={r}/></div><strong>{r.title}</strong><small>{r.area} · {r.requester_name}</small><div className="kcard-tags"><span className="business-tag">{typeLabel(r.type)}</span>{r.priority!=='Normal'&&<span className={'prio '+(r.priority==='Urgente'||r.priority==='Alta'?'alta':'baja')}>{r.priority}</span>}{r.status==='Cambios solicitados'&&<span className="prio media">Cambios</span>}{r.status==='Rechazada'&&<span className="prio alta">Rechazada</span>}</div>
    {(r.status==='Con el equipo IA'||r.status==='Cambios solicitados'||r.status==='Por aprobar')&&<div className="agent-dots">{AGENTS.map(a=>{const ok=r.drafts.some(d=>d.agent===a.id);return <i key={a.id} title={a.name+(ok?' · listo':' · trabajando')} style={{background:ok?a.color:'#e3dbe9'}}>{a.name[0]}</i>;})}</div>}</button>)}
   {!items.length&&<div className="kempty">Sin pedidos</div>}</section>;})}</div></>}
 {page==='calendario'&&<Calendar rows={rows} onOpen={setSel}/>}
 {page==='entregables'&&<Delivered rows={rows} onOpen={setSel}/>}
 {page==='equipo'&&<Team rows={rows}/>}
 {sel&&<Detail r={sel} store={store} onClose={()=>setSel(null)} onDone={load}/>}
 </>;
}

function Detail({r,store,onClose,onDone}:{r:Req;store:AgencyStore;onClose:()=>void;onDone:()=>void}){
 const [tab,setTab]=useState<'brief'|'equipo'|'historial'>(r.drafts.length?'equipo':'brief'),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[err,setErr]=useState(''),[copied,setCopied]=useState(false);
 useEffect(()=>{setTab(r.drafts.length?'equipo':'brief');setNote('');setErr('');},[r.id]);
 const t=TYPES.find(x=>x.id===r.type),round=Math.max(0,...r.drafts.map(d=>d.round));
 async function act(a:'formalizar'|'aprobar'|'cambios'|'rechazar'){if((a==='cambios'||a==='rechazar')&&!note.trim()){setErr(a==='rechazar'?'Escribe el motivo del rechazo: el solicitante lo verá.':'Escribe qué debe cambiar el equipo.');return;}
  setBusy(true);setErr('');try{await store.decide(r.id,a,note.trim());setNote('');onDone();}catch(e:any){setErr(String(e?.message||e));}finally{setBusy(false);}}
 const copy=()=>{navigator.clipboard?.writeText(briefText(r)).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),1800);}).catch(()=>{});};
 return <><button className="drawer-scrim" aria-label="Cerrar" onClick={onClose}/><aside className="drawer" role="dialog" aria-label={'Pedido '+code(r.seq)}>
  <div className="drawer-head"><div><small>{code(r.seq)} · {typeLabel(r.type)} · {r.brand}</small><h2>{r.title}</h2><div className="drawer-meta"><StatusPill s={r.status}/><Due r={r}/><span>{r.area} · {r.requester_name}</span></div></div><button className="icon-button" onClick={onClose} aria-label="Cerrar"><X size={20}/></button></div>
  <Stepper r={r}/>
  <div className="segmented drawer-tabs">{([['brief','Brief'],['equipo',`Borradores del equipo${r.drafts.length?` · R${round}`:''}`],['historial','Historial']] as const).map(([k,l])=><button key={k} className={tab===k?'active':''} onClick={()=>setTab(k)}>{l}</button>)}</div>
  <div className="drawer-body">
   {tab==='brief'&&<dl className="detail-fields">{[['Solicita',`${r.requester_name} · ${r.requester_email}`],['Pedido el',fmt(r.created_at)],['Lo necesita',r.due_date?D(r.due_date,{day:'numeric',month:'long',year:'numeric'}):'—'],['Entrega comprometida',D(deadline(r),{day:'numeric',month:'long'})+` (prioridad ${r.priority.toLowerCase()})`],...(t?.fields||[]).filter(f=>r.fields[f.k]).map(f=>[f.label,r.fields[f.k]]),['Detalle',r.detail],...(r.coordinator_notes?[['Tus indicaciones',r.coordinator_notes]]:[])].map(([a,b])=><div key={a}><dt>{a}</dt><dd className="pre">{b}</dd></div>)}</dl>}
   {tab==='equipo'&&(r.drafts.length?<div className="drafts">{AGENTS.map(a=>{const ds=r.drafts.filter(d=>d.agent===a.id);const d=ds[ds.length-1];return <div key={a.id} className="draft"><div className="draft-head"><i style={{background:a.color}}>{a.name[0]}</i><div><strong>{a.name} · {a.role}</strong><small>{d?`${d.title} · ronda ${d.round} · ${fmt(d.created_at)}`:'Trabajando…'}</small></div></div>{d&&<pre>{d.content}</pre>}</div>;})}</div>
    :<div className="empty"><Bot size={28}/><p>{r.status==='Recibida'?'Formaliza el pedido para que el equipo IA lo tome en su próxima corrida (7:00 a.m.).':'El equipo IA aún no entrega borradores.'}</p></div>)}
   {tab==='historial'&&<div className="timeline">{r.events.map((e,i)=><div key={i} className={'tl '+e.kind}><i/><div><strong>{e.kind==='comentario'?'Comentario de '+e.who:e.text}</strong>{e.kind==='comentario'&&<p>{e.text}</p>}<small>{fmt(e.at)}{e.kind!=='comentario'?' · '+e.who:''}</small></div></div>)}</div>}
  </div>
  {r.status!=='Entregada'&&r.status!=='Rechazada'&&<div className="drawer-actions">
   {err&&<div className="form-error">{err}</div>}
   <textarea rows={2} value={note} onChange={e=>setNote(e.target.value)} maxLength={800} placeholder={r.status==='Recibida'?'Indicaciones para el equipo (opcional): tono, enfoque, qué evitar…':r.status==='Por aprobar'?'Si pides cambios, di qué debe ajustar el equipo. Si rechazas, el motivo (lo verá el solicitante).':'Nota interna o motivo de rechazo'}/>
   <div className="drawer-buttons">
    {r.status==='Recibida'&&<button className="button primary" disabled={busy} onClick={()=>act('formalizar')}><Send size={15}/>Enviar al equipo IA</button>}
    {r.status==='Por aprobar'&&<><button className="button primary" disabled={busy} onClick={()=>act('aprobar')}><CheckCircle2 size={15}/>Aprobar y entregar</button><button className="button secondary" disabled={busy} onClick={()=>act('cambios')}><RotateCcw size={15}/>Pedir cambios</button></>}
    {r.status!=='Recibida'&&<button className="button secondary" onClick={copy}><Copy size={15}/>{copied?'Copiado':'Copiar brief'}</button>}
    <button className="button secondary danger-text" disabled={busy} onClick={()=>act('rechazar')}><Ban size={15}/>Rechazar</button>
   </div></div>}
 </aside></>;
}

function Calendar({rows,onOpen}:{rows:Req[];onOpen:(r:Req)=>void}){
 const items=rows.filter(r=>r.status!=='Rechazada').map(r=>({r,date:r.status==='Entregada'&&r.delivered_at?r.delivered_at.slice(0,10):deadline(r)})).sort((a,b)=>a.date.localeCompare(b.date));
 const weeks=new Map<string,typeof items>();items.forEach(x=>{const d=new Date(x.date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));const k=d.toISOString().slice(0,10);weeks.set(k,[...(weeks.get(k)||[]),x]);});
 return <div className="agenda">{[...weeks].map(([wk,xs])=><section key={wk} className="panel"><div className="panel-head"><div><h2>Semana del {D(wk,{day:'numeric',month:'long'})}</h2><p>{xs.length} {xs.length===1?'pieza':'piezas'}</p></div><CalendarDays size={18} className="muted"/></div>
  {xs.map(({r,date})=><button key={r.id} className="agenda-row" onClick={()=>onOpen(r)}><span className="agenda-date"><b>{D(date,{day:'numeric'})}</b>{D(date,{weekday:'short'})}</span><div><strong>{r.title}</strong><small>{code(r.seq)} · {r.area} · {r.fields.canales||r.fields.red||typeLabel(r.type)}</small></div><StatusPill s={r.status}/></button>)}</section>)}
  {!items.length&&<div className="empty">Sin entregas programadas.</div>}</div>;
}

function Delivered({rows,onOpen}:{rows:Req[];onOpen:(r:Req)=>void}){
 const done=rows.filter(r=>r.status==='Entregada');
 return <div className="deliver-grid">{done.map(r=>{const txt=r.drafts.filter(d=>d.agent==='lucia').slice(-1)[0]?.content||'';return <button key={r.id} className="panel deliver-card" onClick={()=>onOpen(r)}><div className="deliver-band"><small>{r.brand}</small><strong>{r.title}</strong></div><p>{txt.slice(0,190)}{txt.length>190?'…':''}</p><footer><span>{code(r.seq)} · {r.area}</span><span>{r.delivered_at?fmt(r.delivered_at):''}</span></footer></button>;})}{!done.length&&<div className="empty">Aún no hay entregables.</div>}</div>;
}

function Team({rows}:{rows:Req[]}){
 const active=rows.filter(r=>r.status==='Con el equipo IA'||r.status==='Cambios solicitados');
 return <><div className="team-grid">{AGENTS.map(a=>{const done=rows.reduce((n,r)=>n+r.drafts.filter(d=>d.agent===a.id).length,0),pending=active.filter(r=>!r.drafts.some(d=>d.agent===a.id&&d.round>=Math.max(1,...r.drafts.map(x=>x.round)))).length;
  return <section key={a.id} className="panel team-card"><span className="team-avatar" style={{background:a.color}}>{a.name[0]}</span><strong>{a.name}</strong><small>{a.role}</small><p>{a.does}</p><div className="team-stats"><span><b>{pending}</b>en cola</span><span><b>{num(done)}</b>borradores</span></div></section>;})}
  <section className="panel team-card approver"><span className="team-avatar">N</span><strong>NickT.</strong><small>Jefe de Marketing</small><p>Único aprobador. Nada se entrega sin su visto bueno.</p><div className="team-stats"><span><b>{rows.filter(r=>r.status==='Por aprobar').length}</b>por aprobar</span></div></section></div>
  <section className="panel routine-panel"><div className="panel-head"><div><h2>Cómo trabaja el equipo</h2><p>Tarea programada de Claude, sin costo adicional</p></div><Users size={18} className="muted"/></div>
   <ol className="rules"><li><b>7:00 a.m., cada día hábil:</b> el Coordinador toma los pedidos formalizados y los que tienen cambios pedidos.</li><li><b>Producción:</b> Lucía escribe los textos, Bruno arma el brief visual con la marca correcta, Vale propone la difusión y Sofía define cómo medir.</li><li><b>Entrega del equipo:</b> los borradores se guardan en el pedido y pasa a «Por aprobar». Te llega un aviso.</li><li><b>Tu decisión:</b> apruebas y el solicitante recibe la versión final, o pides cambios y vuelve al equipo en la siguiente corrida.</li><li><b>Respaldo manual:</b> «Copiar brief» te da el texto para pegarlo en el proyecto del Coordinador si necesitas algo antes de las 7:00 a.m.</li></ol></section></>;
}

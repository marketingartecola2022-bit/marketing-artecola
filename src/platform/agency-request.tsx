import {useEffect,useState} from 'react';
import {Send,CheckCircle2,ClipboardList,Megaphone,Image as ImageIcon,Share2,Clapperboard,Store,Presentation,Sparkles,MessageSquare,Info,ArrowRight,Paperclip} from 'lucide-react';
import {RequireArtecola,useAuth} from './App';
import {TYPES,DH_TEMPLATES,AREAS,BRANDS,PRIORITIES,AGENTS,STEP,code,typeLabel,deadline,type AgencyStore,type Req} from './agency';
import {newId,fmt} from './util';

const ICON:Record<string,any>={comunicado:Megaphone,pieza:ImageIcon,redes:Share2,video:Clapperboard,pop:Store,presentacion:Presentation};
const STEPS=['Recibida','Formalizada','Equipo IA','Por aprobar','Entregada'];
// Lo que ve quien pide: mismas etapas, en palabras de solicitante.
const FRIENDLY_STEPS=['Recibido','En revisión','En producción','En aprobación','Entregado'];
const FRIENDLY:Record<string,string>={'Recibida':'Recibido','Formalizada':'En revisión','Con el equipo IA':'En producción','Cambios solicitados':'En producción','Por aprobar':'En aprobación','Entregada':'Entregado','Rechazada':'No procede'};
const D=(s:string)=>new Intl.DateTimeFormat('es-PE',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(s.slice(0,10)+'T12:00:00Z'));
export function StatusPill({s,friendly}:{s:string;friendly?:boolean}){return <span className={'status '+(s==='Entregada'?'good':s==='Rechazada'?'danger':s==='Por aprobar'||s==='Cambios solicitados'?'warning':'info')}><i/>{friendly?FRIENDLY[s]||s:s}</span>;}
export function Stepper({r,friendly}:{r:Req;friendly?:boolean}){const n=STEP[r.status],L=friendly?FRIENDLY_STEPS:STEPS;return <ol className={'stepper'+(r.status==='Rechazada'?' rejected':'')}>{L.map((s,i)=><li key={s} className={i<n?'done':i===n?'now':''}><i/>{i===4&&r.status==='Rechazada'?(friendly?'No procede':'Rechazada'):s}</li>)}</ol>;}

function Inner({store}:{store:AgencyStore}){
 const {profile}=useAuth();
 const blank=()=>({id:newId(),area:'',type:'',brand:BRANDS[0],title:'',detail:'',fields:{} as Record<string,string>,due_date:'',priority:'Normal'});
 const [view,setView]=useState<'new'|'mine'>('new'),[f,setF]=useState(blank()),[mine,setMine]=useState<Req[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[receipt,setReceipt]=useState(''),[open,setOpen]=useState<string|null>(null),[msg,setMsg]=useState('');
 const load=()=>store.mine().then(setMine).catch(e=>setError(String(e?.message||e)));
 useEffect(()=>{load();},[]);
 const type=TYPES.find(t=>t.id===f.type);
 const set=(k:string,v:string)=>setF(x=>({...x,[k]:v})),setField=(k:string,v:string)=>setF(x=>({...x,fields:{...x.fields,[k]:v}}));
 const useTemplate=(t:typeof DH_TEMPLATES[number])=>setF(x=>({...x,type:t.type,area:t.area,title:t.t,fields:{...t.f}}));
 async function submit(e:React.FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError('');
  try{const n=await store.create(f);setReceipt(code(n));setF(blank());load();}catch(err:any){setError(String(err?.message||err));}finally{setBusy(false);}}
 async function send(r:Req){if(!msg.trim())return;try{await store.comment(r.id,msg.trim());setMsg('');load();}catch(e:any){setError(String(e?.message||e));}}
 const today=new Date().toISOString().slice(0,10);
 return <><div className="page-heading"><div><div className="eyebrow">AGENCIA INTERNA · MARKETING</div><h1>Pide una pieza</h1><p>Comunicados internos, piezas de DH, gráficas, redes y material de venta. El equipo de agentes de IA lo produce y Marketing lo aprueba.</p></div>
  <div className="heading-actions"><button className={'button '+(view==='mine'?'primary':'secondary')} onClick={()=>setView('mine')}><ClipboardList size={16}/>Mis pedidos{mine.filter(r=>r.status!=='Entregada'&&r.status!=='Rechazada').length>0&&<b className="pill-count">{mine.filter(r=>r.status!=='Entregada'&&r.status!=='Rechazada').length}</b>}</button><button className={'button '+(view==='new'?'primary':'secondary')} onClick={()=>{setView('new');setReceipt('');}}><Send size={16}/>Nuevo pedido</button></div></div>
 {error&&<div className="error-banner" role="alert">{error}</div>}
 {view==='mine'?<section className="panel"><div className="panel-head"><div><h2>Mis pedidos</h2><p>Sigue cada pieza y deja comentarios al equipo.</p></div></div>
  <div className="order-list">{mine.map(r=><div key={r.id} className={'order'+(open===r.id?' open':'')}>
   <button className="order-head" onClick={()=>setOpen(open===r.id?null:r.id)}><span className="order-icon">{(()=>{const I=ICON[r.type]||Sparkles;return <I size={18}/>;})()}</span><div><strong>{r.title}</strong><small>{code(r.seq)} · {typeLabel(r.type)} · pedido el {fmt(r.created_at)}</small></div><StatusPill s={r.status} friendly/></button>
   <Stepper r={r} friendly/>
   {open===r.id&&<div className="order-body">
    <div className="order-meta"><span>Entrega comprometida <b>{D(deadline(r))}</b></span><span>Prioridad <b>{r.priority}</b></span><span>Marca <b>{r.brand}</b></span></div>
    {r.status==='Entregada'&&r.drafts.filter(d=>d.agent==='lucia').slice(-1).map(d=><div key={d.created_at} className="final-box"><CheckCircle2 size={18}/><div><strong>Versión aprobada</strong><pre>{d.content}</pre></div></div>)}
    {r.status==='Rechazada'&&<div className="error-banner">Motivo: {r.events.filter(e=>e.kind==='estado').slice(-1)[0]?.text}</div>}
    <div className="timeline">{r.events.map((e,i)=><div key={i} className={'tl '+e.kind}><i/><div><strong>{e.kind==='comentario'?e.who:e.text}</strong>{e.kind==='comentario'&&<p>{e.text}</p>}<small>{fmt(e.at)}{e.kind!=='comentario'?' · '+e.who:''}</small></div></div>)}</div>
    {r.status!=='Entregada'&&r.status!=='Rechazada'&&<div className="comment-box"><MessageSquare size={16}/><input placeholder="Agrega un dato o comentario para el equipo…" value={msg} onChange={e=>setMsg(e.target.value)} maxLength={600}/><button className="button primary" onClick={()=>send(r)} disabled={!msg.trim()}>Enviar</button></div>}
   </div>}
  </div>)}{!mine.length&&<div className="empty"><ClipboardList size={28}/><p>Aún no has pedido piezas.</p></div>}</div></section>
 :receipt?<section className="panel request-success" role="status"><CheckCircle2 size={46}/><h2>Pedido recibido</h2><strong>{receipt}</strong><p>Marketing lo revisa y lo asigna al equipo. Verás cada avance en «Mis pedidos».</p><button className="button primary" onClick={()=>setReceipt('')}>Pedir otra pieza</button></section>
 :<div className="public-request-layout"><section className="panel"><div className="panel-head"><div><h2>Nuevo pedido</h2><p>Solicitante: <b>{profile?.full_name||profile?.email}</b></p></div></div>
  <form onSubmit={submit} className="agency-form"><fieldset disabled={busy} className="public-fields">
   <div className="field-label">1. ¿Qué necesitas?</div>
   <div className="type-grid">{TYPES.map(t=>{const I=ICON[t.id];return <button type="button" key={t.id} className={f.type===t.id?'active':''} onClick={()=>setF(x=>({...x,type:t.id,fields:{}}))}><I size={20}/><strong>{t.label}</strong><small>{t.hint}</small></button>;})}</div>
   {f.type==='comunicado'&&<div className="template-row"><span><Sparkles size={14}/>Plantillas DH:</span>{DH_TEMPLATES.map(t=><button type="button" key={t.t} className="chip" onClick={()=>useTemplate(t)}>{t.t}</button>)}</div>}
   {type&&<>
    <div className="field-label">2. Cuéntanos el pedido</div>
    <label>Pedido en una línea<input required maxLength={120} value={f.title} onChange={e=>set('title',e.target.value)} placeholder="Ej. Comunicado de bienvenida para el nuevo jefe de planta"/></label>
    <div className="form-grid"><label>Área que solicita<select required value={f.area} onChange={e=>set('area',e.target.value)}><option value="">Elige tu área…</option>{AREAS.map(a=><option key={a}>{a}</option>)}</select></label><label>Marca<select value={f.brand} onChange={e=>set('brand',e.target.value)}>{BRANDS.map(b=><option key={b}>{b}</option>)}</select></label></div>
    {type.fields.map(x=><label key={x.k}>{x.label}{x.type==='select'?<select required={x.required} value={f.fields[x.k]||''} onChange={e=>setField(x.k,e.target.value)}><option value="">Elige…</option>{x.options!.map(o=><option key={o}>{o}</option>)}</select>:x.type==='textarea'?<textarea rows={4} required={x.required} value={f.fields[x.k]||''} onChange={e=>setField(x.k,e.target.value)} placeholder={x.placeholder}/>:<input required={x.required} value={f.fields[x.k]||''} onChange={e=>setField(x.k,e.target.value)} placeholder={x.placeholder}/>}</label>)}
    <label>Detalle y objetivo<textarea required rows={3} maxLength={1500} value={f.detail} onChange={e=>set('detail',e.target.value)} placeholder="¿Qué quieres lograr? ¿Algo que evitar? Referencias que te gusten."/></label>
    <div className="field-label">3. ¿Para cuándo?</div>
    <div className="form-grid"><label>Fecha en que lo necesitas<input type="date" required min={today} value={f.due_date} onChange={e=>set('due_date',e.target.value)}/></label><div><span className="mini-label">Prioridad</span><div className="segmented prio-seg">{PRIORITIES.map(p=><button type="button" key={p} className={f.priority===p?'active':''} onClick={()=>set('priority',p)}>{p}</button>)}</div></div></div>
    <label className="attach"><Paperclip size={15}/>Adjuntar logos, fotos o referencias <span className="optional">(PNG, JPG o PDF · hasta 20 MB)</span><input type="file" multiple accept="image/*,application/pdf" disabled/></label>
    <div className="info-inline"><Info size={16}/><span>Plazos por prioridad: urgente 1 día hábil, alta 2, normal 5, baja 10. Si tu fecha es antes, Marketing te confirma si llega.</span></div>
    <div className="public-submit"><button type="submit" className="button primary" disabled={busy}>{busy?'Enviando…':'Enviar pedido'}<Send size={16}/></button></div>
   </>}
  </fieldset></form></section>
  <aside className="panel request-aside"><h2>Así se produce tu pieza</h2><ol><li><strong>Marketing revisa</strong><p>Confirma el pedido y lo envía formalmente al equipo.</p></li><li><strong>El equipo de IA produce</strong><p>Cinco agentes trabajan cada pedido:</p><div className="agent-mini">{AGENTS.map(a=><span key={a.id} title={a.does}><i style={{background:a.color}}>{a.name[0]}</i>{a.name}<small>{a.role}</small></span>)}</div></li><li><strong>NickT. aprueba</strong><p>Nada sale sin el visto bueno del Jefe de Marketing. Te avisamos al entregar.</p></li></ol><button className="text-button" onClick={()=>setView('mine')}>Ver mis pedidos <ArrowRight size={14}/></button></aside></div>}
 </>;
}
export default function AgencyRequest({store}:{store:AgencyStore}){return <RequireArtecola what="La agencia interna"><Inner store={store}/></RequireArtecola>;}

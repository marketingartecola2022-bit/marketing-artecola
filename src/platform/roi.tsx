import {useEffect,useMemo,useState} from 'react';
import {Calculator,Plus,Save,Trash2,Copy,Check,TrendingUp,Wallet,CalendarCheck,Target,Info,ArrowLeft,AlertTriangle,Percent,Building2} from 'lucide-react';
import {calc,emptyProject,approvalMessage,soles,pctFmt,monthLabel,type RoiProject,type Mode,type Result} from './roi-calc';

/** Dónde se guardan los proyectos. En la plataforma: Supabase (solo admin). En la vista previa: memoria. */
export type RoiStore={list:()=>Promise<RoiProject[]>;save:(p:RoiProject)=>Promise<RoiProject>;remove:(id:string)=>Promise<void>};
const STATUS=['Propuesta','Aprobado','En curso','Cerrado'] as const;
const HORIZONS=[3,6,9,12,18,24];
const thisMonth=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit'}).format(new Date()).slice(0,7);
const num=(v:string)=>v.trim()===''?null:Number(v.replace(/,/g,''));

function Curve({res,compact=false}:{res:Result;compact?:boolean}){
 const rows=res.rows,W=compact?220:1100,H=compact?64:320,pad=compact?{l:4,r:4,t:6,b:6}:{l:64,r:24,t:34,b:40},inner=compact?0:46;
 const vals=rows.flatMap(r=>[r.cum,r.fcf]),max=Math.max(0,...vals),min=Math.min(0,...vals),span=max-min||1;
 const x=(i:number)=>pad.l+inner+(rows.length<2?0:i*(W-pad.l-pad.r-2*inner)/(rows.length-1)),y=(v:number)=>pad.t+(max-v)*(H-pad.t-pad.b)/span;
 const line=rows.map((r,i)=>`${i?'L':'M'}${x(i).toFixed(1)},${y(r.cum).toFixed(1)}`).join(''),bw=Math.max(6,Math.min(34,(W-pad.l-pad.r)/rows.length*.45));
 const pb=res.payback,pbX=pb?x(pb.exact):0;
 if(compact)return <svg viewBox={`0 0 ${W} ${H}`} className="roi-spark" aria-hidden="true"><line x1={pad.l} x2={W-pad.r} y1={y(0)} y2={y(0)} stroke="#d9cfe0" strokeDasharray="3 3"/><path d={line} fill="none" stroke="#74119e" strokeWidth="2.5"/>{pb&&<circle cx={pbX} cy={y(0)} r="4" fill="#2f9e74"/>}</svg>;
 const ticks=[max,max/2,0,min/2,min].filter((v,i,a)=>a.indexOf(v)===i&&(v!==0||true));
 return <svg viewBox={`0 0 ${W} ${H}`} className="roi-chart" role="img" aria-label="Curva de recuperación: flujo de caja acumulado por mes">
  {ticks.map(t=><g key={t}><line x1={pad.l} x2={W-pad.r} y1={y(t)} y2={y(t)} stroke={t===0?'#9b8aa6':'#efe9f2'} strokeWidth={t===0?1.5:1}/><text x={pad.l-8} y={y(t)+4} textAnchor="end" fontSize="11" fill="#8a7f92">{Math.abs(t)>=1000?(t/1000).toFixed(Math.abs(t)>=10000?0:1)+'k':Math.round(t)}</text></g>)}
  {min<0&&<rect x={pad.l} y={y(0)} width={W-pad.l-pad.r} height={y(min)-y(0)} fill="#fbeeed" opacity=".45"/>}
  {rows.map((r,i)=><rect key={i} x={x(i)-bw/2} y={r.fcf>=0?y(r.fcf):y(0)} width={bw} height={Math.max(1,Math.abs(y(r.fcf)-y(0)))} rx="3" fill={r.fcf>=0?(r.isReal?'#2f9e74':'#9fd3bd'):'#e9a3a0'}/>)}
  <path d={line} fill="none" stroke="#74119e" strokeWidth="3" strokeLinejoin="round"/>
  {rows.map((r,i)=><circle key={i} cx={x(i)} cy={y(r.cum)} r="4.5" fill="#fff" stroke="#74119e" strokeWidth="2.5"/>)}
  {rows.map((r,i)=><text key={'l'+i} x={x(i)} y={H-14} textAnchor="middle" fontSize="11" fill="#756b80">{i===0?'Mes 0':r.label}</text>)}
  {pb&&<g><line x1={pbX} x2={pbX} y1={pad.t-6} y2={H-pad.b} stroke="#2f9e74" strokeWidth="2" strokeDasharray="5 4"/><rect x={Math.min(W-pad.r-150,Math.max(pad.l,pbX-75))} y={pad.t-20} width="150" height="22" rx="11" fill="#2f9e74"/><text x={Math.min(W-pad.r-75,Math.max(pad.l+75,pbX))} y={pad.t-5} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#fff">Recuperas: {pb.date}, día {pb.day}</text></g>}
 </svg>;
}

function ProjectCard({p,onOpen}:{p:RoiProject;onOpen:()=>void}){
 const r=calc(p,'real');
 return <button className="panel roi-card" onClick={onOpen}><div className="roi-card-top"><span className="business-tag"><Building2 size={11}/> {p.client}</span><span className={'status '+(p.status==='Aprobado'||p.status==='En curso'?'good':p.status==='Cerrado'?'':'warning')}><i/>{p.status}</span></div>
  <strong>{p.name||'Proyecto sin nombre'}</strong>
  <div className="roi-card-kpis"><div><small>Inversión</small><b>{soles(r.investment)}</b></div><div><small>ROI acumulado</small><b className={(r.finalRoi||0)>=0?'positive':'negative'}>{pctFmt(r.finalRoi)}</b></div></div>
  <Curve res={r} compact/>
  <span className={'roi-payback '+(r.payback?'ok':'no')}>{r.payback?<><CalendarCheck size={14}/>Recupera en el mes {r.payback.month} · {r.payback.date}</>:r.investment?<><AlertTriangle size={14}/>No recupera en {p.months.length} meses</>:<><Info size={14}/>Completa la inversión y las ventas</>}</span></button>;
}

function Editor({initial,onSave,onDelete,onBack,clients}:{initial:RoiProject;onSave:(p:RoiProject)=>Promise<void>;onDelete:()=>Promise<void>;onBack:()=>void;clients:string[]}){
 const [p,setP]=useState<RoiProject>(initial),[mode,setMode]=useState<Mode>('real'),[saving,setSaving]=useState(false),[msg,setMsg]=useState(''),[err,setErr]=useState(''),[copied,setCopied]=useState(false);
 const dirty=JSON.stringify(p)!==JSON.stringify(initial);
 useEffect(()=>{setP(initial);},[initial]);
 const res=useMemo(()=>calc(p,mode),[p,mode]);
 const scen=useMemo(()=>[['Pesimista','-20% ventas',0.8],['Base','como lo proyectaste',1],['Optimista','+20% ventas',1.2]].map(([t,s,f])=>({t,s,r:calc(p,'plan',f as number)})),[p]);
 const set=(k:keyof RoiProject,v:any)=>setP(x=>({...x,[k]:v}));
 const setMonth=(i:number,k:string,v:number|null)=>setP(x=>({...x,months:x.months.map((m,j)=>j===i?{...m,[k]:v}:m)}));
 const setInv=(i:number,k:string,v:any)=>setP(x=>({...x,investments:x.investments.map((m,j)=>j===i?{...m,[k]:v}:m)}));
 const setHorizon=(h:number)=>setP(x=>({...x,months:Array.from({length:h},(_,i)=>x.months[i]||{sales_plan:null,sales_real:null,mcl_override:null,opex:null})}));
 async function save(){setSaving(true);setErr('');try{if(!p.client.trim()||!p.name.trim())throw Error('Completa cliente y nombre del proyecto.');await onSave(p);setMsg('Proyecto guardado.');setTimeout(()=>setMsg(''),3000);}catch(e:any){setErr(e.message||'No se pudo guardar.');}finally{setSaving(false);}}
 const message=approvalMessage(p,calc(p,'plan'));
 async function copy(){try{await navigator.clipboard.writeText(message);setCopied(true);setTimeout(()=>setCopied(false),2000);}catch{setErr('No se pudo copiar; selecciona el texto y cópialo.');}}
 const R=res.rows,last=R[R.length-1],withIgv=res.investment*1.18;
 const cell=(v:number|null,on:(v:number|null)=>void,ph='0',label='')=><input className="roi-cell" inputMode="decimal" aria-label={label} placeholder={ph} value={v??''} onChange={e=>{const x=num(e.target.value);if(x===null||Number.isFinite(x))on(x);}}/>;
 return <>
 <div className="page-heading"><div><button className="text-button roi-back" onClick={onBack}><ArrowLeft size={15}/>Todos los proyectos</button><div className="eyebrow">{p.client.toUpperCase()||'NUEVO PROYECTO'} · ROI</div><h1>{p.name||'Nuevo proyecto'}</h1><p>Montos en soles sin IGV. El IGV es crédito fiscal: no entra al cálculo del ROI.</p></div>
  <div className="heading-actions"><button className="button secondary" onClick={()=>{if(window.confirm('¿Eliminar este proyecto? No se puede deshacer.'))onDelete();}}><Trash2 size={16}/>Eliminar</button><button className="button primary" disabled={saving||!dirty} onClick={save}><Save size={16}/>{saving?'Guardando…':dirty?'Guardar cambios':'Guardado'}</button></div></div>
 {err&&<div className="error-banner" role="alert">{err}</div>}{msg&&<div className="request-notice" role="status">{msg}</div>}
 <div className="kpi-grid roi-kpis">
  <div className="kpi teal"><div className="kpi-top"><span>Inversión (CAPEX)</span><span className="kpi-icon"><Wallet size={19}/></span></div><strong>{soles(res.investment)}</strong><small>{soles(withIgv)} con IGV (referencia)</small></div>
  <div className="kpi blue"><div className="kpi-top"><span>Flujo acumulado al cierre</span><span className="kpi-icon"><TrendingUp size={19}/></span></div><strong className={res.finalCum>=0?'positive':'negative'}>{soles(res.finalCum)}</strong><small>MCL total {soles(res.totalMcl)} en {p.months.length} meses</small></div>
  <div className="kpi purple"><div className="kpi-top"><span>ROI acumulado</span><span className="kpi-icon"><Percent size={19}/></span></div><strong>{pctFmt(res.finalRoi)}</strong><small>VAN {soles(res.npv)} al {p.annual_rate}% anual</small></div>
  <div className={'kpi '+(res.payback?'green-kpi':'orange')}><div className="kpi-top"><span>Recuperas tu inversión</span><span className="kpi-icon"><CalendarCheck size={19}/></span></div><strong>{res.payback?`Mes ${res.payback.month}`:'No aún'}</strong><small>{res.payback?`${res.payback.date} · aprox. día ${res.payback.day} (${res.payback.exact.toFixed(1)} meses)`:res.salesToGo?`Faltan ${soles(res.salesToGo)} en ventas`:'Completa los datos'}</small></div>
 </div>
 <section className="panel roi-chart-panel"><div className="panel-head"><div><h2>Curva de recuperación</h2><p>Barras: flujo de caja libre del mes · Línea: flujo acumulado. Donde la línea cruza el cero, recuperas la inversión.</p></div>
  <div className="segmented"><button className={mode==='plan'?'active':''} onClick={()=>setMode('plan')}>Proyección</button><button className={mode==='real'?'active':''} onClick={()=>setMode('real')}>Real + proyección</button></div></div>
  <Curve res={res}/>{mode==='real'&&<p className="roi-legend"><i className="lg real"/>Mes con venta real <i className="lg plan"/>Mes proyectado · {res.realMonths} de {p.months.length} meses con dato real</p>}</section>

 <section className="panel"><div className="panel-head"><div><h2>Línea de flujo (S/)</h2><p>Escribe las ventas incrementales proyectadas y, al cerrar cada mes, la venta real. El resto se calcula solo.</p></div></div>
  <div className="roi-table-wrap"><table className="roi-table"><thead><tr><th>Concepto</th>{R.map(r=><th key={r.month}>{r.month===0?'Mes 0':`Mes ${r.month}`}<small>{r.month===0?'Inversión':r.label}</small></th>)}<th className="tot">Total</th></tr></thead><tbody>
   <tr className="input-row"><td>Ventas incrementales · proyección</td><td className="na">—</td>{p.months.map((m,i)=><td key={i}>{cell(m.sales_plan,v=>setMonth(i,'sales_plan',v),'0',`Venta proyectada mes ${i+1}`)}</td>)}<td className="tot">{soles(p.months.reduce((a,m)=>a+(m.sales_plan||0),0))}</td></tr>
   <tr className="input-row real"><td>Ventas incrementales · real</td><td className="na">—</td>{p.months.map((m,i)=><td key={i}>{cell(m.sales_real,v=>setMonth(i,'sales_real',v),'—',`Venta real mes ${i+1}`)}</td>)}<td className="tot">{soles(p.months.reduce((a,m)=>a+(m.sales_real||0),0))}</td></tr>
   <tr className="input-row"><td>(−) Gastos recurrentes <small>promotoras, fee, logística</small></td><td className="na">—</td>{p.months.map((m,i)=><td key={i}>{cell(m.opex,v=>setMonth(i,'opex',v),'0',`Gasto recurrente mes ${i+1}`)}</td>)}<td className="tot">{soles(R.reduce((a,r)=>a+r.opex,0))}</td></tr>
   <tr><td>(+) Ventas consideradas</td>{R.map(r=><td key={r.month} className={r.isReal?'is-real':''}>{r.month?soles(r.sales):soles(0)}</td>)}<td className="tot">{soles(res.totalSales)}</td></tr>
   <tr><td>(=) MCL monetario <small>{p.mcl_pct}% de las ventas</small></td>{R.map(r=><td key={r.month}>{soles(r.mcl)}</td>)}<td className="tot">{soles(res.totalMcl)}</td></tr>
   <tr><td>(−) CAPEX / inversión</td>{R.map(r=><td key={r.month} className={r.capex?'negative':''}>{r.capex?soles(-r.capex):'—'}</td>)}<td className="tot negative">{soles(-res.investment)}</td></tr>
   <tr className="strong"><td>(=) Flujo de caja libre</td>{R.map(r=><td key={r.month} className={r.fcf<0?'negative':'positive'}>{soles(r.fcf)}</td>)}<td className="tot">{soles(last.cum)}</td></tr>
   <tr className="strong cum"><td>Flujo de caja acumulado</td>{R.map(r=><td key={r.month}><span className={'cum-pill '+(r.cum<0?'neg':'pos')}>{soles(r.cum)}</span></td>)}<td className="tot"><span className={'cum-pill '+(last.cum<0?'neg':'pos')}>{soles(last.cum)}</span></td></tr>
   <tr className="strong"><td>ROI acumulado</td>{R.map(r=><td key={r.month} className={(r.roi||0)<0?'negative':'positive'}>{pctFmt(r.roi)}</td>)}<td className="tot">{pctFmt(res.finalRoi)}</td></tr>
  </tbody></table></div>
  <div className="alert-note"><Info size={15}/><span>Flujo de caja libre = MCL − gastos recurrentes − CAPEX. ROI acumulado = flujo acumulado ÷ inversión. El total del flujo acumulado es siempre el del último mes.</span></div></section>

 <div className="roi-two">
  <section className="panel"><div className="panel-head"><div><h2>Datos del proyecto</h2><p>Lo básico para calcular</p></div></div><div className="public-fields roi-form">
   <div className="form-grid"><label>Cliente<input list="roi-clients" value={p.client} maxLength={80} onChange={e=>set('client',e.target.value)} placeholder="Ej. Sodimac"/><datalist id="roi-clients">{clients.map(c=><option key={c} value={c}/>)}</datalist></label><label>Estado<select value={p.status} onChange={e=>set('status',e.target.value)}>{STATUS.map(s=><option key={s}>{s}</option>)}</select></label></div>
   <label>Nombre del proyecto<input value={p.name} maxLength={120} onChange={e=>set('name',e.target.value)} placeholder="Ej. Mueble de cabeceras + acción web"/></label>
   <div className="form-grid"><label>Mes 0 (inversión)<input type="month" value={p.start_month} onChange={e=>set('start_month',e.target.value)}/></label><label>Horizonte<select value={p.months.length} onChange={e=>setHorizon(Number(e.target.value))}>{HORIZONS.map(h=><option key={h} value={h}>{h} meses</option>)}</select></label></div>
   <div className="form-grid"><label>MCL (% sobre ventas)<input inputMode="decimal" value={p.mcl_pct} onChange={e=>{const v=num(e.target.value);if(v!==null&&v>=0&&v<=100)set('mcl_pct',v);}}/></label><label>Costo de oportunidad anual (%)<input inputMode="decimal" value={p.annual_rate} onChange={e=>{const v=num(e.target.value);if(v!==null&&v>=0&&v<=100)set('annual_rate',v);}}/></label></div>
   <label>Notas<textarea rows={2} maxLength={1000} value={p.notes} onChange={e=>set('notes',e.target.value)} placeholder="Supuestos: tiendas, duración, SKUs…"/></label>
  </div></section>
  <section className="panel"><div className="panel-head"><div><h2>Inversión (CAPEX)</h2><p>Montos sin IGV · el mes indica cuándo sale el dinero</p></div></div>
   <div className="roi-inv">{p.investments.map((inv,i)=><div key={i} className="roi-inv-row"><input placeholder="Concepto" value={inv.concept} maxLength={120} onChange={e=>setInv(i,'concept',e.target.value)} aria-label="Concepto"/><input inputMode="decimal" placeholder="S/ 0" value={inv.amount||''} onChange={e=>{const v=num(e.target.value);setInv(i,'amount',v??0);}} aria-label="Monto sin IGV"/><select value={inv.month} onChange={e=>setInv(i,'month',Number(e.target.value))} aria-label="Mes">{Array.from({length:p.months.length+1},(_,m)=><option key={m} value={m}>Mes {m}</option>)}</select><button className="icon-button" aria-label="Quitar" onClick={()=>setP(x=>({...x,investments:x.investments.filter((_,j)=>j!==i)}))}><Trash2 size={15}/></button></div>)}
    <button className="button secondary" onClick={()=>setP(x=>({...x,investments:[...x.investments,{concept:'',amount:0,month:0}]}))}><Plus size={15}/>Agregar concepto</button>
    <div className="roi-inv-total"><span>Total sin IGV</span><b>{soles(res.investment,2)}</b><span>Con IGV (18%)</span><b>{soles(withIgv,2)}</b></div></div></section>
 </div>

 <div className="roi-two">
  <section className="panel"><div className="panel-head"><div><h2>¿Y si las ventas cambian?</h2><p>Escenarios sobre la proyección</p></div><Target size={20}/></div><div className="roi-scen">{scen.map(s=><div key={s.t} className={'roi-scen-card'+(s.t==='Base'?' base':'')}><small>{s.t} · {s.s}</small><strong>{s.r.payback?`Mes ${s.r.payback.month}`:'No recupera'}</strong><span>ROI {pctFmt(s.r.finalRoi)} · {soles(s.r.finalCum)}</span></div>)}</div>
   <div className="alert-note"><Calculator size={15}/><span>Punto de equilibrio: necesitas <b>{res.breakEvenSales!=null?soles(res.breakEvenSales):'—'}</b> en ventas incrementales para recuperar la inversión{res.rows.some(r=>r.opex)?' y los gastos':''} con un MCL de {p.mcl_pct}%.</span></div></section>
  <section className="panel"><div className="panel-head"><div><h2>Mensaje para aprobación</h2><p>Listo para pegar en el correo o chat a Gerencia</p></div><button className="button secondary" onClick={copy}>{copied?<Check size={16}/>:<Copy size={16}/>}{copied?'Copiado':'Copiar'}</button></div><textarea className="roi-message" readOnly value={message} rows={11}/></section>
 </div></>;
}

export default function RoiProjects({store}:{store:RoiStore}){
 const [list,setList]=useState<RoiProject[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[open,setOpen]=useState<RoiProject|null>(null),[client,setClient]=useState('');
 async function load(){try{setList(await store.list());setError('');}catch(e:any){setError(e.message||'No se pudieron cargar los proyectos.');}finally{setLoading(false);}}
 useEffect(()=>{load();},[]);
 const clients=Array.from(new Set(list.map(p=>p.client).filter(Boolean))).sort();
 if(open)return <Editor initial={open} clients={clients} onBack={()=>{setOpen(null);load();}} onSave={async p=>{const saved=await store.save(p);setOpen(saved);}} onDelete={async()=>{await store.remove(open.id);setOpen(null);load();}}/>;
 const shown=list.filter(p=>!client||p.client===client);
 const totals=shown.map(p=>calc(p,'real'));const inv=totals.reduce((a,r)=>a+r.investment,0),cum=totals.reduce((a,r)=>a+r.finalCum,0);
 return <><div className="page-heading"><div><div className="eyebrow">FINANZAS DE MARKETING</div><h1>Revisa tu ROI aquí</h1><p>Cuánto inviertes, cuánto vuelve en margen y en qué mes recuperas, proyecto por proyecto.</p></div><div className="heading-actions"><button className="button primary" onClick={()=>setOpen(emptyProject(client,'',thisMonth()))}><Plus size={16}/>Nuevo proyecto</button></div></div>
 {error&&<div className="error-banner" role="alert">{error}</div>}
 <div className="chip-row">{['',...clients].map(c=><button key={c||'all'} className={'chip'+(client===c?' active':'')} onClick={()=>setClient(c)}>{c||'Todos los clientes'}</button>)}</div>
 {loading?<div className="loading-grid">{[1,2,3].map(n=><div className="skeleton" key={n}/>)}</div>:<>
 <div className="kpi-grid roi-kpis"><div className="kpi teal"><div className="kpi-top"><span>Proyectos</span><span className="kpi-icon"><Calculator size={19}/></span></div><strong>{shown.length}</strong><small>{shown.filter(p=>p.status==='En curso').length} en curso · {shown.filter(p=>p.status==='Propuesta').length} propuestas</small></div><div className="kpi blue"><div className="kpi-top"><span>Inversión total</span><span className="kpi-icon"><Wallet size={19}/></span></div><strong>{soles(inv)}</strong><small>Sin IGV</small></div><div className="kpi purple"><div className="kpi-top"><span>Flujo acumulado</span><span className="kpi-icon"><TrendingUp size={19}/></span></div><strong className={cum>=0?'positive':'negative'}>{soles(cum)}</strong><small>ROI conjunto {pctFmt(inv?cum/inv:null)}</small></div><div className="kpi orange"><div className="kpi-top"><span>Recuperan en su horizonte</span><span className="kpi-icon"><CalendarCheck size={19}/></span></div><strong>{totals.filter(r=>r.payback).length} de {shown.length}</strong><small>Con ventas reales donde ya existen</small></div></div>
 <div className="roi-grid">{shown.map(p=><ProjectCard key={p.id} p={p} onOpen={()=>setOpen(p)}/>)}<button className="panel roi-card roi-new" onClick={()=>setOpen(emptyProject(client,'',thisMonth()))}><Plus size={28}/><strong>Nuevo proyecto</strong><small>Mueble, exhibición, activación, campaña digital…</small></button></div></>}</>;
}

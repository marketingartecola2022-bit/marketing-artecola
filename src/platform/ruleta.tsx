import {useEffect,useRef,useState} from 'react';
import {Gift,Send,Info,RefreshCw,PartyPopper,ShieldCheck} from 'lucide-react';
import {supabase,errText} from './supabase';
import {newId} from './util';

type Slice={name:string;color:string;is_prize?:boolean};
type Campaign={id:string;name:string;place:string;slices:Slice[]};
const INTERESTS=['Adhesivos para PVC','Siliconas y selladores','Pegamentos de contacto','Laminados y melamina','Otro'];
const store={get:(k:string)=>{try{return localStorage.getItem(k)||'';}catch{return '';}},set:(k:string,v:string)=>{try{localStorage.setItem(k,v);}catch{}}};

function Wheel({slices,rotation}:{slices:Slice[];rotation:number}){
 const n=Math.max(slices.length,1),a=360/n,r=150,c=160;
 const pt=(deg:number)=>{const t=(deg-90)*Math.PI/180;return [c+r*Math.cos(t),c+r*Math.sin(t)];};
 return <div className="wheel-wrap"><div className="wheel-pointer"/><svg viewBox="0 0 320 320" className="wheel" style={{transform:`rotate(${rotation}deg)`}} role="img" aria-label="Ruleta de premios">
  {slices.map((s,i)=>{const [x1,y1]=pt(i*a),[x2,y2]=pt((i+1)*a),[tx,ty]=[c+r*.62*Math.cos(((i+.5)*a-90)*Math.PI/180),c+r*.62*Math.sin(((i+.5)*a-90)*Math.PI/180)];
   return <g key={i}><path d={n===1?`M${c-r},${c}a${r},${r} 0 1,0 ${2*r},0a${r},${r} 0 1,0 ${-2*r},0`:`M${c},${c}L${x1},${y1}A${r},${r} 0 ${a>180?1:0},1 ${x2},${y2}Z`} fill={s.color} stroke="#fff" strokeWidth="3"/>
    <text x={tx} y={ty} fill="#fff" fontSize={n>8?10:12} fontWeight="700" textAnchor="middle" dominantBaseline="middle" transform={`rotate(${(i+.5)*a} ${tx} ${ty})`}>{s.name.length>16?s.name.slice(0,15)+'…':s.name}</text></g>;})}
  <circle cx={c} cy={c} r="26" fill="#fff" stroke="#74119e" strokeWidth="4"/><circle cx={c} cy={c} r="9" fill="#74119e"/></svg></div>;
}

export default function Ruleta(){
 const [campaigns,setCampaigns]=useState<Campaign[]>([]),[campaignId,setCampaignId]=useState(store.get('ma-campaign')),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [form,setForm]=useState({first:'',last:'',phone:'',email:'',district:'',interest:'',promoter:store.get('ma-promoter'),consent:false,website:''});
 const [rotation,setRotation]=useState(0),[result,setResult]=useState<{code:string;prize:string;is_prize:boolean}|null>(null),[spinning,setSpinning]=useState(false);
 const pending=useRef('');
 useEffect(()=>{supabase.rpc('public_campaigns').then(({data,error})=>{if(error)setError(errText(error));else{const list=(data||[]) as Campaign[];setCampaigns(list);if(!list.some(c=>c.id===campaignId)&&list[0])setCampaignId(list[0].id);}setLoading(false);});},[]);
 const campaign=campaigns.find(c=>c.id===campaignId);
 const base:Slice[]=campaign?.slices.length?campaign.slices:[{name:'Premio',color:'#74119e',is_prize:true}];
 const slices:Slice[]=base.some(s=>s.is_prize===false)?base:[...base,{name:'Gracias por participar',color:'#96909d',is_prize:false}];
 const field=(k:string,v:any)=>setForm(f=>({...f,[k]:v}));
 async function submit(e:React.FormEvent){
  e.preventDefault();if(busy||!campaign)return;setError('');setBusy(true);
  if(!pending.current)pending.current=newId();
  store.set('ma-campaign',campaign.id);store.set('ma-promoter',form.promoter);
  try{
   const {data,error}=await supabase.rpc('register_lead_and_spin',{p_id:pending.current,p_campaign:campaign.id,p_first:form.first,p_last:form.last,p_phone:form.phone,p_email:form.email,p_district:form.district,p_interest:form.interest,p_promoter:form.promoter,p_consent:form.consent,p_website:form.website});
   if(error)throw error;
   const res=data as {code:string;prize:string;is_prize:boolean};
   let idx=slices.findIndex(s=>s.name===res.prize);if(idx<0)idx=Math.max(0,slices.findIndex(s=>s.is_prize===false));const a=360/slices.length;
   const target=360-(idx+.5)*a+(Math.random()-.5)*a*.6;
   setSpinning(true);setRotation(r=>r-(r%360)+360*6+target);
   setTimeout(()=>{setSpinning(false);setResult(res);},4800);
   pending.current='';
  }catch(err:any){setError(errText(err));}finally{setBusy(false);}
 }
 function next(){setResult(null);setForm(f=>({...f,first:'',last:'',phone:'',email:'',district:'',interest:'',consent:false,website:''}));window.scrollTo({top:0,behavior:'smooth'});}
 if(loading)return <div className="panel public-loading">Cargando campañas…</div>;
 return <><div className="page-heading"><div><div className="eyebrow">ACTIVACIONES</div><h1>Registro de leads y ruleta</h1><p>Registra al cliente y gira la ruleta. Un giro por celular en cada campaña.</p></div>
  {campaigns.length>1&&<label className="campaign-pick">Campaña<select value={campaignId} onChange={e=>{setCampaignId(e.target.value);store.set('ma-campaign',e.target.value);}}>{campaigns.map(c=><option key={c.id} value={c.id}>{c.name}{c.place?' · '+c.place:''}</option>)}</select></label>}</div>
 {error&&<div className="error-banner" role="alert">{error}</div>}
 {!campaigns.length?<section className="panel gate"><Gift size={40}/><h2>No hay campañas activas</h2><p>Marketing activará la ruleta para la próxima activación.</p></section>:
 <div className="ruleta-layout"><section className="panel ruleta-wheel-panel"><div className="panel-head"><div><h2>{campaign?.name}</h2><p>{campaign?.place||'Gira y gana'}</p></div><Gift size={22}/></div>
  <Wheel slices={slices} rotation={rotation}/>
  {result&&!spinning?<div className={'spin-result '+(result.is_prize?'win':'')} role="status"><PartyPopper size={30}/><strong>{result.is_prize?'¡Ganaste!':'¡Gracias por participar!'}</strong><span>{result.prize}</span><small>Registro {result.code}</small><button className="button primary" onClick={next}><RefreshCw size={16}/>Nuevo participante</button></div>:<p className="spin-hint">{spinning?'Girando…':'Completa el registro para girar.'}</p>}
 </section>
 <section className="panel"><div className="panel-head"><div><h2>Datos del cliente</h2><p>Todos los campos con * son obligatorios.</p></div></div>
  <form onSubmit={submit}><fieldset disabled={busy||spinning||!!result} className="public-fields">
   <div className="form-grid"><label>Nombre *<input required maxLength={80} autoComplete="off" value={form.first} onChange={e=>field('first',e.target.value)}/></label><label>Apellido *<input required maxLength={80} autoComplete="off" value={form.last} onChange={e=>field('last',e.target.value)}/></label></div>
   <div className="form-grid"><label>Celular *<input required inputMode="numeric" pattern="9[0-9]{8}" maxLength={9} placeholder="9XXXXXXXX" value={form.phone} onChange={e=>field('phone',e.target.value.replace(/\D/g,''))}/></label><label>Correo (opcional)<input type="email" maxLength={254} value={form.email} onChange={e=>field('email',e.target.value)}/></label></div>
   <div className="form-grid"><label>Distrito / ciudad<input maxLength={120} value={form.district} onChange={e=>field('district',e.target.value)}/></label><label>¿Qué le interesa?<select value={form.interest} onChange={e=>field('interest',e.target.value)}><option value="">Selecciona</option>{INTERESTS.map(i=><option key={i}>{i}</option>)}</select></label></div>
   <label>Registrado por (promotora / vendedor)<input maxLength={120} value={form.promoter} onChange={e=>field('promoter',e.target.value)} placeholder="Se recuerda en este equipo"/></label>
   <div className="request-trap" aria-hidden="true"><label>Sitio web<input tabIndex={-1} autoComplete="off" value={form.website} onChange={e=>field('website',e.target.value)}/></label></div>
   <label className="consent"><input type="checkbox" required checked={form.consent} onChange={e=>field('consent',e.target.checked)}/><span>El cliente acepta que Artecola Perú use sus datos para gestionar la promoción y enviarle información comercial, conforme a la Ley N.º 29733 de Protección de Datos Personales. Puede pedir su retiro en cualquier momento.</span></label>
   <div className="info-inline"><ShieldCheck size={16}/><span>El premio lo define el sistema al registrar; la ruleta solo lo muestra.</span></div>
   <div className="public-submit"><button className="button primary" disabled={busy||spinning||!!result}>{busy?'Registrando…':'Registrar y girar'}<Send size={16}/></button></div>
  </fieldset></form>
 </section></div>}
 <div className="info-inline ruleta-note"><Info size={16}/><span>Los premios dependen del stock disponible de la campaña.</span></div></>;
}

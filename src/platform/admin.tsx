import {useEffect,useMemo,useState} from 'react';
import {LayoutDashboard,Users,Gift,Package,History,ClipboardList,Map,Settings2,FolderOpen,ScanLine,Receipt,Calculator,ChevronRight,Menu,X,Globe,Search,Download,Plus,Save,AlertTriangle,UserRound,ShieldCheck,ArrowRight,Info,Megaphone,Building2,Palette} from 'lucide-react';
import PeruTheme from '../app/peru-theme';
import InventoryApp from '../app/inventory-app';
import {useAuth,go} from './App';
import AuthPage from './auth';
import {supabase,errText} from './supabase';
import {MaterialAdmin} from './material';
import RoiProjects from './roi';
import {supabaseRoiStore} from './roi-store';
import {num,fmt,dateKey,csv} from './util';
import VouchersReport,{weekStats} from './vouchers-report';
import KeyAccounts,{accountStats} from './key-accounts';
import {reportsStore} from './reports-store';
import AgencyAdmin,{AGENCY_SUB} from './agency-admin';
import {agencyStore,OPEN} from './agency';

const MERCH_SUB=[['dashboard','Vista de inventario',LayoutDashboard],['inventory','Artículos',Package],['movements','Movimientos',History],['requests','Solicitudes',ClipboardList],['room','Sala interactiva',Map],['settings','Configuración',Settings2]] as const;
const NAV=[
 {group:'GENERAL',items:[['inicio','Resumen 360',LayoutDashboard]]},
 {group:'ACTIVACIONES',items:[['vouchers','Vouchers Sodimac',Receipt],['leads','Leads',Users],['ruleta','Ruleta y campañas',Gift]]},
 {group:'CLIENTES CLAVE B2C',items:[['clientes','Madera y construcción',Building2]]},
 {group:'AGENCIA Y COMUNICACIÓN',items:[['agencia','Pedidos de piezas',Palette]]},
 {group:'TRADE MARKETING',items:[['sos','Share of shelf',ScanLine],['material','Material de apoyo',FolderOpen]]},
 {group:'MERCH',items:[['merch','Inventario de merch',Package]]},
 {group:'FINANZAS',items:[['roi','ROI de proyectos',Calculator]]},
 {group:'ACCESOS',items:[['usuarios','Usuarios Artecola',UserRound]]}] as const;
const LABELS:Record<string,string>=Object.fromEntries(NAV.flatMap(g=>g.items.map(i=>[i[0],i[1]])));

export default function AdminApp({section,sub}:{section:string;sub?:string}){
 const {session,isAdmin,ready}=useAuth();const [mobile,setMobile]=useState(false);
 useEffect(()=>{setMobile(false);},[section,sub]);
 if(!ready)return <div className="panel public-loading">Cargando…</div>;
 if(!session)return <div className="admin-gate"><AuthPage/></div>;
 if(!isAdmin)return <div className="admin-gate"><section className="panel gate"><ShieldCheck size={40}/><h2>Sin acceso de administración</h2><p>{session.user.email} no es administrador de la plataforma.</p><button className="button primary" onClick={()=>go('/')}>Ir al portal</button></section></div>;
 const merchPage=sub||'dashboard';
 return <div className="app-shell admin-shell">{mobile&&<button className="mobile-scrim" aria-label="Cerrar menú" onClick={()=>setMobile(false)}/>}
 <aside id="admin-navigation" className={'sidebar admin-nav '+(mobile?'is-open':'')}><button className="sidebar-close icon-button" aria-label="Cerrar menú" onClick={()=>setMobile(false)}><X size={23}/></button>
  <div className="brand"><img src="artecola-logo.png" alt="Artecola" width="709" height="208"/><small>MARKETING 360 · PERÚ</small></div>
  <div className="nav-scroll">{NAV.map(g=><div key={g.group}><div className="nav-label">{g.group}</div><nav>{g.items.map(([k,t,Icon])=><div key={k}><button className={section===k?'active':''} onClick={()=>go('/admin/'+k)}><Icon size={18}/><span>{t}</span></button>
   {k==='merch'&&section==='merch'&&<div className="subnav">{MERCH_SUB.map(([s,st])=><button key={s} className={merchPage===s?'active':''} onClick={()=>go('/admin/merch/'+s)}>{st}</button>)}</div>}{k==='agencia'&&section==='agencia'&&<div className="subnav">{AGENCY_SUB.map(([s,st])=><button key={s} className={(sub||'tablero')===s?'active':''} onClick={()=>go('/admin/agencia/'+s)}>{st}</button>)}</div>}</div>)}</nav></div>)}</div>
  <div className="sidebar-bottom"><a className="admin-access" href="#/"><Globe size={16}/>Ver portal público</a><div className="account"><span className="avatar">NT</span><div>Administrador<small>{session.user.email}</small></div></div><button className="admin-logout" onClick={()=>supabase.auth.signOut().then(()=>go('/'))}>Cerrar sesión</button></div></aside>
 <div className="main-wrap"><header className="topbar"><button className="mobile-menu icon-button" onClick={()=>setMobile(!mobile)} aria-label="Abrir menú" aria-expanded={mobile} aria-controls="admin-navigation"><Menu size={21}/></button><div className="breadcrumb">Marketing 360 <ChevronRight size={14}/><span>{LABELS[section]||'Inicio'}{section==='merch'?' · '+(MERCH_SUB.find(m=>m[0]===merchPage)?.[1]||''):section==='agencia'?' · '+(AGENCY_SUB.find(m=>m[0]===(sub||'tablero'))?.[1]||''):''}</span></div><div className="top-right"><PeruTheme/><span className="today">{new Intl.DateTimeFormat('es-PE',{day:'numeric',month:'long',year:'numeric',timeZone:'America/Lima'}).format(new Date())}</span></div></header>
 <main>{section==='merch'?<InventoryApp embedded page={merchPage} onNavigate={p=>go('/admin/merch/'+p)}/>:section==='leads'?<Leads/>:section==='ruleta'?<RuletaAdmin/>:section==='roi'?<RoiProjects store={supabaseRoiStore}/>:section==='material'?<MaterialAdmin/>:section==='usuarios'?<UsersAdmin/>:section==='vouchers'?<VouchersReport store={reportsStore}/>:section==='clientes'?<KeyAccounts store={reportsStore}/>:section==='agencia'?<AgencyAdmin store={agencyStore} page={sub||'tablero'}/>:section==='sos'?<Soon/>:<Home/>}
 {section!=='merch'&&<footer className="footer"><span>Artecola Perú <i/> Marketing 360</span><span><span className="live-dot"/>Datos en tiempo real</span></footer>}</main></div>
 <nav className="mobile-bottom-nav" aria-label="Navegación principal">{[['inicio','Inicio',LayoutDashboard],['vouchers','Vouchers',Receipt],['clientes','Clientes',Building2],['agencia','Piezas',Palette]].map(([k,l,Icon]:any)=><button key={k} aria-current={section===k?'page':undefined} onClick={()=>go('/admin/'+k)}><Icon size={21}/><span>{l}</span></button>)}<button aria-label="Más opciones" aria-expanded={mobile} onClick={()=>setMobile(!mobile)}><Menu size={21}/><span>Más</span></button></nav></div>;
}

function Heading({eyebrow,title,text,children}:{eyebrow:string;title:string;text:string;children?:React.ReactNode}){return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{text}</p></div>{children&&<div className="heading-actions">{children}</div>}</div>;}

function Home(){
 const [d,setD]=useState<any>(null),[error,setError]=useState('');
 useEffect(()=>{(async()=>{try{
  const week=new Date(Date.now()-7*864e5).toISOString(),today=dateKey(new Date());
  const [leads,leadsWeek,recent,spins,pending,pendingRows,catalog,materials,users]=await Promise.all([
   supabase.from('leads').select('id',{count:'exact',head:true}),
   supabase.from('leads').select('created_at').gte('created_at',week),
   supabase.from('leads').select('seq,first_name,last_name,created_at,campaigns(name),spins(prize_name,is_prize)').order('seq',{ascending:false}).limit(6),
   supabase.from('spins').select('id',{count:'exact',head:true}).eq('is_prize',true),
   supabase.from('merch_requests').select('id',{count:'exact',head:true}).eq('status','PENDIENTE'),
   supabase.from('merch_requests').select('seq,requester_name,quantity,created_at,merch_items(name,unit)').eq('status','PENDIENTE').order('seq').limit(6),
   supabase.rpc('merch_catalog'),
   supabase.from('materials').select('id',{count:'exact',head:true}).eq('published',true),
   supabase.from('profiles').select('id',{count:'exact',head:true})]);
  const err=[leads,leadsWeek,recent,spins,pending,pendingRows,catalog,materials,users].find(r=>r.error);if(err)throw err.error;
  setD({leads:leads.count,week:leadsWeek.data!.length,today:leadsWeek.data!.filter((l:any)=>dateKey(l.created_at)===today).length,recent:recent.data,prizes:spins.count,pending:pending.count,pendingRows:pendingRows.data,low:(catalog.data as any[]).filter(i=>i.status!=='Disponible'),stock:(catalog.data as any[]).reduce((a,i)=>a+i.stock,0),materials:materials.count,users:users.count});
 }catch(e:any){setError(errText(e));}})();},[]);
 const one=(x:any)=>Array.isArray(x)?x[0]:x;
 return <><Heading eyebrow="PLATAFORMA PRINCIPAL" title="Marketing 360" text="Activaciones, clientes clave, merch, ROI y material de apoyo en una sola vista."><button className="button secondary" onClick={()=>go('/admin/roi')}><Calculator size={16}/>Revisa tu ROI aquí</button><button className="button secondary" onClick={()=>go('/admin/leads')}><Users size={16}/>Ver leads</button><button className="button primary" onClick={()=>go('/admin/merch/requests')}><ClipboardList size={16}/>Atender solicitudes</button></Heading>
 <Overview/>
 {error&&<div className="error-banner" role="alert"><AlertTriangle size={18}/>{error}</div>}
 {!d?<div className="loading-grid">{[1,2,3,4,5,6].map(n=><div className="skeleton" key={n}/>)}</div>:<>
 <div className="kpi-grid">{[[Users,'Leads registrados',num(d.leads),`${num(d.week)} esta semana · ${num(d.today)} hoy`,'teal'],[Gift,'Premios entregados',num(d.prizes),'Giros con premio en la ruleta','blue'],[ClipboardList,'Solicitudes de merch',num(d.pending),'Pendientes de atención','purple'],[AlertTriangle,'Merch por reponer',num(d.low.length),`${num(d.stock)} unidades en almacén`,'orange']].map(([Icon,l,v,n,c]:any)=><div className={'kpi '+c} key={l}><div className="kpi-top"><span>{l}</span><span className="kpi-icon"><Icon size={19}/></span></div><strong>{v}</strong><small>{n}</small></div>)}</div>
 <div className="dashboard-bottom"><section className="panel"><div className="panel-head"><div><h2>Últimos leads</h2><p>Registros del portal de activaciones</p></div><button className="text-button" onClick={()=>go('/admin/leads')}>Ver todos <ArrowRight size={15}/></button></div><div className="table-scroll"><table><thead><tr><th>Cliente</th><th>Campaña</th><th>Resultado</th><th>Fecha</th></tr></thead><tbody>{d.recent.map((l:any)=><tr key={l.seq}><td><strong>{l.first_name} {l.last_name}</strong><small>LEAD-{String(l.seq).padStart(5,'0')}</small></td><td>{one(l.campaigns)?.name}</td><td><span className={'status '+(one(l.spins)?.is_prize?'good':'warning')}><i/>{one(l.spins)?.prize_name||'—'}</span></td><td>{fmt(l.created_at)}</td></tr>)}</tbody></table>{!d.recent.length&&<div className="empty"><Users size={28}/><p>Aún no hay leads. Activa una campaña en «Ruleta y campañas».</p></div>}</div></section>
 <section className="panel alerts-panel"><div className="panel-head"><div><h2>Necesitan atención</h2><p>Solicitudes y reposición</p></div><span className="count-badge">{d.pending+d.low.length}</span></div>{d.pendingRows.map((r:any)=><div className="alert-item" key={r.seq}><span className="item-icon"><ClipboardList size={18}/></span><div><strong>SOL-{String(r.seq).padStart(5,'0')} · {r.requester_name}</strong><small>{r.quantity} {one(r.merch_items)?.unit} · {one(r.merch_items)?.name}</small></div><button className="icon-button" aria-label="Atender" onClick={()=>go('/admin/merch/requests')}><ChevronRight size={16}/></button></div>)}{d.low.slice(0,5).map((i:any)=><div className="alert-item" key={i.id}><span className="item-icon"><Package size={18}/></span><div><strong>{i.name}</strong><small>{i.stock} disponibles · {i.status}</small></div></div>)}{!d.pendingRows.length&&!d.low.length&&<div className="empty"><p>Todo al día.</p></div>}
  <div className="alert-note"><Info size={15}/><span>{num(d.materials)} materiales publicados · {num(d.users)} cuentas Artecola.</span></div></section></div></>}</>;
}

function Leads(){
 const [rows,setRows]=useState<any[]>([]),[campaigns,setCampaigns]=useState<any[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[q,setQ]=useState(''),[camp,setCamp]=useState(''),[from,setFrom]=useState(''),[to,setTo]=useState(''),[prizeOnly,setPrizeOnly]=useState('');
 useEffect(()=>{Promise.all([supabase.from('leads').select('*,campaigns(name),spins(prize_name,is_prize)').order('seq',{ascending:false}).limit(5000),supabase.from('campaigns').select('id,name').order('created_at',{ascending:false})]).then(([l,c])=>{if(l.error)setError(errText(l.error));else setRows(l.data||[]);setCampaigns(c.data||[]);setLoading(false);});},[]);
 const one=(x:any)=>Array.isArray(x)?x[0]:x;
 const list=useMemo(()=>rows.filter(l=>(!q||`${l.first_name} ${l.last_name} ${l.phone} ${l.email||''} ${l.district} ${l.promoter}`.toLowerCase().includes(q.toLowerCase()))&&(!camp||l.campaign_id===camp)&&(!from||dateKey(l.created_at)>=from)&&(!to||dateKey(l.created_at)<=to)&&(!prizeOnly||(prizeOnly==='si')===!!one(l.spins)?.is_prize)),[rows,q,camp,from,to,prizeOnly]);
 const exportCsv=()=>csv('Leads_marketing_artecola.csv',['Código','Fecha','Nombre','Apellido','Celular','Correo','Distrito','Interés','Campaña','Resultado ruleta','Registrado por'],list.map(l=>['LEAD-'+String(l.seq).padStart(5,'0'),fmt(l.created_at),l.first_name,l.last_name,l.phone,l.email||'',l.district,l.interest,one(l.campaigns)?.name,one(l.spins)?.prize_name||'',l.promoter]));
 return <><Heading eyebrow="CAPTACIÓN" title="Leads" text="Clientes registrados en activaciones, con su resultado en la ruleta."><button className="button secondary" onClick={exportCsv} disabled={!list.length}><Download size={16}/>Exportar CSV</button><a className="button primary" href="#/ruleta" target="_blank" rel="noreferrer"><Megaphone size={16}/>Abrir registro</a></Heading>
 {error&&<div className="error-banner" role="alert">{error}</div>}
 <section className="panel"><div className="filterbar"><div className="search-input"><Search size={17}/><input aria-label="Buscar lead" placeholder="Nombre, celular, distrito, promotora…" value={q} onChange={e=>setQ(e.target.value)}/></div><select aria-label="Campaña" value={camp} onChange={e=>setCamp(e.target.value)}><option value="">Todas las campañas</option>{campaigns.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><select aria-label="Resultado" value={prizeOnly} onChange={e=>setPrizeOnly(e.target.value)}><option value="">Todos los resultados</option><option value="si">Con premio</option><option value="no">Sin premio</option></select><label className="date-filter">Desde<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label className="date-filter">Hasta<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label></div>
 <div className="table-meta"><span>{num(list.length)} leads</span><span>Datos con consentimiento · Ley 29733</span></div>
 {loading?<div className="empty">Cargando…</div>:<div className="table-scroll"><table><thead><tr><th>Cliente</th><th>Celular / correo</th><th>Distrito</th><th>Interés</th><th>Campaña</th><th>Ruleta</th><th>Registrado por</th></tr></thead><tbody>{list.map(l=><tr key={l.id}><td><strong>{l.first_name} {l.last_name}</strong><small>LEAD-{String(l.seq).padStart(5,'0')} · {fmt(l.created_at)}</small></td><td>{l.phone}<small>{l.email||'—'}</small></td><td>{l.district||'—'}</td><td>{l.interest||'—'}</td><td>{one(l.campaigns)?.name}</td><td><span className={'status '+(one(l.spins)?.is_prize?'good':'warning')}><i/>{one(l.spins)?.prize_name||'—'}</span></td><td>{l.promoter||'—'}</td></tr>)}</tbody></table>{!list.length&&<div className="empty"><Users size={28}/><h3>No hay leads con estos filtros</h3></div>}</div>}</section></>;
}

type Prize={id?:string;name:string;color:string;weight:number;stock:number|null;is_prize:boolean;sort:number;_new?:boolean};
const COLORS=['#74119e','#c93f3f','#143852','#ac71c6','#e49340','#0c7c86','#57977c','#4d7dba'];
function RuletaAdmin(){
 const [campaigns,setCampaigns]=useState<any[]>([]),[sel,setSel]=useState(''),[prizes,setPrizes]=useState<Prize[]>([]),[stats,setStats]=useState<Record<string,number>>({}),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[creating,setCreating]=useState(false),[nc,setNc]=useState({name:'',place:'',max:1});
 async function loadCampaigns(pick?:string){const {data,error}=await supabase.from('campaigns').select('*').order('created_at',{ascending:false});if(error){setError(errText(error));return;}setCampaigns(data||[]);const id=pick||sel||data?.[0]?.id||'';setSel(id);if(id)loadPrizes(id);}
 async function loadPrizes(id:string){const [p,s]=await Promise.all([supabase.from('prizes').select('*').eq('campaign_id',id).order('sort').order('name'),supabase.from('spins').select('prize_name').eq('campaign_id',id)]);setPrizes((p.data||[]) as Prize[]);const st:Record<string,number>={};for(const x of s.data||[])st[x.prize_name]=(st[x.prize_name]||0)+1;setStats(st);}
 useEffect(()=>{loadCampaigns();},[]);
 const c=campaigns.find(x=>x.id===sel);
 const avail=prizes.filter(p=>p.weight>0&&(p.stock===null||p.stock>0)),total=avail.reduce((a,p)=>a+p.weight,0);
 const upd=(i:number,k:keyof Prize,v:any)=>setPrizes(ps=>ps.map((p,j)=>j===i?{...p,[k]:v}:p));
 async function createCampaign(e:React.FormEvent){e.preventDefault();setBusy(true);setError('');const {data,error}=await supabase.from('campaigns').insert({name:nc.name.trim(),place:nc.place.trim(),max_spins_per_phone:nc.max,active:false}).select('id').single();setBusy(false);if(error){setError(errText(error));return;}
  await supabase.from('prizes').insert([{campaign_id:data.id,name:'Sigue participando',color:'#96909d',weight:3,stock:null,is_prize:false,sort:99}]);setCreating(false);setNc({name:'',place:'',max:1});setNotice('Campaña creada (inactiva). Agrega sus premios y actívala.');loadCampaigns(data.id);}
 async function toggleActive(){const {error}=await supabase.from('campaigns').update({active:!c.active}).eq('id',c.id);if(error)setError(errText(error));else{setNotice(c.active?'Campaña pausada: ya no aparece en el portal.':'Campaña activa: ya aparece en el registro de leads.');loadCampaigns(c.id);}}
 async function savePrizes(){setBusy(true);setError('');setNotice('');try{
  for(const [i,p] of prizes.entries()){if(!p.name.trim())throw Error('Cada premio necesita un nombre.');const row={campaign_id:sel,name:p.name.trim(),color:p.color,weight:Math.max(0,Math.round(p.weight||0)),stock:p.stock===null||(p.stock as any)===''?null:Math.max(0,Math.round(p.stock)),is_prize:p.is_prize,sort:i};
   const r=p.id?await supabase.from('prizes').update(row).eq('id',p.id):await supabase.from('prizes').insert(row);if(r.error)throw r.error;}
  setNotice('Premios guardados.');await loadPrizes(sel);}catch(e:any){setError(errText(e));}finally{setBusy(false);}}
 async function removePrize(i:number){const p=prizes[i];if(!p.id){setPrizes(ps=>ps.filter((_,j)=>j!==i));return;}const {error}=await supabase.from('prizes').delete().eq('id',p.id);if(error)setError('Este premio ya salió en giros: en lugar de borrarlo, pon su probabilidad en 0.');else loadPrizes(sel);}
 return <><Heading eyebrow="CAPTACIÓN" title="Ruleta y campañas" text="Define premios, probabilidad y stock. El sistema nunca entrega un premio agotado."><button className="button primary" onClick={()=>setCreating(!creating)}><Plus size={16}/>Nueva campaña</button></Heading>
 {error&&<div className="error-banner" role="alert">{error}</div>}{notice&&<div className="request-notice" role="status">{notice}</div>}
 {creating&&<section className="panel request-decision"><h2>Nueva campaña</h2><form onSubmit={createCampaign} className="public-fields material-form"><div className="form-grid"><label>Nombre<input required maxLength={120} value={nc.name} onChange={e=>setNc({...nc,name:e.target.value})} placeholder="Ej. Activación Afix PVC · Sodimac"/></label><label>Lugar <span className="optional">opcional</span><input maxLength={120} value={nc.place} onChange={e=>setNc({...nc,place:e.target.value})} placeholder="Ej. 11 tiendas Sodimac Lima"/></label></div><label>Giros por celular<input type="number" min={1} max={10} value={nc.max} onChange={e=>setNc({...nc,max:Number(e.target.value)})}/></label><div className="heading-actions"><button type="button" className="button secondary" onClick={()=>setCreating(false)}>Cancelar</button><button className="button primary" disabled={busy}>Crear</button></div></form></section>}
 {!campaigns.length?<section className="panel gate"><Gift size={40}/><h2>Aún no hay campañas</h2><p>Crea la primera para habilitar el registro de leads y la ruleta.</p></section>:
 <div className="settings-grid ruleta-admin"><section className="panel"><div className="panel-head"><div><h2>Campañas</h2><p>Solo las activas aparecen en el portal</p></div></div><div className="people-list">{campaigns.map(x=><button key={x.id} className={'campaign-row'+(x.id===sel?' active':'')} onClick={()=>{setSel(x.id);loadPrizes(x.id);}}><span className={'live-dot'+(x.active?'':' off')}/><strong>{x.name}</strong><span className="business-tag">{x.active?'Activa':'Pausada'}</span></button>)}</div></section>
 {c&&<section className="panel"><div className="panel-head"><div><h2>{c.name}</h2><p>{c.place||'Sin lugar'} · {c.max_spins_per_phone} giro(s) por celular · {num(Object.values(stats).reduce((a,b)=>a+b,0))} giros</p></div><button className={'button '+(c.active?'secondary':'primary')} onClick={toggleActive}>{c.active?'Pausar':'Activar'}</button></div>
  <div className="table-scroll prize-table"><table><thead><tr><th>Premio</th><th>Color</th><th>¿Es premio?</th><th className="number">Peso</th><th className="number">Probabilidad</th><th className="number">Stock</th><th className="number">Entregados</th><th/></tr></thead><tbody>{prizes.map((p,i)=><tr key={p.id||i}><td><input className="cell-input" value={p.name} maxLength={60} onChange={e=>upd(i,'name',e.target.value)}/></td><td><input type="color" value={p.color} onChange={e=>upd(i,'color',e.target.value)} aria-label="Color"/></td><td><input type="checkbox" checked={p.is_prize} onChange={e=>upd(i,'is_prize',e.target.checked)} aria-label="Es premio"/></td><td className="number"><input className="cell-input num" type="number" min={0} value={p.weight} onChange={e=>upd(i,'weight',Number(e.target.value))}/></td><td className="number">{p.weight>0&&(p.stock===null||p.stock>0)&&total?Math.round(p.weight/total*1000)/10+'%':'0%'}</td><td className="number"><input className="cell-input num" type="number" min={0} placeholder="∞" value={p.stock??''} onChange={e=>upd(i,'stock',e.target.value===''?null:Number(e.target.value))}/></td><td className="number">{num(stats[p.name]||0)}</td><td><button className="icon-button" aria-label={'Quitar '+p.name} onClick={()=>removePrize(i)}><X size={15}/></button></td></tr>)}</tbody></table></div>
  <div className="prize-actions"><button className="button secondary" onClick={()=>setPrizes(ps=>[...ps,{name:'',color:COLORS[ps.length%COLORS.length],weight:1,stock:0,is_prize:true,sort:ps.length,_new:true}])}><Plus size={16}/>Agregar premio</button><button className="button primary" disabled={busy} onClick={savePrizes}><Save size={16}/>{busy?'Guardando…':'Guardar premios'}</button></div>
  <div className="alert-note"><Info size={15}/><span>Probabilidad = peso ÷ suma de pesos de los premios con stock. Stock vacío (∞) = ilimitado, útil para «Sigue participando». Cuando un premio se agota, deja de salir.</span></div></section>}</div>}</>;
}

function UsersAdmin(){
 const [rows,setRows]=useState<any[]>([]),[admins,setAdmins]=useState<string[]>([]),[q,setQ]=useState(''),[error,setError]=useState('');
 useEffect(()=>{Promise.all([supabase.from('profiles').select('*').order('created_at',{ascending:false}),supabase.from('admin_emails').select('email')]).then(([p,a])=>{if(p.error)setError(errText(p.error));setRows(p.data||[]);setAdmins((a.data||[]).map((x:any)=>x.email));});},[]);
 const list=rows.filter(r=>(r.full_name+' '+r.email).toLowerCase().includes(q.toLowerCase()));
 return <><Heading eyebrow="ACCESOS" title="Usuarios Artecola" text="Cuentas con correo @artecola.com.pe. Pueden solicitar merch y ver material de apoyo; solo tú administras."><button className="button secondary" onClick={()=>csv('Usuarios_marketing_artecola.csv',['Nombre','Correo','Negocio','Registro'],list.map(r=>[r.full_name,r.email,r.business,fmt(r.created_at)]))}><Download size={16}/>Exportar</button></Heading>
 {error&&<div className="error-banner">{error}</div>}
 <section className="panel"><div className="filterbar"><div className="search-input"><Search size={17}/><input placeholder="Buscar por nombre o correo…" value={q} onChange={e=>setQ(e.target.value)}/></div></div><div className="table-meta"><span>{list.length} cuentas</span><span>Solo se aceptan correos @artecola.com.pe</span></div>
 <div className="table-scroll"><table><thead><tr><th>Nombre</th><th>Correo</th><th>Negocio</th><th>Rol</th><th>Registro</th></tr></thead><tbody>{list.map(r=><tr key={r.id}><td><strong>{r.full_name||'—'}</strong></td><td>{r.email}</td><td><span className="business-tag">{r.business}</span></td><td>{admins.includes(r.email)?<span className="status good"><i/>Administrador</span>:'Usuario'}</td><td>{fmt(r.created_at)}</td></tr>)}</tbody></table>{!list.length&&<div className="empty"><UserRound size={28}/><p>Aún no hay cuentas. Comparte el portal con el equipo.</p></div>}</div></section></>;
}

function Soon(){return <><Heading eyebrow="REPORTES" title="Share of shelf" text="Fotos de góndola, % por marca y material POP por tienda."/>
 <section className="panel gate"><ScanLine size={40}/><h2>Próxima fase</h2><p>Aquí llegarán los reportes de góndola enviados desde el portal, con el análisis de Afix vs Oatey y las demás marcas.</p></section></>;}

// Fila 360: lo último de cada reporte consolidado, con acceso directo a su sección.
function Overview(){
 const [v,setV]=useState<any>(null),[k,setK]=useState<any>(null),[ag,setAg]=useState<any>(null);
 useEffect(()=>{reportsStore.latest('vouchers_semanal').then(s=>s&&setV({...weekStats(s.data),d:s.data})).catch(()=>{});reportsStore.latest('cliente_clave').then(s=>s&&setK({...accountStats(s.data),a:s.data})).catch(()=>{});agencyStore.all().then(r=>setAg({open:r.filter(x=>OPEN.includes(x.status)).length,approve:r.filter(x=>x.status==='Por aprobar').length,nuevos:r.filter(x=>x.status==='Recibida').length})).catch(()=>{});},[]);
 const D=(x:string)=>new Intl.DateTimeFormat('es-PE',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(x+'T12:00:00Z'));
 return <div className="overview-grid">
  <button className="overview-card" onClick={()=>go('/admin/vouchers')}><span className="ov-icon"><Receipt size={18}/></span><div><small>VOUCHERS SODIMAC · ÚLTIMA SEMANA</small>{v?<><strong>{num(v.total)} vouchers <em className={v.var<0?'negative':'positive'}>{v.var>0?'+':''}{v.var}%</em></strong><p>{D(v.d.semana_inicio)} – {D(v.d.semana_fin)} · {v.zero.length} tiendas sin registros · {num(v.d.total_historico)} acumulados</p></>:<><strong>Sin reporte aún</strong><p>Se llena con el reporte de cada lunes.</p></>}</div><ArrowRight size={16}/></button>
  <button className="overview-card" onClick={()=>go('/admin/clientes')}><span className="ov-icon"><Building2 size={18}/></span><div><small>CLIENTES CLAVE B2C · {k?k.a.client.toUpperCase():'MADERA Y CONSTRUCCIÓN'}</small>{k?<><strong>{num(k.current)} u. vendidas <em className="muted">{k.a.current_month||''}</em></strong><p>{num(k.stock)} en stock · {k.cover.toFixed(1)} meses de cobertura · {k.quiebre+k.riesgo} SKU por reponer</p></>:<><strong>Sin clientes cargados</strong><p>Carga la hoja de sell-out del cliente.</p></>}</div><ArrowRight size={16}/></button>
  <button className="overview-card" onClick={()=>go('/admin/agencia')}><span className="ov-icon"><Palette size={18}/></span><div><small>AGENCIA Y COMUNICACIÓN</small>{ag?<><strong>{ag.approve} por aprobar</strong><p>{ag.open} pedidos abiertos · {ag.nuevos} nuevos por revisar</p></>:<><strong>Sin pedidos</strong><p>Las áreas piden piezas desde el portal.</p></>}</div><ArrowRight size={16}/></button>
 </div>;
}

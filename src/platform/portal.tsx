import {LayoutDashboard,Gift,Package,FolderOpen,ScanLine,Palette,ShieldCheck,LogIn,LogOut,ArrowRight,Lock,UserRound} from 'lucide-react';
import PeruTheme from '../app/peru-theme';
import {useAuth,go} from './App';
import {supabase} from './supabase';

const NAV=[['/','Inicio',LayoutDashboard],['/ruleta','Leads y ruleta',Gift],['/merch','Solicitar merch',Package],['/material','Material de apoyo',FolderOpen],['/agencia','Pide una pieza',Palette]] as const;
const title=(r:string)=>NAV.find(n=>n[0]===r)?.[1]||(r==='/ingresar'?'Ingresar':'Inicio');

export function PortalShell({children}:{children:React.ReactNode}){
 const {session,profile,isAdmin}=useAuth();const route=(location.hash.replace(/^#/,'')||'/');
 return <div className="app-shell public-shell portal-shell"><aside className="sidebar"><div className="brand"><img src="artecola-logo.png" alt="Artecola" width="709" height="208"/><small>MARKETING 360 · PERÚ</small></div>
  <div className="workspace-box"><span className="workspace-icon"><LayoutDashboard size={20}/></span><div>Marketing 360<small>Portal del equipo y clientes</small></div></div>
  <div className="nav-label">PORTAL</div><nav>{NAV.map(([k,t,Icon])=><button key={k} className={route===k?'active':''} onClick={()=>go(k)}><Icon size={19}/>{t}{(k==='/merch'||k==='/material'||k==='/agencia')&&!session&&<Lock size={13} className="nav-lock"/>}</button>)}</nav>
  <div className="sidebar-bottom">{session?<div className="account"><span className="avatar"><UserRound size={16}/></span><div>{profile?.full_name||session.user.email}<small>{session.user.email}</small></div></div>:<div className="private-note"><span className="live-dot"/>Acceso libre<small>Inicia sesión con tu correo Artecola para merch, material y pedidos de piezas.</small></div>}
   {isAdmin&&<a className="admin-access" href="#/admin"><ShieldCheck size={16}/>Panel de administración</a>}
   {session?<button className="admin-logout" onClick={()=>supabase.auth.signOut().then(()=>go('/'))}>Cerrar sesión</button>:<a className="admin-access" href="#/ingresar"><LogIn size={16}/>Ingresar con correo Artecola</a>}</div></aside>
  <div className="main-wrap"><header className="topbar"><div className="breadcrumb">Marketing 360 <ArrowRight size={13}/><span>{title(route)}</span></div><div className="top-right"><PeruTheme/>{session?<button className="icon-button" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={()=>supabase.auth.signOut().then(()=>go('/'))}><LogOut size={18}/></button>:<button className="icon-button" aria-label="Ingresar" title="Ingresar" onClick={()=>go('/ingresar')}><LogIn size={18}/></button>}</div></header>
  <main>{children}<footer>Artecola Perú · Plataforma Marketing 360</footer></main></div>
  <nav className="mobile-bottom-nav public-bottom-nav" aria-label="Navegación principal">{NAV.map(([k,t,Icon])=><button key={k} aria-current={route===k?'page':undefined} onClick={()=>go(k)}><Icon size={22}/><span>{t.replace('Leads y ruleta','Ruleta').replace('Solicitar merch','Merch').replace('Material de apoyo','Material').replace('Pide una pieza','Piezas')}</span></button>)}{isAdmin?<a href="#/admin"><ShieldCheck size={22}/><span>Admin</span></a>:!session&&<a href="#/ingresar"><LogIn size={22}/><span>Ingresar</span></a>}</nav></div>;
}

export function PortalHome(){
 const {session,profile}=useAuth();
 const tiles=[
  {to:'/ruleta',Icon:Gift,title:'Registro de leads y ruleta',text:'Registra a tus clientes en activaciones y que giren la ruleta de premios.',tag:'Libre'},
  {to:'/merch',Icon:Package,title:'Solicitud de merch',text:'Consulta el stock de materiales y pide lo que necesitas para tus actividades.',tag:'Cuenta Artecola'},
  {to:'/material',Icon:FolderOpen,title:'Material de apoyo y punto de venta',text:'Catálogos, posts para redes, videos y piezas POP listos para descargar.',tag:'Cuenta Artecola'},
  {to:'/agencia',Icon:Palette,title:'Pide una pieza a la agencia',text:'Comunicados internos, piezas de DH, gráficas y redes. El equipo de IA lo produce y Marketing lo aprueba.',tag:'Cuenta Artecola'},
  {to:'',Icon:ScanLine,title:'Reporte de share of shelf',text:'Foto de góndola y material POP por tienda. Disponible en la próxima fase.',tag:'Próximamente'}];
 return <><div className="page-heading"><div><div className="eyebrow">MARKETING 360</div><h1>{session?`Hola${profile?.full_name?', '+profile.full_name.split(' ')[0]:''}`:'Todo marketing, en un solo lugar'}</h1><p>Elige lo que necesitas hacer hoy.</p></div>{!session&&<button className="button primary" onClick={()=>go('/ingresar')}><LogIn size={16}/>Ingresar con correo Artecola</button>}</div>
 <div className="tile-grid">{tiles.map(t=><button key={t.title} className={'tile panel'+(t.to?'':' soon')} disabled={!t.to} onClick={()=>t.to&&go(t.to)}><span className="tile-icon"><t.Icon size={26}/></span><span className={'tile-tag'+(t.tag==='Libre'?' free':t.tag==='Próximamente'?' soon':'')}>{t.tag==='Cuenta Artecola'&&<Lock size={11}/>}{t.tag}</span><strong>{t.title}</strong><small>{t.text}</small>{t.to&&<span className="tile-go">Entrar <ArrowRight size={14}/></span>}</button>)}</div></>;
}

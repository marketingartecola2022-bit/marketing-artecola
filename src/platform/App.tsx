import {createContext,useContext,useEffect,useState} from 'react';
import type {Session} from '@supabase/supabase-js';
import {supabase} from './supabase';
import {PortalHome,PortalShell} from './portal';
import AuthPage,{RecoveryPage} from './auth';
import Ruleta from './ruleta';
import MerchRequest from './merch-request';
import {MaterialLibrary} from './material';
import AdminApp from './admin';
import AgencyRequest from './agency-request';
import {agencyStore} from './agency';

type Profile={id:string;email:string;full_name:string;business:string}|null;
type Ctx={session:Session|null;profile:Profile;isAdmin:boolean;ready:boolean;reloadProfile:()=>void};
const AuthCtx=createContext<Ctx>({session:null,profile:null,isAdmin:false,ready:false,reloadProfile:()=>{}});
export const useAuth=()=>useContext(AuthCtx);
export const go=(path:string)=>{location.hash='#'+path;window.scrollTo(0,0);};

function useRoute(){const read=()=>(location.hash.replace(/^#/,'')||'/').split('?')[0];const [r,setR]=useState(read());useEffect(()=>{const f=()=>setR(read());addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f);},[]);return r;}

export default function App(){
 const route=useRoute();
 const [session,setSession]=useState<Session|null>(null),[profile,setProfile]=useState<Profile>(null),[isAdmin,setAdmin]=useState(false),[ready,setReady]=useState(false),[recovery,setRecovery]=useState(false);
 async function load(s:Session|null){
  setSession(s);
  if(!s){setProfile(null);setAdmin(false);setReady(true);return;}
  const [{data:p},{data:a}]=await Promise.all([supabase.from('profiles').select('*').eq('id',s.user.id).maybeSingle(),supabase.rpc('is_admin')]);
  setProfile(p as Profile);setAdmin(!!a);setReady(true);
 }
 useEffect(()=>{
  supabase.auth.getSession().then(({data})=>load(data.session));
  const {data:sub}=supabase.auth.onAuthStateChange((event,s)=>{if(event==='PASSWORD_RECOVERY')setRecovery(true);if(['SIGNED_IN','SIGNED_OUT','TOKEN_REFRESHED','USER_UPDATED'].includes(event))setTimeout(()=>load(s),0);});
  return()=>sub.subscription.unsubscribe();
 },[]);
 // Los enlaces de confirmación llegan con #access_token=…: al procesarse, volver al inicio.
 useEffect(()=>{if(ready&&/access_token|error_description/.test(location.hash)&&!recovery)go(session?'/':'/ingresar');},[ready,session,recovery]);
 const ctx:Ctx={session,profile,isAdmin,ready,reloadProfile:()=>load(session)};
 let page;
 if(recovery)page=<PortalShell><RecoveryPage done={()=>{setRecovery(false);go('/');}}/></PortalShell>;
 else if(route.startsWith('/admin'))page=<AdminApp section={route.split('/')[2]||'inicio'} sub={route.split('/')[3]}/>;
 else page=<PortalShell>{route==='/ruleta'?<Ruleta/>:route==='/ingresar'?<AuthPage/>:route==='/merch'?<MerchRequest/>:route==='/material'?<MaterialLibrary/>:route==='/agencia'?<AgencyRequest store={agencyStore}/>:<PortalHome/>}</PortalShell>;
 return <AuthCtx.Provider value={ctx}>{page}</AuthCtx.Provider>;
}

/** Envuelve una vista que exige cuenta Artecola confirmada. */
export function RequireArtecola({children,what}:{children:React.ReactNode;what:string}){
 const {session,ready}=useAuth();
 if(!ready)return <div className="panel public-loading">Cargando…</div>;
 if(!session)return <section className="panel gate"><h2>{what} es solo para el equipo Artecola</h2><p>Ingresa o crea tu cuenta con tu correo <b>@artecola.com.pe</b>. Te enviaremos un correo para confirmarla.</p><button className="button primary" onClick={()=>go('/ingresar')}>Ingresar o crear cuenta</button></section>;
 return <>{children}</>;
}

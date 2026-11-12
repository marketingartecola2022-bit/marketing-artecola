import {useState} from 'react';
import {Mail,LockKeyhole,UserRound,Eye,EyeOff,CheckCircle2,ArrowRight,Info} from 'lucide-react';
import {supabase,isArtecolaEmail,siteUrl,errText,ARTECOLA_DOMAIN} from './supabase';
import {useAuth,go} from './App';

export default function AuthPage(){
 const {session}=useAuth();
 const [mode,setMode]=useState<'login'|'signup'|'reset'>('login'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[name,setName]=useState(''),[business,setBusiness]=useState('B2B'),[visible,setVisible]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[sent,setSent]=useState('');
 if(session)return <section className="panel gate"><CheckCircle2 size={40}/><h2>Ya iniciaste sesión</h2><p>{session.user.email}</p><button className="button primary" onClick={()=>go('/')}>Ir al inicio</button></section>;
 async function submit(e:React.FormEvent){
  e.preventDefault();if(busy)return;setError('');
  const mail=email.trim().toLowerCase();
  if(!isArtecolaEmail(mail)){setError(`Usa tu correo corporativo ${ARTECOLA_DOMAIN}.`);return;}
  setBusy(true);
  try{
   if(mode==='login'){const {error}=await supabase.auth.signInWithPassword({email:mail,password});if(error)throw error;go('/');}
   else if(mode==='signup'){
    if(password.length<8)throw Error('La contraseña debe tener al menos 8 caracteres.');
    if(name.trim().length<3)throw Error('Escribe tu nombre completo.');
    const {data,error}=await supabase.auth.signUp({email:mail,password,options:{emailRedirectTo:siteUrl(),data:{full_name:name.trim(),business}}});
    if(error)throw error;
    if(data.session)go('/');else setSent(`Te enviamos un correo a ${mail}. Abre el enlace para confirmar tu cuenta y luego ingresa.`);
   }else{const {error}=await supabase.auth.resetPasswordForEmail(mail,{redirectTo:siteUrl()});if(error)throw error;setSent(`Si ${mail} tiene cuenta, recibirás un enlace para crear una nueva contraseña.`);}
  }catch(err:any){setError(errText(err));}finally{setBusy(false);setPassword('');}
 }
 if(sent)return <section className="panel request-success" role="status"><Mail size={46}/><h2>Revisa tu correo</h2><p>{sent}</p><p className="muted">Si no lo ves en unos minutos, revisa la carpeta de spam.</p><button className="button primary" onClick={()=>{setSent('');setMode('login');}}>Volver a ingresar</button></section>;
 return <div className="auth-wrap"><section className="panel auth-card">
  <div className="login-kicker"><LockKeyhole size={15}/>EQUIPO ARTECOLA</div>
  <h1>{mode==='login'?'Ingresa a Marketing Artecola':mode==='signup'?'Crea tu cuenta':'Recupera tu contraseña'}</h1>
  <p className="auth-sub">{mode==='reset'?'Te enviaremos un enlace a tu correo corporativo.':`Solo con correo ${ARTECOLA_DOMAIN}. Con tu cuenta puedes solicitar merch y descargar material de apoyo.`}</p>
  <div className="segmented auth-tabs"><button type="button" className={mode==='login'?'active':''} onClick={()=>{setMode('login');setError('');}}>Ingresar</button><button type="button" className={mode==='signup'?'active':''} onClick={()=>{setMode('signup');setError('');}}>Crear cuenta</button></div>
  <form onSubmit={submit} className="public-fields auth-fields">
   {mode==='signup'&&<><label>Nombre completo<div className="input-icon"><UserRound size={18}/><input required maxLength={120} autoComplete="name" value={name} onChange={e=>setName(e.target.value)} placeholder="Nombre y apellido"/></div></label>
   <label>Negocio / área<select value={business} onChange={e=>setBusiness(e.target.value)}><option>B2B</option><option>B2C</option><option>Artecola</option></select></label></>}
   <label>Correo corporativo<div className="input-icon"><Mail size={18}/><input type="email" required maxLength={254} autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} placeholder={'nombre'+ARTECOLA_DOMAIN}/></div></label>
   {mode!=='reset'&&<label>Contraseña<div className="input-icon"><LockKeyhole size={18}/><input type={visible?'text':'password'} required minLength={mode==='signup'?8:1} maxLength={128} autoComplete={mode==='signup'?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode==='signup'?'Mínimo 8 caracteres':'••••••••'}/><button type="button" className="eye" aria-label={visible?'Ocultar contraseña':'Mostrar contraseña'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>}
   {error&&<div className="form-error" role="alert">{error}</div>}
   <button className="button primary auth-submit" disabled={busy}>{busy?'Un momento…':mode==='login'?'Ingresar':mode==='signup'?'Crear cuenta':'Enviar enlace'}<ArrowRight size={16}/></button>
   {mode==='login'&&<button type="button" className="text-button auth-link" onClick={()=>{setMode('reset');setError('');}}>¿Olvidaste tu contraseña?</button>}
   {mode==='reset'&&<button type="button" className="text-button auth-link" onClick={()=>setMode('login')}>Volver a ingresar</button>}
  </form>
  <div className="info-inline"><Info size={16}/><span>El registro de leads y la ruleta no necesitan cuenta.</span></div>
 </section></div>;
}

export function RecoveryPage({done}:{done:()=>void}){
 const [password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError('');try{if(password.length<8)throw Error('La contraseña debe tener al menos 8 caracteres.');const {error}=await supabase.auth.updateUser({password});if(error)throw error;done();}catch(err:any){setError(errText(err));}finally{setBusy(false);}}
 return <div className="auth-wrap"><section className="panel auth-card"><h1>Crea tu nueva contraseña</h1><form onSubmit={submit} className="public-fields auth-fields"><label>Nueva contraseña<input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<div className="form-error" role="alert">{error}</div>}<button className="button primary auth-submit" disabled={busy}>{busy?'Guardando…':'Guardar contraseña'}</button></form></section></div>;
}

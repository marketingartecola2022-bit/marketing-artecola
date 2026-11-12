import {createClient} from '@supabase/supabase-js';
// Clave publicable: es pública por diseño. La seguridad la ponen las reglas (RLS) y las funciones de la base.
export const SUPABASE_URL='https://hxpmcejyjnjvaokpptdq.supabase.co';
export const SUPABASE_KEY='sb_publishable_nDE4AVg9oTJ5C4qUjv_hew_ktfjM5NP';
export const supabase=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
export const ARTECOLA_DOMAIN='@artecola.com.pe';
export const isArtecolaEmail=(e:string)=>e.trim().toLowerCase().endsWith(ARTECOLA_DOMAIN);
export const siteUrl=()=>location.origin+location.pathname;
export function errText(e:any,fallback='No se pudo completar la operación.'){
 const m=String(e?.message||e||'');
 if(/Invalid login credentials/i.test(m))return 'Correo o contraseña incorrectos.';
 if(/Email not confirmed/i.test(m))return 'Primero confirma tu correo: revisa tu bandeja de entrada (y spam).';
 if(/already registered|already been registered/i.test(m))return 'Ese correo ya tiene una cuenta. Ingresa o recupera tu contraseña.';
 if(/rate limit|too many/i.test(m))return 'Se enviaron demasiados correos. Espera unos minutos e inténtalo de nuevo.';
 if(/Password should be/i.test(m))return 'La contraseña debe tener al menos 8 caracteres.';
 if(/Failed to fetch|NetworkError/i.test(m))return 'Sin conexión. Revisa tu internet e inténtalo de nuevo.';
 return m||fallback;
}

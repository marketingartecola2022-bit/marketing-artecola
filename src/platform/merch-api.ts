// Conecta las pantallas originales del inventario (que llaman a /api/inventory y /api/requests)
// con Supabase. Las reglas críticas (sin negativos, idempotencia, entrega única) viven en la base.
import {supabase} from './supabase';
const IMPORT_NOTE='Posit: Configuración indica 100; el ingreso registrado y Resumen indican 200. Se importaron 200 según el movimiento original. Las filas 22 y 23 no tienen artículo ni cantidad y no se importaron. Los nombres se conservaron como figuran en el Excel. Categorías y sala son propuestas editables.';
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
const fail=(e:any,status=400)=>json({error:String(e?.message||e||'No se pudo completar la operación.')},status);
const nameKey=(v:string)=>v.normalize('NFC').toLocaleLowerCase('es').trim();
async function email(){const {data}=await supabase.auth.getUser();return data.user?.email||'';}
async function audit(entity:string,id:string,detail:string){await supabase.from('audit').insert({entity,entity_id:id,actor:await email(),detail});}

async function getInventory(){
 const [items,moves,locations,people,auditRows]=await Promise.all([
  supabase.from('merch_items').select('*').order('code'),
  supabase.from('merch_movements').select('*,merch_items(name,code)').order('occurred_at',{ascending:false}).order('seq',{ascending:false}).limit(5000),
  supabase.from('merch_locations').select('*').order('id'),
  supabase.from('merch_people').select('*').order('name'),
  supabase.from('audit').select('*').order('id',{ascending:false}).limit(100)]);
 for(const r of [items,moves,locations,people,auditRows])if(r.error)throw r.error;
 const mv=(moves.data||[]).map((m:any)=>({...m,item_name:m.merch_items?.name,code:m.merch_items?.code}));
 const rows=(items.data||[]).map((i:any)=>{const ms=mv.filter(m=>m.item_id===i.id);return {...i,stock:ms.reduce((a,m)=>a+m.delta,0),incoming:ms.filter(m=>m.delta>0).reduce((a,m)=>a+m.quantity,0),outgoing:ms.filter(m=>m.delta<0).reduce((a,m)=>a+m.quantity,0)};});
 return {items:rows,movements:mv,locations:(locations.data||[]).map((l:any)=>({...l,x:+l.x,y:+l.y,width:+l.width,depth:+l.depth})),people:people.data,audit:auditRows.data,user:{name:await email()},importNote:IMPORT_NOTE,source:'INVENTARIO MARKETING 2026 FINAL.xlsx'};
}
async function postInventory(b:any){
 if(b.action==='movement'){const {error}=await supabase.rpc('merch_register_movement',{p_id:b.requestId,p_item:b.itemId,p_type:b.type,p_qty:b.quantity,p_occurred:b.occurredAt,p_person:b.person,p_business:b.business,p_reason:b.reason,p_notes:b.notes||''});if(error)return fail(error,409);return json({ok:true});}
 if(b.action==='item'){
  const name=String(b.name||'').trim(),category=String(b.category||'').trim(),minimum=b.minimum,location_id=b.locationId||null,notes=String(b.notes||'').slice(0,1000);
  if(!name||!category||!Number.isSafeInteger(minimum)||minimum<0)return fail('Completa nombre, categoría, unidad y mínimo válido.');
  if(b.id){
   const {data,error}=await supabase.from('merch_items').update({name,name_key:nameKey(name),category,minimum,location_id,notes,version:b.version+1}).eq('id',b.id).eq('version',b.version).select('id');
   if(error)return fail(/duplicate|unique/i.test(error.message)?'Ya existe un artículo con ese nombre.':error,409);
   if(!data?.length)return fail('Otra edición modificó este artículo. Actualiza y vuelve a intentar.',409);
   await audit('Artículo',b.id,JSON.stringify({name,category,minimum,location_id,notes}));return json({ok:true});
  }
  if(!['unidad','caja','paquete','juego'].includes(b.unit))return fail('Unidad no válida.');
  const id=crypto.randomUUID();const {error}=await supabase.from('merch_items').insert({id,code:'MKT-'+id.slice(0,8).toUpperCase(),name,name_key:nameKey(name),category,unit:b.unit,minimum,location_id,notes});
  if(error)return fail(/duplicate|unique/i.test(error.message)?'Ya existe un artículo con ese nombre.':error,409);
  await audit('Artículo',id,'Creación: '+name);return json({ok:true,id});
 }
 if(b.action==='location'){
  const {id,name,x,y,width,depth}=b;
  if(!name||![x,y,width,depth].every((v:any)=>typeof v==='number'&&Number.isFinite(v))||x<0||y<0||width<1||depth<1||x+width>20||y+depth>18)return fail('La ubicación debe estar dentro de la sala. Reserva los últimos 2 m para circulación.');
  const {data:all,error:e1}=await supabase.from('merch_locations').select('*');if(e1)return fail(e1,500);
  if((all||[]).some((l:any)=>l.id!==id&&x<+l.x+ +l.width&&x+width>+l.x&&y<+l.y+ +l.depth&&y+depth>+l.y))return fail('Esta posición se superpone con otra ubicación.',409);
  const {error}=await supabase.from('merch_locations').update({name,x,y,width,depth}).eq('id',id);if(error)return fail(error,500);
  await audit('Ubicación',id,JSON.stringify({name,x,y,width,depth}));return json({ok:true});
 }
 if(b.action==='person'){
  const name=String(b.name||'').trim();if(!name||!['B2B','B2C','Artecola'].includes(b.business))return fail('Completa nombre y negocio.');
  const {data,error}=await supabase.from('merch_people').insert({name,business:b.business}).select('id').single();
  if(error)return fail(/duplicate|unique/i.test(error.message)?'El responsable ya existe.':error,409);
  await audit('Responsable',data.id,'Creación: '+name);return json({ok:true});
 }
 return fail('Operación no reconocida.');
}
async function getRequests(){
 const [{data,error},items,moves]=await Promise.all([supabase.from('merch_requests').select('*,merch_items(name,unit)').order('seq',{ascending:false}),supabase.from('merch_items').select('id'),supabase.from('merch_movements').select('item_id,delta')]);
 if(error)throw error;const stock:Record<string,number>={};for(const m of moves.data||[])stock[m.item_id]=(stock[m.item_id]||0)+m.delta;
 return {requests:(data||[]).map((r:any)=>({...r,person:r.requester_name+' · '+r.requester_email,item_name:r.merch_items?.name,unit:r.merch_items?.unit,stock:stock[r.item_id]||0}))};
}
export function installMerchApi(){
 const real=window.fetch.bind(window);
 window.fetch=async(input:any,init:any={})=>{
  const url=typeof input==='string'?input:input?.url||'';
  if(!url.startsWith('/api/'))return real(input,init);
  const method=(init.method||'GET').toUpperCase(),body=init.body?JSON.parse(init.body):{};
  try{
   const {data:s}=await supabase.auth.getSession();if(!s.session)return fail('Inicia sesión.',401);
   if(url==='/api/admin-logout'){await supabase.auth.signOut();location.hash='#/';return json({ok:true});}
   if(url==='/api/inventory')return method==='GET'?json(await getInventory()):await postInventory(body);
   if(url==='/api/requests'){
    if(method==='GET')return json(await getRequests());
    const {error}=await supabase.rpc('merch_request_decide',{p_id:body.id,p_action:body.action,p_note:body.note});return error?fail(error,409):json({ok:true});
   }
   return fail('No encontrado',404);
  }catch(e:any){console.error(e);return fail(e,500);}
 };
}

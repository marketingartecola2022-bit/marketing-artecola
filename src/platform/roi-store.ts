import {supabase} from './supabase';
import type {RoiStore} from './roi';
import type {RoiProject} from './roi-calc';

const cols='id,client,name,status,start_month,mcl_pct,annual_rate,investments,months,notes,version,updated_at';
const fromRow=(r:any):RoiProject=>({...r,mcl_pct:Number(r.mcl_pct),annual_rate:Number(r.annual_rate)});

/** Proyectos de ROI en Supabase (tabla roi_projects, solo administradores). */
export const supabaseRoiStore:RoiStore={
 async list(){const {data,error}=await supabase.from('roi_projects').select(cols).order('client').order('created_at');if(error)throw error;return (data||[]).map(fromRow);},
 async save(p){
  const row={client:p.client.trim(),name:p.name.trim(),status:p.status,start_month:p.start_month,mcl_pct:p.mcl_pct,annual_rate:p.annual_rate,investments:p.investments,months:p.months,notes:p.notes};
  if(p.version){
   const {data,error}=await supabase.from('roi_projects').update({...row,version:p.version+1,updated_at:new Date().toISOString()}).eq('id',p.id).eq('version',p.version).select(cols);
   if(error)throw error;if(!data?.length)throw Error('Otro cambio modificó este proyecto. Vuelve a abrirlo e inténtalo de nuevo.');return fromRow(data[0]);
  }
  const {data,error}=await supabase.from('roi_projects').insert({id:p.id,...row}).select(cols).single();if(error)throw error;return fromRow(data);
 },
 async remove(id){const {error}=await supabase.from('roi_projects').delete().eq('id',id);if(error)throw error;},
};

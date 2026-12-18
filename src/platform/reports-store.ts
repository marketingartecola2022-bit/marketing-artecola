import {supabase} from './supabase';

// Reportes consolidados que llegan desde otras fuentes (portal de vouchers, hojas de clientes).
// Cada carga es una "foto" (snapshot) inmutable: se agrega una nueva, nunca se sobrescribe.
export type Snapshot<T=any>={id:string;kind:string;subject:string;period_start:string|null;period_end:string|null;data:T;source:string;created_at:string};

export interface ReportsStore{
 latest<T=any>(kind:string,subject?:string):Promise<Snapshot<T>|null>;
 list(kind:string,subject?:string):Promise<Pick<Snapshot,'id'|'subject'|'period_start'|'period_end'|'created_at'>[]>;
 get<T=any>(id:string):Promise<Snapshot<T>|null>;
 add(s:Omit<Snapshot,'id'|'created_at'>):Promise<void>;
}

export const reportsStore:ReportsStore={
 async latest(kind,subject){
  let q=supabase.from('report_snapshots').select('*').eq('kind',kind);
  if(subject)q=q.eq('subject',subject);
  const {data,error}=await q.order('period_end',{ascending:false}).order('created_at',{ascending:false}).limit(1).maybeSingle();
  if(error)throw error;return data;},
 async list(kind,subject){
  let q=supabase.from('report_snapshots').select('id,subject,period_start,period_end,created_at').eq('kind',kind);
  if(subject)q=q.eq('subject',subject);
  const {data,error}=await q.order('period_end',{ascending:false}).order('created_at',{ascending:false}).limit(60);
  if(error)throw error;return data||[];},
 async get(id){const {data,error}=await supabase.from('report_snapshots').select('*').eq('id',id).maybeSingle();if(error)throw error;return data;},
 async add(s){const {error}=await supabase.from('report_snapshots').insert(s);if(error)throw error;},
};

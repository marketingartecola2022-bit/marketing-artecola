import {supabase} from './supabase';

// Agencia interna: pedidos de piezas y comunicados que producen los agentes de IA y aprueba solo el Jefe de Marketing.
export const STATUSES=['Recibida','Formalizada','Con el equipo IA','Por aprobar','Cambios solicitados','Entregada','Rechazada'] as const;
export type Status=typeof STATUSES[number];
export const OPEN:Status[]=['Recibida','Formalizada','Con el equipo IA','Por aprobar','Cambios solicitados'];
export const AREAS=['Gerencia General','Gerencia Comercial','Desarrollo Humano (DH)','Ventas B2B','Ventas B2C / Canal tradicional','Trade Marketing','Producción / Planta','Administración y Finanzas','Otra área'];
export const BRANDS=['Artecola (corporativo)','Afix','WP PRO'];
export const PRIORITIES=['Baja','Normal','Alta','Urgente'] as const;
export const SLA_DAYS:Record<string,number>={Urgente:1,Alta:2,Normal:5,Baja:10};

export type Field={k:string;label:string;type?:'text'|'textarea'|'select';options?:string[];placeholder?:string;required?:boolean};
export const TYPES:{id:string;label:string;hint:string;fields:Field[]}[]=[
 {id:'comunicado',label:'Comunicado interno / DH',hint:'Avisos, bienvenidas, fechas especiales, seguridad',fields:[
  {k:'publico',label:'¿A quién va dirigido?',type:'select',options:['Todo Artecola Perú','Oficina Lima','Planta','Fuerza de ventas','Gerencias'],required:true},
  {k:'canales',label:'Canal de difusión',type:'select',options:['Correo','WhatsApp','Pantallas / mural','Correo + WhatsApp','Todos'],required:true},
  {k:'texto_base',label:'Texto base o puntos clave',type:'textarea',placeholder:'Lo que tiene que decir sí o sí (nombres, fechas, lugar, horario)',required:true}]},
 {id:'pieza',label:'Pieza gráfica',hint:'Afiches, banners, firmas, invitaciones',fields:[
  {k:'formato',label:'Formato y medidas',placeholder:'Ej. A4 vertical, 1080×1350, banner 2×1 m',required:true},
  {k:'uso',label:'Dónde se usará',placeholder:'Ej. feria ferretera, oficina, correo a clientes',required:true},
  {k:'textos',label:'Textos que debe llevar',type:'textarea'}]},
 {id:'redes',label:'Publicación en redes',hint:'Post, carrusel o historia',fields:[
  {k:'red',label:'Red social',type:'select',options:['LinkedIn','Facebook','Instagram','TikTok','Varias'],required:true},
  {k:'objetivo',label:'Objetivo',placeholder:'Ej. anunciar lanzamiento, reclutar, reconocer al equipo',required:true}]},
 {id:'video',label:'Video (Reel / TikTok)',hint:'Guion y piezas para video corto',fields:[
  {k:'duracion',label:'Duración',type:'select',options:['15 s','30 s','60 s','Más de 1 min'],required:true},
  {k:'material',label:'Material disponible',placeholder:'Ej. fotos de planta, testimonios, nada aún'}]},
 {id:'pop',label:'Material punto de venta',hint:'Habladores, stoppers, exhibidores',fields:[
  {k:'tienda',label:'Cliente / tiendas',placeholder:'Ej. Sodimac, ferreterías Caquetá',required:true},
  {k:'cantidad',label:'Cantidad aproximada',placeholder:'Ej. 50 habladores'}]},
 {id:'presentacion',label:'Presentación / reporte',hint:'Decks para clientes o gerencia',fields:[
  {k:'audiencia',label:'Audiencia',placeholder:'Ej. comité de gerencia, cliente Promart',required:true},
  {k:'laminas',label:'N.º aproximado de láminas',placeholder:'Ej. 10'}]},
];
export const DH_TEMPLATES=[
 {t:'Bienvenida a nuevo colaborador',type:'comunicado',area:'Desarrollo Humano (DH)',f:{publico:'Todo Artecola Perú',canales:'Correo + WhatsApp',texto_base:'Nombre:\nPuesto y área:\nFecha de ingreso:\nUn dato para presentarlo:'}},
 {t:'Cumpleaños del mes',type:'comunicado',area:'Desarrollo Humano (DH)',f:{publico:'Todo Artecola Perú',canales:'Pantallas / mural',texto_base:'Mes:\nLista de cumpleañeros (nombre y fecha):'}},
 {t:'Aniversario laboral',type:'comunicado',area:'Desarrollo Humano (DH)',f:{publico:'Todo Artecola Perú',canales:'Correo',texto_base:'Nombre:\nAños en Artecola:\nÁrea:'}},
 {t:'Aviso de seguridad',type:'comunicado',area:'Producción / Planta',f:{publico:'Planta',canales:'Pantallas / mural',texto_base:'Tema de seguridad:\nQué deben hacer:\nDesde cuándo:'}},
 {t:'Feriado / horario especial',type:'comunicado',area:'Desarrollo Humano (DH)',f:{publico:'Todo Artecola Perú',canales:'Todos',texto_base:'Fecha:\nHorario de oficina y planta:\nTurnos de guardia:'}},
 {t:'Café Transformador',type:'comunicado',area:'Desarrollo Humano (DH)',f:{publico:'Oficina Lima',canales:'Correo + WhatsApp',texto_base:'Fecha y hora:\nTema / invitado:\nLugar:'}},
];

export const AGENTS=[
 {id:'coordinador',name:'Artecola Perú',role:'Coordinador',does:'Plan, prioridad y fecha de entrega',color:'#74119e'},
 {id:'lucia',name:'Lucía',role:'Redactora',does:'Textos, titulares y versión por canal',color:'#c93f3f'},
 {id:'bruno',name:'Bruno',role:'Diseñador',does:'Brief visual, medidas y revisión de marca',color:'#4d7dba'},
 {id:'vale',name:'Vale',role:'Community / difusión',does:'Plan de difusión y programación',color:'#0e7d85'},
 {id:'sofia',name:'Sofía',role:'Analista',does:'Cómo medir el resultado',color:'#e49340'},
] as const;

export type Draft={agent:string;title:string;content:string;created_at:string;round:number};
export type Event={at:string;who:string;kind:'estado'|'comentario'|'nota';text:string};
export type Req={id:string;seq:number;created_at:string;requester_email:string;requester_name:string;area:string;type:string;brand:string;title:string;detail:string;fields:Record<string,string>;due_date:string;priority:string;status:Status;attachments:string[];drafts:Draft[];events:Event[];coordinator_notes:string|null;delivered_at:string|null};
export type NewReq=Pick<Req,'area'|'type'|'brand'|'title'|'detail'|'fields'|'due_date'|'priority'>&{id:string};

export interface AgencyStore{
 mine():Promise<Req[]>;
 all():Promise<Req[]>;
 create(r:NewReq):Promise<number>;
 comment(id:string,text:string):Promise<void>;
 decide(id:string,action:'formalizar'|'aprobar'|'cambios'|'rechazar',note:string):Promise<void>;
}

const SEL='*,events:agency_events(at,who,kind,text),drafts:agency_drafts(agent,title,content,created_at,round)';
export const agencyStore:AgencyStore={
 async mine(){const {data:u}=await supabase.auth.getUser();const {data,error}=await supabase.from('agency_requests').select(SEL).eq('requester_id',u.user?.id).order('seq',{ascending:false});if(error)throw error;return data as Req[];},
 async all(){const {data,error}=await supabase.from('agency_requests').select(SEL).order('seq',{ascending:false}).limit(300);if(error)throw error;return data as Req[];},
 async create(r){const {data,error}=await supabase.rpc('agency_request_create',{p_id:r.id,p_area:r.area,p_type:r.type,p_brand:r.brand,p_title:r.title,p_detail:r.detail,p_fields:r.fields,p_due:r.due_date,p_priority:r.priority});if(error)throw error;return data as number;},
 async comment(id,text){const {error}=await supabase.rpc('agency_request_comment',{p_id:id,p_text:text});if(error)throw error;},
 async decide(id,action,note){const {error}=await supabase.rpc('agency_request_decide',{p_id:id,p_action:action,p_note:note});if(error)throw error;},
};

export const code=(n:number)=>'PZA-'+String(n).padStart(4,'0');
export const typeLabel=(t:string)=>TYPES.find(x=>x.id===t)?.label||t;
export function addBusinessDays(from:string,days:number){const d=new Date(from);let n=0;while(n<days){d.setDate(d.getDate()+1);const w=d.getDay();if(w!==0&&w!==6)n++;}return d.toISOString().slice(0,10);}
export function deadline(r:Req){const sla=addBusinessDays(r.created_at,SLA_DAYS[r.priority]||5);return r.due_date&&r.due_date<sla?r.due_date:sla;}
export function daysLeft(r:Req,today=new Date().toISOString().slice(0,10)){return Math.round((Date.parse(deadline(r))-Date.parse(today))/864e5);}
export const STEP:Record<Status,number>={'Recibida':0,'Formalizada':1,'Con el equipo IA':2,'Cambios solicitados':2,'Por aprobar':3,'Entregada':4,'Rechazada':4};
export function briefText(r:Req){
 const t=TYPES.find(x=>x.id===r.type);
 return [`SOLICITUD FORMAL ${code(r.seq)} · ${typeLabel(r.type)} · ${r.brand}`,`Pedido: ${r.title}`,`Área: ${r.area} · Solicita: ${r.requester_name} (${r.requester_email})`,`Prioridad: ${r.priority} · Necesita para: ${r.due_date||'sin fecha'} · Entrega comprometida: ${deadline(r)}`,'',...(t?.fields||[]).filter(f=>r.fields[f.k]).map(f=>`${f.label}: ${r.fields[f.k]}`),'',`Detalle: ${r.detail}`,r.coordinator_notes?`\nIndicaciones del Jefe de Marketing: ${r.coordinator_notes}`:'',
  '\nEquipo: Coordinador (plan), Lucía (textos), Bruno (brief visual), Vale (difusión), Sofía (medición). Aprueba: NickT., Jefe de Marketing.'].join('\n');
}

// Supabase simulado SOLO para la vista previa publicada: datos de ejemplo en memoria.
const now=new Date().toISOString();
declare const __ROLE__:string;
const COLAB=__ROLE__==='user';
const USER={id:'u1',email:COLAB?'paola.rios@artecola.com.pe':'nick.torres@artecola.com.pe',aud:'authenticated',role:'authenticated',user_metadata:{},app_metadata:{},created_at:now};
const SESSION={access_token:'demo',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,refresh_token:'demo',user:USER};
const ITEMS:[string,string,number,number][]=[['Lapiceros','Papelería',100,450],['Llaveros','Merchandising',100,350],['Polos','Textiles',50,250],['Mochilas','Textiles',10,50],['Agendas','Papelería',20,128],['Roll Screen U','Exhibición',1,1],['Backing Afix','Exhibición',1,1],['Roll Screen Afix','Exhibición',1,1],['Roll Screen Artecola','Exhibición',1,1],['Posit','Papelería',50,200],['Pesceras','Exhibición',1,5],['Muestras de melamina','Muestras',10,50]];
const db:Record<string,any[]>={
 merch_items:ITEMS.map(([name,category,minimum],i)=>({id:'i'+i,code:'MKT-'+String(i+1).padStart(3,'0'),name,name_key:name.toLowerCase(),category,unit:'unidad',minimum,location_id:i<3?['A','C','B'][i]:null,notes:'Inventario desde el 1 de diciembre de 2026.',version:1,created_at:now})),
 merch_movements:[],merch_locations:[['A','Papelería',2,2,'#0c7c86'],['B','Textiles',2,7,'#7160aa'],['C','Merchandising',2,12,'#e49340'],['D','Exhibición',14,2,'#4d7dba'],['E','Muestras',14,7,'#57977c'],['F','Reserva',14,12,'#8696a6']].map(([id,name,x,y,color])=>({id,name,x,y,width:4,depth:2,color})),
 merch_people:['Daniel Alarcon:B2B','Kelly Serna:B2B','Erika Asmat:B2B','Nick Torres:B2C','Yeison Vilchez:B2C','Fabio Marinho:B2C'].map((s,i)=>({id:'p'+i,name:s.split(':')[0],business:s.split(':')[1]})),
 merch_requests:[{id:'r1',seq:1,item_id:'i0',user_id:'u2',requester_name:'Kelly Serna',requester_email:'kelly.serna@artecola.com.pe',business:'B2B',quantity:40,reason:'Capacitación calzado Trujillo',status:'PENDIENTE',created_at:'2026-12-03T15:10:00Z',decision_note:null,handled_by:null}],
 audit:[],profiles:[{id:'u1',email:USER.email,full_name:COLAB?'Paola Ríos':'Nick Torres',business:COLAB?'Artecola':'B2C',created_at:'2026-12-01T13:00:00Z'},{id:'u2',email:'kelly.serna@artecola.com.pe',full_name:'Kelly Serna',business:'B2B',created_at:'2026-12-02T14:30:00Z'}],
 admin_emails:COLAB?[]:[{email:USER.email}],
 campaigns:[{id:'c1',name:'Activación Afix PVC · Sodimac',place:'Tiendas Sodimac Lima',active:true,max_spins_per_phone:1,created_at:'2026-12-01T10:00:00Z'}],
 prizes:[['Lapicero Afix','#74119e',5,120,true],['Afix 2 oz gris','#143852',2,40,true],['Afix 2 oz dorado','#e49340',2,40,true],['Afix 2 oz azul','#4d7dba',2,40,true],['Sigue participando','#c93f3f',4,null,false]].map(([name,color,weight,stock,is_prize],i)=>({id:'z'+i,campaign_id:'c1',name,color,weight,stock,is_prize,sort:i})),
 leads:[],spins:[],
 materials:[['Catálogo Afix 2027','Catálogo','Afix','catalogo-afix-2027.pdf','application/pdf',8400000],['Post Día del Gasfitero','Post RRSS','Afix','post-gasfitero.png','image/png',900000],['Ficha técnica WP PRO Sellador','Ficha técnica','WP PRO','ficha-wp-pro.pdf','application/pdf',420000],['Afiche góndola Sodimac','Material POP','Afix','afiche.pdf','application/pdf',2100000]].map(([title,category,brand,file_name,mime,size_bytes],i)=>({id:'m'+i,title,description:'',category,brand,kind:'archivo',file_path:'demo/'+file_name,file_name,mime,size_bytes,external_url:null,published:true,created_at:'2026-12-0'+(i+1)+'T15:00:00Z'})),
};
let seq=0;const mv=(item:string,type:string,q:number,date:string,person:string,business:string,reason:string)=>db.merch_movements.push({id:'mv'+(++seq),seq,item_id:item,type,quantity:q,delta:['SALIDA','AJUSTE_NEGATIVO'].includes(type)?-q:q,occurred_at:date,person,business,reason,notes:'',actor:USER.email,source:'Plataforma',created_at:date});
ITEMS.forEach(([, , ,q],i)=>mv('i'+i,'ENTRADA',q,'2026-12-01T14:00:00Z','Nick Torres','Sin clasificar','Conteo físico 1 de diciembre (ejemplo)'));
mv('i4','SALIDA',22,'2026-12-02T16:00:00Z','Kelly Serna','B2B','Capacitación calzado');mv('i1','SALIDA',150,'2026-12-03T11:00:00Z','Erika Asmat','B2B','Feria ferretera');
[['Ana','Pérez','Ate','Lapicero Afix'],['Luis','Rojas','San Miguel','Sigue participando'],['Rosa','Quispe','Surco','Afix 2 oz azul'],['Jorge','Salas','Comas','Lapicero Afix'],['Carla','Mendoza','Los Olivos','Afix 2 oz dorado']].forEach(([f,l,d,p],i)=>{const id='l'+i;db.leads.push({id,seq:i+1,campaign_id:'c1',first_name:f,last_name:l,phone:'98765431'+i,email:null,district:d,interest:'Adhesivos para PVC',promoter:'Andrea Apaza',consent:true,created_at:`2026-12-0${2+(i%3)}T1${i}:00:00Z`});db.spins.push({id:i+1,lead_id:id,campaign_id:'c1',prize_name:p,is_prize:p!=='Sigue participando',created_at:now});});

const stock=(id:string)=>db.merch_movements.filter(m=>m.item_id===id).reduce((a,m)=>a+m.delta,0);
function embed(table:string,r:any){
 if(table==='merch_movements'){const i=db.merch_items.find(x=>x.id===r.item_id);return {...r,merch_items:{name:i?.name,code:i?.code}};}
 if(table==='merch_requests'){const i=db.merch_items.find(x=>x.id===r.item_id);return {...r,merch_items:{name:i?.name,unit:i?.unit}};}
 if(table==='leads')return {...r,campaigns:{name:db.campaigns.find(c=>c.id===r.campaign_id)?.name},spins:db.spins.filter(s=>s.lead_id===r.id)};
 return r;
}
class Q{filters:((r:any)=>boolean)[]=[];op='select';payload:any=null;head=false;count=false;one:''|'single'|'maybe'='';lim=0;ord:[string,boolean][]=[];sel=false;
 constructor(public t:string){}
 select(_c?:string,o?:any){this.sel=true;if(this.op==='select'){this.head=!!o?.head;this.count=!!o?.count;}return this;}
 eq(c:string,v:any){this.filters.push(r=>r[c]===v);return this;} gte(c:string,v:any){this.filters.push(r=>r[c]>=v);return this;}
 order(c:string,o?:any){this.ord.push([c,o?.ascending!==false]);return this;} limit(n:number){this.lim=n;return this;}
 single(){this.one='single';return this;} maybeSingle(){this.one='maybe';return this;}
 insert(p:any){this.op='insert';this.payload=Array.isArray(p)?p:[p];return this;} update(p:any){this.op='update';this.payload=p;return this;} delete(){this.op='delete';return this;}
 run(){const T=(db[this.t]||=[]);const match=(r:any)=>this.filters.every(f=>f(r));
  if(this.op==='insert'){const rows=this.payload.map((p:any)=>({id:p.id||crypto.randomUUID(),created_at:now,...p}));T.push(...rows);return this.out(rows);}
  if(this.op==='update'){const rows=T.filter(match);rows.forEach(r=>Object.assign(r,this.payload));return this.out(rows);}
  if(this.op==='delete'){db[this.t]=T.filter(r=>!match(r));return {data:null,error:null};}
  let rows=T.filter(match).map(r=>embed(this.t,r));
  for(const [c,asc] of [...this.ord].reverse())rows=[...rows].sort((a,b)=>(a[c]>b[c]?1:a[c]<b[c]?-1:0)*(asc?1:-1));
  if(this.lim)rows=rows.slice(0,this.lim);
  if(this.head)return {data:null,error:null,count:rows.length};return this.out(rows);}
 out(rows:any[]){const data=JSON.parse(JSON.stringify(rows));if(this.one)return {data:data[0]??null,error:this.one==='single'&&!data.length?{message:'No encontrado'}:null,count:data.length};return {data,error:null,count:data.length};}
 then(res:any,rej:any){return Promise.resolve(this.run()).then(res,rej);}
}
async function rpc(fn:string,a:any={}){
 const ok=(data:any)=>({data,error:null}),err=(m:string)=>({data:null,error:{message:m}});
 if(fn==='is_admin')return ok(!COLAB);
 if(fn==='merch_catalog')return ok(db.merch_items.map(i=>{const s=stock(i.id);return {id:i.id,name:i.name,unit:i.unit,category:i.category,stock:s,status:s===0?'Agotado':s<=i.minimum?'Por reponer':'Disponible'};}).sort((a,b)=>a.name.localeCompare(b.name)));
 if(fn==='merch_register_movement'){if(db.merch_movements.some(m=>m.id===a.p_id))return ok('duplicado');const d=['SALIDA','AJUSTE_NEGATIVO'].includes(a.p_type)?-a.p_qty:a.p_qty;if(stock(a.p_item)+d<0)return err('Stock insuficiente. Disponible: '+stock(a.p_item)+'.');db.merch_movements.push({id:a.p_id,seq:++seq,item_id:a.p_item,type:a.p_type,quantity:a.p_qty,delta:d,occurred_at:a.p_occurred,person:a.p_person,business:a.p_business,reason:a.p_reason,notes:a.p_notes,actor:USER.email,source:'Plataforma',created_at:now});return ok('ok');}
 if(fn==='merch_request_decide'){const r=db.merch_requests.find(x=>x.id===a.p_id);if(!r||r.status!=='PENDIENTE')return err('Esta solicitud ya fue atendida.');if(a.p_action==='reject'){Object.assign(r,{status:'RECHAZADA',decision_note:a.p_note,handled_by:USER.email});return ok('rechazada');}if(stock(r.item_id)<r.quantity)return err('No hay stock suficiente.');db.merch_movements.push({id:'request:'+r.id,seq:++seq,item_id:r.item_id,type:'SALIDA',quantity:r.quantity,delta:-r.quantity,occurred_at:new Date().toISOString(),person:r.requester_name,business:r.business,reason:r.reason,notes:a.p_note,actor:USER.email,source:'Solicitud SOL-'+String(r.seq).padStart(5,'0'),created_at:now});Object.assign(r,{status:'ENTREGADA',decision_note:a.p_note,handled_by:USER.email});return ok('entregada');}
 if(fn==='merch_request_create'){const s=db.merch_requests.length+1;db.merch_requests.push({id:a.p_id,seq:s,item_id:a.p_item,user_id:'u1',requester_name:'Nick Torres',requester_email:USER.email,business:a.p_business,quantity:a.p_qty,reason:a.p_reason,status:'PENDIENTE',created_at:new Date().toISOString(),decision_note:null});return ok(s);}
 if(fn==='public_campaigns')return ok(db.campaigns.filter(c=>c.active).map(c=>({id:c.id,name:c.name,place:c.place,slices:db.prizes.filter(p=>p.campaign_id===c.id&&(p.weight>0||!p.is_prize)).map(p=>({name:p.name,color:p.color,is_prize:p.is_prize}))})));
 if(fn==='register_lead_and_spin'){const av=db.prizes.filter(p=>p.weight>0&&(p.stock==null||p.stock>0));const tot=av.reduce((x,p)=>x+p.weight,0);let pick=Math.random()*tot,ch:any=null;for(const p of av){pick-=p.weight;if(pick<0){ch=p;break;}}if(ch?.stock!=null)ch.stock--;const n=db.leads.length+1;db.leads.push({id:a.p_id,seq:n,campaign_id:a.p_campaign,first_name:a.p_first,last_name:a.p_last,phone:a.p_phone,email:a.p_email||null,district:a.p_district,interest:a.p_interest,promoter:a.p_promoter,consent:true,created_at:new Date().toISOString()});db.spins.push({id:n,lead_id:a.p_id,campaign_id:a.p_campaign,prize_name:ch?.name||'Gracias por participar',is_prize:!!ch?.is_prize,created_at:now});return ok({code:'LEAD-'+String(n).padStart(5,'0'),prize:ch?.name||'Gracias por participar',is_prize:!!ch?.is_prize});}
 return err('No disponible en la vista previa.');
}
export const supabase:any={
 auth:{getSession:async()=>({data:{session:SESSION}}),getUser:async()=>({data:{user:USER}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),signOut:async()=>({error:null}),signInWithPassword:async()=>({error:null}),signUp:async()=>({data:{session:SESSION},error:null}),resetPasswordForEmail:async()=>({error:null}),updateUser:async()=>({error:null})},
 from:(t:string)=>new Q(t),rpc,
 storage:{from:()=>({createSignedUrls:async()=>({data:[]}),createSignedUrl:async()=>({data:{signedUrl:''},error:null}),upload:async()=>({error:{message:'La subida de archivos no está disponible en la vista previa.'}}),remove:async()=>({error:null})})},
};
export const SUPABASE_URL='',SUPABASE_KEY='',ARTECOLA_DOMAIN='@artecola.com.pe';
export const isArtecolaEmail=(e:string)=>e.trim().toLowerCase().endsWith(ARTECOLA_DOMAIN);
export const siteUrl=()=>location.origin+location.pathname;
export function errText(e:any,f='No se pudo completar la operación.'){return String(e?.message||e||f);}

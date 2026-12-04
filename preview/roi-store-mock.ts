// Vista previa: proyectos de ROI en memoria (y en este navegador si se puede).
import type {RoiStore} from '../src/platform/roi';
import type {RoiProject} from '../src/platform/roi-calc';
const empty=()=>({sales_plan:null,sales_real:null,mcl_override:null,opex:null});
const SEED:RoiProject[]=[
 {id:'a1b2c3d4-0000-4000-8000-000000000001',client:'Sodimac',name:'Mueble de cabeceras + acción web',status:'Propuesta',start_month:'2026-12',mcl_pct:40,annual_rate:12,
  investments:[{concept:'Mueble para las cabeceras',amount:10230,month:0},{concept:'Acción de Marketing productos web Sodimac',amount:5000,month:0}],
  months:[28532,11413,11413].map(v=>({...empty(),sales_plan:v})),notes:'Primer empuje en el mes 1 y pedidos mensuales desde el mes 2. Montos sin IGV.',version:1},
 {id:'a1b2c3d4-0000-4000-8000-000000000002',client:'Representaciones Martin',name:'Proyecto piloto (por definir)',status:'Propuesta',start_month:'2026-12',mcl_pct:40,annual_rate:12,
  investments:[{concept:'',amount:0,month:0}],months:Array.from({length:6},empty),notes:'Completar inversión y ventas incrementales esperadas.',version:1}];
const KEY='ma-roi-preview-v1';
let db:RoiProject[]=(()=>{try{const v=localStorage.getItem(KEY);if(v)return JSON.parse(v);}catch{}return SEED;})();
const write=()=>{try{localStorage.setItem(KEY,JSON.stringify(db));}catch{}};
export const supabaseRoiStore:RoiStore={
 async list(){return structuredClone(db);},
 async save(p){const s={...structuredClone(p),version:(p.version||0)+1};db=db.some(x=>x.id===p.id)?db.map(x=>x.id===p.id?s:x):[...db,s];write();return s;},
 async remove(id){db=db.filter(x=>x.id!==id);write();},
};

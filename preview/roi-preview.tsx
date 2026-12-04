import {createRoot} from 'react-dom/client';
import '../src/app/globals.css';
import '../src/app/mobile.css';
import '../src/platform/platform.css';
import logo from '../public/artecola-logo.png';
import PeruTheme from '../src/app/peru-theme';
import RoiProjects,{type RoiStore} from '../src/platform/roi';
import type {RoiProject} from '../src/platform/roi-calc';
import {Calculator,ChevronRight} from 'lucide-react';

const empty=()=>({sales_plan:null,sales_real:null,mcl_override:null,opex:null});
const SEED:RoiProject[]=[
 {id:'a1b2c3d4-0000-4000-8000-000000000001',client:'Sodimac',name:'Mueble de cabeceras + acción web',status:'Propuesta',start_month:'2026-12',mcl_pct:40,annual_rate:12,
  investments:[{concept:'Mueble para las cabeceras',amount:10230,month:0},{concept:'Acción de Marketing productos web Sodimac',amount:5000,month:0}],
  months:[28532,11413,11413].map(v=>({...empty(),sales_plan:v})),notes:'Primer empuje en el mes 1 y pedidos mensuales desde el mes 2. Montos sin IGV.',version:1},
 {id:'a1b2c3d4-0000-4000-8000-000000000002',client:'Representaciones Martin',name:'Proyecto piloto (por definir)',status:'Propuesta',start_month:'2026-12',mcl_pct:40,annual_rate:12,
  investments:[{concept:'',amount:0,month:0}],months:Array.from({length:6},empty),notes:'Completar inversión y ventas incrementales esperadas.',version:1}];
const KEY='roi-preview-v1';
const read=():RoiProject[]=>{try{const v=localStorage.getItem(KEY);if(v)return JSON.parse(v);}catch{}return SEED;};
const write=(l:RoiProject[])=>{try{localStorage.setItem(KEY,JSON.stringify(l));}catch{}};
let db=read();
const store:RoiStore={
 async list(){return structuredClone(db);},
 async save(p){const saved={...structuredClone(p),version:(p.version||0)+1};db=db.some(x=>x.id===p.id)?db.map(x=>x.id===p.id?saved:x):[...db,saved];write(db);return saved;},
 async remove(id){db=db.filter(x=>x.id!==id);write(db);},
};
function Shell(){return <div className="app-shell admin-shell roi-preview-shell"><div className="main-wrap" style={{marginLeft:0}}><header className="topbar"><div className="breadcrumb"><img src={logo} alt="Artecola" style={{height:26}}/><ChevronRight size={14}/><span>Marketing Artecola · ROI de proyectos</span></div><div className="top-right"><PeruTheme/><span className="business-tag"><Calculator size={12}/> Vista previa</span></div></header><main><RoiProjects store={store}/><footer className="footer"><span>Artecola Perú · Marketing Artecola</span><span>Vista previa: los cambios se guardan solo en este navegador</span></footer></main></div></div>;}
createRoot(document.getElementById('root')!).render(<Shell/>);

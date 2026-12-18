// Vista previa: reportes consolidados con datos reales agregados (vouchers 7–13 dic 2026 y hoja de Martin del 17 dic 2026).
import type {ReportsStore,Snapshot} from '../src/platform/reports-store';
import vouchers from './data/vouchers-week.json';
import martin from './data/martin.json';
const at='2026-12-17T14:00:00Z';
const SNAPS:Snapshot[]=[
 {id:'v1',kind:'vouchers_semanal',subject:'Afix PVC · Sodimac',period_start:vouchers.semana_inicio,period_end:vouchers.semana_fin,data:vouchers,source:'Reporte semanal',created_at:at},
 {id:'k1',kind:'cliente_clave',subject:'Representaciones Martin',period_start:'2026-12-17',period_end:'2026-12-17',data:martin,source:'Google Sheets',created_at:at},
];
export const reportsStore:ReportsStore={
 async latest(kind,subject){return SNAPS.find(s=>s.kind===kind&&(!subject||s.subject===subject))||null;},
 async list(kind,subject){return SNAPS.filter(s=>s.kind===kind&&(!subject||s.subject===subject));},
 async get(id){return SNAPS.find(s=>s.id===id)||null;},
 async add(){throw new Error('No disponible en la vista previa.');},
};

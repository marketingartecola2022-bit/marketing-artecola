// Motor de cálculo del ROI de proyectos de marketing (montos en S/ sin IGV).
// Convención: mes 0 = inversión; meses 1..N = flujo generado por el proyecto.

export type Investment={concept:string;amount:number;month:number};
export type MonthInput={sales_plan:number|null;sales_real:number|null;mcl_override:number|null;opex:number|null};
export type RoiProject={
 id:string;client:string;name:string;status:'Propuesta'|'Aprobado'|'En curso'|'Cerrado';
 start_month:string; // AAAA-MM del mes 0
 mcl_pct:number;      // margen de contribución, % de las ventas incrementales
 annual_rate:number;  // costo de oportunidad anual (%) para el VAN
 investments:Investment[];months:MonthInput[];notes:string;updated_at?:string;version?:number};
export type Mode='plan'|'real';
export type Row={month:number;label:string;sales:number;mcl:number;opex:number;capex:number;fcf:number;cum:number;roi:number|null;isReal:boolean};
export type Result={rows:Row[];investment:number;totalSales:number;totalMcl:number;finalCum:number;finalRoi:number|null;
 payback:{month:number;exact:number;day:number;date:string}|null;breakEvenSales:number|null;salesToGo:number|null;npv:number;irrAnnual:number|null;realMonths:number};

const MONTHS=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
export function monthLabel(start:string,m:number){const [y,mo]=start.split('-').map(Number);if(!y||!mo)return 'Mes '+m;const d=new Date(y,mo-1+m,1);return `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;}
const n=(v:any)=>typeof v==='number'&&Number.isFinite(v)?v:0;

export function calc(p:RoiProject,mode:Mode='plan',salesFactor=1):Result{
 const pct=n(p.mcl_pct)/100,H=p.months.length;
 const investment=p.investments.reduce((a,i)=>a+n(i.amount),0);
 const rows:Row[]=[];let cum=0,realMonths=0;
 for(let m=0;m<=H;m++){
  const inp=m>0?p.months[m-1]:null;
  const real=mode==='real'&&inp?.sales_real!=null;if(real)realMonths++;
  const sales=inp?(real?n(inp.sales_real):n(inp.sales_plan)*salesFactor):0;
  // El MCL manual solo ajusta la proyección; con venta real se usa venta real × % MCL.
  const mcl=inp?(!real&&inp.mcl_override!=null?n(inp.mcl_override)*salesFactor:sales*pct):0;
  const opex=inp?n(inp.opex):0;
  const capex=p.investments.filter(i=>(i.month||0)===m).reduce((a,i)=>a+n(i.amount),0);
  const fcf=mcl-opex-capex;cum+=fcf;
  rows.push({month:m,label:m===0?'Inversión':monthLabel(p.start_month,m),sales,mcl,opex,capex,fcf,cum,roi:investment>0?cum/investment:null,isReal:real});
 }
 // Recuperación: primer mes en que el acumulado pasa de negativo a ≥ 0 (con fracción del mes).
 let payback:Result['payback']=null;
 for(let i=1;i<rows.length;i++){const prev=rows[i-1].cum,cur=rows[i].cum;
  if(prev<0&&cur>=0&&rows[i].fcf>0){const frac=-prev/rows[i].fcf,exact=rows[i].month-1+frac,day=Math.min(30,Math.max(1,Math.ceil(frac*30)));payback={month:rows[i].month,exact,day,date:rows[i].label};break;}}
 const totalSales=rows.reduce((a,r)=>a+r.sales,0),totalMcl=rows.reduce((a,r)=>a+r.mcl,0),last=rows[rows.length-1];
 const opexTotal=rows.reduce((a,r)=>a+r.opex,0);
 const breakEvenSales=pct>0?(investment+opexTotal)/pct:null;
 const r=Math.pow(1+n(p.annual_rate)/100,1/12)-1;
 const npv=rows.reduce((a,row)=>a+row.fcf/Math.pow(1+r,row.month),0);
 return {rows,investment,totalSales,totalMcl,finalCum:last.cum,finalRoi:last.roi,payback,breakEvenSales,salesToGo:breakEvenSales!=null?Math.max(0,breakEvenSales-totalSales):null,npv,irrAnnual:irr(rows.map(r=>r.fcf)),realMonths};
}

/** TIR mensual por bisección, devuelta como tasa anual efectiva. */
function irr(flows:number[]){
 const f=(r:number)=>flows.reduce((a,c,i)=>a+c/Math.pow(1+r,i),0);
 if(!flows.some(x=>x<0)||!flows.some(x=>x>0))return null;
 let lo=-0.99,hi=10;if(f(lo)*f(hi)>0)return null;
 for(let k=0;k<200;k++){const mid=(lo+hi)/2;if(f(lo)*f(mid)<=0)hi=mid;else lo=mid;}
 const m=(lo+hi)/2;return Math.pow(1+m,12)-1;
}

export const soles=(v:number,dec=0)=>(v<0?'-':'')+'S/ '+new Intl.NumberFormat('es-PE',{minimumFractionDigits:dec,maximumFractionDigits:dec}).format(Math.abs(v));
export const pctFmt=(v:number|null,dec=1)=>v==null?'—':new Intl.NumberFormat('es-PE',{minimumFractionDigits:dec,maximumFractionDigits:dec}).format(v*100)+'%';

export function emptyProject(client:string,name:string,start:string):RoiProject{
 return {id:crypto.randomUUID(),client,name,status:'Propuesta',start_month:start,mcl_pct:40,annual_rate:12,investments:[{concept:'',amount:0,month:0}],months:Array.from({length:6},()=>({sales_plan:null,sales_real:null,mcl_override:null,opex:null})),notes:''};
}

export function approvalMessage(p:RoiProject,res:Result,approver='@FABIO MARINHO DE SOUSA'){
 const inv=p.investments.filter(i=>n(i.amount)>0).map(i=>`${i.concept||'Inversión'}: ${soles(i.amount,2)} + IGV`).join('\n');
 const pb=res.payback?`Recuperamos la inversión en el mes ${res.payback.month} (${res.payback.date}, aprox. día ${res.payback.day}).`:`Con la proyección actual no se recupera la inversión en ${p.months.length} meses: faltan ${soles(res.salesToGo||0)} en ventas incrementales.`;
 return `Hola ${approver}\nAdjunto el ROI de ${p.name} (${p.client}).\n${inv}\nInversión total: ${soles(res.investment,2)} + IGV.\n\nCon un MCL de ${p.mcl_pct}% sobre ventas incrementales de ${soles(res.totalSales)} en ${p.months.length} meses, el flujo acumulado llega a ${soles(res.finalCum)} y el ROI acumulado a ${pctFmt(res.finalRoi)}.\n${pb}\n\nTu apoyo con el OK ${approver}.`;
}

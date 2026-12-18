import {useEffect,useMemo,useState} from 'react';
import {Building2,Boxes,TrendingUp,TrendingDown,AlertTriangle,PackageX,Search,Download,CalendarDays,Info,Plus,Warehouse,Hammer} from 'lucide-react';
import type {ReportsStore,Snapshot} from './reports-store';
import {num,csv} from './util';

// Foto de la hoja que comparte el cliente (sell-out y stock por SKU de productos Artecola).
export type KeySku={code:string;desc:string;unit:string;abc:string;share:string;status:string;estado:string;stock:Record<string,number>;stock_total:number;prom:number;series:number[];current:number;current_by_sede:Record<string,number>};
export type KeyAccount={client:string;segment:string;taken_at:string;source:string;stock_date:string;current_label:string;current_month?:string;months:string[];skus:KeySku[]};

const FAMILIES:[RegExp,string][]=[[/PL-285/,'Pegatex PL-285'],[/KIT MDF/,'Kit MDF'],[/ENCHAPE/,'Enchape'],[/COLA/,'Colas Carpincol'],[/\bPU\b/,'PU (Flex, montaje, espuma)'],[/SILI?CIONA|SILICONA/,'Siliconas'],[/./,'Sellantes y pegatodo']];
export const family=(d:string)=>FAMILIES.find(([r])=>r.test(d))![1];
const clean=(d:string)=>d.replace(/^PEGAMENTO CEMENTO /,'').replace(/\*\*\s*PROMOCI[ÓO]N?/,'(promo)').replace(/\s+/g,' ').trim();
const MIN_DEMAND=5;
export type Health='Quiebre'|'Riesgo de quiebre'|'OK'|'Sobrestock'|'Baja rotación'|'Sin movimiento';
export function skuHealth(s:KeySku){
 const avg3=(s.series.slice(-2).reduce((a,b)=>a+b,0)+s.current)/3,demand=s.prom||avg3;
 const cover=demand?s.stock_total/demand:null;
 const h:Health=demand<MIN_DEMAND?(s.stock_total?'Baja rotación':'Sin movimiento'):!s.stock_total?'Quiebre':cover!<.5?'Riesgo de quiebre':cover!>3?'Sobrestock':'OK';
 return {demand,cover,health:h};
}
const TONE:Record<Health,string>={'Quiebre':'danger','Riesgo de quiebre':'warning','OK':'good','Sobrestock':'info','Baja rotación':'neutral','Sin movimiento':'neutral'};
const m1=(x:number|null)=>x==null?'—':x>=10?'+10':x.toFixed(1);

export function accountStats(a:KeyAccount){
 const rows=a.skus.map(s=>({...s,...skuHealth(s),family:family(s.desc)}));
 const monthly=a.months.map((_,i)=>a.skus.reduce((t,s)=>t+(s.series[i]||0),0));
 const current=a.skus.reduce((t,s)=>t+s.current,0),stock=a.skus.reduce((t,s)=>t+s.stock_total,0),prom=a.skus.reduce((t,s)=>t+s.prom,0);
 const avg12=monthly.reduce((x,y)=>x+y,0)/(monthly.length||1);
 const count=(h:Health)=>rows.filter(r=>r.health===h).length;
 return {rows,monthly,current,stock,prom,avg12,cover:prom?stock/prom:0,quiebre:count('Quiebre'),riesgo:count('Riesgo de quiebre'),sobre:count('Sobrestock')};
}

export default function KeyAccounts({store}:{store:ReportsStore}){
 const [clients,setClients]=useState<string[]>([]),[client,setClient]=useState(''),[snap,setSnap]=useState<Snapshot<KeyAccount>|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 const [q,setQ]=useState(''),[fam,setFam]=useState('Todas'),[health,setHealth]=useState('Todos');
 useEffect(()=>{(async()=>{try{const l=await store.list('cliente_clave');const c=[...new Set(l.map(x=>x.subject))];setClients(c);if(c[0])setClient(c[0]);else setLoading(false);}catch(e:any){setError(String(e?.message||e));setLoading(false);}})();},[store]);
 useEffect(()=>{if(!client)return;setLoading(true);store.latest<KeyAccount>('cliente_clave',client).then(setSnap).catch(e=>setError(String(e?.message||e))).finally(()=>setLoading(false));},[client,store]);
 const a=snap?.data,s=useMemo(()=>a&&accountStats(a),[a]);
 const head=<div className="page-heading"><div><div className="eyebrow">CLIENTES CLAVE B2C · MADERA Y CONSTRUCCIÓN</div><h1>{a?.client||'Clientes clave'}</h1><p>Sell-out, stock por sede y cobertura de los productos Artecola en tus distribuidores clave.</p></div>
  {a&&s&&<div className="heading-actions"><button className="button secondary" onClick={()=>csv(`${a.client.replace(/\s+/g,'_')}_${a.taken_at}.csv`,['SKU','Descripción','Familia','ABC','Stock total',...Object.keys(a.skus[0]?.stock||{}).map(k=>'Stock '+k),'Promedio','Mes al corte','Cobertura (meses)','Estado'],s.rows.map(r=>[r.code,clean(r.desc),r.family,r.abc,r.stock_total,...Object.values(r.stock),r.prom,r.current,r.cover==null?'':r.cover.toFixed(1),r.health]))}><Download size={16}/>Exportar</button></div>}</div>;
 const tabs=<div className="client-tabs" role="tablist">{clients.map(c=><button key={c} role="tab" aria-selected={c===client} className={c===client?'active':''} onClick={()=>setClient(c)}><Building2 size={15}/>{c}</button>)}<span className="client-add" title="Se agrega cargando la hoja del nuevo cliente"><Plus size={14}/>Próximo cliente</span></div>;
 if(error)return <>{head}<div className="error-banner" role="alert"><AlertTriangle size={18}/>{error}</div></>;
 if(loading)return <>{head}<div className="loading-grid">{[1,2,3].map(n=><div className="skeleton" key={n}/>)}</div></>;
 if(!a||!s)return <>{head}<section className="panel gate"><Hammer size={40}/><h2>Aún no hay clientes cargados</h2><p>Cada cliente clave se agrega con la hoja de sell-out y stock que comparte. La plataforma guarda una foto por día.</p></section></>;
 const families=['Todas',...new Set(s.rows.map(r=>r.family))];
 const list=s.rows.filter(r=>(fam==='Todas'||r.family===fam)&&(health==='Todos'||r.health===health)&&(r.desc+' '+r.code).toLowerCase().includes(q.toLowerCase())).sort((x,y)=>y.demand-x.demand);
 const months=[...a.months,a.current_month||'Mes al corte'],series=[...s.monthly,s.current],maxS=Math.max(...series,1);
 const sedes=Object.keys(a.skus[0]?.stock||{}).map(k=>{const st=a.skus.reduce((t,x)=>t+(x.stock[k]||0),0),sale=a.skus.reduce((t,x)=>t+(x.current_by_sede[k]||0),0);return {k,st,sale,cover:sale?st/sale:null};});
 const extra=Object.keys(a.skus[0]?.current_by_sede||{}).filter(k=>!(k in (a.skus[0]?.stock||{})));
 const maxSt=Math.max(...sedes.map(x=>Math.max(x.st,x.sale)),1);
 const byFam=families.slice(1).map(f=>{const r=s.rows.filter(x=>x.family===f);return {f,cur:r.reduce((t,x)=>t+x.current,0),st:r.reduce((t,x)=>t+x.stock_total,0),n:r.length};}).sort((x,y)=>y.cur-x.cur);
 const alerts=s.rows.filter(r=>r.health==='Quiebre'||r.health==='Riesgo de quiebre').sort((x,y)=>y.demand-x.demand).slice(0,6);
 const up=s.rows.filter(r=>/SUBI/i.test(r.status));
 const varMes=s.avg12?Math.round((s.current-s.avg12)/s.avg12*100):0;
 const W=720,H=230,P=30,bw=(W-P*2)/series.length;
 return <>{head}{tabs}
 <div className="report-period"><CalendarDays size={15}/>Foto del {a.stock_date} · {a.segment} · {a.source}</div>
 <div className="kpi-grid">
  <div className="kpi purple"><div className="kpi-top"><span>Sell-out {a.current_month||'del mes'}</span><span className="kpi-icon"><TrendingUp size={19}/></span></div><strong>{num(s.current)}</strong><small className={varMes<0?'negative':'positive'}>{varMes<0?<TrendingDown size={12}/>:<TrendingUp size={12}/>} {varMes>0?'+':''}{varMes}% vs promedio 12 meses ({num(Math.round(s.avg12))} u.)</small></div>
  <div className="kpi teal"><div className="kpi-top"><span>Stock en el cliente</span><span className="kpi-icon"><Warehouse size={19}/></span></div><strong>{num(s.stock)}</strong><small>Unidades en {sedes.length} sedes · {s.rows.length} SKU</small></div>
  <div className="kpi blue"><div className="kpi-top"><span>Cobertura total</span><span className="kpi-icon"><Boxes size={19}/></span></div><strong>{s.cover.toFixed(1)}<span className="kpi-of"> meses</span></strong><small>Stock ÷ promedio mensual del cliente ({num(s.prom)} u.)</small></div>
  <div className="kpi orange"><div className="kpi-top"><span>SKU por reponer</span><span className="kpi-icon"><PackageX size={19}/></span></div><strong>{s.quiebre+s.riesgo}</strong><small>{s.quiebre} en quiebre · {s.riesgo} con menos de 2 semanas</small></div>
 </div>
 <div className="report-grid wide-left">
  <section className="panel"><div className="panel-head"><div><h2>Sell-out mensual</h2><p>Unidades vendidas por el cliente, todos los SKU Artecola</p></div></div>
   <svg className="trend-svg" viewBox={`0 0 ${W} ${H+34}`} role="img" aria-label="Sell-out mensual">{[0,.5,1].map(t=><g key={t}><line x1={P} x2={W-P} y1={H-t*(H-24)} y2={H-t*(H-24)} stroke="#edf1f2"/><text x={P-6} y={H-t*(H-24)+3} textAnchor="end" fontSize="9" fill="#9aa9b1">{num(Math.round(maxS*t))}</text></g>)}
    {series.map((v,i)=>{const h=v/maxS*(H-24),last=i===series.length-1;return <g key={i}><rect x={P+i*bw+bw*.18} y={H-h} width={bw*.64} height={h} rx="3" fill={last?'#74119e':'#cdb6dc'}/>{(last||v===maxS)&&<text x={P+i*bw+bw/2} y={H-h-5} textAnchor="middle" fontSize="10" fontWeight="600" fill="#4b2a63">{num(v)}</text>}<text x={P+i*bw+bw/2} y={H+16} textAnchor="middle" fontSize="9" fill="#8a9aa3">{months[i]}</text></g>;})}
    <line x1={P} x2={W-P} y1={H-s.avg12/maxS*(H-24)} y2={H-s.avg12/maxS*(H-24)} stroke="#e49340" strokeDasharray="4 4"/><text x={W-P} y={H-s.avg12/maxS*(H-24)-5} textAnchor="end" fontSize="9" fill="#c27a2c">Promedio 12 m</text></svg></section>
  <section className="panel"><div className="panel-head"><div><h2>Por familia</h2><p>Venta del mes y stock</p></div></div><div className="family-list">{byFam.map(f=><button key={f.f} className={fam===f.f?'active':''} onClick={()=>setFam(fam===f.f?'Todas':f.f)}><span>{f.f}<small>{f.n} SKU · stock {num(f.st)}</small></span><div className="sb-track"><i style={{width:`${f.cur/Math.max(byFam[0]?.cur||1,1)*100}%`}}/></div><b>{num(f.cur)}</b></button>)}</div></section>
 </div>
 <div className="report-grid">
  <section className="panel"><div className="panel-head"><div><h2>Stock y venta por sede</h2><p>Cobertura = stock ÷ venta del mes en la sede</p></div></div>
   <div className="sede-list">{sedes.map(x=><div key={x.k}><span>{x.k}</span><div className="sede-bars"><i className="st" style={{width:`${x.st/maxSt*100}%`}}/><i className="sl" style={{width:`${x.sale/maxSt*100}%`}}/></div><b>{num(x.st)}<small>{x.sale?num(x.sale)+' vend.':'sin venta'}</small></b><span className={'cover '+(x.cover==null?'':x.cover<1?'low':'')}>{x.cover==null?'—':m1(x.cover)+' m'}</span></div>)}</div>
   <div className="legend-row"><span><i className="st"/>Stock</span><span><i className="sl"/>Venta del mes</span>{extra.length>0&&<span className="muted">También vende por: {extra.map(k=>`${k} (${num(a.skus.reduce((t,x)=>t+(x.current_by_sede[k]||0),0))})`).join(', ')}</span>}</div></section>
  <section className="panel alerts-panel"><div className="panel-head"><div><h2>Reponer primero</h2><p>Mayor demanda con poco o nada de stock</p></div><span className="count-badge">{s.quiebre+s.riesgo}</span></div>
   {alerts.map(r=><div className="alert-item" key={r.code}><span className="item-icon"><PackageX size={18}/></span><div><strong>{clean(r.desc)}</strong><small>{num(r.stock_total)} en stock · vende ~{num(Math.round(r.demand))}/mes · {r.health.toLowerCase()}</small></div><span className={'status '+(r.health==='Quiebre'?'danger':'warning')}><i/>{m1(r.cover)} m</span></div>)}
   {up.length>0&&<div className="alert-note"><Info size={15}/><span>Marcados «Subió» por el cliente: {up.map(r=>clean(r.desc)).join(' · ')}.</span></div>}</section>
 </div>
 <section className="panel"><div className="filterbar"><div className="search-input"><Search size={17}/><input placeholder="Buscar SKU o producto…" value={q} onChange={e=>setQ(e.target.value)}/></div>
  <select aria-label="Familia" value={fam} onChange={e=>setFam(e.target.value)}>{families.map(f=><option key={f}>{f}</option>)}</select>
  <select aria-label="Estado" value={health} onChange={e=>setHealth(e.target.value)}>{['Todos','Quiebre','Riesgo de quiebre','OK','Sobrestock','Baja rotación','Sin movimiento'].map(h=><option key={h}>{h}</option>)}</select></div>
  <div className="table-meta"><span>{list.length} SKU</span><span>Ordenados por demanda · cobertura sobre el promedio que usa el cliente</span></div>
  <div className="table-scroll"><table className="sku-table"><thead><tr><th>Producto</th><th>ABC</th><th>Últimos 12 meses</th><th className="number">Mes</th><th className="number">Promedio</th><th className="number">Stock</th>{sedes.map(x=><th key={x.k} className="number sede-col">{x.k}</th>)}<th className="number">Cobertura</th><th>Estado</th></tr></thead>
  <tbody>{list.map(r=>{const mx=Math.max(...r.series,r.current,1);return <tr key={r.code}><td><strong>{clean(r.desc)}</strong><small>{r.code} · {r.family}{r.estado==='NUEVO'?' · nuevo':''}</small></td><td>{r.abc?<span className="abc">{r.abc}{r.share&&<small>{r.share}</small>}</span>:<span className="muted">—</span>}</td>
   <td><svg className="spark" viewBox="0 0 96 24" aria-hidden="true"><polyline fill="none" stroke="#9a6bbd" strokeWidth="1.6" points={[...r.series,r.current].map((v,i)=>`${i*8},${22-v/mx*20}`).join(' ')}/></svg></td>
   <td className="number"><strong>{num(r.current)}</strong></td><td className="number">{num(r.prom)}</td><td className="number"><strong>{num(r.stock_total)}</strong></td>{sedes.map(x=><td key={x.k} className={'number sede-col '+(r.stock[x.k]?'':'muted')}>{num(r.stock[x.k]||0)}</td>)}
   <td className="number">{m1(r.cover)}</td><td><span className={'status '+TONE[r.health]}><i/>{r.health}</span></td></tr>;})}</tbody></table>{!list.length&&<div className="empty"><p>Ningún SKU coincide con el filtro.</p></div>}</div></section>
 <p className="source-line">Fuente: {a.source}. {a.current_label}. Stock al {a.stock_date}.</p>
 </>;
}

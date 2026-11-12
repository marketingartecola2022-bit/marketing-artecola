'use client';
type Zone={id:string;name:string;x:number;y:number;width:number;depth:number;color:string};
export default function RoomMap({zones,selected,onSelect,items,flat=false,compact=false}:{zones:Zone[];selected?:string;onSelect:(id:string)=>void;items:any[];flat?:boolean;compact?:boolean}){
 const p=(x:number,y:number,z=0)=>flat?[70+x*22,60+y*22]:[410+(x-y)*18,80+(x+y)*9-z];
 const pts=(a:number[][])=>a.map(v=>p(v[0],v[1],v[2]||0).join(',')).join(' ');
 const poly=(a:number[][],fill:string,more:any={})=><polygon points={pts(a)} fill={fill} {...more}/>;
 const floor=[[0,0],[20,0],[20,20],[0,20]];
 return <svg className={'room-svg '+(compact?'compact':'')} viewBox={flat?'0 0 600 560':'0 0 820 530'} role="img" aria-label="Plano interactivo de la sala de marketing de 20 por 20 metros">
  <defs><filter id="softShadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="12" stdDeviation="12" floodColor="#284756" floodOpacity=".13"/></filter></defs>
  <g filter="url(#softShadow)">{poly(floor,'#edf2f2',{stroke:'#c8d7da',strokeWidth:2})}
  {!flat&&<>{poly([[0,0,0],[20,0,0],[20,0,58],[0,0,58]],'#e2e9eb',{stroke:'#c9d5d8'})}{poly([[0,0,0],[0,20,0],[0,20,58],[0,0,58]],'#f6f9f9',{stroke:'#d7e1e3'})}</>}
  {Array.from({length:9},(_,i)=><g key={i} stroke="#dae4e5" strokeWidth=".7"><line x1={p((i+1)*2,0)[0]} y1={p((i+1)*2,0)[1]} x2={p((i+1)*2,20)[0]} y2={p((i+1)*2,20)[1]}/><line x1={p(0,(i+1)*2)[0]} y1={p(0,(i+1)*2)[1]} x2={p(20,(i+1)*2)[0]} y2={p(20,(i+1)*2)[1]}/></g>)}
  {poly([[8,1],[12,1],[12,20],[8,20]],'#ffffff66',{stroke:'#b6cccd',strokeDasharray:'6 7'})}
  {[...zones].sort((a,b)=>(a.x+a.y)-(b.x+b.y)).map(zone=>{
   const {x,y,width:w,depth:d}=zone,active=selected===zone.id,n=items.filter(i=>i.location_id===zone.id).length;
   const label=p(x+w/2,y+d/2,flat?0:77);
   return <g key={zone.id} role="button" tabIndex={0} aria-label={`Ubicación ${zone.id}, ${zone.name}, ${n} artículos`} onClick={()=>onSelect(zone.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(zone.id);}}} className={'rack '+(active?'selected':'')}>
    {poly([[x-.2,y-.2],[x+w+.2,y-.2],[x+w+.2,y+d+.2],[x-.2,y+d+.2]],active?'#fdc98c':'#cbd9da',{opacity:.55,stroke:active?'#ef8b2c':'none',strokeWidth:2})}
    {flat?poly([[x,y],[x+w,y],[x+w,y+d],[x,y+d]],zone.color,{rx:8,opacity:.8}):<>
     {poly([[x,y,0],[x+w,y,0],[x+w,y,56],[x,y,56]],'#f0f4f3')}
     {poly([[x+w,y,0],[x+w,y+d,0],[x+w,y+d,56],[x+w,y,56]],'#b7c7c9')}
     {[0,18,36,54].map(z=><g key={z}>{poly([[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],z===54?'#f8f9f7':'#dce6e5',{stroke:zone.color,strokeWidth:2.5})}{z<54&&[0,1,2].map(j=>{
      const bx=x+.18+j*w/3,bw=w/3-.28,by=y+.2;
      return <g key={j} opacity={n?1:.65}>{poly([[bx,by,z+3],[bx+bw,by,z+3],[bx+bw,by,z+15],[bx,by,z+15]],j%2?'#c9a57b':'#dfc19b')}{poly([[bx+bw,by,z+3],[bx+bw,y+d-.15,z+3],[bx+bw,y+d-.15,z+15],[bx+bw,by,z+15]],'#b89266')}{poly([[bx,by,z+15],[bx+bw,by,z+15],[bx+bw,y+d-.15,z+15],[bx,y+d-.15,z+15]],'#ead4b3')}</g>;
     })}</g>)}
     {[[x,y],[x+w,y],[x,y+d],[x+w,y+d]].map(([a,b],i)=><line key={i} x1={p(a,b,0)[0]} y1={p(a,b,0)[1]} x2={p(a,b,58)[0]} y2={p(a,b,58)[1]} stroke={zone.color} strokeWidth="3"/>)}
    </>}
    <g transform={`translate(${label[0]},${label[1]})`}><rect x="-20" y="-15" width="40" height="26" rx="7" fill={active?'#ed8b32':'#153e4b'}/><text textAnchor="middle" y="3" fill="white" fontSize="13" fontWeight="700">{zone.id}</text>{!compact&&<text textAnchor="middle" y={flat?31:-23} fill="#2e4b54" fontSize="11" fontWeight="600">{zone.name}</text>}</g>
   </g>;
  })}</g>
  <text x={p(10,21.7)[0]} y={p(10,21.7)[1]+18} textAnchor="middle" fill="#57727a" fontSize="12" fontWeight="600">ACCESO / DESPACHO</text>
  {!compact&&<><text x={flat?290:645} y={flat?38:370} textAnchor="middle" fill="#7b9299" fontSize="12" transform={flat?'':`rotate(-27 645 370)`}>20 metros</text><text x={flat?35:185} y={flat?280:370} textAnchor="middle" fill="#7b9299" fontSize="12" transform={flat?'rotate(-90 35 280)':'rotate(27 185 370)'}>20 metros</text></>}
 </svg>;
}

export function peruTheme(date:Date){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Lima',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date);
 const h=Number(parts.find(p=>p.type==='hour')!.value),m=Number(parts.find(p=>p.type==='minute')!.value),minutes=h*60+m;
 const theme=minutes>=360&&minutes<720?'cloudy':minutes>=720&&minutes<1110?'sunny':'night';
 return {theme,label:theme==='cloudy'?'Mañana nublada':theme==='sunny'?'Tarde soleada':'Noche',time:`${String(h%12||12).padStart(2,'0')}:${String(m).padStart(2,'0')} ${h<12?'a. m.':'p. m.'}`};
}

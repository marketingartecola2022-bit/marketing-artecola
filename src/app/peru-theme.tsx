'use client';
import {useEffect,useState} from 'react';
import {Cloud,Sun,Moon} from 'lucide-react';
import {peruTheme} from './peru-time';
export default function PeruTheme(){
 const [clock,setClock]=useState<ReturnType<typeof peruTheme>|null>(null);
 useEffect(()=>{
  const update=()=>{const next=peruTheme(new Date());document.documentElement.dataset.sky=next.theme;setClock(prev=>prev?.time===next.time&&prev?.theme===next.theme?prev:next);};
  update();const timer=setInterval(update,1000);document.addEventListener('visibilitychange',update);window.addEventListener('focus',update);
  return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update);window.removeEventListener('focus',update);delete document.documentElement.dataset.sky;};
 },[]);
 const Icon=clock?.theme==='night'?Moon:clock?.theme==='sunny'?Sun:Cloud;
 return <><div className="peru-sky" aria-hidden="true"><div className="sky-stars"/><div className="sky-orb"/><div className="sky-cloud cloud-one"/><div className="sky-cloud cloud-two"/><div className="sky-cloud cloud-three"/></div><span className="peru-clock" title="Tema visual según la hora de Perú (America/Lima). No es un pronóstico del tiempo."><Icon size={17}/><span>{clock?.label||'Hora de Perú'}<small>{clock?`${clock.time} · Perú`:'America/Lima'}</small></span></span></>;
}

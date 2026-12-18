// Vista previa de la plataforma completa con datos de ejemplo (sin base real).
declare const __ROLE__:string;
if(!location.hash||location.hash==='#')location.hash=__ROLE__==='user'?'#/':'#/admin/inicio';
import '../src/main';

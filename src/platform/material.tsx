import {useEffect,useState} from 'react';
import {FolderOpen,Search,Download,FileText,Image as ImageIcon,PlayCircle,Link2,X,Upload,Trash2,Eye,EyeOff,ExternalLink,Info} from 'lucide-react';
import {supabase,errText} from './supabase';
import {RequireArtecola} from './App';
import {fmt,sizeLabel,youtubeId} from './util';

export const CATEGORIES=['Catálogo','Post RRSS','Video','Ficha técnica','Material POP','Presentación','Otro'];
export const BRANDS=['Afix','WP PRO','Artecola','Pro Supply','General'];
type Mat={id:string;title:string;description:string;category:string;brand:string;kind:'archivo'|'enlace';file_path:string|null;file_name:string|null;mime:string|null;size_bytes:number|null;external_url:string|null;published:boolean;created_at:string};
const isImage=(m:Mat)=>!!m.mime?.startsWith('image/'),isVideo=(m:Mat)=>!!m.mime?.startsWith('video/')||(m.kind==='enlace'&&!!youtubeId(m.external_url||''));
function KindIcon({m,size=22}:{m:Mat;size?:number}){const I=isVideo(m)?PlayCircle:isImage(m)?ImageIcon:m.kind==='enlace'?Link2:FileText;return <I size={size}/>;}

async function signed(m:Mat,download=false){const {data,error}=await supabase.storage.from('material').createSignedUrl(m.file_path!,3600,download?{download:m.file_name||true}:undefined);if(error)throw error;return data.signedUrl;}

function useMaterials(admin:boolean){
 const [rows,setRows]=useState<Mat[]>([]),[thumbs,setThumbs]=useState<Record<string,string>>({}),[loading,setLoading]=useState(true),[error,setError]=useState('');
 async function load(){
  let q=supabase.from('materials').select('*').order('created_at',{ascending:false});if(!admin)q=q.eq('published',true);
  const {data,error}=await q;if(error){setError(errText(error));setLoading(false);return;}
  const list=(data||[]) as Mat[];setRows(list);setError('');setLoading(false);
  const imgs=list.filter(m=>m.kind==='archivo'&&isImage(m));
  if(imgs.length){const {data:urls}=await supabase.storage.from('material').createSignedUrls(imgs.map(m=>m.file_path!),3600);const t:Record<string,string>={};(urls||[]).forEach((u:any,i:number)=>{if(u.signedUrl)t[imgs[i].id]=u.signedUrl;});setThumbs(t);}
 }
 useEffect(()=>{load();},[]);
 return {rows,thumbs,loading,error,setError,load};
}

function Preview({m,onClose}:{m:Mat;onClose:()=>void}){
 const [url,setUrl]=useState(''),[error,setError]=useState('');
 useEffect(()=>{if(m.kind==='archivo')signed(m).then(setUrl).catch(e=>setError(errText(e)));},[m.id]);
 const yt=m.kind==='enlace'?youtubeId(m.external_url||''):null;
 async function download(){try{location.href=await signed(m,true);}catch(e:any){setError(errText(e));}}
 return <div className="viewer-backdrop" onClick={e=>{if(e.target===e.currentTarget)onClose();}}><section className="viewer panel" role="dialog" aria-label={m.title}>
  <div className="modal-head"><div><div className="eyebrow">{m.category.toUpperCase()} · {m.brand.toUpperCase()}</div><h2>{m.title}</h2></div><button className="icon-button" aria-label="Cerrar" onClick={onClose}><X size={21}/></button></div>
  <div className="viewer-body">{error&&<div className="form-error">{error}</div>}
   {yt?<iframe className="viewer-video" src={`https://www.youtube-nocookie.com/embed/${yt}`} title={m.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen/>
   :m.kind==='enlace'?<div className="viewer-empty"><Link2 size={40}/><p>Este material se abre en otra página.</p></div>
   :!url?<div className="viewer-empty">Cargando…</div>:isImage(m)?<img src={url} alt={m.title} className="viewer-img"/>:isVideo(m)?<video src={url} controls playsInline className="viewer-video"/>:m.mime==='application/pdf'?<iframe src={url} title={m.title} className="viewer-pdf"/>:<div className="viewer-empty"><FileText size={40}/><p>Vista previa no disponible. Descárgalo para abrirlo.</p></div>}
   {m.description&&<p className="viewer-desc">{m.description}</p>}
  </div>
  <div className="modal-footer">{m.kind==='archivo'?<><span className="muted viewer-meta">{m.file_name} · {sizeLabel(m.size_bytes)}</span><button className="button primary" onClick={download}><Download size={16}/>Descargar</button></>:<a className="button primary" href={m.external_url!} target="_blank" rel="noreferrer"><ExternalLink size={16}/>Abrir enlace</a>}</div>
 </section></div>;
}

function Grid({rows,thumbs,onOpen,admin,actions}:{rows:Mat[];thumbs:Record<string,string>;onOpen:(m:Mat)=>void;admin?:boolean;actions?:(m:Mat)=>React.ReactNode}){
 if(!rows.length)return <div className="empty"><FolderOpen size={30}/><h3>No hay material en esta vista</h3><p>{admin?'Sube el primer archivo o enlace.':'Cambia los filtros o vuelve pronto.'}</p></div>;
 return <div className="material-grid">{rows.map(m=>{const yt=m.kind==='enlace'?youtubeId(m.external_url||''):null;const img=thumbs[m.id]||(yt?`https://img.youtube.com/vi/${yt}/mqdefault.jpg`:'');
  return <article key={m.id} className={'material-card'+(m.published?'':' unpublished')}><button className="material-thumb" onClick={()=>onOpen(m)} aria-label={'Ver '+m.title}>{img?<img src={img} alt="" loading="lazy"/>:<span className="material-icon"><KindIcon m={m} size={34}/></span>}{isVideo(m)&&<span className="play-badge"><PlayCircle size={30}/></span>}</button>
   <div className="material-info"><span className="material-tags"><b>{m.category}</b> · {m.brand}{!m.published&&' · Oculto'}</span><strong>{m.title}</strong><small>{m.kind==='archivo'?`${(m.file_name||'').split('.').pop()?.toUpperCase()} · ${sizeLabel(m.size_bytes)}`:'Enlace'} · {fmt(m.created_at)}</small></div>
   {actions&&<div className="material-actions">{actions(m)}</div>}</article>;})}</div>;
}

function Filters({q,setQ,cat,setCat,brand,setBrand}:any){return <div className="filterbar"><div className="search-input"><Search size={17}/><input aria-label="Buscar material" placeholder="Buscar por nombre…" value={q} onChange={e=>setQ(e.target.value)}/></div><select aria-label="Categoría" value={cat} onChange={e=>setCat(e.target.value)}><option value="">Todas las categorías</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select><select aria-label="Marca" value={brand} onChange={e=>setBrand(e.target.value)}><option value="">Todas las marcas</option>{BRANDS.map(c=><option key={c}>{c}</option>)}</select></div>;}
const applyFilters=(rows:Mat[],q:string,cat:string,brand:string)=>rows.filter(m=>(!q||(m.title+' '+m.description).toLowerCase().includes(q.toLowerCase()))&&(!cat||m.category===cat)&&(!brand||m.brand===brand));

function Library(){
 const {rows,thumbs,loading,error}=useMaterials(false);const [open,setOpen]=useState<Mat|null>(null),[q,setQ]=useState(''),[cat,setCat]=useState(''),[brand,setBrand]=useState('');
 const list=applyFilters(rows,q,cat,brand);
 return <><div className="page-heading"><div><div className="eyebrow">MATERIAL DE APOYO Y PUNTO DE VENTA</div><h1>Todo lo que necesitas para vender</h1><p>Catálogos, posts para redes, videos y piezas POP oficiales de Artecola.</p></div></div>
 <div className="chip-row">{['',...CATEGORIES].map(c=><button key={c||'all'} className={'chip'+(cat===c?' active':'')} onClick={()=>setCat(c)}>{c||'Todo'}</button>)}</div>
 {error&&<div className="error-banner" role="alert">{error}</div>}
 <section className="panel"><Filters {...{q,setQ,cat,setCat,brand,setBrand}}/><div className="table-meta"><span>{list.length} materiales</span><span>Uso interno y con clientes de Artecola</span></div>{loading?<div className="empty">Cargando material…</div>:<Grid rows={list} thumbs={thumbs} onOpen={setOpen}/>}</section>
 {open&&<Preview m={open} onClose={()=>setOpen(null)}/>}</>;
}
export function MaterialLibrary(){return <RequireArtecola what="El material de apoyo"><Library/></RequireArtecola>;}

/** Administración del material (solo admin): subir archivos o enlaces, ocultar y borrar. */
export function MaterialAdmin(){
 const {rows,thumbs,loading,error,setError,load}=useMaterials(true);
 const [open,setOpen]=useState<Mat|null>(null),[q,setQ]=useState(''),[cat,setCat]=useState(''),[brand,setBrand]=useState(''),[adding,setAdding]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const [form,setForm]=useState({kind:'archivo',title:'',category:'Catálogo',brand:'Afix',description:'',url:''}),[files,setFiles]=useState<File[]>([]);
 const field=(k:string,v:string)=>setForm(f=>({...f,[k]:v}));
 async function save(e:React.FormEvent){
  e.preventDefault();setBusy(true);setError('');setNotice('');
  try{
   if(form.kind==='enlace'){
    if(!/^https:\/\//i.test(form.url))throw Error('El enlace debe empezar con https://');
    const {error}=await supabase.from('materials').insert({title:form.title.trim(),category:form.category,brand:form.brand,description:form.description.trim(),kind:'enlace',external_url:form.url.trim()});if(error)throw error;
   }else{
    if(!files.length)throw Error('Selecciona al menos un archivo.');
    const big=files.find(f=>f.size>50*1024*1024);if(big)throw Error(`«${big.name}» pesa ${sizeLabel(big.size)}. El máximo es 50 MB: súbelo a YouTube o Drive y regístralo como enlace.`);
    for(const f of files){
     const id=crypto.randomUUID(),safe=f.name.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w.\-]+/g,'_').slice(-120),path=`${id}/${safe}`;
     const up=await supabase.storage.from('material').upload(path,f,{contentType:f.type||'application/octet-stream',upsert:false});if(up.error)throw up.error;
     const title=files.length>1?f.name.replace(/\.[^.]+$/,''):form.title.trim()||f.name.replace(/\.[^.]+$/,'');
     const {error}=await supabase.from('materials').insert({id,title,category:form.category,brand:form.brand,description:form.description.trim(),kind:'archivo',file_path:path,file_name:f.name,mime:f.type||null,size_bytes:f.size});
     if(error){await supabase.storage.from('material').remove([path]);throw error;}
    }
   }
   setNotice('Material publicado. Ya lo ve el equipo Artecola.');setAdding(false);setForm(f=>({...f,title:'',description:'',url:''}));setFiles([]);await load();
  }catch(err:any){setError(errText(err));}finally{setBusy(false);}
 }
 async function toggle(m:Mat){const {error}=await supabase.from('materials').update({published:!m.published}).eq('id',m.id);if(error)setError(errText(error));else load();}
 async function remove(m:Mat){if(!window.confirm(`¿Eliminar «${m.title}»? No se puede deshacer.`))return;const {error}=await supabase.from('materials').delete().eq('id',m.id);if(error){setError(errText(error));return;}if(m.file_path)await supabase.storage.from('material').remove([m.file_path]);load();}
 const list=applyFilters(rows,q,cat,brand);
 return <><div className="page-heading"><div><div className="eyebrow">CONTENIDO</div><h1>Material de apoyo</h1><p>Lo que subas aquí lo ve todo usuario con correo Artecola en el portal.</p></div><div className="heading-actions"><a className="button secondary" href="#/material" target="_blank" rel="noreferrer"><Eye size={16}/>Ver como usuario</a><button className="button primary" onClick={()=>setAdding(!adding)}><Upload size={16}/>Subir material</button></div></div>
 {error&&<div className="error-banner" role="alert">{error}</div>}{notice&&<div className="request-notice" role="status">{notice}</div>}
 {adding&&<section className="panel request-decision"><h2>Nuevo material</h2><form onSubmit={save} className="public-fields material-form">
  <div className="segmented"><button type="button" className={form.kind==='archivo'?'active':''} onClick={()=>field('kind','archivo')}>Subir archivo</button><button type="button" className={form.kind==='enlace'?'active':''} onClick={()=>field('kind','enlace')}>Enlace (YouTube, Drive…)</button></div>
  <div className="form-grid"><label>Título{form.kind==='archivo'&&files.length>1?<span className="optional"> se usa el nombre de cada archivo</span>:''}<input required={form.kind==='enlace'||files.length<=1} disabled={form.kind==='archivo'&&files.length>1} maxLength={160} value={form.title} onChange={e=>field('title',e.target.value)} placeholder="Ej. Catálogo Afix 2027"/></label><label>Categoría<select value={form.category} onChange={e=>field('category',e.target.value)}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></label></div>
  <div className="form-grid"><label>Marca<select value={form.brand} onChange={e=>field('brand',e.target.value)}>{BRANDS.map(c=><option key={c}>{c}</option>)}</select></label>{form.kind==='archivo'?<label>Archivos (máx. 50 MB c/u)<input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.mp4,.mov,.webm,.pptx,.docx,.xlsx,.zip,.ai,.psd" onChange={e=>setFiles(Array.from(e.target.files||[]))}/></label>:<label>Enlace<input type="url" required maxLength={500} placeholder="https://youtu.be/…" value={form.url} onChange={e=>field('url',e.target.value)}/></label>}</div>
  <label>Descripción <span className="optional">opcional</span><textarea rows={2} maxLength={1000} value={form.description} onChange={e=>field('description',e.target.value)}/></label>
  {files.length>0&&<div className="info-inline"><Info size={15}/><span>{files.length} archivo(s) · {sizeLabel(files.reduce((a,f)=>a+f.size,0))}</span></div>}
  <div className="heading-actions"><button type="button" className="button secondary" disabled={busy} onClick={()=>setAdding(false)}>Cancelar</button><button className="button primary" disabled={busy}>{busy?'Subiendo…':'Publicar'}</button></div></form></section>}
 <section className="panel"><Filters {...{q,setQ,cat,setCat,brand,setBrand}}/><div className="table-meta"><span>{list.length} materiales · {rows.filter(r=>!r.published).length} ocultos</span><span>Plan gratis: 1 GB en total</span></div>{loading?<div className="empty">Cargando…</div>:<Grid admin rows={list} thumbs={thumbs} onOpen={setOpen} actions={m=><><button className="icon-button" title={m.published?'Ocultar':'Publicar'} aria-label={(m.published?'Ocultar ':'Publicar ')+m.title} onClick={()=>toggle(m)}>{m.published?<EyeOff size={16}/>:<Eye size={16}/>}</button><button className="icon-button" title="Eliminar" aria-label={'Eliminar '+m.title} onClick={()=>remove(m)}><Trash2 size={16}/></button></>}/>}</section>
 {open&&<Preview m={open} onClose={()=>setOpen(null)}/>}</>;
}

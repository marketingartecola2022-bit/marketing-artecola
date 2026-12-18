import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {viteSingleFile} from 'vite-plugin-singlefile';
import {readFileSync} from 'node:fs';
import path from 'node:path';
const logo='data:image/png;base64,'+readFileSync(path.join(__dirname,'../public/artecola-logo.png')).toString('base64');
const mock={name:'preview-mocks',enforce:'pre' as const,
 resolveId(src:string,imp?:string){if(!imp||!imp.includes('/src/'))return;
  if(src==='./supabase')return path.join(__dirname,'supabase-mock.ts');
  if(src==='./roi-store')return path.join(__dirname,'roi-store-mock.ts');
  if(src==='./reports-store')return path.join(__dirname,'reports-store-mock.ts');
  if(src==='./agency')return path.join(__dirname,'agency-store-shim.ts');},
 transform(code:string,id:string){if(id.includes('/src/')&&id.endsWith('.tsx'))return code.replaceAll('"artecola-logo.png"',JSON.stringify(logo)).replaceAll('window.confirm(','((m:string)=>true)(');}};
const ROLE=process.env.ROLE||'admin';
export default defineConfig({root:__dirname,base:'./',define:{__ROLE__:JSON.stringify(ROLE)},plugins:[mock,react(),tailwindcss(),viteSingleFile()],build:{outDir:ROLE==='user'?'/home/claude/platform-preview-user':'/home/claude/platform-preview-dist',emptyOutDir:true,assetsInlineLimit:1e8,rollupOptions:{input:path.join(__dirname,'platform.html')}}});

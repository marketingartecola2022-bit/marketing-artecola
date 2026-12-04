import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import {viteSingleFile} from 'vite-plugin-singlefile';
export default defineConfig({root:__dirname,base:'./',plugins:[react(),tailwindcss(),viteSingleFile()],build:{outDir:'/home/claude/roi-preview-dist',emptyOutDir:true,assetsInlineLimit:1e8}});

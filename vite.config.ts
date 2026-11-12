import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
// base './' para que funcione en GitHub Pages bajo /marketing-artecola/
export default defineConfig({base:'./',plugins:[react(),tailwindcss()],build:{outDir:'docs',emptyOutDir:true,chunkSizeWarningLimit:1200}});

import { defineConfig } from 'astro/config';

export default defineConfig({
  // Configuração de saída estática para Firebase Hosting
  output: 'static',
  
  // Configuração de build
  build: {
    format: 'directory',
  },

  // Configuração de raiz
  root: '.',
  srcDir: './src',
  publicDir: './public',
  outDir: './dist',

  // Integrations
  integrations: [],

  // Vite config (se necessário)
  vite: {
    ssr: {
      external: ['firebase', 'firebase/app', 'firebase/auth', 'firebase/firestore', 'firebase/analytics']
    }
  }
});

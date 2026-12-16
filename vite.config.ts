import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' — приложение можно разместить в любой подпапке (GitHub Pages,
// статический хостинг, локальный сервер) без изменения сборки.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    sourcemap: false,
  },
});

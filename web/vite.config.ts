import path from 'node:path';
import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '@engine': path.resolve(__dirname, '../app/game/engine'),
      '@api': path.resolve(__dirname, '../app/api'),
      '@config': path.resolve(__dirname, '../src/config'),
      '@theme': path.resolve(__dirname, '../src/theme'),
      '@shared-services': path.resolve(__dirname, '../src/services'),
    },
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
    sourcemap: false,
  },
});

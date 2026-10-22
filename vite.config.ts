import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' is mandatory for GitHub Pages asset resolution
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    target: 'esnext',
    outDir: 'dist',
    assetsInlineLimit: 4096,
  },
});
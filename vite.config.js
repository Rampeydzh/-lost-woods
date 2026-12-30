import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    allowedHosts: ['.sprites.app', '.dls.so'],
  },
  preview: {
    host: true,
    port: 5173,
    strictPort: true,
    allowedHosts: ['.sprites.app', '.dls.so'],
  },
  build: {
    target: 'es2022',
    sourcemap: true
  }
});

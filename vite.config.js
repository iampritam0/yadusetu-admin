import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the panel from https://<user>.github.io/<repo>/, so the deploy workflow
// sets ADMIN_BASE=/yadusetu-admin/. Local dev and other hosts keep the root path.
export default defineConfig({
  plugins: [react()],
  base: process.env.ADMIN_BASE ?? '/',
  server: { port: 5175 },
  // Firebase is the bulk of the bundle and changes rarely, so it gets its own long-cached file.
  build: { rollupOptions: { output: { manualChunks: { firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'] } } } },
});

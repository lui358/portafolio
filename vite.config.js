import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Compila solo el tablero de datos. Lo demás del sitio no necesita compilación.
export default defineConfig({
  plugins: [react()],
  publicDir: false,
  build: {
    outDir: 'js', emptyOutDir: false, copyPublicDir: false,
    rollupOptions: { input: 'react/main.jsx', output: { entryFileNames: 'datos.bundle.js', format: 'es' } },
  },
});

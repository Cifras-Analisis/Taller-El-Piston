import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // la carpeta dist se puede abrir desde cualquier ruta
  // license: escribe en dist las licencias de lo que se usa de otros (Three.js y la letra Barlow). Van dentro del .exe
  build: { target: 'es2022', chunkSizeWarningLimit: 1600, license: { fileName: 'licencias.md' } },
});

import { defineConfig } from 'vite';

// Duas páginas: a bancada do herói e o mapa.
export default defineConfig({
  build: { rolldownOptions: { input: ['index.html', 'mundo.html'] } },
});

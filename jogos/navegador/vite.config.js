import { basename, resolve } from 'node:path';
import { defineConfig } from 'vite';

// Uma porta por pasta de agente, para poderem correr ao mesmo tempo.
const PORTAS = { claude: 5181, codex: 5182, copilot: 5183, antigravity: 5184 };
const port = PORTAS[basename(resolve(import.meta.dirname, '../..'))] ?? 5180;

// Duas páginas: a bancada do herói e o mapa.
export default defineConfig({
  server: { port, strictPort: true },
  build: { rolldownOptions: { input: ['index.html', 'mundo.html'] } },
});

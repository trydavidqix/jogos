import { cp, readdir } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { defineConfig } from 'vite';

// Uma porta por pasta de agente, para poderem correr ao mesmo tempo.
const PORTAS = { claude: 5181, codex: 5182, copilot: 5183, antigravity: 5184 };
const port = PORTAS[basename(resolve(import.meta.dirname, '../..'))] ?? 5180;

// O acervo anterior fica disponível para comparação no desenvolvimento.
// O filtro exclui só os MP3 com substituto, sem apagar os originais.
const publico = resolve(import.meta.dirname, 'public');
const recursosDoJogo = {
  name: 'recursos-do-jogo',
  apply: 'build',
  async writeBundle({ dir }) {
    const efeitos = await readdir(resolve(publico, 'mapa/acoes'));
    const antigos = new Set(efeitos.filter(f => f.endsWith('.mp3')).map(f => resolve(publico, 'audio', f)));
    await cp(publico, dir, { recursive: true, filter: origem => !antigos.has(origem) });
  },
};

// Páginas: a bancada do herói, o mapa, a fase 1 e a fase dos animais.
export default defineConfig({
  server: { port, strictPort: true },
  plugins: [recursosDoJogo],
  build: { copyPublicDir: false, rolldownOptions: { input: ['index.html', 'sons.html', 'jogo.html', 'mundo.html', 'fase1.html', 'fase2.html', 'fase3.html', 'fase4.html', 'fase5.html', 'fase6.html', 'brinquedo.html', 'fase7.html', 'fase8.html', 'fase9.html', 'fase10.html', 'fase11.html', 'fase12.html', 'final.html', 'casa.html', 'olhos.html', 'ilha.html', 'reino.html', 'animais.html', 'montarias.html', 'mar.html', 'luta.html'] } },
});

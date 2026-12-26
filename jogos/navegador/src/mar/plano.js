// Onde fica cada coisa no Mar Aberto. +z é o norte, para longe do porto.
const { hypot } = Math
export const RAIO = 400
export const INICIO = { x: 9, z: 2, rumo: .12 }
export const ILHAS = [
  { id: 'porto', x: -6, z: -58, r: 40 },
  { id: 'arcoE', x: 40, z: 168, r: 15 }, { id: 'arcoD', x: 88, z: 176, r: 15 },
  { id: 'jardim', x: -118, z: 104, r: 30 },
  { id: 'agulha1', x: 158, z: 40, r: 15 }, { id: 'agulha2', x: 186, z: 74, r: 12 }, { id: 'agulha3', x: 138, z: 86, r: 9 },
  { id: 'farol', x: -72, z: 262, r: 20 },
  { id: 'gemea1', x: -200, z: 10, r: 17 }, { id: 'gemea2', x: 176, z: 250, r: 22 },
]
/** Onde vive cada peixe. */
export const ZONAS = {
  porto: { x: 26, z: 46, r: 34 }, arco: { x: 64, z: 146, r: 34 }, jardim: { x: -78, z: 92, r: 34 }, agulhas: { x: 122, z: 52, r: 32 }, largo: { x: -10, z: 215, r: 70 },
}
export const BRILHOS = [{ id: 'garrafa', x: -44, z: 34 }, { id: 'concha', x: 104, z: 118 }, { id: 'perola', x: -132, z: 164 }, { id: 'bau', x: 20, z: 268 }]
export const terra = (x, z) => { let d = 1e9; for (const i of ILHAS) d = Math.min(d, hypot(x - i.x, z - i.z) - i.r); return d }

/** modo: como se pesca; hora: só aparece de dia ou de tarde; forca: 0 a 1; cores: dorso, barriga e lista. */
export const PEIXES = [
  { id: 'sardinha', nome: 'Sardinha', zona: 'porto', modo: 'rede', tam: [12, 20], forca: .1, cores: ['#3d7fb8', '#e8f4f8', '#f2c14e'], forma: [.8, .75, 1] },
  { id: 'palhaco', nome: 'Peixe-palhaço', zona: 'jardim', modo: 'rede', tam: [8, 13], forca: .1, cores: ['#f07a2a', '#ffb35c', '#fff6e6'], forma: [1, 1.2, .8] },
  { id: 'agulha', nome: 'Peixe-agulha', zona: 'agulhas', modo: 'rede', tam: [40, 70], forca: .2, cores: ['#3aa394', '#dff6e4', '#1c6b74'], forma: [.42, .4, 1.5], bico: .5 },
  { id: 'voador', nome: 'Peixe-voador', zona: 'arco', modo: 'rede', tam: [20, 34], forca: .15, cores: ['#5264c8', '#e6e6ff', '#a7b8ff'], forma: [.75, .7, 1.1], asas: true },
  { id: 'robalo', nome: 'Robalo', zona: 'porto', modo: 'vara', tam: [40, 80], forca: .3, cores: ['#7d9a5c', '#f2ecd0', '#4e6a3c'], forma: [.9, .85, 1.1] },
  { id: 'baiacu', nome: 'Baiacu', zona: 'jardim', modo: 'vara', tam: [18, 30], forca: .25, cores: ['#e8b23e', '#fff4d2', '#a4642a'], forma: [2.1, 1.8, .75] },
  { id: 'garoupa', nome: 'Garoupa', zona: 'agulhas', modo: 'vara', tam: [60, 120], forca: .5, cores: ['#a0472f', '#efc79a', '#6d2a22'], forma: [1.35, 1.3, 1] },
  { id: 'lua', nome: 'Peixe-lua', zona: 'arco', modo: 'vara', hora: 'dia', tam: [120, 240], forca: .55, cores: ['#7f95ae', '#dfe9f2', '#5a6f88'], forma: [.9, 2.3, .85] },
  { id: 'aurora', nome: 'Peixe-aurora', zona: 'arco', modo: 'vara', hora: 'tarde', tam: [50, 90], forca: .6, cores: ['#d0489a', '#ffc27a', '#6de0ff'], forma: [.85, 1.25, 1.15] },
  { id: 'dourado', nome: 'Dourado', zona: 'largo', modo: 'corso', tam: [80, 140], forca: .6, cores: ['#2fa36c', '#ffd84e', '#2470c0'], forma: [.75, 1.35, 1.25] },
  { id: 'atum', nome: 'Atum', zona: 'largo', modo: 'corso', hora: 'dia', tam: [120, 220], forca: .75, cores: ['#1f4a86', '#dfe8ee', '#f2c93e'], forma: [1.15, 1.05, 1.15] },
  { id: 'marlim', nome: 'Marlim', zona: 'largo', modo: 'corso', hora: 'tarde', tam: [220, 380], forca: .9, cores: ['#26347e', '#d8def4', '#5b8cff'], forma: [.8, .95, 1.5], bico: .85 },
]
export const TESOUROS = [
  { id: 'garrafa', nome: 'Garrafa com mapa' }, { id: 'concha', nome: 'Concha gigante' }, { id: 'perola', nome: 'Pérola azul' }, { id: 'bau', nome: 'Baú do naufrágio' },
]
export const peixe = new Map(PEIXES.map((p) => [p.id, p]))
export const MODOS = [
  { id: 'vara', nome: 'Vara' }, { id: 'rede', nome: 'Rede' }, { id: 'corso', nome: 'Corso' }, { id: 'gancho', nome: 'Gancho' },
]
/** Os recados do porto: cada um é uma charada curta. */
export const PEDIDOS = [
  { id: 'balaio', texto: 'Traga 4 peixinhos de uma vez', pista: 'Qual ferramenta pega muitos juntos?', zona: 'porto' },
  { id: 'gaivotas', texto: 'Pesque de vara onde as gaivotas giram', pista: 'O que elas estão olhando lá embaixo?', zona: 'porto' },
  { id: 'brilho', texto: 'O que brilha no fundo?', pista: 'Vara e rede não chegam lá.', zona: null },
  { id: 'corrida', texto: 'Um peixe que só morde com o barco andando', pista: 'Deixe a linha correndo atrás do barco.', zona: 'largo' },
  { id: 'roxo', texto: 'Um peixe que só vem com o céu roxo', pista: 'Dá para esperar a tarde chegar?', zona: 'arco' },
  { id: 'baleia', texto: 'Pesque onde a baleia mergulhou', pista: 'Ela sempre sabe onde há peixe.', zona: null },
]

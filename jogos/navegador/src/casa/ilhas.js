// As sete casas das outras ilhas: medidas, cores e textos. Sem Three.js. Metros; a casa fica à volta de (2,5; 2,5) e a frente olha para -z.
const { PI, hypot, min, max, sin, cos, floor } = Math
export const MEIO = { x: 2.5, z: 2.5 }
const r = (x, z) => hypot(x - MEIO.x, z - MEIO.z), suave = (t) => { t = min(1, max(0, t)); return t * t * (3 - 2 * t) }
const ondas = (x, z) => .5 * sin(x * .31 + z * .17) + .3 * sin(z * .43 - x * .21 + 1.3) + .2 * sin((x + z) * .83)
/** Terra firme: plana à volta da casa, com pequenas ondas para fora. */
const terra = (alto = .35, de = 9) => (x, z) => alto * suave((r(x, z) - de) / 7) * (.6 + ondas(x, z))
const banco = (x, z) => { const d = r(x, z) + ondas(x, z) * .9; return .62 - .032 * max(0, d - 5) - .075 * max(0, d - 13) }
/** Cores do céu: borda e alto de dia e de noite, nuvem clara e escura. */
const ceu = (borda, alto, bordaN, altoN, nuvem = [1.02, .96, .88], sombra = [.62, .70, .82]) => ({ borda, alto, bordaN, altoN, nuvem, sombra })

/** moveis: [x, z, rumo da frente]; o menino fica à frente de cada um. morador: [x, z, rumo, escala]. */
export const CASAS = {
  forte: {
    nome: 'Forte da Ressaca', titulo: 'A casa do Forte', quem: 'Tenaz', oQuem: 'o Tenaz', prato: 'caldo', ingrediente: 'alga', chaoTipo: 'areia',
    terreno: banco, mar: .3, raio: 17, inicio: { x: 0, z: -10.4, rumo: 0 },
    moveis: { fogao: [-2.4, -5.4, PI], bancada: [3.2, -4.8, PI], bau: [.6, -4.7, PI], cama: [5.4, -8.2, PI] }, morador: [-5.6, -6.6, 2.6, .17],
    ceu: ceu([.55, .72, .78], [.16, .38, .58], [.05, .09, .18], [.012, .024, .07]), sol: [1, .93, .82],
    solo: ['#cdb684', '#a98f5f', '#7f8d6a'], cor: '#2f7f95', pergunta: 'Quem bate a pinça na panela?',
  },
  valdora: {
    nome: 'Reino de Valdora', titulo: 'A casa de Valdora', quem: 'Os gatos da Mira', oQuem: 'os gatos', prato: 'torta', ingrediente: 'queijo', chaoTipo: 'pedra',
    terreno: terra(.3), raio: 16, inicio: { x: 2.5, z: -10.5, rumo: 0 },
    moveis: { fogao: [-3.9, -4.7, PI], bancada: [8.4, -4.4, 2.7], bau: [2.2, -2.6, PI], cama: [-5.6, 9.6, 0] }, morador: [-6.6, -5.6, 2.4, 1.5],
    ceu: ceu([.80, .74, .60], [.24, .48, .80], [.12, .10, .20], [.02, .025, .09]), sol: [1.08, .92, .72],
    solo: ['#7f9a4a', '#5f7d3a', '#b59a68'], cor: '#b8483d', pergunta: 'Quem mia de fome na feira?',
  },
  floresta: {
    nome: 'Floresta dos Antigos', titulo: 'A casa da Floresta', quem: 'O cervo das raízes', oQuem: 'o cervo', prato: 'ensopado', ingrediente: 'cogumelo', chaoTipo: 'folhas',
    terreno: terra(.6, 10), raio: 16, inicio: { x: 2.5, z: -11.2, rumo: 0 },
    moveis: { fogao: [-1.6, -7.2, PI], bancada: [8.6, -6.2, 2.7], bau: [3.4, -6.2, PI], cama: [-8.8, 1.4, -PI / 2] }, morador: [-6.6, -7.4, 2.3, .5],
    ceu: ceu([.60, .74, .50], [.16, .44, .46], [.05, .10, .12], [.01, .03, .05], [1, .98, .78], [.52, .64, .50]), sol: [.95, 1, .74],
    solo: ['#5d6b34', '#7a5a34', '#3f5230'], cor: '#4d7a3a', pergunta: 'Quem fareja entre as raízes?',
  },
  forja: {
    nome: 'Coração Vulcânico', titulo: 'A casa do Vulcão', quem: 'Brasa', oQuem: 'a Brasa', prato: 'churrasco', ingrediente: 'pimenta', chaoTipo: 'pedra',
    terreno: terra(.5, 10), raio: 16, inicio: { x: 2.5, z: -10.5, rumo: 0 },
    moveis: { fogao: [-4, -4.4, PI], bancada: [8, -4.2, 2.7], bau: [2.2, -4.6, PI], cama: [-7.4, 3.2, -PI / 2] }, morador: [-7.8, -6.6, 2.6, .52],
    ceu: ceu([.80, .40, .22], [.26, .16, .20], [.30, .09, .05], [.05, .02, .04], [.86, .50, .34], [.30, .22, .25]), sol: [1.05, .72, .50],
    solo: ['#3b3336', '#241f23', '#5b4640'], lava: true, cor: '#c2452b', pergunta: 'Quem sopra para acender o fogo?',
  },
  geada: {
    nome: 'Cordilheira de Cristal', titulo: 'A casa da Neve', quem: 'O lobo da geada', oQuem: 'o lobo', prato: 'geleia', ingrediente: 'amora', chaoTipo: 'neve',
    terreno: terra(.7, 8), raio: 16, inicio: { x: 2.5, z: -10.5, rumo: 0 },
    moveis: { fogao: [-2.6, -4.4, PI], bancada: [7.6, -4.6, 2.7], bau: [3, -4.4, PI], cama: [-5.8, 3.4, -PI / 2] }, morador: [-7, -6.2, 2.3, .5],
    ceu: ceu([.62, .80, .96], [.16, .42, .80], [.06, .13, .22], [.01, .03, .09]), sol: [.98, .95, .92],
    solo: ['#e6eef6', '#c3d6e8', '#f6f8fb'], brilho: true, cor: '#4f7fb0', pergunta: 'Quem deixou pegadas na neve?',
  },
  celeste: {
    nome: 'Arquipélago Celestial', titulo: 'A casa do Céu', quem: 'A Serpe', oQuem: 'a Serpe', prato: 'suspiro', ingrediente: 'nuvem', chaoTipo: 'folhas',
    terreno: (x, z) => r(x, z) > 14.2 + ondas(x * 1.7, z * 1.7) ? null : .25 * suave((r(x, z) - 8) / 5) * (.6 + ondas(x, z)), raio: 13.2, flutua: true, inicio: { x: 2.5, z: -9.6, rumo: 0 },
    moveis: { fogao: [-3, -5.2, PI], bancada: [8.2, -5, 2.6], bau: [2.6, -4.2, PI], cama: [-6.8, .8, -PI / 2] }, morador: [-7, -4.6, 2.2, .36],
    ceu: ceu([.66, .74, .98], [.20, .38, .88], [.12, .10, .28], [.02, .02, .11], [1.06, .98, .94], [.70, .70, .88]), sol: [1.02, .94, .84],
    solo: ['#7fa652', '#5f8a45', '#a9b36a'], cor: '#7a68b8', pergunta: 'Quem faz fila de nuvens?',
  },
  ecos: {
    nome: 'Deserto dos Ecos', titulo: 'A casa do Deserto', quem: 'Mandíbula', oQuem: 'o Mandíbula', prato: 'doce', ingrediente: 'tamara', chaoTipo: 'areia',
    terreno: terra(.8, 9), raio: 16, inicio: { x: 2.5, z: -10.5, rumo: 0 },
    moveis: { fogao: [-3.6, -5.6, PI], bancada: [8.4, -5, 2.7], bau: [2.4, -5.4, PI], cama: [-7.4, 2, -PI / 2] }, morador: [-7.2, -7.2, 1.9, .55],
    ceu: ceu([.93, .76, .54], [.34, .52, .72], [.14, .10, .18], [.02, .02, .08]), sol: [1.1, .90, .66],
    solo: ['#d9a963', '#c08d4a', '#e6c184'], cor: '#8a3f5c', pergunta: 'Quem boceja no sol?',
  },
}
export const IDS = Object.keys(CASAS)
/** Casa pedida no endereço; o que não se conhece é o Porto. */
export const ilhaDe = (busca) => { const id = new URLSearchParams(busca).get('ilha'); return IDS.includes(id) ? id : 'porto' }
/** Onde o menino fica para usar um móvel. */
export const frente = ([x, z, a], d = 1) => ({ x: x + sin(a) * d, z: z + cos(a) * d, rumo: a + PI })
export const guardar = (id) => id === 'porto' ? 'casa-v1' : `casa-${id}-v1`
/** Colunas de água entre este ponto e a areia, para as casas à beira-mar. */
export const fundo = (c, h) => c.mar == null || h == null || h >= c.mar ? 0 : 1 + floor((c.mar - h) / .025)

// Conforto e ritmo da fase 1: preferências, ajuda da raposa, descobertas e gravação.
// Fala com o painel comum (src/conforto). Sem Three.js: corre nos testes.
import { tentativa, falhar, fechar } from '../conforto/ajuste.js'
import { Pausa, CHAVE, gravar } from '../conforto/regras.js'
import { icone as svg } from '../conforto/arte.js'
import { ARGOLAS, BARRACA, CASCATA, MIRANTE, PALCO, PEDRAS, VENTO, altura } from './plano.js'

export const SAVE = 'porto-v1'
/** Por degrau (1 a 5): alcance e força da ajuda ao saltar para uma pedra, e raio das argolas. O 3 é o jogo original. vizinha: só puxa para a pedra ao lado. */
export const AJUDA = [null, { alcance: 2, puxa: 4.4, argola: 2.6, vizinha: true }, { alcance: 1.75, puxa: 3.3, argola: 2.2, vizinha: true }, { alcance: 1.55, puxa: 2.4, argola: 1.9 }, { alcance: 1.35, puxa: 1.8, argola: 1.75 }, { alcance: 1.15, puxa: 1.2, argola: 1.6 }]

const perto = (p, a, d) => Math.hypot(p.x - a.x, p.z - a.z) < d
/** Nome, pergunta que aparece antes de achar, desenho, som e onde se acha. */
export const achados = [
  ['Toco gigante', 'O que se vê do alto da praça?', 'arco', 'madeira', (j, p) => j.mov.noChao && perto(p, PALCO, PALCO.r) && p.y > altura(PALCO.x, PALCO.z) + PALCO.h - .1],
  ['Banca do porto', 'Onde se guardam os peixes?', 'peixe', 'terra', (j, p) => perto(p, BARRACA, 3.6)],
  ['Areia do porto', 'Onde a mata acaba?', 'sol', 'areia', (j, p) => p.x < -34 && p.z > 30],
  ['Quatro pedras', 'Dá para pisar em todas?', 'gota', 'pedra', (j) => j.pedras.size === PEDRAS.length],
  ['Cascata', 'De onde vem o riacho?', 'gota', 'poca', (j, p) => p.y < 6 && perto(p, CASCATA, 6)],
  ['Vento quente', 'O que empurra a asa?', 'folha', 'asa', (j, p) => j.mov.asa && VENTO.some((v) => perto(p, v, v.r))],
  ['Colar de luz', 'Quantas argolas brilham?', 'trilha', 'aro', (j) => j.argolas.size === ARGOLAS.length],
  ['Peixe da lua', 'Quem mora no cantinho da calma?', 'lua', 'cristal', () => false],
]
const passos = ['raposa', 'pedras', 'raizes', 'cristal', 'mirante'], desenhos = ['raposa', 'gota', 'folha', 'sol', 'arco']
const direcoes = { raposa: 'Pare no meio da praça', pedras: 'Espaço • Uma pedra de cada vez', raizes: '↑ Contra as raízes', cristal: 'Perto do cristal', mirante: 'Espaço, e outra vez no ar', planar: 'Siga as argolas', volta: 'De volta à praça', fim: '' }
const pistas = { raposa: 'E se você ficar bem quietinho?', pedras: 'E se você parar em cada pedra antes de pular?', raizes: 'O que será que dá para escalar?', cristal: 'Viu alguma coisa brilhando?', mirante: 'O que a asa faz no ar?', planar: 'Para onde apontam as argolas?', volta: 'Lembra onde a raposa sentou?' }
const elogios = { raposa: 'Ela confiou em você!', pedras: 'Você atravessou o riacho!', raizes: 'Você chegou lá em cima!', cristal: 'Você acordou o cristal!', pouso: 'Que voo!' }

export class Passeio {
  constructor(jogo, p) {
    this.jogo = jogo; this.p = p; this.segredos = []; this.usos = {}; this.pausa = new Pausa()
    // o painel comum espera estes campos em todas as fases
    this.j = { get terminada() { return jogo.terminada }, get modo() { return jogo.modo }, batalha: { foco: false } }
    this.tela = p.iniciado ? '' : 'inicio'; this.antes = ''; this.guardou = false; this.confirma = false
    this.relogio = this.duracao = this.parado = this.peixe = this.pescados = this.morde = this.aviso = 0
    this.mensagem = this.som = ''; this.festa = false
    this.zerar(); this.aplicar()
  }
  /** Recomeça só o que é da partida; as descobertas ficam. */
  zerar() { this.dica = this.pedido = this.caidas = this.parado = 0; this.sinal = false; this.menor = Infinity; this.alvo = ''; this.naAgua = false; this.rodada = tentativa(this.p.combate, this.p.pistas.combate) }
  aplicar() {
    if (this.rodada.ritmo !== this.p.combate) this.rodada = tentativa(this.p.combate, this.p.pistas.combate)
    this.jogo.ritmo = AJUDA[this.dica >= 2 ? 1 : this.rodada.degrau]
  }
  dizer(t) { this.mensagem = t; this.duracao = 3.1 }
  lembrar(i) {
    const novo = !this.segredos.includes(i); if (novo) this.segredos.push(i)
    this.som = achados[i][3]; this.festa = true; this.dizer((novo ? 'Descoberta: ' : '') + achados[i][0]); this.salvar()
  }
  /** Três passos: uma pergunta, o caminho à vista e, por fim, a raposa ajuda no salto. */
  ajuda() {
    const { id } = this.jogo.objetivo
    this.pedido = 0; this.tela = ''; this.dica = Math.min(3, this.dica + 1); this.rodada.ajudas++
    this.dizer(this.dica === 1 ? pistas[id] ?? '' : this.dica === 2 ? direcoes[id] : 'Pule que eu ajudo!'); this.aplicar()
  }
  get seguro() { const m = this.jogo.mov; return !this.tela && !this.jogo.terminada && m.noChao && !m.subida && m.velocidade < .1 }
  tempo(dt) {
    this.relogio += dt; if (this.tela) return
    this.duracao -= dt
    const aviso = this.pausa.passo(dt, this.p.pausa, this.seguro && !this.pedido)
    if (aviso === 'aviso') this.dizer('Pausa em 2 minutos')
    if (aviso === 'pausa') { this.antes = ''; this.guardou = this.salvar(); this.tela = 'pausa' }
    else if (this.pedido && this.seguro && (this.pedido -= dt) <= 0) { this.pedido = 0; this.antes = ''; this.tela = 'ajuda' }
  }
  /** Depois de cada passo do jogo, com os eventos ainda na fila. */
  observar(dt) {
    const j = this.jogo, m = j.mov, p = m.pos, o = j.objetivo
    const d = Math.hypot(o.x - p.x, o.z - p.z)
    if (o.id !== this.alvo) { this.alvo = o.id; this.menor = d; this.parado = 0; this.sinal = false }
    // passear não conta como erro: só mostra o caminho, sem abrir nada
    if (d < this.menor - 1) { this.menor = d; this.parado = 0; this.sinal = false } else if ((this.parado += dt) > 30) this.sinal = true
    const nasPedras = o.id === 'pedras' && j.pedras.size > 0
    if (nasPedras) this.rodada.tempo += dt
    const molhou = m.molhado && !this.naAgua && nasPedras; this.naAgua = m.molhado || (this.naAgua && !m.noChao)
    if (molhou) { this.caidas++; falhar(this.rodada); if (this.caidas % 2 === 0) this.pedido = .5 }
    for (const { tipo } of j.eventos) {
      if (tipo === 'inicio') { this.zerar(); this.aplicar(); this.salvar() }
      if (tipo === 'fim') this.salvar()
      if (!elogios[tipo] || (tipo === 'pouso' && !j.voou)) continue
      this.dizer(this.caidas ? 'Você tentou de novo e conseguiu!' : elogios[tipo])
      if (tipo === 'pedras') { if (this.rodada.ritmo === this.p.combate) fechar(this.p.pistas.combate, this.rodada, 25); this.rodada = tentativa(this.p.combate, this.p.pistas.combate) }
      this.caidas = this.dica = this.pedido = 0; this.aplicar(); this.salvar()
    }
    achados.forEach((a, i) => { if (!this.segredos.includes(i) && a[4](j, p)) this.lembrar(i) })
  }
  recomecar() { this.confirma = false; this.tela = ''; this.jogo.reiniciar(); this.zerar(); this.aplicar(); this.salvar() }
  salvar() {
    if (!this.p.iniciado) return false
    const j = this.jogo, acabou = j.terminada; gravar(CHAVE, this.p)
    return gravar(SAVE, { segredos: this.segredos, feitos: acabou ? [] : [...j.feitos], argolas: acabou ? [] : [...j.argolas], voou: !acabou && j.voou, pos: acabou ? null : { ...j.seguro } })
  }
}

/** Volta ao último ponto seguro. Dados estranhos são ignorados e a fase começa do início. */
export function retomar(v, d) {
  if (!d || typeof d !== 'object') return false
  const j = v.jogo, lista = (l, ok) => Array.isArray(l) && l.every(ok)
  if (lista(d.segredos, (i) => Number.isInteger(i) && achados[i])) v.segredos = [...new Set(d.segredos)]
  const p = d.pos
  if (!p || ![p.x, p.y, p.z, p.rumo].every(Number.isFinite) || !lista(d.feitos, (f) => passos.slice(0, 4).includes(f)) || !lista(d.argolas, (i) => ARGOLAS[i] && Number.isInteger(i))) return false
  if (!d.feitos.length && !d.argolas.length || j.mov.bloqueado(p.x, p.z, p.y) || Math.abs(j.mov.piso(p.x, p.z, p.y) - p.y) > .3) return false
  j.feitos = new Set(d.feitos); j.argolas = new Set(d.argolas); j.voou = !!d.voou; j.seguro = { ...p }; j.mov.colocar(p)
  j.eventos.length = 0; v.dizer('Ficamos aqui!')
  return true
}

export function missao(v) {
  const { id } = v.jogo.objetivo, i = passos.indexOf(id)
  return { passos: desenhos, i: id === 'fim' ? 5 : i < 0 ? 4 : i, titulo: 'Jardim das Marés', direcao: direcoes[id] }
}
export const especial = {
  caderno: (v) => `<h2>Caderno de descobertas</h2><div class="achados">${achados.map(([nome, pergunta, desenho], i) => { const sim = v.segredos.includes(i); return `<button data-uso="${i}" ${sim ? '' : 'disabled'}>${svg(desenho)}<strong>${sim ? nome : '?'}</strong>${sim ? 'Você achou!' : pergunta}</button>` }).join('')}</div>
    <footer><button data-recomecar>${v.confirma ? 'Certeza? Começar de novo' : 'Começar a fase de novo'}</button></footer>`,
}

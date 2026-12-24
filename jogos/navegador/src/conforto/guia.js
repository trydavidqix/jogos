// Guia de uma fase de aventura: ajuda da raposa, descobertas, pausa e gravação.
// Cada fase descreve-se num objeto (ver src/fase1/ritmo.js) e fala com o painel comum. Sem Three.js.
import { tentativa, falhar, fechar } from './ajuste.js'
import { Pausa, CHAVE, gravar } from './regras.js'
import { icone as svg } from './arte.js'

/*
fase = {
  save, titulo,
  ajudas: [null, degrau 1 … degrau 5],   valores que vão para jogo.ritmo; o 3 é o jogo original
  passos, desenhos, passoDe(id),         missão em desenhos
  direcoes, pistas, juntos,              por id de objetivo: caminho, pergunta e frase da terceira ajuda
  elogios, fecha: { evento: segundos },  evento que elogia; evento que fecha um desafio
  desafio(jogo), errou(guia, jogo),      está a tentar um desafio? acabou de falhar?
  achados: [[nome, pergunta, desenho, som, (jogo, pos) => bool]], oito, o último é o peixe do lago
  estado(jogo), repor(jogo, dados) => bool
  quieto(jogo), cabe(jogo, pos)            opcionais: onde se pode parar (a nado, por exemplo) e onde se pode retomar
  parte(jogo)                              opcional: pergunta a fazer antes de retomar uma parte que não espera
  andou(jogo)                              opcional: está a correr bem sem se aproximar do objetivo
}
*/
export class Guia {
  constructor(jogo, p, fase) {
    this.jogo = jogo; this.p = p; this.fase = fase; this.segredos = []; this.usos = {}; this.pausa = new Pausa()
    // o painel comum espera estes campos em todas as fases
    this.j = { get terminada() { return jogo.terminada }, get modo() { return jogo.modo }, batalha: { foco: false } }
    this.tela = p.iniciado ? '' : 'inicio'; this.antes = ''; this.guardou = false; this.confirma = false
    this.relogio = this.duracao = this.parado = this.peixe = this.pescados = this.morde = this.aviso = 0
    this.mensagem = this.som = ''; this.festa = false
    this.zerar(); this.aplicar()
  }
  /** Recomeça só o que é da partida; as descobertas ficam. */
  zerar() { this.dica = this.pedido = this.caidas = this.parado = 0; this.sinal = false; this.menor = Infinity; this.alvo = ''; this.naAgua = false; this.novaRodada() }
  novaRodada() { this.rodada = tentativa(this.p.combate, this.p.pistas.combate) }
  aplicar() {
    if (this.rodada.ritmo !== this.p.combate) this.novaRodada()
    this.jogo.ritmo = this.fase.ajudas[this.dica >= 2 ? 1 : this.rodada.degrau]
  }
  dizer(t) { this.mensagem = t; this.duracao = 3.1 }
  lembrar(i) {
    const a = this.fase.achados[i], novo = !this.segredos.includes(i); if (novo) this.segredos.push(i)
    this.som = a[3]; this.festa = true; this.dizer((novo ? 'Descoberta: ' : '') + a[0]); this.salvar()
  }
  /** Três passos: uma pergunta, o caminho à vista e, por fim, fazer juntos. */
  ajuda() {
    const { id } = this.jogo.objetivo, f = this.fase
    this.pedido = 0; this.tela = ''; this.dica = Math.min(3, this.dica + 1); this.rodada.ajudas++
    this.dizer(this.dica === 1 ? f.pistas[id] ?? 'O que você ainda não olhou?' : this.dica === 2 ? f.direcoes[id] ?? '' : f.juntos?.[id] ?? 'Pule que eu ajudo!'); this.aplicar()
  }
  get seguro() { const j = this.jogo, m = j.mov; return !this.tela && !j.terminada && (this.fase.quieto ? this.fase.quieto(j) : m.noChao && !m.subida) && m.velocidade < .1 }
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
    const j = this.jogo, p = j.mov.pos, o = j.objetivo, f = this.fase
    const d = Math.hypot(o.x - p.x, o.z - p.z)
    if (o.id !== this.alvo) { this.alvo = o.id; this.menor = d; this.parado = 0; this.sinal = false }
    // passear não conta como erro: só mostra o caminho, sem abrir nada
    if (d < this.menor - 1 || f.andou?.(j)) { this.menor = d; this.parado = 0; this.sinal = false } else if ((this.parado += dt) > 30) this.sinal = true
    if (f.desafio(j)) this.rodada.tempo += dt
    if (f.errou(this, j)) { this.caidas++; falhar(this.rodada); if (this.caidas % 2 === 0) this.pedido = .5 }
    for (const e of j.eventos) {
      const tipo = e.tipo ?? e // a fase 6 usa só o nome
      if (tipo === 'inicio') { this.zerar(); this.aplicar(); this.salvar() }
      if (tipo === 'fim') this.salvar()
      if (!f.elogios[tipo] || f.cala?.(tipo, j)) continue
      this.dizer(this.caidas ? 'Você tentou de novo e conseguiu!' : f.elogios[tipo])
      if (f.fecha[tipo]) { if (this.rodada.ritmo === this.p.combate) fechar(this.p.pistas.combate, this.rodada, f.fecha[tipo]); this.novaRodada() }
      this.caidas = this.dica = this.pedido = 0; this.aplicar(); this.salvar()
    }
    f.achados.forEach((a, i) => { if (!this.segredos.includes(i) && a[4](j, p)) this.lembrar(i) })
  }
  recomecar() { this.confirma = false; this.tela = ''; this.jogo.reiniciar(); this.zerar(); this.aplicar(); this.salvar() }
  salvar() {
    if (!this.p.iniciado) return false
    const j = this.jogo, s = j.seguro; gravar(CHAVE, this.p)
    return gravar(this.fase.save, { segredos: this.segredos, ...(j.terminada ? { feitos: [], pos: null } : { feitos: [...j.feitos], ...this.fase.estado(j), pos: { ...s, y: s.y ?? j.mov.piso(s.x, s.z) } }) })
  }
}

export const lista = (l, ok) => Array.isArray(l) && l.every(ok)
export const indices = (l, n) => lista(l, (i) => Number.isInteger(i) && i >= 0 && i < n)
/** Volta ao último ponto seguro. Dados estranhos são ignorados e a fase começa do início. */
export function retomar(v, d) {
  if (!d || typeof d !== 'object') return false
  const j = v.jogo, f = v.fase, p = d.pos
  if (indices(d.segredos, f.achados.length)) v.segredos = [...new Set(d.segredos)]
  if (!p || ![p.x, p.y, p.z, p.rumo].every(Number.isFinite) || !lista(d.feitos, (x) => typeof x === 'string')) return false
  const cabe = f.cabe ? f.cabe(j, p) : !j.mov.bloqueado(p.x, p.z, p.y) && Math.abs(j.mov.piso(p.x, p.z, p.y) - p.y) <= .3
  if (!cabe || !f.repor(j, d)) return false
  j.seguro = { ...p }; j.mov.colocar(p); j.eventos.length = 0; v.dizer('Ficamos aqui!'); if (f.parte?.(j)) v.tela = 'retomada'
  return true
}
export function missao(v) {
  const { id } = v.jogo.objetivo, f = v.fase
  return { passos: f.desenhos, i: id === 'fim' ? f.desenhos.length : f.passoDe(id, v.jogo), titulo: f.titulo, direcao: f.direcoes[id] ?? '' }
}
export const especial = {
  retomada: (v) => `${svg('raposa')}<h2>${v.fase.parte(v.jogo)}</h2><footer><button data-acao="voltar" class="principal">Vamos!　↵</button></footer>`,
  caderno: (v) => `<h2>Caderno de descobertas</h2><div class="achados">${v.fase.achados.map(([nome, pergunta, desenho], i) => { const sim = v.segredos.includes(i); return `<button data-uso="${i}" ${sim ? '' : 'disabled'}>${svg(desenho)}<strong>${sim ? nome : '?'}</strong>${sim ? 'Você achou!' : pergunta}</button>` }).join('')}</div>
    <footer><button data-recomecar>${v.confirma ? 'Certeza? Começar de novo' : 'Começar a fase de novo'}</button></footer>`,
}

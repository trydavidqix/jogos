// O que os três bichos têm em comum: eventos, sentido, ponto seguro e passo do jogo. Sem Three.js nem DOM.
export const { sin, cos, min, max, abs, hypot, atan2, exp, PI } = Math
export const limitar = (x, a, b) => max(a, min(b, x))
export const giro = (a) => atan2(sin(a), cos(a))
export const suave = (a, b, x) => { const t = limitar((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
/** Sorteio com semente: a mesma partida repete-se igual, e a semente vai na gravação. */
export function sorte(semente) { let s = semente >>> 0 || 1; return () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export const baralhar = (l, R) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]] } return a }
export const novaSemente = () => Math.random() * 2 ** 31 | 0

/*
Entrada `e` de cada passo:
  frente -1..1, vira -1..1 (+ = direita), sobe -1..1 (Espaço / Q), olhaX, olhaY (radianos do rato),
  sentido: bool (V seguro), agir: bool (F seguro), agiu: bool (F acabou de ser carregado), salta: bool (Espaço acabou de ser carregado),
  passoX, passoY: -1, 0, 1 (A/D e W/S acabados de carregar), voltar: bool (R)
Cada bicho define: iniciar(R), andar(dt, e), objetivo { id, x, y, z, texto, segredo? }, PARTES, INICIO.
*/
export class Olhos {
  constructor(bicho, corpo, { semente = novaSemente(), ajuda } = {}) {
    this.bicho = bicho; this.mov = corpo; this.eventos = []; this.ouvintes = new Set(); this.ritmo = ajuda
    this.reiniciar(semente)
  }
  reiniciar(semente = novaSemente()) {
    this.semente = semente; this.feitos = new Set(); this.sentido = 0; this.perigo = 0; this.tempo = 0; this.modo = 'livre'; this.espera = 0
    this.eventos.length = 0; this.iniciar(sorte(semente)); this.mov.colocar(this.INICIO); this.seguro = { ...this.INICIO }; this.emitir('inicio')
  }
  ouvir(f) { this.ouvintes.add(f); return () => this.ouvintes.delete(f) }
  emitir(tipo, dados) { const v = { tipo, ...dados }; this.eventos.push(v); for (const f of this.ouvintes) f(v) }
  fazer(parte) { if (this.feitos.has(parte)) return; this.feitos.add(parte); this.emitir('parte', { parte }); if (this.terminada) this.emitir('fim') }
  get terminada() { return this.PARTES.every((p) => this.feitos.has(p)) }
  voltar() { this.mov.colocar(this.seguro); this.emitir('voltar') }
  passo(dt, e) {
    dt = min(dt, .05); this.tempo += dt
    const liga = !!e.sentido; if (liga !== !!this.ligado) { this.ligado = liga; this.emitir('sentido', { ligado: liga }) }
    this.sentido += (+liga - this.sentido) * (1 - exp(-dt * 7)); if (e.voltar) this.voltar()
    this.andar(dt, e)
  }
}

// Regras da casa: mochila, baú, comida e receitas. Sem Three.js nem DOM.
// Peixes e conchas são os mesmos das melhorias de armas (InventarioArmas): só há uma contagem.
export const SAVE_MOCHILA = 'mochila-v1'
export const CABE = 24 // itens na mochila; o baú não tem limite
export const LUGARES = 3 // ingredientes por prato

export const ITENS = {
  maca: { nome: 'Maçã', um: 'uma maçã' }, banana: { nome: 'Banana', um: 'uma banana' }, melancia: { nome: 'Melancia', um: 'uma melancia' },
  abacaxi: { nome: 'Abacaxi', um: 'um abacaxi' }, coco: { nome: 'Coco', um: 'um coco' }, carne: { nome: 'Carne', um: 'um pedaço de carne' },
  tempero: { nome: 'Tempero', um: 'um tempero' }, madeira: { nome: 'Madeira', um: 'uma madeira' },
  peixe: { nome: 'Peixe', um: 'um peixe', recurso: 'peixes' }, concha: { nome: 'Concha', um: 'uma concha', recurso: 'conchas' },
}
export const TIPOS = Object.keys(ITENS)
export const COMIDA = TIPOS.filter((t) => t !== 'madeira' && t !== 'concha')

/** Cada prato dá um efeito bom e curto. pista: ingredientes que as lagostas mostram; os outros ficam por descobrir. */
export const RECEITAS = [
  { id: 'espetinho', nome: 'Espetinho do cais', com: ['peixe', 'tempero'], pista: ['peixe'], efeito: 'vento', dura: 60, diz: 'Pernas de vento!' },
  { id: 'salada', nome: 'Salada do sol', com: ['maca', 'banana', 'melancia'], pista: ['melancia'], efeito: 'mola', dura: 60, diz: 'Pulo de mola!' },
  { id: 'moqueca', nome: 'Moqueca da ilha', com: ['peixe', 'coco', 'tempero'], pista: ['coco', 'peixe'], efeito: 'brilho', dura: 90, diz: 'Você está brilhando!' },
  { id: 'assado', nome: 'Assado da fogueira', com: ['carne', 'tempero'], pista: ['carne'], efeito: 'ima', dura: 60, diz: 'As coisas vêm até você!' },
  { id: 'suco', nome: 'Suco da tarde', com: ['abacaxi', 'coco'], pista: ['abacaxi'], efeito: 'pluma', dura: 60, diz: 'Leve como pluma!' },
  { id: 'bolo', nome: 'Bolo arco-íris', com: ['banana', 'coco', 'maca'], pista: ['banana', 'maca'], efeito: 'cores', dura: 90, diz: 'Um rastro de cores!' },
]
export const receita = (id) => RECEITAS.find((r) => r.id === id) ?? null
const chave = (l) => [...l].sort().join('+')
const PELA_CHAVE = new Map(RECEITAS.map((r) => [chave(r.com), r]))

/** Quantos ingredientes estão certos na receita mais parecida: a dica depois de uma mistura errada. */
export function certos(l) {
  let melhor = 0
  for (const r of RECEITAS) { const falta = [...r.com]; let n = 0; for (const t of l) { const i = falta.indexOf(t); if (i >= 0) { falta.splice(i, 1); n++ } } melhor = Math.max(melhor, n) }
  return melhor
}

const conta = (v) => Number.isInteger(v) && v > 0 ? Math.min(v, 999) : 0
function limpar(o) {
  const s = {}
  if (o && typeof o === 'object') for (const t of TIPOS) { const n = ITENS[t].recurso ? 0 : conta(Object.hasOwn(o, t) ? o[t] : 0); if (n) s[t] = n }
  return s
}
function guardado() { try { return globalThis.localStorage ?? null } catch { return null } }

export class Mochila {
  /** armas: InventarioArmas, dono dos peixes e das conchas. */
  constructor({ armas, storage = guardado() }) { this.armas = armas; this.storage = storage; this.carregar() }
  carregar() {
    let d = null; try { d = JSON.parse(this.storage?.getItem(SAVE_MOCHILA) ?? 'null') } catch { /* estragado: começa vazio */ }
    if (!d || typeof d !== 'object') d = {}
    this.mochila = limpar(d.mochila); this.bau = limpar(d.bau)
    // Mais do que cabe não se perde: vai para o baú.
    for (const t of TIPOS) while (this.cheia > CABE && this.mochila[t]) this.mover(t, 1, this.mochila, this.bau)
    this.visitas = conta(d.casa?.visitas); this.noite = d.casa?.noite === true
    this.receitas = Array.isArray(d.receitas) ? RECEITAS.map((r) => r.id).filter((id) => d.receitas.includes(id)) : []
  }
  salvar() {
    try { this.storage?.setItem(SAVE_MOCHILA, JSON.stringify({ v: 1, mochila: this.mochila, bau: this.bau, casa: { ilha: 'porto', visitas: this.visitas, noite: this.noite }, receitas: this.receitas })); return !!this.storage } catch { return false }
  }
  get cheia() { return Object.values(this.mochila).reduce((a, b) => a + b, 0) }
  get livre() { return Math.max(0, CABE - this.cheia) }
  tem(t) { const r = ITENS[t]?.recurso; return r ? this.armas.recursos[r] : this.mochila[t] ?? 0 }
  noBau(t) { return this.bau[t] ?? 0 }
  /** Apanhar. Devolve false se não couber. */
  apanhar(t) {
    const i = ITENS[t]; if (!i) return false
    if (i.recurso) { this.armas.adicionarRecursos({ [i.recurso]: 1 }); return true }
    if (!this.livre) return false
    this.mochila[t] = (this.mochila[t] ?? 0) + 1; this.salvar(); return true
  }
  mover(t, n, de, para) { n = Math.min(n, de[t] ?? 0); if (n <= 0) return 0; de[t] -= n; if (!de[t]) delete de[t]; para[t] = (para[t] ?? 0) + n; return n }
  /** Peixes e conchas andam sempre com o menino, por isso não vão para o baú. */
  guardar(t, n = 1) { const k = this.mover(t, n, this.mochila, this.bau); if (k) this.salvar(); return k }
  tirar(t, n = 1) { const k = this.mover(t, Math.min(n, this.livre), this.bau, this.mochila); if (k) this.salvar(); return k }
  guardarTudo() { let k = 0; for (const t of Object.keys(this.mochila)) k += this.mover(t, 999, this.mochila, this.bau); if (k) this.salvar(); return k }
  gastar(t) {
    if (this.tem(t) < 1) return false
    const r = ITENS[t].recurso
    if (r) return this.armas.gastarRecurso(r)
    if (!--this.mochila[t]) delete this.mochila[t]; return true
  }
  /** Tenta um prato. Mistura errada devolve tudo e diz quantos ingredientes estavam certos. */
  cozinhar(l) {
    if (!Array.isArray(l) || l.length < 2 || l.length > LUGARES || !l.every((t) => COMIDA.includes(t))) return { ok: false, motivo: 'poucos' }
    if (l.some((t) => this.tem(t) < l.filter((x) => x === t).length)) return { ok: false, motivo: 'falta' }
    if (this.tem('madeira') < 1) return { ok: false, motivo: 'lenha' }
    const r = PELA_CHAVE.get(chave(l)); if (!r) return { ok: false, motivo: 'mistura', certos: certos(l) }
    for (const t of l) this.gastar(t)
    this.gastar('madeira')
    const nova = !this.receitas.includes(r.id); if (nova) this.receitas.push(r.id)
    this.salvar(); return { ok: true, receita: r, nova }
  }
  dormir() { this.noite = !this.noite; this.visitas = Math.min(999, this.visitas + 1); this.salvar() }
}

/** Efeitos dos pratos: só coisas boas, com tempo. Comer outra vez renova, não soma. */
export class Efeitos {
  ativos = new Map()
  comer(r) { this.ativos.set(r.efeito, r.dura) }
  passo(dt) { for (const [e, t] of this.ativos) if (t - dt <= 0) this.ativos.delete(e); else this.ativos.set(e, t - dt) }
  tem(e) { return this.ativos.has(e) }
  /** Volta ao que estava ativo ao recarregar; ignora o que não conhece. */
  repor(l) { if (Array.isArray(l)) for (const q of l) { const r = Array.isArray(q) && RECEITAS.find((x) => x.efeito === q[0]); if (r && q[1] > 0) this.ativos.set(r.efeito, Math.min(r.dura, +q[1])) } }
}

/** O que aparece na ilhota em cada visita. Mesma visita, mesmos lugares. Cada receita tem sempre com que ser feita. */
export function sortear(lugares, visita) {
  let s = (visita + 1) * 2654435761 >>> 0
  const r = () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 >>> 0; return (s >>> 8) / 16777216 }
  const fixos = ['madeira', 'madeira', 'madeira', 'tempero', 'tempero', 'coco', 'coco', 'maca', 'banana', 'melancia', 'abacaxi', 'carne', 'concha', 'concha', 'concha']
  const extra = ['maca', 'banana', 'coco', 'madeira', 'tempero', 'concha', 'abacaxi', 'melancia', 'carne']
  const l = lugares.map((p, i) => ({ ...p, i }))
  for (let i = l.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]] }
  return l.map((p, i) => ({ ...p, tipo: fixos[i] ?? extra[r() * extra.length | 0] }))
}

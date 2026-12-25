// O Reino visto pela página: as regras (regras.js) mais o que o guia comum espera de uma fase. Sem Three.js.
import { Reino, TERRAS } from './regras.js'
import { N, centro } from '../ilha/relevo.js'
export const TERRENO = { prado: [7, 7], outono: [1, 7], neve: [7, 1], deserto: [13, 7], vulcao: [7, 13], cristal: [13, 1] }
/** Meio de uma terra, em metros. */
export const meio = (id) => { const [x, z] = TERRENO[id], a = centro((z + 2) * N + x + 2), b = centro((z + 3) * N + x + 3); return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 } }
export const terraDe = (reino, c) => TERRAS[reino.dono[c]] ?? null
/** O recurso que dorme em cada terra. */
export const PROPRIO = { outono: 'fruta', neve: 'peixe', deserto: 'trigo', vulcao: 'brasa', cristal: 'cristal' }
const PARADO = { x: 0, y: .5, z: 0, rumo: 0 }

export class JogoReino {
  constructor({ semente } = {}) {
    this.reino = new Reino({ semente }); this.eventos = []; this.feitos = new Set(); this.modo = 'cima'; this.seguro = { ...PARADO }; this.terminada = false; this.ferramenta = 'mao'; this.oficio = 'lenhador'
    this.mov = { pos: { x: 0, y: .5, z: 0 }, noChao: true, velocidade: 0, colocar() {}, piso: () => .5, bloqueado: () => false }
  }
  get objetivo() { const o = this.reino.objetivo(), p = o.terra ? meio(o.terra) : { x: 0, z: 0 }; return { id: o.tipo, ...p } }
  /** Fontes de uma terra que têm segredo. */
  dela(t) { return this.reino.fontes.filter((f) => f.recurso === PROPRIO[t] && terraDe(this.reino, f.c) === t) }
  /** Passa os acontecimentos das regras para a fila da página. */
  ler() { this.eventos.push(...this.reino.eventos); this.reino.limpar() }
  passo(dt) { this.reino.atualizar(dt); this.ler() }
  fazer(a) { const r = this.reino.fazer(a); this.ler(); return r }
  reiniciar() { this.reino = new Reino({}); this.feitos.clear(); this.eventos.length = 0; this.eventos.push({ tipo: 'inicio' }) }
  estado() { return { reino: this.reino.estado() } }
  repor(d) { if (!d?.reino || !this.reino.repor(d.reino)) return false; this.reino.limpar(); this.eventos.length = 0; return true }
}

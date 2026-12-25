// Peças repetidas do Reino numa malha por tipo, com um salto de mola quando nascem ou mudam.
import * as T from 'three'
const { abs, max, min } = Math, MAX = 48

/** fazer(chave) devolve as partes { geo, mat, sombra? } da peça. */
export function criarLotes(cena, fazer) {
  const lotes = new Map(), nasce = new Map(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(); let lista = []
  function lote(chave) { let l = lotes.get(chave); if (!l) { l = fazer(chave).map((p) => { const o = new T.InstancedMesh(p.geo, p.mat, MAX); o.castShadow = p.sombra !== false; o.receiveShadow = true; o.frustumCulled = false; o.count = 0; cena.add(o); return o }); lotes.set(chave, l) } return l }
  function arrumar() {
    const n = new Map(); for (const i of lista) { const l = lote(i.chave), k = n.get(i.chave) ?? 0; if (k >= MAX) continue; n.set(i.chave, k + 1); const s = nasce.get(i.id)?.s ?? 0, e = i.e ?? 1; M.compose(P.set(i.x, i.y, i.z), Q.setFromEuler(E.set(0, i.r ?? 0, 0)), S.set(e * (1 - s * .4), max(.02, e * (1 + s)), e * (1 - s * .4))); for (const o of l) o.setMatrixAt(k, M) }
    for (const [chave, l] of lotes) for (const o of l) { o.count = n.get(chave) ?? 0; o.visible = o.count > 0; if (o.count) o.instanceMatrix.needsUpdate = true }
  }
  return {
    /** itens: [{ id, chave, x, y, z, r?, e? }] */
    por(itens) { lista = itens; arrumar() },
    pular(id, s = -.7) { nasce.set(id, { s, v: 0 }) },
    atualizar(dt) { if (!nasce.size) return; const d = min(dt, .05) / 3; for (const [id, s] of nasce) { for (let i = 0; i < 3; i++) { s.v += (-s.s * 260 - s.v * 13) * d; s.s += s.v * d } if (abs(s.s) + abs(s.v) * .05 < .003) nasce.delete(id) } arrumar() },
    aquecer(chaves) { chaves.forEach(lote) },
  }
}

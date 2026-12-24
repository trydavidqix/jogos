// Base local da Fase 4: terreno da fase 4, blocos boleados (sem arestas secas na escala 10x da cozinha),
// materiais de reboco/cal, madeira colorida, cerâmica e ferro fundido, reutilizando base2.js e base3.js.
import { altura, normal } from '../plano.js'
export {
  criarRng, BancoMalhas, BancoCor, pegarMaterial, criarQuadro, quadroEm,
  addTabua, addTubo, addCilindroOrg, addTufo, addGrade, addGradeCor, addCristalCor,
  hexLin, mistCor, envelhecer, brilhoVivo,
  criarMatPanoCor, criarMatOrganicoCor,
  criarInstancias, extrairPeca, instanciarPeca, contarTris,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor,
  criarMatNacar, criarMatBronze, criarMatPedraTemplo, criarMatPerola,
} from '../../fase3/lugares/base3.js'
import { envelhecer } from '../../fase2/lugares/base2.js'

const { min } = Math

/** Altura do terreno da Fase 4. */
export const chao = (x, z) => altura(x, z)

/** Normal do terreno da Fase 4. */
export function inclinarNoChao(x, z) {
  const n = normal(x, z, 0.35)
  return { nx: n.x, ny: n.y, nz: n.z }
}

/**
 * Caixa com cantos chanfrados/boleados reais, UV em metros e cor nos vértices (BancoCor).
 * Centrada em (0, 0, 0) no quadro `q`, dimensões totais (lx, ly, lz), chanfro `ch`.
 */
export function addCaixaBoleada(banco, q, lx, ly, lz, ch, corFn) {
  const c = min(ch, lx * 0.22, ly * 0.22, lz * 0.22)
  const hx = lx * 0.5, hy = ly * 0.5, hz = lz * 0.5
  const ix = hx - c, iy = hy - c, iz = hz - c
  const pos = [], uv = [], cor = [], idx = []

  // Gera 6 faces planas principais + 12 chanfros de aresta fechados (faces voltadas para fora!)
  const addQuad = (p0, p1, p2, p3, uLen, vLen, kCor) => {
    const b = pos.length / 3
    const pts = [p0, p1, p2, p3]
    const uvs = [[0, 0], [uLen, 0], [uLen, vLen], [0, vLen]]
    for (let i = 0; i < 4; i++) {
      const p = pts[i], pw = q(p[0], p[1], p[2])
      const col = typeof corFn === 'function' ? corFn(p[0] / (hx || 1), p[1] / (hy || 1), p[2] / (hz || 1), kCor) : corFn
      pos.push(pw[0], pw[1], pw[2])
      uv.push(uvs[i][0], uvs[i][1])
      cor.push(col[0], col[1], col[2])
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }

  // 6 faces principais (CCW vistas de fora)
  addQuad([-ix, -iy, hz], [ix, -iy, hz], [ix, iy, hz], [-ix, iy, hz], ix * 2, iy * 2, 0)         // +z
  addQuad([ix, -iy, -hz], [-ix, -iy, -hz], [-ix, iy, -hz], [ix, iy, -hz], ix * 2, iy * 2, 0)    // -z
  addQuad([-ix, hy, iz], [ix, hy, iz], [ix, hy, -iz], [-ix, hy, -iz], ix * 2, iz * 2, 1)        // +y
  addQuad([-ix, -hy, -iz], [ix, -hy, -iz], [ix, -hy, iz], [-ix, -hy, iz], ix * 2, iz * 2, -1)   // -y
  addQuad([hx, -iy, iz], [hx, -iy, -iz], [hx, iy, -iz], [hx, iy, iz], iz * 2, iy * 2, 0)        // +x
  addQuad([-hx, -iy, -iz], [-hx, -iy, iz], [-hx, iy, iz], [-hx, iy, -iz], iz * 2, iy * 2, 0)    // -x

  if (c > 1e-4) {
    const chL = c * 1.414
    // 4 chanfros horizontais superiores (+y)
    addQuad([-ix, iy, hz], [ix, iy, hz], [ix, hy, iz], [-ix, hy, iz], ix * 2, chL, 2)           // +y/+z
    addQuad([ix, iy, -hz], [-ix, iy, -hz], [-ix, hy, -iz], [ix, hy, -iz], ix * 2, chL, 2)       // +y/-z
    addQuad([hx, iy, iz], [hx, iy, -iz], [ix, hy, -iz], [ix, hy, iz], iz * 2, chL, 2)           // +y/+x
    addQuad([-hx, iy, -iz], [-hx, iy, iz], [-ix, hy, iz], [-ix, hy, -iz], iz * 2, chL, 2)       // +y/-x
    // 4 chanfros horizontais inferiores (-y)
    addQuad([-ix, -hy, iz], [ix, -hy, iz], [ix, -iy, hz], [-ix, -iy, hz], ix * 2, chL, -2)      // -y/+z
    addQuad([ix, -hy, -iz], [-ix, -hy, -iz], [-ix, -iy, -hz], [ix, -iy, -hz], ix * 2, chL, -2)  // -y/-z
    addQuad([ix, -hy, iz], [ix, -hy, -iz], [hx, -iy, -iz], [hx, -iy, iz], iz * 2, chL, -2)      // -y/+x
    addQuad([-ix, -hy, -iz], [-ix, -hy, iz], [-hx, -iy, iz], [-hx, -iy, -iz], iz * 2, chL, -2)  // -y/-x
    // 4 chanfros verticais
    addQuad([ix, -iy, hz], [hx, -iy, iz], [hx, iy, iz], [ix, iy, hz], chL, iy * 2, 2)           // +x/+z
    addQuad([hx, -iy, -iz], [ix, -iy, -hz], [ix, iy, -hz], [hx, iy, -iz], chL, iy * 2, 2)       // +x/-z
    addQuad([-ix, -iy, -hz], [-hx, -iy, -iz], [-hx, iy, -iz], [-ix, iy, -hz], chL, iy * 2, 2)   // -x/-z
    addQuad([-hx, -iy, iz], [-ix, -iy, hz], [-ix, iy, hz], [-hx, iy, iz], chL, iy * 2, 2)       // -x/+z

    // 8 triângulos de canto (fecha 100% a caixa boleada sem furos!)
    const addTri = (a, b, d) => {
      const o = pos.length / 3
      for (const p of [a, b, d]) {
        const pw = q(p[0], p[1], p[2])
        const col = typeof corFn === 'function' ? corFn(p[0] / (hx || 1), p[1] / (hy || 1), p[2] / (hz || 1), 2) : corFn
        pos.push(pw[0], pw[1], pw[2]); uv.push(0, 0); cor.push(col[0], col[1], col[2])
      }
      idx.push(o, o + 1, o + 2)
    }
    addTri([ix, iy, hz], [hx, iy, iz], [ix, hy, iz])
    addTri([hx, iy, -iz], [ix, iy, -hz], [ix, hy, -iz])
    addTri([-ix, iy, -hz], [-hx, iy, -iz], [-ix, hy, -iz])
    addTri([-hx, iy, iz], [-ix, iy, hz], [-ix, hy, iz])
    addTri([ix, -hy, iz], [hx, -iy, iz], [ix, -iy, hz])
    addTri([ix, -hy, -iz], [ix, -iy, -hz], [hx, -iy, -iz])
    addTri([-ix, -hy, -iz], [-hx, -iy, -iz], [-ix, -iy, -hz])
    addTri([-ix, -hy, iz], [-ix, -iy, hz], [-hx, -iy, iz])
  }

  banco.anexar(pos, uv, cor, idx)
}

/** Material de madeira colorida gasta com veio/manchas em metros do mundo (para móveis, livros e chão da cozinha). */
export function criarMatMadeiraCor(T, mats, escala = 0.25) {
  const opt = { color: 0xffffff, vertexColors: true, roughness: 0.78, metalness: 0.02 }
  if (mats?.tx?.tabua) {
    const mapa = mats.tx.tabua.clone()
    mapa.repeat.setScalar(escala)
    mapa.needsUpdate = true
    opt.map = mapa
    if (mats.tx.tabuaN) {
      const nor = mats.tx.tabuaN.clone()
      nor.repeat.setScalar(escala)
      nor.needsUpdate = true
      opt.normalMap = nor
      opt.normalScale = new T.Vector2(0.85, 0.85)
    }
  }
  return envelhecer(new T.MeshStandardMaterial(opt), { manchas: 0.38, relevo: 0.28, escala: 0.35 })
}

/** Material de reboco/cal gasta para paredes da cozinha, torre do moinho e torre do farol. */
export function criarMatCal(T, mats, side = T.FrontSide, escala = 0.22) {
  const opt = { color: 0xffffff, vertexColors: true, roughness: 0.88, metalness: 0.0, side }
  if (mats?.tx?.rocha) {
    const mapa = mats.tx.rocha.clone()
    mapa.repeat.setScalar(escala)
    mapa.needsUpdate = true
    opt.map = mapa
    if (mats.tx.rochaN) {
      const nor = mats.tx.rochaN.clone()
      nor.repeat.setScalar(escala)
      nor.needsUpdate = true
      opt.normalMap = nor
      opt.normalScale = new T.Vector2(0.65, 0.65)
    }
  }
  return envelhecer(new T.MeshStandardMaterial(opt), { manchas: 0.42, relevo: 0.35, escala: 0.28 })
}

/** Material de cerâmica/azulejo vidrado com desgaste sutil (para azulejos, louça, frascos e queijo/pão). */
export function criarMatCeramica(T, roughness = 0.36) {
  return envelhecer(new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness,
    metalness: 0.04,
  }), { manchas: 0.28, relevo: 0.16, escala: 0.55 })
}

/** Material de ferro fundido escuro envelhecido (nunca liso espelhado perto da luz!). */
export function criarMatFerro(T) {
  return envelhecer(new T.MeshStandardMaterial({
    color: 0x3b3d42,
    roughness: 0.58,
    metalness: 0.62,
  }), { manchas: 0.50, relevo: 0.35, escala: 0.8 })
}

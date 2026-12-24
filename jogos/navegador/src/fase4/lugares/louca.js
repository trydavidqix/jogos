// Louça, comida, utensílios, cestos/réstias de alho pendurados e torrões de açúcar (TORROES).
// Todos os objetos sobre MOVEIS respeitam a altura <= 3 m e mantêm 3,2 m livres acima do TRILHO.
import { COZINHA, MOVEIS, TORROES } from '../plano.js'
import {
  criarRng, criarQuadro, quadroEm, pegarMaterial,
  BancoCor, hexLin, mistCor,
  addCaixaBoleada, addTuboArcoCor, addEsferaArcoCor, addSuperficieArco,
  criarMatCeramica, criarMatMadeiraCor, criarMatFerro, criarMatPanoCor,
  brilhoVivo, criarInstancias,
} from './base4.js'
import { geoFolhaTrepadeira } from '../../fase1/aldeia/base.js'

const { sin, cos, PI } = Math

const COR_PAO_CASCA = hexLin(0xb87634)
const COR_PAO_MIOLO = hexLin(0xe8d5a8)
const COR_QUEIJO = hexLin(0xe8be46)
const COR_QUEIJO_FURO = hexLin(0xb88924)
const COR_CER_CREME = hexLin(0xe8e0cc)
const COR_CER_AZUL = hexLin(0x3b6891)
const COR_BARRO = hexLin(0xa86442)
const COR_FARINHA = hexLin(0xf4efe4)
const COR_CAFE = hexLin(0x3a2416)
const COR_MAD = hexLin(0x9a6d42)
const COR_FERRO = hexLin(0x5a5d62)
const COR_MEL = hexLin(0xd98a24)
const COR_AZEITE = hexLin(0x7c8e38)
const COR_ALHO = hexLin(0xede6dc)
const COR_ALHO_ROXO = hexLin(0xb58fa0)
const COR_PALHA = hexLin(0xc8a462)
const COR_LIVRO_CAPA = hexLin(0x7c3228)
const COR_LIVRO_PAG = hexLin(0xede4c8)
const COR_ACUCAR = hexLin(0xfff6e0)
const TONS_ERVA = [0x6e9e44, 0x568736, 0x82b04f, 0x4c7a2e]

/** Constrói louça/comida na mesa, frascos/vasos na bancada, cestos/alhos no teto e torrões de açúcar. */
export function construirLoucaCozinha(ctx) {
  const { T, mats, cozinha } = ctx
  const rng = criarRng(4033)

  const bCer = new BancoCor()
  const bMad = new BancoCor()
  const bFerro = new BancoCor()
  const folhas = []

  construirObjetosMesa(bCer, bMad, bFerro)
  construirObjetosBancada(bCer, bMad, folhas, rng)
  construirPenduradosTeto(bCer, bMad, rng)

  const mCer = bCer.finalizar(T, criarMatCeramica(T, 0.34), 'cozinha-louca-ceramica', { sombra: true, recebeSombra: true })
  const mMad = bMad.finalizar(T, criarMatMadeiraCor(T, mats, 0.25), 'cozinha-louca-madeira', { sombra: true, recebeSombra: true })
  const mFer = bFerro.finalizar(T, criarMatFerro(T), 'cozinha-louca-ferro', { sombra: true, recebeSombra: true })
  for (const m of [mCer, mMad, mFer]) {
    if (m) cozinha.add(m)
  }

  // Folhas dos vasos de ervas na bancada (InstancedMesh com mats.folha)
  const mErvas = criarInstancias(T, geoFolhaTrepadeira(T), pegarMaterial(T, mats, 'folha'), folhas, { nome: 'cozinha-ervas' })
  if (mErvas) cozinha.add(mErvas)

  return construirTorroes(T, cozinha, rng)
}

/** Pão fatiado, queijo, faca, tigela, chávena, farinha espalhada e livro aberto sobre MOVEIS.mesa. */
function construirObjetosMesa(bCer, bMad, bFerro) {
  const m = MOVEIS.mesa
  const y = m.y1 // 8.0

  // 1. Pão rústico fatiado (lado sul da mesa, longe do trilho!)
  const qPao = criarQuadro(m.x - 5.5, y, m.z + 3.4, 0.28)
  addEsferaArcoCor(bCer, quadroEm(qPao, 0, 0.85, 0), 2.1, 1.05, 1.35, (u, v) => { // golpes da navalha e farinha por cima
    const px = Math.sin(v * Math.PI) * Math.cos(u * Math.PI * 2), pz = Math.sin(v * Math.PI) * Math.sin(u * Math.PI * 2), k = Math.abs(((px * 1.9 + pz * 0.35 + 9) % 1) - 0.5)
    return mistCor(COR_PAO_CASCA, COR_PAO_MIOLO, (v < 0.36 || v > 0.64) && Math.abs(pz) < 0.62 && k < 0.13 ? 0.9 : 0.06 + 0.1 * Math.sin(u * 40) * Math.sin(v * 31) ** 2)
  }, 56, 36)
  // 2 fatias caídas ao lado
  for (let i = 0; i < 2; i++) {
    addCaixaBoleada(bCer, quadroEm(qPao, 2.35 + i * 0.55, 0.72, 0.1 * i, 0.1, 0, -0.35 - i * 0.18), 0.36, 1.55, 1.95, 0.08,
      (nx) => (Math.abs(nx) < 0.7 ? COR_PAO_MIOLO : COR_PAO_CASCA))
  }

  // 2. Cunha de queijo amarelo com furinhos
  const qQ = criarQuadro(m.x - 1.4, y, m.z + 3.8, -0.45)
  addCaixaBoleada(bCer, quadroEm(qQ, 0, 0.75, 0), 2.0, 1.48, 1.65, 0.12,
    (nx, ny, nz) => (sin(nx * 9 + nz * 7) * cos(ny * 8) > 0.65 ? COR_QUEIJO_FURO : COR_QUEIJO))

  // 3. Faca de moleiro (cabo de madeira + lâmina)
  const qFaca = criarQuadro(m.x - 3.2, y + 0.18, m.z + 2.5, 0.65)
  addCaixaBoleada(bMad, quadroEm(qFaca, -1.2, 0, 0), 1.4, 0.28, 0.34, 0.08, COR_MAD)
  addCaixaBoleada(bFerro, quadroEm(qFaca, 0.65, 0, 0.03), 2.3, 0.08, 0.42, 0.02, COR_FERRO)

  // 4. Tigela grande de cerâmica azul/creme + colher de pau apoiada
  const qTig = criarQuadro(m.x + 3.2, y, m.z + 3.4, 0.3)
  addTuboArcoCor(bCer, qTig, [[0, 0, 0], [0, 0.55, 0], [0, 1.35, 0], [0, 1.55, 0]], [1.1, 1.65, 1.85, 1.72], 16,
    (t) => (t > 0.45 && t < 0.78 ? COR_CER_AZUL : COR_CER_CREME), { fecharFim: false })
  addEsferaArcoCor(bCer, quadroEm(qTig, 0, 1.15, 0), 1.52, 0.15, 1.52, () => COR_FARINHA, 12, 4)
  addTuboArcoCor(bMad, qTig, [[-0.6, 0.9, 0], [1.9, 2.3, 0.4]], [0.16, 0.12], 6, () => COR_MAD)

  // 5. Chávena com pires e asa + café escuro
  const qCha = criarQuadro(m.x + 6.8, y, m.z + 3.0, -0.5)
  addEsferaArcoCor(bCer, quadroEm(qCha, 0, 0.12, 0), 1.35, 0.16, 1.35, () => COR_CER_CREME, 14, 4)
  addTuboArcoCor(bCer, qCha, [[0, 0.18, 0], [0, 0.75, 0], [0, 1.32, 0]], [0.68, 0.88, 0.92], 14,
    (t) => (t > 0.65 ? COR_CER_AZUL : COR_CER_CREME), { fecharFim: false })
  addEsferaArcoCor(bCer, quadroEm(qCha, 0, 1.05, 0), 0.78, 0.08, 0.78, () => COR_CAFE, 10, 3)
  addTuboArcoCor(bCer, qCha, [[0.85, 1.10, 0], [1.35, 0.95, 0], [1.35, 0.50, 0], [0.80, 0.40, 0]], 0.11, 6, () => COR_CER_CREME)

  // 6. Mancha de farinha espalhada sobre a mesa
  addEsferaArcoCor(bCer, criarQuadro(m.x - 4.2, y + 0.04, m.z - 3.6, 0.4), 2.4, 0.10, 1.65, () => COR_FARINHA, 12, 4)

  // 7. Livro de receitas aberto com páginas curvadas (lado norte da mesa, fora do trilho!)
  const qLiv = criarQuadro(m.x + 2.8, y + 0.08, m.z - 3.9, 0.18)
  addCaixaBoleada(bMad, quadroEm(qLiv, 0, 0.12, 0), 4.8, 0.24, 3.4, 0.05, COR_LIVRO_CAPA)
  for (const lado of [-1, 1]) {
    addSuperficieArco(bCer, quadroEm(qLiv, 0, 0.26, 0), 6, 4, (u, v) => {
      const lx = lado * (u * 2.25)
      const lz = (v - 0.5) * 3.1
      const ly = sin(u * PI) * 0.36
      return [lx, ly, lz]
    }, (u, v) => (sin(v * 28) > 0.5 && u > 0.15 && u < 0.85 ? COR_BARRO : COR_LIVRO_PAG), { inverter: lado < 0 })
  }
}

/** Frascos de vidro/barro, pote com colheres de pau e 3 vasos de ervas sobre MOVEIS.bancada. */
function construirObjetosBancada(bCer, bMad, folhas, rng) {
  const b = MOVEIS.bancada
  const y = b.y1 // 9.0

  // 4 frascos (mel, azeite, farinha, tempero) na metade oeste da bancada (longe do trilho!)
  const frascos = [
    { x: b.x - 18.2, z: b.z - 1.5, r: 0.95, h: 2.35, cor: COR_MEL },
    { x: b.x - 15.6, z: b.z - 1.9, r: 0.78, h: 2.75, cor: COR_AZEITE },
    { x: b.x - 13.0, z: b.z - 1.4, r: 1.05, h: 2.15, cor: COR_FARINHA },
    { x: b.x - 10.6, z: b.z - 2.0, r: 0.72, h: 1.85, cor: COR_BARRO },
  ]
  for (const f of frascos) {
    const q = criarQuadro(f.x, y, f.z)
    addTuboArcoCor(bCer, q, [[0, 0, 0], [0, f.h * 0.65, 0], [0, f.h * 0.85, 0], [0, f.h, 0]], [f.r, f.r * 1.06, f.r * 0.55, f.r * 0.62], 12,
      (t) => mistCor(f.cor, COR_CER_CREME, t > 0.75 ? 0.45 : 0.08))
    // Rolha de cortiça no topo
    addTuboArcoCor(bMad, q, [[0, f.h - 0.08, 0], [0, f.h + 0.38, 0]], [f.r * 0.48, f.r * 0.54], 10, () => COR_PAO_CASCA)
  }

  // Pote de barro cheio de colheres de pau
  const qPote = criarQuadro(b.x - 7.5, y, b.z - 1.2)
  addTuboArcoCor(bCer, qPote, [[0, 0, 0], [0, 0.9, 0], [0, 1.85, 0]], [0.85, 1.02, 0.92], 12, () => COR_BARRO, { fecharFim: false })
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * PI * 2 + 0.3
    addTuboArcoCor(bMad, qPote, [[cos(a) * 0.25, 0.4, -sin(a) * 0.25], [cos(a) * 0.68, 2.75 + (k % 2) * 0.3, -sin(a) * 0.68]], [0.11, 0.14], 6, () => COR_MAD)
    addEsferaArcoCor(bMad, quadroEm(qPote, cos(a) * 0.72, 2.85 + (k % 2) * 0.3, -sin(a) * 0.72), 0.28, 0.12, 0.38, () => COR_PAO_MIOLO, 7, 4)
  }

  // 3 vasos de ervas aromáticas na bancada (fora do trilho!)
  const vasos = [[b.x - 4.4, b.z - 2.1], [b.x + 5.2, b.z - 2.4], [b.x + 19.6, b.z - 2.2]]
  for (let vi = 0; vi < vasos.length; vi++) {
    const [vx, vz] = vasos[vi]
    const qv = criarQuadro(vx, y, vz)
    addTuboArcoCor(bCer, qv, [[0, 0, 0], [0, 1.35, 0], [0, 1.55, 0]], [0.75, 0.98, 1.06], 10, () => COR_BARRO)
    for (let fl = 0; fl < 10; fl++) {
      const a = (fl / 10) * PI * 2 + rng.faixa(-0.2, 0.2)
      const esc = rng.faixa(3.4, 5.2) // escala 10x da cozinha!
      folhas.push({
        x: vx + cos(a) * 0.32, y: y + 1.48, z: vz - sin(a) * 0.32,
        rx: rng.faixa(-2.45, -1.65), ry: a, rz: rng.faixa(-0.25, 0.25),
        sx: esc, sy: esc, sz: esc, cor: rng.item(TONS_ERVA),
      })
    }
  }
}

/** Cestos de vime e réstias de alho pendurados nas traves (nas bordas, sem atrapalhar o voo central). */
function construirPenduradosTeto(bCer, bMad, rng) {
  const yTrave = COZINHA.alto - 2.2 // 24.8
  const cestos = [
    [COZINHA.x - 20, COZINHA.z - 16],
    [COZINHA.x - 10, COZINHA.z - 16],
    [COZINHA.x + 14, COZINHA.z - 16],
  ]
  for (const [cx, cz] of cestos) {
    const q = criarQuadro(cx, yTrave, cz)
    addTuboArcoCor(bMad, q, [[0, 0, 0], [0, -3.2, 0]], 0.12, 5, () => COR_PALHA)
    addTuboArcoCor(bMad, q, [[0, -5.2, 0], [0, -4.1, 0], [0, -3.2, 0]], [1.2, 1.75, 1.6], 12, () => COR_PALHA, { estrias: 10, ampEstria: 0.05 })
  }

  // 4 réstias de alho penduradas perto da parede norte e do fogão
  const alhos = [
    [COZINHA.x - 16, COZINHA.z - 22.0],
    [COZINHA.x + 15, COZINHA.z - 22.0],
    [COZINHA.x + 22, COZINHA.z - 16.5],
    [COZINHA.x + 22, COZINHA.z - 4.0],
  ]
  for (let i = 0; i < alhos.length; i++) {
    const [ax, az] = alhos[i]
    const q = criarQuadro(ax, yTrave, az)
    addTuboArcoCor(bMad, q, [[0, 0, 0], [0, -6.2, 0]], [0.16, 0.24], 6, () => COR_PALHA)
    for (let k = 0; k < 7; k++) {
      const a = k * 2.1 + i
      const yA = -1.6 - k * 0.65
      addEsferaArcoCor(bCer, quadroEm(q, cos(a) * 0.45, yA, -sin(a) * 0.45), 0.56, 0.48, 0.56,
        (u, v) => mistCor(COR_ALHO, COR_ALHO_ROXO, v * 0.45), 8, 5)
    }
  }
}

/** 10 torrões de açúcar opcionais flutuando em TORROES; somem em jogo.torroes.has(i). */
function construirTorroes(T, cozinha, rng) {
  const n = TORROES.length
  if (n === 0) return () => {}

  const bTor = new BancoCor()
  addCaixaBoleada(bTor, criarQuadro(0, 0, 0), 1.35, 1.35, 1.35, 0.16, COR_ACUCAR)
  const geo = bTor.construirGeo(T)
  const mat = brilhoVivo(new T.MeshStandardMaterial({
    color: 0xe8d8b8, vertexColors: true, emissive: 0xffe49c, emissiveIntensity: 0.95, roughness: 0.32,
  }), 0.35, 1.45)

  const mesh = new T.InstancedMesh(geo, mat, n)
  mesh.name = 'cozinha-torroes'
  mesh.frustumCulled = false
  cozinha.add(mesh)

  const fases = TORROES.map(() => rng.faixa(0, PI * 2))
  const _m = new T.Matrix4(), _p = new T.Vector3(), _e = new T.Euler(), _q = new T.Quaternion(), _s = new T.Vector3()

  return function atualizarTorroes(t, jogo) {
    for (let i = 0; i < n; i++) {
      const pega = Boolean(jogo?.torroes?.has?.(i))
      if (pega) {
        _p.set(0, -999, 0); _s.set(0, 0, 0); _q.identity(); _m.compose(_p, _q, _s)
      } else {
        const tr = TORROES[i], f = fases[i]
        _p.set(tr.x, tr.y + sin(t * 2.1 + f) * 0.35, tr.z)
        _e.set(t * 0.6 + f, t * 1.1 + f, sin(t + f) * 0.25, 'YXZ')
        _q.setFromEuler(_e)
        _s.setScalar(1)
        _m.compose(_p, _q, _s)
      }
      mesh.setMatrixAt(i, _m)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}

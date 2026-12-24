// Varanda sobre o mar (MIRANTE): parapeito de pedra partido, bancos, molinete velho virado pro mar.
// Bolhas de resina brilhante (RESINAS): 12 gotas de âmbar flutuantes que somem em jogo.resinas.has(i).
import { MIRANTE, RESINAS } from '../plano.js'
import {
  criarRng, chao, criarQuadro, quadroEm,
  addTabua, addTubo, addCilindroOrg, addTufo,
  criarMatResina,
} from './base2.js'

const { sin, cos, atan2, max, PI } = Math

/** Constrói a varanda sobre o mar e as 12 bolhas de resina flutuantes; devolve atualizador. */
export function construirVarandaEResinas(ctx) {
  const rng = criarRng(5151)
  construirVaranda(ctx, rng)
  return construirResinas(ctx, rng)
}

/** Varanda de pedra MIRANTE (-33, -59, r = 4.5, y = 2.7) aberta para o mar a oeste (-x). */
function construirVaranda(ctx, rng) {
  const { banco, inst, colisores, luzes } = ctx
  const mx = MIRANTE.x, mz = MIRANTE.z, r = MIRANTE.r
  const yBase = MIRANTE.y
  const q = criarQuadro(mx, yBase, mz, 0, 0, 0)

  // 1. Lajes rústicas de pedra assentadas rente ao piso da varanda (escala real, sem degrau)
  const nLajes = 22
  for (let i = 0; i < nLajes; i++) {
    const a = (i / nLajes) * PI * 2 + rng.faixa(-0.1, 0.1)
    const dist = i < 8 ? rng.faixa(0.4, 1.8) : rng.faixa(2.1, r - 0.85)
    const lx = cos(a) * dist, lz = -sin(a) * dist
    const yS = chao(mx + lx, mz + lz) - yBase
    addTabua(banco, 'barro', quadroEm(q, lx, yS + 0.015, lz, a + rng.faixa(-0.4, 0.4)), rng.faixa(0.85, 1.35), 0.045, rng.faixa(0.68, 1.10), {
      segX: 2, rug: 0.015, seed: i * 1.7,
    })
  }

  // 2. Parapeito de pedra partido ao redor da borda oeste/norte/sul (deixa entrada leste a≈0 livre!)
  // Ângulos em [0.48, 2*PI - 0.48] com 2 trechos quebrados/desmoronados para visual vivido!
  const nBlocos = 16
  for (let i = 0; i < nBlocos; i++) {
    const f = i / (nBlocos - 1)
    const a = 0.50 + f * (PI * 2 - 1.00)
    // Dois trechos quebrados (deixa pedras baixas partidas no chão, sem trancar o olhar pro mar!)
    const partido = i === 6 || i === 10
    const semiPartido = i === 5 || i === 7 || i === 11
    const rr = r - 0.35
    const lx = cos(a) * rr, lz = -sin(a) * rr
    const wx = mx + lx, wz = mz + lz
    const yS = chao(wx, wz) - yBase
    const rotY = atan2(lx, lz)
    const hBloco = partido ? 0.24 : (semiPartido ? rng.faixa(0.48, 0.68) : rng.faixa(0.78, 0.96))
    const largB = 1.15

    // Pedra principal do parapeito (base enterrada -0.35 m na falésia!)
    addTabua(banco, 'barro', quadroEm(q, lx, yS + hBloco * 0.5 - 0.18, lz, rotY, rng.faixa(-0.04, 0.04), rng.faixa(-0.04, 0.04)), largB, hBloco + 0.36, 0.46, {
      segX: 2, rug: 0.032, seed: i * 2.3,
    })
    // Laje de coroamento nos trechos íntegros + musgo
    if (!partido) {
      addTabua(banco, 'barro', quadroEm(q, lx, yS + hBloco + 0.04, lz, rotY), largB + 0.08, 0.11, 0.54, { segX: 2, rug: 0.02 })
      if (i % 2 === 0) addTufo(banco, 'musgo', quadroEm(q, lx, yS + hBloco + 0.11, lz, rotY), 0.34, 0.08, 0.22, i * 1.9, 6, 4)
    } else {
      // Blocos caídos perto do trecho partido!
      addTufo(banco, 'barro', quadroEm(q, lx * 0.86, yS + 0.14, lz * 0.86, rotY + 0.5), 0.32, 0.18, 0.26, i * 3.1, 6, 4)
    }

    // Colisor nos trechos de parapeito (protege o precipício sem fechar a entrada da gruta)
    colisores.push({
      x: wx, z: wz, hx: largB * 0.52, hz: 0.28, rot: rotY,
      y0: yBase - 1.0, y1: yBase + max(0.35, hBloco + 0.10),
    })
  }

  // 3. Dois bancos de pedra e tábua (assento a 0.40 m, escala do menino!) nos lados norte e sul
  const bancos = [
    { a: 1.35, dist: r - 1.35 },
    { a: PI * 2 - 1.35, dist: r - 1.35 },
  ]
  for (let bi = 0; bi < bancos.length; bi++) {
    const bc = bancos[bi]
    const lx = cos(bc.a) * bc.dist, lz = -sin(bc.a) * bc.dist
    const wx = mx + lx, wz = mz + lz
    const yS = chao(wx, wz) - yBase
    const rotY = atan2(-lx, -lz)
    const qb = quadroEm(q, lx, yS, lz, rotY, 0, 0)
    // Dois apoios de pedra + 2 tábuas grossas no assento
    for (const sx of [-0.58, 0.58]) {
      addTabua(banco, 'barro', quadroEm(qb, sx, 0.18, 0), 0.22, 0.40, 0.42, { segX: 1, rug: 0.015 })
    }
    addTabua(banco, 'tabua', quadroEm(qb, 0, 0.40, -0.10), 1.56, 0.055, 0.19, { segX: 3, rug: 0.007 })
    addTabua(banco, 'tabua', quadroEm(qb, 0, 0.40, 0.11), 1.54, 0.055, 0.19, { segX: 3, rug: 0.007 })
    addTufo(banco, 'musgo', quadroEm(qb, -0.62, 0.06, 0.18), 0.20, 0.07, 0.18, bi * 4.1, 5, 3)
    colisores.push({ x: wx, z: wz, hx: 0.80, hz: 0.24, rot: rotY, y0: yBase - 0.4, y1: yBase + 0.44 })
  }

  // 4. Molinete velho virado para o mar (-x, na borda oeste da varanda!)
  const molX = mx - r + 1.15, molZ = mz + 0.25
  const yMol = chao(molX, molZ)
  const qM = criarQuadro(molX, yMol, molZ, -PI * 0.5, 0, 0) // +z local aponta para -x (o mar!)
  // Dois cavaletes laterais em A de madeira grossa
  for (const sx of [-0.52, 0.52]) {
    addTubo(banco, 'madeira', qM, [[sx, -0.15, -0.36], [sx, 0.88, 0.02]], 0.068, 5)
    addTubo(banco, 'madeira', qM, [[sx, -0.15, 0.38], [sx, 0.88, 0.02]], 0.068, 5)
    addTabua(banco, 'madeira', quadroEm(qM, sx, 0.28, 0, PI * 0.5), 0.62, 0.08, 0.06, { segX: 1 })
  }
  // Eixo de ferro + tambor de madeira + rolo grosso de corda velha
  addCilindroOrg(banco, 'metal', quadroEm(qM, 0, 0.84, 0.02, 0, 0, PI * 0.5), { rBase: 0.042, rTopo: 0.042, y0: -0.78, y1: 0.78, lados: 7, aneis: 1 })
  addCilindroOrg(banco, 'corda', quadroEm(qM, 0, 0.84, 0.02, 0, 0, PI * 0.5), { rBase: 0.20, rTopo: 0.19, y0: -0.44, y1: 0.44, lados: 11, aneis: 4, barriga: 0.03, rug: 0.04 })
  // Flanges de madeira nas laterais do tambor
  for (const sx of [-0.45, 0.45]) {
    addCilindroOrg(banco, 'madeira', quadroEm(qM, sx, 0.84, 0.02, 0, 0, PI * 0.5), { rBase: 0.28, rTopo: 0.28, y0: -0.025, y1: 0.025, lados: 10, aneis: 1 })
  }
  // Roda dentada de ferro + manivela enferrujada no lado direito (+x local)
  addCilindroOrg(banco, 'metal', quadroEm(qM, 0.62, 0.84, 0.02, 0, 0, PI * 0.5), { rBase: 0.22, rTopo: 0.22, y0: -0.025, y1: 0.025, lados: 12, aneis: 1, rug: 0.10, freq: 12 })
  addTubo(banco, 'metal', qM, [[0.76, 0.84, 0.02], [0.76, 1.18, 0.16], [0.98, 1.18, 0.16]], 0.022, 5)
  // Braço/turco projetado sobre o mar com corda descendo e gancho de ferro!
  addTubo(banco, 'madeira', qM, [[0, 0.20, 0.25], [0, 1.48, 1.38]], [0.075, 0.058], 6)
  addTubo(banco, 'corda', qM, [[0, 0.98, 0.14], [0, 1.46, 1.35], [0, -0.95, 1.35]], 0.022, 4)
  addCilindroOrg(banco, 'metal', quadroEm(qM, 0, -1.02, 1.35), { rBase: 0.055, rTopo: 0.02, y0: -0.14, y1: 0.08, lados: 6, aneis: 1 })
  colisores.push({ x: molX, z: molZ, r: 0.68, y0: yMol - 0.5, y1: yMol + 1.35 })

  // 5. Pilar de lanterna de vigia na chegada da varanda (lado sul da boca de saída)
  const lpX = mx + 2.8, lpZ = mz + 2.5
  const yLp = chao(lpX, lpZ)
  addCilindroOrg(banco, 'casca', criarQuadro(lpX, yLp, lpZ), { rBase: 0.12, rTopo: 0.085, y0: -0.30, y1: 3.05, lados: 7, aneis: 3, rug: 0.12 })
  addTubo(banco, 'metal', criarQuadro(lpX, yLp, lpZ), [[0, 2.85, 0], [-0.55, 2.95, -0.35]], 0.022, 4)
  inst.lanternas.push({ x: lpX - 0.55, y: yLp + 2.93, z: lpZ - 0.35, fase: 1.9, vel: 1.25, amp: 0.065 })
  luzes.push({ x: lpX - 0.55, y: yLp + 2.58, z: lpZ - 0.35, cor: 0xffb85c, forca: 2.8 })
}

/** 12 bolhas/gotas de resina âmbar brilhante flutuando; somem quando jogo.resinas.has(i). */
function construirResinas(ctx, rng) {
  const { T, grupo } = ctx
  const n = RESINAS.length
  if (n === 0) return () => {}

  const geoGota = criarGeoGota(T, 0.24, 0.34)
  const geoNucleo = criarGeoGota(T, 0.11, 0.16)
  const matCasca = criarMatResina(T, 1.85)
  const matNucleo = new T.MeshStandardMaterial({
    color: 0xfff0a8,
    emissive: 0xffd25a,
    emissiveIntensity: 3.4,
    roughness: 0.15,
  })

  const meshCasca = new T.InstancedMesh(geoGota, matCasca, n)
  meshCasca.name = 'resinas-gotas'
  meshCasca.castShadow = false
  meshCasca.receiveShadow = false
  meshCasca.frustumCulled = false

  const meshNucleo = new T.InstancedMesh(geoNucleo, matNucleo, n)
  meshNucleo.name = 'resinas-nucleos'
  meshNucleo.castShadow = false
  meshNucleo.receiveShadow = false
  meshNucleo.frustumCulled = false

  grupo.add(meshCasca, meshNucleo)

  const fases = RESINAS.map(() => rng.faixa(0, PI * 2))
  const _mat = new T.Matrix4()
  const _pos = new T.Vector3()
  const _eul = new T.Euler()
  const _quat = new T.Quaternion()
  const _esc = new T.Vector3()

  return function atualizarResinas(t, jogo) {
    for (let i = 0; i < n; i++) {
      const pega = Boolean(jogo?.resinas?.has?.(i))
      if (pega) {
        _pos.set(0, -999, 0)
        _esc.set(0, 0, 0)
        _quat.identity()
        _mat.compose(_pos, _quat, _esc)
        meshCasca.setMatrixAt(i, _mat)
        meshNucleo.setMatrixAt(i, _mat)
      } else {
        const r = RESINAS[i]
        const f = fases[i]
        const flutu = sin(t * 2.1 + f) * 0.14
        const pulso = 1 + sin(t * 3.2 + f) * 0.08
        _pos.set(r.x, r.y + flutu, r.z)
        _eul.set(sin(t * 1.1 + f) * 0.15, t * 1.15 + f, cos(t * 0.9 + f) * 0.12, 'YXZ')
        _quat.setFromEuler(_eul)
        _esc.set(pulso, pulso, pulso)
        _mat.compose(_pos, _quat, _esc)
        meshCasca.setMatrixAt(i, _mat)
        meshNucleo.setMatrixAt(i, _mat)
      }
    }
    meshCasca.instanceMatrix.needsUpdate = true
    meshNucleo.instanceMatrix.needsUpdate = true
  }
}

/** Geometria orgânica de gota/lágrima de âmbar facetada suavemente (faces voltadas para fora). */
function criarGeoGota(T, raio, alt) {
  const segU = 10, segV = 7
  const pos = [], uv = [], idx = []
  const passo = segU + 1
  for (let j = 0; j <= segV; j++) {
    const t = j / segV // 0 = ponta superior (+y), 1 = fundo arredondado (-y)
    const phi = t * PI
    // Forma de gota: afina no topo, bojudinha embaixo
    const r = raio * sin(phi) * (0.45 + 0.65 * Math.pow(t, 0.55))
    const y = cos(phi) * alt
    for (let i = 0; i <= segU; i++) {
      const a = (i / segU) * PI * 2
      pos.push(cos(a) * r, y, -sin(a) * r)
      uv.push(i / segU, t)
    }
  }
  for (let j = 0; j < segV; j++) {
    const r0 = j * passo, r1 = (j + 1) * passo
    for (let i = 0; i < segU; i++) idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  return geo
}

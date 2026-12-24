// Cenário aéreo e alvos de voo da Fase 10 (Arquipélago Celestial — O Segredo das Oito Ilhas):
// - penhasco(semente 0..5): agulhas de rocha (30 a 80 m) com relva em cima e raízes, <= 6k tris cada.
//   Expõe raioEm(y), perfilRaio, altura, raioBase, raioTopo.
// - cascata(altura): queda de água que se desfaz em névoa dourada antes das nuvens.
// - argola(tipo 0..2): argolas de luz de formas diferentes para atravessar. estado { passou 0..1 }.
// - luzinha(): ponto de luz para apanhar em InstancedMesh -> { geometrias, materiais, atualizar(t) }.
import {
  BancoCor, criarQuadro, quadroEm, hexLin, mistCor, criarRng,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  lim, malhaPeca, criarMatCascata,
} from './base10.js'

const { sin, cos, min, PI } = Math

const COR_ROCHA_A = hexLin(0x7c6a5c)
const COR_ROCHA_B = hexLin(0x52463e)
const COR_ROCHA_SOL = hexLin(0xa2866a)
const COR_RELVA_A = hexLin(0x5e8a42)
const COR_RELVA_B = hexLin(0x88a84e)
const COR_RAIZ_A = hexLin(0x5e422c)
const COR_RAIZ_B = hexLin(0x3e2a1c)
const COR_NUVEM_C = hexLin(0xe8dac2)
const COR_NUVEM_S = hexLin(0xc4b098)
const COR_LATAO_A = hexLin(0xd4a442)
const COR_OURO_L = hexLin(0xf0c45c)
const COR_TURQ_L = hexLin(0x64c8bc)

/** 1) Agulhas de rocha com relva no topo e raízes pendentes (36 a 74 m, ~1,6k tris cada <= 6k!). */
export function prepararPenhasco(T, m10) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null, null, null, null]

  // 6 receitas distintas (alturas entre 36 e 74 m, bem dentro de 30..80 m!)
  const SPECS = [
    { alt: 36, rBase: 7.2, rTopo: 5.4, cintura: 0.72, desvioX: 0.9, desvioZ: -0.6 },
    { alt: 48, rBase: 8.6, rTopo: 6.2, cintura: 0.66, desvioX: -1.4, desvioZ: 1.0 },
    { alt: 58, rBase: 9.4, rTopo: 5.8, cintura: 0.62, desvioX: 1.6, desvioZ: 1.2 },
    { alt: 66, rBase: 10.2, rTopo: 6.6, cintura: 0.68, desvioX: -1.8, desvioZ: -1.2 },
    { alt: 74, rBase: 11.0, rTopo: 6.0, cintura: 0.58, desvioX: 2.0, desvioZ: -1.5 },
    { alt: 42, rBase: 7.8, rTopo: 6.8, cintura: 0.78, desvioX: -0.8, desvioZ: 1.3 },
  ]

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const sp = SPECS[idx]
    const rng = criarRng(1040 + idx * 97)
    const f1 = rng() * PI * 2, f2 = rng() * PI * 2
    const amp1 = 0.12 + rng() * 0.08
    const amp2 = 0.07 + rng() * 0.05

    // Raio médio em função de u = y / alt (para colisão limpa e coerente com a malha!)
    const raioMedio = (u) => {
      const k = lim(u, 0, 1)
      const baseTopo = sp.rBase * (1 - k) + sp.rTopo * k
      const curva = 1.0 - (1.0 - sp.cintura) * sin(k * PI)
      const chapeu = k > 0.84 ? 1.0 + sin(((k - 0.84) / 0.16) * PI * 0.8) * 0.16 : 1.0
      return baseTopo * curva * chapeu
    }
    const centroEm = (u) => [sin(u * PI) * sp.desvioX, sin(u * PI * 0.9) * sp.desvioZ]
    const raioAng = (a, u) => raioMedio(u) * (1 + sin(a * 3 + f1 + u * 2.4) * amp1 + cos(a * 5 + f2 - u * 3.1) * amp2)

    const bRocha = new BancoCor()
    // Corpo principal da agulha (16 x 18 x 2 = 576 tris, normal estritamente para FORA com inverter: true!)
    addSuperficieArco(bRocha, q0, 16, 18, (u, v) => {
      const a = u * PI * 2
      const [cx, cz] = centroEm(v)
      const rr = raioAng(a, v)
      return [cx + cos(a) * rr, v * sp.alt, cz - sin(a) * rr]
    }, (u, v) => {
      const sol = cos(u * PI * 2 - 0.6) * 0.5 + 0.5
      return mistCor(mistCor(COR_ROCHA_B, COR_ROCHA_A, v * 0.7 + 0.2), COR_ROCHA_SOL, sol * 0.45 * v)
    }, { inverter: true })

    // Tampo inferior fechado em y = 0 (32 tris)
    addSuperficieArco(bRocha, q0, 16, 1, (u, v) => {
      const a = u * PI * 2
      const rr = raioAng(a, 0) * v
      return [cos(a) * rr, 0, -sin(a) * rr]
    }, () => COR_ROCHA_B, { inverter: true })

    // 3 contrafortes de pedra saindo das laterais (360 tris)
    for (let k = 0; k < 3; k++) {
      const hFrac = 0.25 + k * 0.26
      const a = f1 + k * 2.15
      const [cx, cz] = centroEm(hFrac)
      const rr = raioMedio(hFrac) * 0.84
      addEsferaArcoCor(bRocha, quadroEm(q0, cx + cos(a) * rr, sp.alt * hFrac, cz - sin(a) * rr),
        sp.rBase * 0.34, sp.alt * 0.11, sp.rBase * 0.34, () => COR_ROCHA_A, 10, 6)
    }

    // Relva exuberante no topo do penhasco com borda pendente, alinhada exatamente a centroEm(1)!
    const [tx, tz] = centroEm(1)
    const bRelva = new BancoCor()
    addSuperficieArco(bRelva, q0, 16, 3, (u, v) => {
      const a = u * PI * 2
      const rr = raioAng(a, 1) * 1.04 * v
      const aba = v > 0.85 ? -0.45 * ((v - 0.85) / 0.15) : (1 - v * v) * 0.95
      return [tx + cos(a) * rr, sp.alt + aba, tz - sin(a) * rr]
    }, (_u, v) => mistCor(COR_RELVA_B, COR_RELVA_A, v), { inverter: false })

    // 6 raízes nodosas agarradas ao topo e descendo pela parede rochosa (~360 tris!)
    const bRaiz = new BancoCor()
    for (let k = 0; k < 6; k++) {
      const a = f2 + (k / 6) * PI * 2 + (rng() - 0.5) * 0.35
      const comp = 0.28 + rng() * 0.28
      const pts = []
      const rs = []
      for (let s = 0; s <= 5; s++) {
        const t = s / 5
        const u = 1.0 - t * comp
        const [cx, cz] = centroEm(u)
        const rr = raioAng(a + sin(t * 4) * 0.14, u) + 0.12 * (1 - t * 0.5)
        pts.push([cx + cos(a + sin(t * 4) * 0.14) * rr, u * sp.alt, cz - sin(a + sin(t * 4) * 0.14) * rr])
        rs.push(0.46 * (1 - t * 0.72))
      }
      addTuboArcoCor(bRaiz, q0, pts, rs, 5, (t) => mistCor(COR_RAIZ_A, COR_RAIZ_B, t))
    }

    const perfilRaio = []
    for (let i = 0; i <= 8; i++) {
      const u = i / 8
      perfilRaio.push({ y: +(u * sp.alt).toFixed(2), r: +(raioMedio(u) * (1 + amp1)).toFixed(2) })
    }

    cache[idx] = {
      geoRocha: bRocha.construirGeo(T),
      geoRelva: bRelva.construirGeo(T),
      geoRaiz: bRaiz.construirGeo(T),
      altura: sp.alt,
      raioBase: sp.rBase,
      raioTopo: sp.rTopo,
      raioMedio,
      ampCol: 1 + amp1,
      perfilRaio,
    }
    return cache[idx]
  }

  return function criarPenhasco(semente = 0) {
    const idx = ((Math.round(Number(semente) || 0) % 6) + 6) % 6
    const g = montar(idx)
    const grupo = new T.Group()
    grupo.name = `peca-penhasco-${idx}`

    grupo.add(malhaPeca(T, g.geoRocha, m10.rocha, 'penhasco-rocha'))
    grupo.add(malhaPeca(T, g.geoRelva, m10.relva, 'penhasco-relva'))
    grupo.add(malhaPeca(T, g.geoRaiz, m10.raiz, 'penhasco-raizes'))

    function raioEm(y = 0) {
      const yy = Number.isFinite(y) ? lim(y, 0, g.altura) : 0
      return g.raioMedio(yy / g.altura) * g.ampCol
    }

    function atualizar() {}

    return {
      grupo,
      atualizar,
      altura: g.altura,
      raioBase: g.raioBase,
      raioTopo: g.raioTopo,
      perfilRaio: g.perfilRaio.map((p) => ({ ...p })),
      raioEm,
    }
  }
}

/** 2) Cascata que despenca da altura dada e se desfaz em névoa dourada antes das nuvens. */
export function prepararCascata(T, m10) {
  const q0 = criarQuadro(0, 0, 0)

  // Geometria partilhada de fita de queda d'água unitária (altura = 1 m, escalada em Y pela altura!)
  const bFita = new BancoCor()
  addSuperficieArco(bFita, q0, 8, 16, (u, v) => {
    const largura = 2.4 + (1 - v) * 2.2
    const arcoZ = sin(v * PI * 0.5) * 1.4
    return [(u - 0.5) * largura, v, arcoZ]
  }, () => COR_NUVEM_C, { inverter: true })
  // Reescreve UV de [0..1] para que o shader de névoa na base funcione em qualquer altura!
  const geoFita = bFita.construirGeo(T)
  const uvAttr = geoFita.getAttribute('uv')
  const posAttr = geoFita.getAttribute('position')
  for (let i = 0; i < uvAttr.count; i++) {
    const y = posAttr.getY(i)
    const x = posAttr.getX(i)
    const w = 2.4 + (1 - y) * 2.2
    uvAttr.setXY(i, lim(x / w + 0.5, 0, 1), lim(y, 0, 1))
  }
  uvAttr.needsUpdate = true

  // Tufo de névoa na base da cascata
  const bNevoa = new BancoCor()
  addEsferaArcoCor(bNevoa, q0, 2.2, 1.35, 1.8,
    (_u, v) => mistCor(COR_NUVEM_C, COR_NUVEM_S, v * 0.55), 10, 7)
  const geoNevoa = bNevoa.construirGeo(T)

  return function criarCascata(altura = 36) {
    const h = Number.isFinite(altura) && altura > 1 ? altura : 36
    const grupo = new T.Group()
    grupo.name = 'peca-cascata'

    const { mat: matAgua, uTempo } = criarMatCascata(T, m10.brilho)
    const fita = malhaPeca(T, geoFita, matAgua, 'cascata-agua', false)
    fita.scale.set(1, h, 1)
    grupo.add(fita)

    // 4 tufos de névoa dourada onde a água se desfaz na parte inferior (y = 0..22% da altura)
    const nevoas = []
    for (let i = 0; i < 4; i++) {
      const m = malhaPeca(T, geoNevoa, m10.nuvem, `cascata-nevoa-${i}`, false)
      const px = (i - 1.5) * 1.65
      const py = 1.4 + (i % 2) * min(3.2, h * 0.10)
      const pz = 0.6 + (i % 3) * 0.55
      m.position.set(px, py, pz)
      m.scale.setScalar(0.85 + (i % 2) * 0.35)
      grupo.add(m)
      nevoas.push({ m, px, py, pz, fase: i * 1.6 })
    }

    function atualizar(t = 0) {
      const tt = Number.isFinite(t) ? t : 0
      uTempo.value = tt
      for (const n of nevoas) {
        n.m.position.y = n.py + sin(tt * 0.9 + n.fase) * 0.45
        n.m.position.x = n.px + cos(tt * 0.6 + n.fase) * 0.35
      }
    }

    atualizar(0)
    return { grupo, atualizar, altura: h }
  }
}

/** 3) Argolas de luz de 3 formas diferentes para atravessar no voo (tipo 0..2). estado { passou 0..1 }. */
export function prepararArgola(T, m10) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = [null, null, null]
  const RAIO = 4.2 // diâmetro 8,4 m, centro em y = 4,4 m -> base toca y = 0!

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const bLuz = new BancoCor()
    const bAro = new BancoCor()

    const lados = idx === 1 ? 8 : 24
    const pts = []
    for (let i = 0; i <= lados; i++) {
      const a = (i / lados) * PI * 2
      pts.push([sin(a) * RAIO, 4.4 + cos(a) * RAIO, 0])
    }
    addTuboArcoCor(bLuz, q0, pts, 0.24, 8, () => COR_OURO_L, { fecharIni: false, fecharFim: false })

    if (idx === 0) {
      // Tipo 0 — Argola solar com 4 pontas de bússola em latão
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * PI * 2
        addTuboArcoCor(bAro, q0, [
          [sin(a) * (RAIO + 0.12), 4.4 + cos(a) * (RAIO + 0.12), 0],
          [sin(a) * (RAIO + 1.15), 4.4 + cos(a) * (RAIO + 1.15), 0],
        ], [0.22, 0.04], 6, () => COR_LATAO_A)
      }
    } else if (idx === 1) {
      // Tipo 1 — Argola octogonal de astrolábio com duas asas laterais curvas
      for (const sx of [-1, 1]) {
        addTuboArcoCor(bAro, q0, [
          [sx * (RAIO + 0.08), 4.4, 0],
          [sx * (RAIO + 1.05), 5.2, -0.20],
          [sx * (RAIO + 1.85), 6.1, -0.35],
        ], [0.26, 0.20, 0.06], 6, () => COR_LATAO_A)
        addTuboArcoCor(bAro, q0, [
          [sx * (RAIO + 0.08), 3.6, 0],
          [sx * (RAIO + 0.95), 3.9, -0.15],
          [sx * (RAIO + 1.45), 4.5, -0.25],
        ], [0.18, 0.14, 0.05], 6, () => COR_LATAO_A)
      }
    } else {
      // Tipo 2 — Portal duplo de impulso com segundo aro inclinado e 4 divisas douradas
      const pts2 = []
      for (let i = 0; i <= 20; i++) {
        const a = (i / 20) * PI * 2
        pts2.push([sin(a) * (RAIO + 0.55), 4.4 + cos(a) * (RAIO + 0.55), sin(a * 2) * 0.35])
      }
      addTuboArcoCor(bAro, q0, pts2, 0.14, 6, () => COR_LATAO_A, { fecharIni: false, fecharFim: false })
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * PI * 2 + PI * 0.25
        addCaixaBoleada(bAro, quadroEm(q0, sin(a) * (RAIO + 0.32), 4.4 + cos(a) * (RAIO + 0.32), 0, 0, 0, -a),
          0.55, 0.26, 0.32, 0.05, COR_LATAO_A)
      }
    }

    cache[idx] = {
      geoLuz: bLuz.construirGeo(T),
      geoAro: bAro.construirGeo(T),
    }
    return cache[idx]
  }

  return function criarArgola(tipo = 0) {
    const idx = ((Math.round(Number(tipo) || 0) % 3) + 3) % 3
    const g = montar(idx)
    const grupo = new T.Group()
    grupo.name = `peca-argola-${idx}`

    const matLuz = m10.luzOuro.clone()
    const corIni = new T.Color(0xe6a83c)
    const corFim = new T.Color(0x58c4b8)

    const aro = new T.Group()
    aro.add(malhaPeca(T, g.geoLuz, matLuz, 'argola-luz', false))
    aro.add(malhaPeca(T, g.geoAro, m10.latao, 'argola-ornato'))
    grupo.add(aro)

    function atualizar(t = 0, _dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const passou = lim(Number.isFinite(estado?.passou) ? estado.passou : 0)
      matLuz.emissive.copy(corIni).lerp(corFim, passou)
      // Brilho calmo (sem piscar rápido)
      const pulso = sin(tt * 1.8) * 0.08
      matLuz.emissiveIntensity = (0.58 + pulso + passou * 0.34) * m10.brilho
      const esc = 1.0 + passou * 0.14
      aro.scale.set(esc, esc, 1)
      aro.position.y = -4.4 * (esc - 1)
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar, raio: RAIO, centroY: 4.4 }
  }
}

/** 4) Luzinha coletável para InstancedMesh: { geometrias, materiais, atualizar(t) }. */
export function prepararLuzinha(T, m10) {
  const q0 = criarQuadro(0, 0, 0)
  const uTempo = { value: 0 }

  function aplicarFlutuar(mat, chave) {
    mat.customProgramCacheKey = () => `luzinha-ceu-${chave}`
    mat.userData.uTempo = uTempo
    mat.onBeforeCompile = (s) => {
      s.uniforms.uTempo = uTempo
      s.vertexShader = s.vertexShader
        .replace('void main() {', 'uniform float uTempo;\nvoid main() {')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { float ang = uTempo * 1.6;
            float c = cos(ang), sn = sin(ang);
            vec2 rot = vec2(transformed.x * c - transformed.z * sn, transformed.x * sn + transformed.z * c);
            transformed.xz = rot;
            transformed.y += sin(uTempo * 2.2) * 0.14; }`)
    }
    return mat
  }

  // Núcleo em diamante dourado (~72 tris)
  const bNuc = new BancoCor()
  addTuboArcoCor(bNuc, q0, [[0, 0.08, 0], [0, 0.44, 0], [0, 0.80, 0]], [0.02, 0.28, 0.02], 6,
    (t) => mistCor(COR_OURO_L, COR_TURQ_L, t * 0.25))
  const geoNucleo = bNuc.construirGeo(T)

  // Aro delicado inclinado em volta (~96 tris)
  const bAro = new BancoCor()
  const pts = []
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * PI * 2
    pts.push([sin(a) * 0.46, 0.44 + cos(a) * 0.24, cos(a) * 0.38])
  }
  addTuboArcoCor(bAro, q0, pts, 0.042, 4, () => COR_LATAO_A, { fecharIni: false, fecharFim: false })
  const geoAro = bAro.construirGeo(T)

  const matNucleo = aplicarFlutuar(new T.MeshStandardMaterial({
    color: 0xf4d88c, vertexColors: true, emissive: 0xe8a83c,
    emissiveIntensity: 0.78 * m10.brilho, roughness: 0.22,
  }), 'nuc')
  const matAro = aplicarFlutuar(new T.MeshStandardMaterial({
    color: 0xd8a846, vertexColors: true, emissive: 0xd49636,
    emissiveIntensity: 0.34 * m10.brilho, roughness: 0.34, metalness: 0.65,
  }), 'aro')

  const pacote = {
    geometrias: [geoNucleo, geoAro],
    materiais: [matNucleo, matAro],
    atualizar(t = 0) { uTempo.value = Number.isFinite(t) ? t : 0 },
  }

  return function criarLuzinha() {
    return pacote
  }
}

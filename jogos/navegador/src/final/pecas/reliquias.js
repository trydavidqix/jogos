// Oito relíquias das 8 ilhas (Final — O Segredo das Oito Ilhas):
// reliquia(i), 0..7, tamanho ~0,55 m, para flutuar na mão e pousar na lanterna:
// 0 bússola de madrepérola, 1 coroa de cobre com orelhas, 2 semente com anéis dourados,
// 3 obsidiana com portinha acesa, 4 flor das neves, 5 pena do vendaval, 6 olho de âmbar, 7 coração da aurora.
// Até 4 mil triângulos cada (~600..1.400 tris), setIndex sempre em array simples.
import {
  ILHAS, BancoF, criarQuadro, quadroEm, hexLin, mistCor, cssParaHex, cssLin,
  addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada, addSuperficieArco, malhaPeca,
} from './baseF.js'

const { sin, cos, PI } = Math

const PEROLA_A = hexLin(0xf4efe2)
const PEROLA_B = hexLin(0xb8dce4)
const LATAO = hexLin(0xdca840)
const COBRE_A = hexLin(0xc87442)
const COBRE_B = hexLin(0x964c24)
const SEMENTE = hexLin(0x6c4c28)
const BROTO = hexLin(0x7cc852)
const OBS_A = hexLin(0x22202a)
const OBS_B = hexLin(0x3a3444)
const PORTA_LUZ = hexLin(0xffb454)
const NEVE_A = hexLin(0xd4f0ff)
const NEVE_B = hexLin(0x7cc4f0)
const PENA_A = hexLin(0xb89cff)
const PENA_B = hexLin(0xe8d6ff)
const AMBAR_ESC = hexLin(0x7e420c)
const AURORA_A = hexLin(0x66f0c8)
const AURORA_B = hexLin(0x4cb8d8)

/** Prepara as 8 relíquias (~0,55 m) com geometrias e materiais partilhados. */
export function prepararReliquia(T, mF) {
  const q0 = criarQuadro(0, 0, 0)
  const cache = Array(8).fill(null)

  function montar(idx) {
    if (cache[idx]) return cache[idx]
    const pecas = []
    const corIlha = cssLin(ILHAS[idx]?.cor, 0xffc864)

    if (idx === 0) {
      // 0: Bússola de madrepérola (diâmetro 0,48 m, argola até 0,55 m)
      const bPer = new BancoF(), bLat = new BancoF(), bAg = new BancoF()
      addEsferaArcoCor(bPer, quadroEm(q0, 0, 0.25, 0), 0.23, 0.23, 0.08, (_u, v) => mistCor(PEROLA_A, PEROLA_B, v * 0.6), 14, 7)
      const pts = []
      for (let k = 0; k <= 16; k++) { const a = (k / 16) * PI * 2; pts.push([cos(a) * 0.24, 0.25 + sin(a) * 0.24, 0]) }
      addTuboArcoCor(bLat, q0, pts, 0.034, 8, () => LATAO, { fecharIni: false, fecharFim: false })
      // Argola no topo + estrela dos ventos
      const ptsArg = []
      for (let k = 0; k <= 10; k++) { const a = (k / 10) * PI * 2; ptsArg.push([cos(a) * 0.055, 0.51 + sin(a) * 0.055, 0]) }
      addTuboArcoCor(bLat, q0, ptsArg, 0.014, 6, () => LATAO, { fecharIni: false, fecharFim: false })
      addTuboArcoCor(bAg, q0, [[0, 0.09, 0.09], [0, 0.25, 0.10], [0, 0.41, 0.09]], [0.010, 0.042, 0.010], 5, (t) => (t > 0.5 ? corIlha : LATAO))
      pecas.push({ geo: bPer.construirGeo(T), mat: mF.madreperola }, { geo: bLat.construirGeo(T), mat: mF.latao }, { geo: bAg.construirGeo(T), mat: mF.luz })
    } else if (idx === 1) {
      // 1: Coroa de cobre com duas pontas em forma de orelha de raposa (~0,55 m)
      const bCob = new BancoF(), bGema = new BancoF()
      const pts = []
      for (let k = 0; k <= 16; k++) { const a = (k / 16) * PI * 2; pts.push([cos(a) * 0.22, 0.10, sin(a) * 0.22]) }
      addTuboArcoCor(bCob, q0, pts, 0.058, 8, () => COBRE_A, { fecharIni: false, fecharFim: false })
      // Duas pontas grandes em forma de orelha + pontinha central
      for (const sx of [-1, 1]) {
        addTuboArcoCor(bCob, q0, [[sx * 0.14, 0.14, 0.12], [sx * 0.19, 0.34, 0.10], [sx * 0.17, 0.53, 0.06]],
          [0.082, 0.056, 0.016], 7, (t) => mistCor(COBRE_B, COBRE_A, t))
      }
      addTuboArcoCor(bCob, q0, [[0, 0.14, 0.21], [0, 0.30, 0.22]], [0.055, 0.018], 6, () => LATAO)
      addEsferaArcoCor(bGema, quadroEm(q0, 0, 0.14, 0.25), 0.046, 0.046, 0.032, () => corIlha, 8, 5)
      pecas.push({ geo: bCob.construirGeo(T), mat: mF.cobre }, { geo: bGema.construirGeo(T), mat: mF.luz })
    } else if (idx === 2) {
      // 2: Semente do tempo com anéis dourados orbitando e brotinho (~0,55 m)
      const bSem = new BancoF(), bAnel = new BancoF()
      addTuboArcoCor(bSem, q0, [[0, 0.06, 0], [0, 0.22, 0], [0, 0.40, 0]], [0.09, 0.155, 0.025], 12,
        (t) => mistCor(SEMENTE, hexLin(0x9a7042), t))
      addTuboArcoCor(bSem, q0, [[0, 0.39, 0], [0.04, 0.50, 0.02]], [0.024, 0.010], 5, () => BROTO)
      addEsferaArcoCor(bSem, quadroEm(q0, 0.09, 0.50, 0.02, 0, 0, -0.4), 0.075, 0.025, 0.045, () => BROTO, 7, 4)
      for (const [rx, rz] of [[0.48, 0.35], [-0.45, -0.40]]) {
        const pts = []
        const qa = quadroEm(q0, 0, 0.24, 0, 0, rx, rz)
        for (let k = 0; k <= 16; k++) { const a = (k / 16) * PI * 2; const p = qa(cos(a) * 0.25, 0, sin(a) * 0.25); pts.push(p) }
        addTuboArcoCor(bAnel, q0, pts, 0.020, 6, () => LATAO, { fecharIni: false, fecharFim: false })
      }
      pecas.push({ geo: bSem.construirGeo(T), mat: mF.fosco }, { geo: bAnel.construirGeo(T), mat: mF.latao })
    } else if (idx === 3) {
      // 3: Obsidiana viva com uma portinha acesa dentro (~0,55 m)
      const bObs = new BancoF(), bLuz = new BancoF()
      addTuboArcoCor(bObs, q0, [[0, 0.02, 0], [0, 0.26, 0], [0, 0.54, 0]], [0.18, 0.23, 0.05], 7,
        (t) => mistCor(OBS_A, OBS_B, t))
      // Moldurinha e portinha quente acesa na frente (+z)
      addCaixaBoleada(bObs, quadroEm(q0, 0, 0.24, 0.16), 0.18, 0.26, 0.08, 0.02, COBRE_B)
      addCaixaBoleada(bLuz, quadroEm(q0, 0, 0.24, 0.195), 0.12, 0.20, 0.04, 0.015, PORTA_LUZ)
      pecas.push({ geo: bObs.construirGeo(T), mat: mF.obsidiana }, { geo: bLuz.construirGeo(T), mat: mF.luz })
    } else if (idx === 4) {
      // 4: Flor das neves cristalina de 6 pétalas (~0,55 m)
      const bFlor = new BancoF(), bMiolo = new BancoF()
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * PI * 2
        const qp = quadroEm(q0, 0, 0.27, 0, 0, 0, a)
        addTuboArcoCor(bFlor, qp, [[0, 0.05, 0], [0, 0.16, 0.04], [0, 0.27, 0.02]], [0.032, 0.068, 0.012], 6,
          (t) => mistCor(NEVE_B, NEVE_A, t))
      }
      addEsferaArcoCor(bMiolo, quadroEm(q0, 0, 0.27, 0.04), 0.075, 0.075, 0.055, () => LATAO, 8, 6)
      pecas.push({ geo: bFlor.construirGeo(T), mat: mF.madreperola }, { geo: bMiolo.construirGeo(T), mat: mF.luz })
    } else if (idx === 5) {
      // 5: Pena do vendaval curva com espiral de brisa (~0,55 m)
      const bPena = new BancoF(), bHaste = new BancoF()
      addTuboArcoCor(bHaste, q0, [[0, 0.02, 0], [0.05, 0.26, 0.03], [-0.02, 0.54, 0]], [0.020, 0.016, 0.008], 6, () => LATAO)
      addSuperficieArco(bPena, q0, 6, 10, (u, v) => {
        const w = sin(v * PI) * 0.14 * (1 - v * 0.2)
        const x = (u - 0.5) * 2 * w + sin(v * PI) * 0.05
        const y = 0.08 + v * 0.45
        const z = sin(u * PI) * 0.03 + sin(v * PI) * 0.025
        return [x, y, z]
      }, (_u, v) => mistCor(PENA_A, PENA_B, v), { inverter: false })
      pecas.push({ geo: bPena.construirGeo(T), mat: mF.pano }, { geo: bHaste.construirGeo(T), mat: mF.latao })
    } else if (idx === 6) {
      // 6: Olho de âmbar emoldurado em latão (~0,55 m)
      const bLat = new BancoF(), bAmb = new BancoF(), bPup = new BancoF()
      addTuboArcoCor(bLat, q0, [[-0.25, 0.27, 0], [0, 0.43, 0], [0.25, 0.27, 0]], [0.024, 0.042, 0.024], 7, () => LATAO)
      addTuboArcoCor(bLat, q0, [[-0.25, 0.27, 0], [0, 0.11, 0], [0.25, 0.27, 0]], [0.024, 0.042, 0.024], 7, () => LATAO)
      addEsferaArcoCor(bAmb, quadroEm(q0, 0, 0.27, 0), 0.18, 0.14, 0.11, () => corIlha, 12, 7)
      addEsferaArcoCor(bPup, quadroEm(q0, 0, 0.27, 0.095), 0.036, 0.105, 0.032, () => AMBAR_ESC, 8, 5)
      pecas.push({ geo: bLat.construirGeo(T), mat: mF.latao }, { geo: bAmb.construirGeo(T), mat: mF.ambar }, { geo: bPup.construirGeo(T), mat: mF.obsidiana })
    } else {
      // 7: Coração da aurora facetado com duas asinhas quentinhas (~0,55 m)
      const bCor = new BancoF(), bAsa = new BancoF()
      for (const sx of [-1, 1]) {
        addEsferaArcoCor(bCor, quadroEm(q0, sx * 0.095, 0.34, 0), 0.12, 0.125, 0.105, () => AURORA_A, 10, 6)
        addTuboArcoCor(bAsa, q0, [[sx * 0.17, 0.28, -0.02], [sx * 0.30, 0.38, -0.06], [sx * 0.26, 0.48, -0.08]], [0.048, 0.042, 0.014], 6, () => PEROLA_A)
      }
      addTuboArcoCor(bCor, q0, [[0, 0.32, 0], [0, 0.06, 0]], [0.165, 0.020], 10, (t) => mistCor(AURORA_A, AURORA_B, t))
      pecas.push({ geo: bCor.construirGeo(T), mat: mF.luz }, { geo: bAsa.construirGeo(T), mat: mF.madreperola })
    }

    cache[idx] = { pecas, corHex: cssParaHex(ILHAS[idx]?.cor, 0xffc864) }
    return cache[idx]
  }

  return function criarReliquia(i = 0) {
    const idx = ((Math.round(Number(i) || 0) % 8) + 8) % 8
    const dados = montar(idx)
    const grupo = new T.Group()
    grupo.name = `final-reliquia-${idx}`

    const corpo = new T.Group()
    for (let k = 0; k < dados.pecas.length; k++) {
      const p = dados.pecas[k]
      const mat = p.mat === mF.luz ? p.mat.clone() : p.mat
      if (p.mat === mF.luz) {
        mat.color.setHex(dados.corHex)
        mat.emissive.setHex(dados.corHex)
      }
      corpo.add(malhaPeca(T, p.geo, mat, `reliquia-${idx}-${k}`, false))
    }
    grupo.add(corpo)

    function atualizar(t = 0) {
      const tt = Number.isFinite(t) ? t : 0
      corpo.position.y = 0.06 + sin(tt * 2.2 + idx * 0.7) * 0.045
      corpo.rotation.y = tt * 0.95
    }

    atualizar(0)
    return { grupo, atualizar }
  }
}

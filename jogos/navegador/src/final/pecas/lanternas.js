// Oito lanternas da praça do Porto das Velas (Final — O Segredo das Oito Ilhas):
// lanterna(i), 0..7: poste de pedra e ferro com 2,9 m, lanterna de vidro no topo na cor ILHAS[i].cor
// e emblema metálico recortado grande dos DOIS lados (+z e -z):
// 0 garra de caranguejo, 1 coroa, 2 folha de salgueiro, 3 chama, 4 floco de neve,
// 5 nuvem com espiral, 6 tornado, 7 asa de dragão.
// estado = { luz: 0..1, perto: 0..1, erro: 0..1 }. Até 6 mil triângulos (~2,3k cada).
import {
  ILHAS, BancoF, criarQuadro, quadroEm, hexLin, mistCor, cssParaHex,
  addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada, lim, malhaPeca,
} from './baseF.js'

const { sin, cos, PI } = Math

const PEDRA_A = hexLin(0x88847c)
const PEDRA_B = hexLin(0x62605c)
const FERRO_A = hexLin(0x36383e)
const FERRO_B = hexLin(0x26282e)
const LATAO_A = hexLin(0xc89a42)
const EMB_COR = hexLin(0xdcd6c8)

/** Constrói o emblema recortado grande (centrado em [0, 0, 0]) nos dois lados (+z e -z) da lanterna. */
function criarGeoEmblema(T, idx) {
  const q0 = criarQuadro(0, 0, 0)
  const b = new BancoF()

  // Desenha o emblema em ambas as faces da câmara de vidro (z = +0,27 e z = -0,27)
  for (const sz of [-1, 1]) {
    const q = quadroEm(q0, 0, 0, sz * 0.27, sz < 0 ? PI : 0)
    if (idx === 0) {
      // 0: Garra de caranguejo (Forte da Ressaca)
      addTuboArcoCor(b, q, [[-0.04, -0.22, 0], [-0.20, -0.02, 0], [-0.14, 0.20, 0], [0.02, 0.24, 0]], [0.045, 0.068, 0.048, 0.016], 7, () => EMB_COR)
      addTuboArcoCor(b, q, [[0.04, -0.22, 0], [0.20, -0.02, 0], [0.15, 0.16, 0], [0.05, 0.12, 0]], [0.042, 0.058, 0.038, 0.014], 7, () => EMB_COR)
      addEsferaArcoCor(b, quadroEm(q, 0, -0.18, 0), 0.10, 0.08, 0.04, () => EMB_COR, 7, 4)
    } else if (idx === 1) {
      // 1: Coroa de 3 pontas (Reino de Valdora)
      addCaixaBoleada(b, quadroEm(q, 0, -0.14, 0), 0.42, 0.11, 0.055, 0.018, EMB_COR)
      for (const [px, ph, rz] of [[-0.17, 0.26, 0.18], [0, 0.34, 0], [0.17, 0.26, -0.18]]) {
        addTuboArcoCor(b, quadroEm(q, px, -0.08, 0, 0, 0, rz), [[0, 0, 0], [0, ph, 0]], [0.062, 0.016], 6, () => EMB_COR)
        addEsferaArcoCor(b, quadroEm(q, px - sin(rz) * ph, -0.08 + cos(rz) * ph, 0), 0.036, 0.036, 0.032, () => EMB_COR, 6, 4)
      }
    } else if (idx === 2) {
      // 2: Folha de salgueiro longa e elegante (Floresta dos Antigos)
      addTuboArcoCor(b, q, [[0, -0.26, 0], [0.04, -0.02, 0], [0.02, 0.26, 0]], [0.018, 0.115, 0.014], 8, () => EMB_COR)
      addTuboArcoCor(b, q, [[0, -0.28, 0.025], [0.03, 0.22, 0.025]], 0.018, 5, () => EMB_COR)
    } else if (idx === 3) {
      // 3: Chama viva (Coração Vulcânico)
      addTuboArcoCor(b, q, [[0, -0.22, 0], [-0.06, -0.02, 0], [0.04, 0.14, 0], [0, 0.28, 0]], [0.13, 0.15, 0.075, 0.014], 8, () => EMB_COR)
      addTuboArcoCor(b, q, [[-0.08, -0.16, 0], [-0.17, 0.02, 0], [-0.12, 0.14, 0]], [0.055, 0.045, 0.012], 6, () => EMB_COR)
      addTuboArcoCor(b, q, [[0.09, -0.14, 0], [0.17, 0.04, 0], [0.11, 0.15, 0]], [0.052, 0.042, 0.012], 6, () => EMB_COR)
    } else if (idx === 4) {
      // 4: Floco de neve de 6 pontas (Cordilheira de Cristal)
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * PI
        addTuboArcoCor(b, quadroEm(q, 0, 0, 0, 0, 0, a), [[0, -0.24, 0], [0, 0.24, 0]], 0.026, 6, () => EMB_COR)
      }
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * PI * 2
        addEsferaArcoCor(b, quadroEm(q, cos(a) * 0.22, sin(a) * 0.22, 0), 0.040, 0.040, 0.028, () => EMB_COR, 6, 4)
      }
      addEsferaArcoCor(b, q, 0.065, 0.065, 0.036, () => EMB_COR, 7, 4)
    } else if (idx === 5) {
      // 5: Nuvem com espiral de vento (Arquipélago Celestial)
      for (const [nx, ny, nr] of [[-0.14, -0.05, 0.11], [0.0, 0.04, 0.13], [0.15, -0.04, 0.10]]) {
        addEsferaArcoCor(b, quadroEm(q, nx, ny, 0), nr, nr * 0.85, 0.045, () => EMB_COR, 8, 5)
      }
      const ptsE = []
      for (let k = 0; k <= 10; k++) {
        const u = k / 10
        const a = u * PI * 2.2
        const r = 0.14 * (1 - u * 0.72)
        ptsE.push([0.04 + cos(a) * r, -0.14 + sin(a) * r * 0.7, 0.03])
      }
      addTuboArcoCor(b, q, ptsE, 0.024, 5, () => EMB_COR)
    } else if (idx === 6) {
      // 6: Tornado em espiral (Deserto dos Ecos)
      for (let k = 0; k < 4; k++) {
        const y = -0.19 + k * 0.13
        const w = 0.06 + k * 0.065
        addTuboArcoCor(b, q, [[-w, y - 0.02, 0], [0, y + 0.015, 0.02], [w, y + 0.03, 0]], 0.030, 6, () => EMB_COR)
      }
    } else {
      // 7: Asa de dragão aberta (Abismo Esquecido)
      addTuboArcoCor(b, q, [[-0.22, -0.16, 0], [-0.08, 0.18, 0], [0.22, 0.22, 0]], [0.042, 0.052, 0.022], 6, () => EMB_COR)
      for (const [fx, fy] of [[-0.08, -0.12], [0.06, -0.04], [0.18, 0.06]]) {
        addTuboArcoCor(b, q, [[-0.08, 0.14, 0], [fx, fy, 0]], [0.034, 0.016], 5, () => EMB_COR)
      }
    }
  }
  return b.construirGeo(T)
}

/** Prepara as 8 lanternas da praça (2,9 m de altura, geometria base partilhada). */
export function prepararLanterna(T, mF) {
  const q0 = criarQuadro(0, 0, 0)

  // === POSTE DE PEDRA E FERRO PARTILHADO (y = 0..2,90 m) ===
  const bPedra = new BancoF()
  addCaixaBoleada(bPedra, quadroEm(q0, 0, 0.16, 0), 0.78, 0.32, 0.78, 0.07, PEDRA_B)
  addTuboArcoCor(bPedra, q0, [[0, 0.28, 0], [0, 0.86, 0]], [0.30, 0.22], 8, (t) => mistCor(PEDRA_B, PEDRA_A, t))
  addCaixaBoleada(bPedra, quadroEm(q0, 0, 0.90, 0), 0.50, 0.12, 0.50, 0.03, PEDRA_A)
  const geoPedra = bPedra.construirGeo(T)

  const bFerro = new BancoF()
  // Haste de ferro forjado com anéis decorativos e base da gaiola (y = 0,94..2,90 m)
  addTuboArcoCor(bFerro, q0, [[0, 0.94, 0], [0, 1.92, 0]], [0.10, 0.075], 8, (t) => mistCor(FERRO_B, FERRO_A, t))
  for (const ry of [1.18, 1.84]) {
    addTuboArcoCor(bFerro, q0, [[0, ry - 0.04, 0], [0, ry + 0.04, 0]], 0.13, 10, () => LATAO_A)
  }
  // Gaiola da lanterna (y = 1,92..2,62 m) + telhadinho curvo + pináculo até 2,90 m!
  addCaixaBoleada(bFerro, quadroEm(q0, 0, 1.94, 0), 0.64, 0.10, 0.64, 0.03, FERRO_A)
  addCaixaBoleada(bFerro, quadroEm(q0, 0, 2.60, 0), 0.72, 0.10, 0.72, 0.03, FERRO_A)
  for (const [sx, sz] of [[-0.27, -0.27], [0.27, -0.27], [-0.27, 0.27], [0.27, 0.27]]) {
    addTuboArcoCor(bFerro, q0, [[sx, 1.96, sz], [sx * 1.06, 2.60, sz * 1.06]], 0.028, 6, () => FERRO_A)
  }
  addTuboArcoCor(bFerro, q0, [[0, 2.62, 0], [0, 2.82, 0], [0, 2.92, 0]], [0.36, 0.12, 0.02], 8, () => FERRO_B)
  const geoFerro = bFerro.construirGeo(T)

  // Vidro interior (câmara retangular chanfrada y = 1,98..2,56 m) + chama interior
  const bVidro = new BancoF()
  addCaixaBoleada(bVidro, quadroEm(q0, 0, 2.27, 0), 0.50, 0.56, 0.50, 0.06, EMB_COR)
  const geoVidro = bVidro.construirGeo(T)

  const bMiolo = new BancoF()
  addEsferaArcoCor(bMiolo, quadroEm(q0, 0, 2.27, 0), 0.14, 0.20, 0.14, () => EMB_COR, 8, 6)
  const geoMiolo = bMiolo.construirGeo(T)

  // Cache dos 8 emblemas recortados
  const geosEmblema = Array.from({ length: 8 }, (_, k) => criarGeoEmblema(T, k))

  return function criarLanterna(i = 0) {
    const idx = ((Math.round(Number(i) || 0) % 8) + 8) % 8
    const corHex = cssParaHex(ILHAS[idx]?.cor, 0xffc864)
    const corFria = new T.Color(0x7c8690)
    const corIlha = new T.Color(corHex)
    const corEmbFria = new T.Color(0x525860)

    const grupo = new T.Group()
    grupo.name = `final-lanterna-${idx}`

    const corpo = new T.Group()
    corpo.add(malhaPeca(T, geoPedra, mF.pedra, 'lanterna-pedra'))
    corpo.add(malhaPeca(T, geoFerro, mF.ferro, 'lanterna-ferro'))

    const matVid = mF.vidro.clone()
    const vidro = malhaPeca(T, geoVidro, matVid, 'lanterna-vidro', false)

    const matMiolo = mF.luz.clone()
    matMiolo.color.setHex(corHex)
    matMiolo.emissive.setHex(corHex)
    const miolo = malhaPeca(T, geoMiolo, matMiolo, 'lanterna-miolo', false)

    const matEmb = new T.MeshStandardMaterial({
      color: 0x525860, roughness: 0.36, metalness: 0.62,
      emissive: corHex, emissiveIntensity: 0,
    })
    const emblema = malhaPeca(T, geosEmblema[idx], matEmb, `lanterna-emblema-${idx}`, false)
    emblema.position.set(0, 2.27, 0)

    corpo.add(vidro, miolo, emblema)
    grupo.add(corpo)

    let luzAt = 0
    function atualizar(t = 0, dt = 0, estado = undefined) {
      const tt = Number.isFinite(t) ? t : 0
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0
      const luzAlvo = lim(Number.isFinite(estado?.luz) ? estado.luz : 0)
      const perto = lim(Number.isFinite(estado?.perto) ? estado.perto : 0)
      const erro = lim(Number.isFinite(estado?.erro) ? estado.erro : 0)

      luzAt += (luzAlvo - luzAt) * (d > 0 ? Math.min(1, d * 5.5) : 1)
      const pulso = 0.92 + sin(tt * 2.5 + idx * 0.9) * 0.08
      const brilhoTotal = lim(luzAt + perto * 0.18)

      // Apagada: cinzenta e fria; acesa: vidro enche da cor da ilha e emblema brilha!
      matVid.color.lerpColors(corFria, corIlha, brilhoTotal)
      matVid.emissive.setHex(corHex)
      matVid.emissiveIntensity = (luzAt * 1.15 * pulso + perto * 0.16) * mF.brilho
      matVid.opacity = 0.62 + luzAt * 0.30

      miolo.visible = brilhoTotal > 0.04
      if (miolo.visible) {
        const s = 0.35 + luzAt * 0.78 * pulso + perto * 0.15
        miolo.scale.set(s, s, s)
        matMiolo.emissiveIntensity = (0.3 + luzAt * 1.45) * mF.brilho
      }

      matEmb.color.lerpColors(corEmbFria, corIlha, brilhoTotal * 0.85)
      matEmb.emissiveIntensity = (luzAt * 0.95 * pulso + perto * 0.25) * mF.brilho

      // Erro: treme de leve sem assustar
      corpo.rotation.z = erro > 0.01 ? sin(tt * 26) * 0.065 * erro : 0
    }

    atualizar(0, 0, undefined)
    return { grupo, atualizar }
  }
}

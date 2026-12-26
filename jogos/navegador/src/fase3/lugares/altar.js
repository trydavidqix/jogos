// Altar da Guardiã (ALTAR) com anel, faixa dourada e ponteiro reativo a jogo.altar. A raia está em ../criaturas3.js.
import { ALTAR } from '../plano.js'
import {
  criarQuadro, quadroEm,
  BancoMalhas, BancoCor, hexLin, mistCor,
  addTabua, addTubo,
  addSuperficieArco, addEsferaArcoCor,
  criarMatBronze, criarMatPedraTemplo, criarMatPerola, criarMatOrganicoCor,
  brilhoVivo,
} from './base3.js'

const { sin, cos, max, min, abs, PI } = Math

const COR_PEDRA_ALT = hexLin(0xd9ceb8)
const COR_PEDRA_BOR = hexLin(0x9e927c)
const COR_OURO = hexLin(0xffcf54)

/** Constrói o altar interativo e a raia no tanque; devolve o atualizador. */
export function construirAltarERaia(ctx) {
  const atAltar = construirAltar(ctx)
  return function atualizarAltarERaia(t, dt, jogo) {
    atAltar(t, jogo)
  }
}

/** Disco de pedra em ALTAR com anel luminoso, faixa dourada orientável, ponteiro e 3 gemas de progresso. */
function construirAltar(ctx) {
  const { T, mats, grupo, colisores, luzes } = ctx
  const ax = ALTAR.x, ay = ALTAR.y, az = ALTAR.z, r = ALTAR.r
  const q = criarQuadro(ax, ay, az, 0, 0, 0)

  const matPedra = criarMatPedraTemplo(T, mats, T.FrontSide, true)
  const matBronze = criarMatBronze(T)
  const bPedra = new BancoCor()
  const bBronze = new BancoMalhas()

  // 1. Base escalonada circular de pedra (assente no chão sem pontas, topo em yLocal = 0.28)
  addSuperficieArco(bPedra, q, 28, 3, (u, v) => {
    const a = u * PI * 2
    const rr = r * (1.06 - v * 0.10)
    const y = -0.30 + v * 0.58
    return [cos(a) * rr, y, -sin(a) * rr]
  }, (u, v) => mistCor(COR_PEDRA_BOR, COR_PEDRA_ALT, v), { inverter: true })

  // Topo circular do altar em yLocal = 0.28 (normal +y => inv = false)
  addSuperficieArco(bPedra, q, 28, 3, (u, v) => {
    const a = u * PI * 2
    const rr = r * 0.96 * v
    return [cos(a) * rr, 0.28, -sin(a) * rr]
  }, (u, v) => mistCor(COR_PEDRA_ALT, COR_PEDRA_BOR, v * 0.35), { inverter: false })

  // Aros de bronze envelhecido emoldurando o disco do altar
  for (const [rr, esp] of [[r * 0.96, 0.06], [r * 0.62, 0.04]]) {
    const pts = []
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * PI * 2
      pts.push([cos(a) * rr, 0.30, -sin(a) * rr])
    }
    addTubo(bBronze, 'bronze', q, pts, esp, 6, { fecharIni: false, fecharFim: false })
  }

  const meshPedra = bPedra.finalizar(T, matPedra, 'altar-pedra', { sombra: true, recebeSombra: true })
  const resBr = bBronze.finalizar(T, { bronze: matBronze })
  resBr.grupo.name = 'altar-bronze'
  if (meshPedra) grupo.add(meshPedra)
  grupo.add(resBr.grupo)

  // 2. Anel base do relógio de pulso do altar (r = 1.32)
  const rAnel = r * 0.78
  const bAnel = new BancoCor()
  const segAn = 36
  addSuperficieArco(bAnel, criarQuadro(ax, ay + 0.305, az), segAn, 2, (u, v) => {
    const a = u * PI * 2
    const rr = rAnel - 0.12 + v * 0.24
    return [cos(a) * rr, 0, -sin(a) * rr]
  }, () => COR_PEDRA_BOR, { inverter: false })
  const matAnel = brilhoVivo(new T.MeshStandardMaterial({
    color: 0x3b4852, emissive: 0x6fd8e8, emissiveIntensity: 0.35, roughness: 0.35,
  }), 0.22, 1.3)
  const meshAnel = bAnel.finalizar(T, matAnel, 'altar-anel', { sombra: false, recebeSombra: false })
  if (meshAnel) grupo.add(meshAnel)

  // 3. Faixa dourada (arco de ~70° = 1.22 rad) em um grupo que gira para alinhar com jogo.altar.faixa!
  const arcoPadrao = (70 * PI) / 180
  const bFaixa = new BancoCor()
  addSuperficieArco(bFaixa, criarQuadro(0, 0, 0), 16, 2, (u, v) => {
    const a = u * arcoPadrao
    const rr = rAnel - 0.14 + v * 0.28
    return [sin(a) * rr, 0.015, cos(a) * rr]
  }, () => COR_OURO, { inverter: false })
  const matFaixa = brilhoVivo(new T.MeshStandardMaterial({
    color: 0x6b4a10, emissive: 0xffc838, emissiveIntensity: 0.65, roughness: 0.22,
  }), 0.28, 1.85)
  const faixaGrupo = new T.Group()
  faixaGrupo.name = 'altar-faixa-dourada'
  faixaGrupo.position.set(ax, ay + 0.315, az)
  const meshFaixa = bFaixa.finalizar(T, matFaixa, 'altar-faixa-mesh', { sombra: false, recebeSombra: false })
  faixaGrupo.add(meshFaixa)
  // a largura acompanha o ritmo: abre ou fecha o arco a partir do desenho de 70°
  const posFaixa = meshFaixa.geometry.attributes.position, arcoOriginal = Array.from({ length: posFaixa.count }, (_, i) => [Math.atan2(posFaixa.getX(i), posFaixa.getZ(i)), Math.hypot(posFaixa.getX(i), posFaixa.getZ(i))])
  let abertura = arcoPadrao
  function abrir(l) {
    if (Math.abs(l - abertura) < 1e-4) return
    abertura = l
    arcoOriginal.forEach(([a, d], i) => { const b = a * l / arcoPadrao; posFaixa.setX(i, sin(b) * d); posFaixa.setZ(i, cos(b) * d) })
    posFaixa.needsUpdate = true; meshFaixa.geometry.computeBoundingSphere()
  }
  grupo.add(faixaGrupo)

  // 4. Ponteiro giratório (segue jogo.altar.angulo: 0 = +z, gira em Y)
  const bPont = new BancoMalhas()
  const q0 = criarQuadro(0, 0, 0)
  addTabua(bPont, 'bronze', quadroEm(q0, 0, 0.04, rAnel * 0.5, PI * 0.5), rAnel * 1.05, 0.05, 0.11, { segX: 2 })
  const bPonta = new BancoCor()
  addEsferaArcoCor(bPonta, quadroEm(q0, 0, 0.08, rAnel), 0.14, 0.10, 0.22, () => COR_OURO, 10, 6)
  const matPonta = criarMatPerola(T, 0x5c3c12, 0xffe478, 1.4, 0.25, 1.85)

  const ponteiroGrupo = new T.Group()
  ponteiroGrupo.name = 'altar-ponteiro'
  ponteiroGrupo.position.set(ax, ay + 0.33, az)
  ponteiroGrupo.add(bPont.finalizar(T, { bronze: matBronze }).grupo)
  ponteiroGrupo.add(bPonta.finalizar(T, matPonta, 'altar-ponta-brilho', { sombra: false, recebeSombra: false }))
  grupo.add(ponteiroGrupo)

  // 5. Três gemas de progresso no centro do altar (acendem com voltas >= 1, 2, 3)
  const gemas = []
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * PI * 2 - PI * 0.5
    const bG = new BancoCor()
    addEsferaArcoCor(bG, criarQuadro(0, 0, 0), 0.15, 0.12, 0.15, () => COR_OURO, 10, 6)
    const matG = criarMatPerola(T, 0x3b3528, 0xffd250, 0.12, 0.20, 1.8)
    const meshG = bG.finalizar(T, matG, `altar-gema-${k}`, { sombra: false, recebeSombra: false })
    meshG.position.set(ax + cos(a) * 0.42, ay + 0.35, az - sin(a) * 0.42)
    grupo.add(meshG)
    gemas.push(matG)
  }

  let altarAtivo = false
  luzes.push({ x: ax, y: ay + 1.4, z: az, cor: 0xffd166, forca: 2.8, ligada: () => altarAtivo })

  // Colisor baixo pisável do disco do altar
  colisores.push({ x: ax, z: az, r: r * 0.98, y0: ay - 0.5, y1: ay + 0.28 })

  return function atualizarAltar(t, jogo) {
    const alt = jogo?.altar
    altarAtivo = Boolean(alt?.ativo)
    const ang = alt?.angulo ?? (t * 0.6)
    const voltas = alt?.voltas ?? 0

    // Alinha a faixa dourada ao intervalo [faixa[0], faixa[1]]
    const fa = alt?.faixa?.[0] ?? 0
    faixaGrupo.rotation.y = fa
    if (alt?.faixa) abrir(alt.faixa[1] - fa)
    ponteiroGrupo.rotation.y = ang

    const pulso = 0.5 + 0.5 * sin(t * 3.0)
    matAnel.emissiveIntensity = altarAtivo ? (0.85 + 0.25 * pulso) : 0.25
    matFaixa.emissiveIntensity = altarAtivo ? (1.85 + 0.45 * pulso) : 0.45
    matPonta.emissiveIntensity = altarAtivo ? 2.4 : 0.85

    for (let k = 0; k < 3; k++) {
      gemas[k].emissiveIntensity = voltas > k ? 2.6 : 0.10
    }
  }
}

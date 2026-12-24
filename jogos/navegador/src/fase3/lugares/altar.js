// Altar da Guardiã (ALTAR) com anel, faixa dourada e ponteiro reativo a jogo.altar,
// e Raia Guardiã no tanque (TANQUE) carregada de /mapa/acervo/raia.glb (com fallback seguro),
// nadando em círculos depois dos 3 mosaicos limpos e subindo a cada voltas (0..3).
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { ALTAR, TANQUE } from '../plano.js'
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
const COR_RAIA_DORSO = hexLin(0x284e6e)
const COR_RAIA_VENTRE = hexLin(0xd6e6eb)
const COR_RAIA_MARCA = hexLin(0x7af5e8)

/** Constrói o altar interativo e a raia no tanque; devolve o atualizador. */
export function construirAltarERaia(ctx) {
  const atAltar = construirAltar(ctx)
  const atRaia = construirRaia(ctx)
  return function atualizarAltarERaia(t, dt, jogo) {
    atAltar(t, jogo)
    atRaia(t, dt, jogo)
  }
}

/** Disco de pedra em ALTAR com anel luminoso, faixa dourada orientável, ponteiro e 3 gemas de progresso. */
function construirAltar(ctx) {
  const { T, mats, grupo, colisores, luzes } = ctx
  const ax = ALTAR.x, ay = ALTAR.y, az = ALTAR.z, r = ALTAR.r
  const q = criarQuadro(ax, ay, az, 0, 0, 0)

  const matPedra = criarMatPedraTemplo(T, mats, T.FrontSide)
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
  faixaGrupo.add(bFaixa.finalizar(T, matFaixa, 'altar-faixa-mesh', { sombra: false, recebeSombra: false }))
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

/** Raia Guardiã no tanque TANQUE: carrega /mapa/acervo/raia.glb com fallback procedural elegante. */
function construirRaia(ctx) {
  const { T, grupo } = ctx
  const raiaRaiz = new T.Group()
  raiaRaiz.name = 'raia-guardia'
  raiaRaiz.position.set(TANQUE.x, TANQUE.fundo + 0.75, TANQUE.z)
  grupo.add(raiaRaiz)

  // Fallback imediato enquanto o GLB carrega (ou em ambiente de teste sem fetch)
  const fallback = criarRaiaFallback(T)
  raiaRaiz.add(fallback)

  let mixer = null
  try {
    if (typeof fetch === 'function') {
      const loader = new GLTFLoader()
      loader.load(
        '/mapa/acervo/raia.glb',
        (gltf) => {
          const cena = gltf.scene
          if (!cena) return
          // Escala automática para envergadura majestosa de ~3.8 m dentro do tanque (diametro 10 m)
          const box = new T.Box3().setFromObject(cena)
          const tam = new T.Vector3()
          box.getSize(tam)
          const maior = max(tam.x, tam.y, tam.z, 0.01)
          const esc = 3.8 / maior
          cena.scale.setScalar(esc)
          const centro = new T.Vector3()
          box.getCenter(centro)
          cena.position.sub(centro.multiplyScalar(esc))
          cena.traverse((o) => {
            if (o.isMesh) {
              o.castShadow = true
              o.receiveShadow = true
            }
          })
          raiaRaiz.remove(fallback)
          raiaRaiz.add(cena)
          if (gltf.animations && gltf.animations.length > 0) {
            mixer = new T.AnimationMixer(cena)
            for (let i = 0; i < gltf.animations.length; i++) {
              mixer.clipAction(gltf.animations[i]).play()
            }
          }
        },
        undefined,
        () => {
          // Mantém o fallback procedural caso o GLB não esteja acessível no ambiente
        },
      )
    }
  } catch {
    // Ambiente sem suporte a GLTFLoader/fetch mantém o fallback
  }

  let angNado = 0
  let yAtual = TANQUE.fundo + 0.75

  return function atualizarRaia(t, dt, jogo) {
    if (mixer && dt > 0) mixer.update(min(dt, 0.05))

    const limp = jogo?.limpeza
    const nLimpos = Array.isArray(limp) ? limp.filter((v) => v >= 0.88).length : 0
    const acordada = nLimpos >= 3 || Boolean(jogo?.altar?.ativo) || Boolean(jogo?.feitos?.has?.('raia'))
    const voltas = jogo?.altar?.voltas ?? 0

    if (!acordada) {
      // Repousando no fundo do tanque, respiração lenta
      const yAlvo = TANQUE.fundo + 0.72 + sin(t * 1.1) * 0.08
      yAtual += (yAlvo - yAtual) * min(1, (dt || 0.016) * 3)
      raiaRaiz.position.set(TANQUE.x, yAtual, TANQUE.z)
      raiaRaiz.rotation.set(0, sin(t * 0.3) * 0.15, 0)
    } else {
      // Nada em círculos graciosos no tanque e sobe a cada volta completada no altar (0..3)!
      const vel = 0.62 + voltas * 0.10
      angNado += (dt || 0.016) * vel
      const rCirc = voltas >= 3 ? 1.85 : 2.55
      const x = TANQUE.x + cos(angNado) * rCirc
      const z = TANQUE.z - sin(angNado) * rCirc
      // Sobe de -9.4 (voltas=0) -> -8.7 (1) -> -7.8 (2) -> -6.1 (3, pairando sobre o tanque!)
      const alturas = [-9.4, -8.65, -7.75, -6.15]
      const yAlvo = alturas[min(3, max(0, voltas))] + sin(t * 1.8) * 0.18
      yAtual += (yAlvo - yAtual) * min(1, (dt || 0.016) * 2.2)

      raiaRaiz.position.set(x, yAtual, z)
      // Alinha a frente (+z) à tangente do círculo (-sin, -cos) com inclinação graciosa na curva
      raiaRaiz.rotation.set(sin(t * 1.8) * 0.08, angNado + PI, -0.22)
    }

    // Batida suave de asas no fallback (se ainda estiver ativo)
    if (fallback.parent === raiaRaiz) {
      fallback.scale.y = 1 + sin(t * (acordada ? 2.8 : 1.0)) * 0.12
    }
  }
}

/** Silhueta elegante de raia-manta procedural (usada apenas enquanto raia.glb carrega ou em testes). */
function criarRaiaFallback(T) {
  const b = new BancoCor()
  const q0 = criarQuadro(0, 0, 0)
  // Corpo + asas em diamante orgânico (envergadura 3.4 m)
  addSuperficieArco(b, q0, 14, 10, (u, v) => {
    const sx = (u - 0.5) * 2 // -1..+1 (asa a asa)
    const sz = (v - 0.5) * 2 // -1 cauda .. +1 frente
    const asa = max(0, 1 - abs(sz) * 0.95)
    const lx = sx * 1.75 * Math.pow(asa, 0.55)
    const lz = sz * 1.25 - abs(sx) * 0.35
    const esp = 0.24 * (1 - sx * sx) * (1 - sz * sz)
    return [lx, esp - abs(sx) * 0.08, lz]
  }, (u, v) => (abs(u - 0.5) < 0.12 ? COR_RAIA_MARCA : COR_RAIA_DORSO), { inverter: false })
  addSuperficieArco(b, q0, 14, 10, (u, v) => {
    const sx = (u - 0.5) * 2, sz = (v - 0.5) * 2
    const asa = max(0, 1 - abs(sz) * 0.95)
    const lx = sx * 1.75 * Math.pow(asa, 0.55)
    const lz = sz * 1.25 - abs(sx) * 0.35
    return [lx, -0.06 * (1 - sx * sx) - abs(sx) * 0.08, lz]
  }, () => COR_RAIA_VENTRE, { inverter: true })
  // Cauda longa fina
  const bCauda = new BancoMalhas()
  addTubo(bCauda, 'c', q0, [[0, 0, -1.1], [0, -0.04, -2.1], [0, 0.02, -3.0]], [0.06, 0.03, 0.01], 5)
  const matR = criarMatOrganicoCor(T, { roughness: 0.35, emissive: 0x3ec8d8, emissiveIntensity: 0.4 })
  const g = new T.Group()
  g.add(b.finalizar(T, matR, 'raia-fallback-corpo', { sombra: true, recebeSombra: true }))
  g.add(bCauda.finalizar(T, { c: new T.MeshStandardMaterial({ color: 0x2a4f6e, roughness: 0.45 }) }).grupo)
  return g
}

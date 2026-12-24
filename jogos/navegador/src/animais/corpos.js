// Modelos 3D, animações e efeito de troca de forma (luz âmbar e gotas).
// Reutiliza `carregarHeroi(renderer, 2)` sem alterar `heroi.js`.
// Nada é criado por quadro: todos os objetos e instâncias nascem uma única vez.

import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { carregarHeroi } from '../heroi/heroi.js'
import { TEMPO_TROCA } from './formas.js'

const { sin, cos, min, max, exp, PI } = Math

function configurarMalhas(raiz) {
  raiz.traverse(o => {
    if (!o.isMesh) return
    o.castShadow = true
    o.receiveShadow = true
    o.frustumCulled = false
  })
}

function criarPlaceholder(cor, raio, altura) {
  const g = new T.Group()
  const m = new T.Mesh(
    new T.CapsuleGeometry(raio, max(0.1, altura - raio * 2), 6, 12),
    new T.MeshStandardMaterial({ color: cor, roughness: 0.55 }),
  )
  m.position.y = altura * 0.5
  m.castShadow = m.receiveShadow = true
  g.add(m)
  return g
}

function criarMixerClipes(scene, animations) {
  const mixer = new T.AnimationMixer(scene)
  const clipes = {}
  const pesos = {}
  for (const c of animations) {
    const a = mixer.clipAction(c)
    a.play()
    a.setEffectiveWeight(0)
    clipes[c.name] = a
    pesos[c.name] = 0
  }
  return { mixer, clipes, pesos }
}

function misturarClipes(estado, alvoNome, dt, vel = 10) {
  const { clipes, pesos } = estado
  const k = 1 - exp(-vel * dt)
  let soma = 0
  for (const nome in pesos) {
    const alvo = nome === alvoNome ? 1 : 0
    pesos[nome] += (alvo - pesos[nome]) * k
    soma += pesos[nome]
  }
  if (soma <= 1e-6) return
  for (const nome in pesos) {
    clipes[nome].setEffectiveWeight(pesos[nome] / soma)
  }
}

async function carregarBicho(loader, url, ajustar, corFallback, raioF, altF) {
  try {
    const { scene, animations } = await loader.loadAsync(url)
    configurarMalhas(scene)
    const grupo = new T.Group()
    grupo.add(scene)
    ajustar(grupo, scene)
    const anim = criarMixerClipes(scene, animations)
    return { grupo, anim, ok: true }
  } catch (erro) {
    console.warn(`Modelo ${url} não carregou; usando substituto simples.`, erro)
    return { grupo: criarPlaceholder(corFallback, raioF, altF), anim: null, ok: false }
  }
}

function criarEfeitoTroca(cena) {
  // 1 anel de luz âmbar + 12 gotas em um único InstancedMesh (2 chamadas no total, reutilizadas).
  const anelGeo = new T.RingGeometry(0.35, 0.88, 24)
  anelGeo.rotateX(-PI / 2)
  const anelMat = new T.MeshBasicMaterial({
    color: 0xffc65c,
    transparent: true,
    opacity: 0,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const anel = new T.Mesh(anelGeo, anelMat)
  anel.visible = false
  cena.add(anel)

  const gotaGeo = new T.SphereGeometry(0.085, 8, 6)
  const gotaMat = new T.MeshStandardMaterial({
    color: 0xffbe4d,
    emissive: 0xe08a2e,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    transparent: true,
    opacity: 0.9,
  })
  const totalGotas = 14
  const gotas = new T.InstancedMesh(gotaGeo, gotaMat, totalGotas)
  gotas.visible = false
  gotas.instanceMatrix.setUsage(T.DynamicDrawUsage)
  cena.add(gotas)

  const m4 = new T.Matrix4()
  const pos = new T.Vector3()
  const quat = new T.Quaternion()
  const esc = new T.Vector3()

  return {
    atualizar(b, reduzido) {
      if (b.trocando <= 0) {
        anel.visible = false
        gotas.visible = false
        return
      }
      const u = 1 - b.trocando / TEMPO_TROCA // 0..1
      const fade = sin(u * PI)
      anel.visible = true
      anel.position.set(b.x, b.y + 0.08 + (reduzido ? 0 : u * 0.45), b.z)
      anel.scale.setScalar(0.55 + u * (reduzido ? 0.65 : 1.35))
      anelMat.opacity = fade * 0.78

      const corAgua = b.forma === 'golfinho' || b.formaAnterior === 'golfinho'
      gotaMat.color.setHex(corAgua ? 0x5be3f0 : 0xffc24d)
      gotaMat.emissive.setHex(corAgua ? 0x1e8fa3 : 0xd97d1e)
      gotaMat.opacity = fade * 0.92
      gotas.visible = true

      const raioBase = 0.25 + u * (reduzido ? 0.55 : 1.15)
      for (let i = 0; i < totalGotas; i++) {
        const ang = (i / totalGotas) * PI * 2 + (reduzido ? 0 : u * 2.2)
        const altura = 0.15 + ((i % 4) * 0.24) + sin(u * PI) * (reduzido ? 0.22 : 0.72)
        pos.set(b.x + cos(ang) * raioBase, b.y + altura, b.z + sin(ang) * raioBase)
        const s = max(0.01, (1 - u * 0.6) * (0.65 + (i % 3) * 0.22))
        esc.setScalar(s)
        m4.compose(pos, quat, esc)
        gotas.setMatrixAt(i, m4)
      }
      gotas.instanceMatrix.needsUpdate = true
    },
    desligar() {
      anel.removeFromParent()
      gotas.removeFromParent()
      anelGeo.dispose(); anelMat.dispose()
      gotaGeo.dispose(); gotaMat.dispose()
    },
  }
}

function criarAroAtivo(cena, cor) {
  const geo = new T.RingGeometry(0.48, 0.64, 28)
  geo.rotateX(-PI / 2)
  const mat = new T.MeshBasicMaterial({
    color: cor,
    transparent: true,
    opacity: 0.75,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const aro = new T.Mesh(geo, mat)
  cena.add(aro)
  return {
    aro,
    atualizar(b, visivel, tempo, reduzido) {
      aro.visible = visivel
      if (!visivel) return
      const pulso = reduzido ? 1 : 1 + sin(tempo * 4.5) * 0.06
      const s = max(0.85, b.raio * 2.1) * pulso
      // Debaixo de água a argola fica à superfície, para se ver onde ele anda.
      aro.position.set(b.x, b.forma === 'golfinho' ? 0.02 : b.y + 0.04, b.z)
      aro.scale.setScalar(s)
    },
    desligar() {
      aro.removeFromParent()
      geo.dispose(); mat.dispose()
    },
  }
}

/**
 * Carrega e anima as cinco formas (menino, urso, golfinho, raposa, falcão)
 * mais os efeitos de luz âmbar/gotas e indicadores de personagem ativo.
 */
export async function criarCorpos(cena, renderer) {
  const loader = new GLTFLoader()

  const raizMenino = new T.Group()
  raizMenino.rotation.order = 'YXZ'
  const raizRaposa = new T.Group()
  raizRaposa.rotation.order = 'YXZ'
  cena.add(raizMenino, raizRaposa)

  // Carrega os 5 modelos em paralelo
  const [heroi, urso, golfinho, raposa, falcao] = await Promise.all([
    carregarHeroi(renderer, 2).catch(erro => {
      console.warn('Herói não carregou; usando substituto.', erro)
      return null
    }),
    // urso.glb: 2.46 comprido, 1.72 alto, +Z -> ~1.50 m de alto
    carregarBicho(loader, 'bichos/urso.glb', (g) => {
      g.scale.setScalar(1.50 / 1.72)
    }, 0x7a4f30, 0.62, 1.50),
    // golfinho.glb: 23.4 comprido, +Z, y mínimo 1.79 -> centra e reduz para ~1.6 m
    carregarBicho(loader, 'bichos/golfinho.glb', (g, scene) => {
      const escala = 1.60 / 23.4
      scene.scale.setScalar(escala)
      scene.updateMatrixWorld(true)
      const caixa = new T.Box3().setFromObject(scene)
      const centro = caixa.getCenter(new T.Vector3())
      scene.position.set(-centro.x, -centro.y + 0.32, -centro.z)
    }, 0x4aa3c8, 0.36, 0.65),
    // raposa.glb: como em raposa.js (0.70 m de alto)
    carregarBicho(loader, 'bichos/raposa.glb', (g) => {
      g.scale.setScalar(0.70 / 1.4)
    }, 0xe07a32, 0.28, 0.70),
    // falcao.glb: 2.73 envergadura, olha para -Z (roda meia volta) -> ~1.30 m de asa a asa
    carregarBicho(loader, 'bichos/falcao.glb', (g, scene) => {
      scene.rotation.y = PI
      g.scale.setScalar(1.30 / 2.73)
    }, 0x9c6334, 0.32, 0.65),
  ])

  const placeholderMenino = heroi ? null : criarPlaceholder(0x2c6ca8, 0.34, 1.15)
  if (heroi) {
    heroi.cana(false, false) // mãos livres para alavancas e manivelas
    raizMenino.add(heroi.modelo)
  } else {
    raizMenino.add(placeholderMenino)
  }
  raizMenino.add(urso.grupo, golfinho.grupo)
  raizRaposa.add(raposa.grupo, falcao.grupo)

  // Inicializa pesos dos clipes
  if (urso.anim?.clipes.Stand_Breathing_01) urso.anim.pesos.Stand_Breathing_01 = 1
  if (raposa.anim?.clipes.Idle) raposa.anim.pesos.Idle = 1
  if (raposa.anim?.clipes.Sit) {
    raposa.anim.clipes.Sit.setLoop(T.LoopOnce)
    raposa.anim.clipes.Sit.clampWhenFinished = true
  }
  if (golfinho.anim?.clipes['Take 001']) golfinho.anim.clipes['Take 001'].setEffectiveWeight(1)
  if (falcao.anim?.clipes['Take 001']) falcao.anim.clipes['Take 001'].setEffectiveWeight(1)

  const efeito0 = criarEfeitoTroca(cena)
  const efeito1 = criarEfeitoTroca(cena)
  const aro0 = criarAroAtivo(cena, 0xffc65c)
  const aro1 = criarAroAtivo(cena, 0x52e5d6)

  let tempo = 0

  function escalaTroca(b, reduzido) {
    if (b.trocando <= 0) return 1
    const u = 1 - b.trocando / TEMPO_TROCA
    if (reduzido) return 0.75 + 0.25 * u
    return 0.45 + 0.55 * sin(min(1, u * 1.15) * PI * 0.5) + 0.08 * sin(u * PI)
  }

  function atualizarMenino(b, dt, camera, festejando, reduzido) {
    const abanoX = b.abano > 0 ? sin(b.abano * 42) * 0.09 : 0
    raizMenino.position.set(b.x + abanoX, b.y, b.z)
    raizMenino.rotation.set(0, b.angulo, 0)
    const s = escalaTroca(b, reduzido)

    const ehMenino = b.forma === 'menino'
    const ehUrso = b.forma === 'urso'
    const ehGolfinho = b.forma === 'golfinho'

    if (heroi) heroi.modelo.visible = ehMenino
    if (placeholderMenino) placeholderMenino.visible = ehMenino
    urso.grupo.visible = ehUrso
    golfinho.grupo.visible = ehGolfinho

    if (ehMenino) {
      if (heroi) {
        const estado = festejando ? 'festejar'
          : !b.noChao ? 'saltar'
          : b.segurando ? 'puxar'
          : b.acaoTempo > 0 ? 'acenar'
          : b.velocidade > 2.2 ? 'correr'
          : b.velocidade > 0.15 ? 'andar'
          : 'parado'
        heroi.estado(estado)
        heroi.modelo.scale.setScalar(s)
        heroi.atualizar(dt, 1, camera, {
          velocidade: b.velocidade,
          giro: 0,
          noChao: b.noChao,
          vy: b.vy,
          fracaoSalto: b.noChao ? 1 : max(0, min(1, 0.5 - b.vy * 0.08)),
        })
      } else {
        placeholderMenino.scale.setScalar(s)
      }
    } else if (ehUrso) {
      urso.grupo.scale.setScalar((1.50 / 1.72) * s)
      if (urso.anim) {
        const clipe = (b.segurando || festejando) && urso.anim.clipes.StandHind_Breathing_01
          ? 'StandHind_Breathing_01'
          : (b.acaoTipo === 'quebrar' || b.acaoTipo === 'empurrar') && urso.anim.clipes.Attack_Run_01_AttackF
          ? 'Attack_Run_01_AttackF'
          : b.velocidade > 1.8 && urso.anim.clipes.Run
          ? 'Run'
          : b.velocidade > 0.15 && urso.anim.clipes.Walk
          ? 'Walk'
          : 'Stand_Breathing_01'
        misturarClipes(urso.anim, clipe, dt, 10)
        if (urso.anim.clipes.Walk) urso.anim.clipes.Walk.timeScale = max(0.7, min(1.8, b.velocidade / 1.4))
        urso.anim.mixer.update(dt)
      }
    } else if (ehGolfinho) {
      golfinho.grupo.scale.setScalar(s)
      golfinho.grupo.rotation.x = max(-0.35, min(0.35, -b.vy * 0.08))
      golfinho.grupo.position.y = sin(tempo * 4.5) * 0.05
      if (golfinho.anim) {
        const acao = golfinho.anim.clipes['Take 001']
        if (acao) acao.timeScale = 0.75 + min(1.4, b.velocidade * 0.25)
        golfinho.anim.mixer.update(dt)
      }
    }
  }

  function atualizarRaposa(b, dt, festejando, reduzido) {
    const abanoX = b.abano > 0 ? sin(b.abano * 42) * 0.09 : 0
    raizRaposa.position.set(b.x + abanoX, b.y, b.z)
    raizRaposa.rotation.set(0, b.angulo, 0)
    const s = escalaTroca(b, reduzido)

    const ehRaposa = b.forma === 'raposa'
    const ehFalcao = b.forma === 'falcao'
    raposa.grupo.visible = ehRaposa
    falcao.grupo.visible = ehFalcao

    if (ehRaposa) {
      raposa.grupo.scale.setScalar((0.70 / 1.4) * s)
      if (raposa.anim) {
        const clipe = festejando && raposa.anim.clipes.SitIdle
          ? 'SitIdle'
          : !b.noChao && raposa.anim.clipes.Run
          ? 'Run'
          : b.velocidade > 2.4 && raposa.anim.clipes.Run
          ? 'Run'
          : b.velocidade > 0.15 && raposa.anim.clipes.Walk
          ? 'Walk'
          : 'Idle'
        misturarClipes(raposa.anim, clipe, dt, 11)
        if (raposa.anim.clipes.Walk) raposa.anim.clipes.Walk.timeScale = max(0.6, min(2.0, b.velocidade / 0.9))
        if (raposa.anim.clipes.Run) raposa.anim.clipes.Run.timeScale = max(0.7, min(1.8, b.velocidade / 2.2))
        raposa.anim.mixer.update(dt)
      }
    } else if (ehFalcao) {
      falcao.grupo.scale.setScalar((1.30 / 2.73) * s)
      // Sem pose pousada: em terra paira baixinho com bater de asas calmo; no ar bate forte.
      const pairaY = b.noChao ? 0.30 + (reduzido ? 0 : sin(tempo * 5.2) * 0.05) : 0.20
      falcao.grupo.position.y = pairaY
      falcao.grupo.rotation.x = b.noChao ? 0.06 : max(-0.4, min(0.35, -b.vy * 0.08))
      if (falcao.anim) {
        const acao = falcao.anim.clipes['Take 001']
        if (acao) {
          acao.timeScale = b.acaoTipo === 'soprar' ? 2.4
            : b.emCorrente ? 1.9
            : !b.noChao ? 1.55
            : 0.78
        }
        falcao.anim.mixer.update(dt)
      }
    }
  }

  return {
    atualizar(dt, dupla, camera, festejando, reduzido) {
      tempo += dt
      const b0 = dupla.menino
      const b1 = dupla.raposa
      atualizarMenino(b0, dt, camera, festejando, reduzido)
      atualizarRaposa(b1, dt, festejando, reduzido)
      efeito0.atualizar(b0, reduzido)
      efeito1.atualizar(b1, reduzido)
      aro0.atualizar(b0, dupla.jogadores === 2 || dupla.ativo === 0, tempo, reduzido)
      aro1.atualizar(b1, dupla.jogadores === 2 || dupla.ativo === 1, tempo, reduzido)
    },
    desligar() {
      heroi?.desligar?.()
      efeito0.desligar()
      efeito1.desligar()
      aro0.desligar()
      aro1.desligar()
      for (const raiz of [raizMenino, raizRaposa]) {
        raiz.removeFromParent()
        raiz.traverse(o => {
          if (!o.isMesh) return
          o.geometry?.dispose?.()
          const ms = Array.isArray(o.material) ? o.material : [o.material]
          for (const m of ms) m?.dispose?.()
        })
      }
    },
  }
}

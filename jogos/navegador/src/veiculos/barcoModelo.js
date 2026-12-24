// Renderizador e animação do Barco 1 (veleiro/lancha de dupla com canhão d'água e esteira no mar).
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { criarPessoa } from './pessoas.js'
import { G } from './barco.js'

export const NOS_BARCO = [
  'casco', 'timao_base', 'timao', 'leme', 'helice',
  'retranca', 'flamula', 'canhao_base', 'canhao_cano',
  'ancora_piloto', 'ancora_copiloto',
]

const NUM_ESPUMA = 72
const NUM_TIROS = 18
const NUM_PINGOS = 38

export async function carregarBarco(cena) {
  const gltf = await new GLTFLoader().loadAsync('./veiculos/barco1.glb')
  const raiz = gltf.scene
  raiz.traverse(o => {
    if (!o.isMesh) return
    o.castShadow = true
    o.receiveShadow = true
  })

  const no = n => raiz.getObjectByName(n)
  const timao = no('timao')
  const leme = no('leme')
  const helice = no('helice')
  const retranca = no('retranca')
  const flamula = no('flamula')
  const canhaoBase = no('canhao_base')
  const canhaoCano = no('canhao_cano')
  const ap = no('ancora_piloto')
  const ac = no('ancora_copiloto')
  const velaMalha = no('vela_malha')

  const baseCanoZ = canhaoCano ? canhaoCano.position.z : 0
  const baseCanoRotX = canhaoCano ? canhaoCano.rotation.x : -0.14

  // Luz suave da lanterna na proa (sem sombra para não pesar draw calls)
  const farol = new T.PointLight(0xffcf6e, 1.35, 6.5, 2)
  farol.position.set(0, 0.98, 1.98)
  raiz.add(farol)

  // Piloto (filho, camiseta amarela e boné vermelho) sentado ao timão na popa esquerda
  const piloto = criarPessoa({ camisa: 0xf6c51b, detalhe: 0xd93a2b, calca: 0x243b6b, bone: 0xe6221a, escala: .86 })
  piloto.g.position.set(0, -0.05, 0.04)
  piloto.tronco.rotation.x = .12
  piloto.esq.rotation.set(-1.12, 0, -.12)
  piloto.dir.rotation.set(-1.12, 0, .12)
  if (ap) ap.add(piloto.g)

  // Copiloto (pai, camisa azul cobalto e boné azul) à frente controlando vela e canhão d'água
  const copiloto = criarPessoa({ camisa: 0x2278d4, detalhe: 0xfff0b8, calca: 0x1c2c4d, bone: 0x1958b8, escala: 1.0 })
  copiloto.g.position.set(0, -0.09, 0)
  copiloto.tronco.rotation.x = .14
  copiloto.esq.rotation.set(-0.98, 0, -.14)
  copiloto.dir.rotation.set(-0.98, 0, .14)
  if (ac) ac.add(copiloto.g)

  cena.add(raiz)

  // ---------- Esteira de espuma no mar (1 InstancedMesh, 1 draw call)
  const gEsp = new T.IcosahedronGeometry(0.20, 1)
  const mEsp = new T.MeshStandardMaterial({ color: 0xf4fcff, roughness: .42, metalness: 0 })
  const espumaMesh = new T.InstancedMesh(gEsp, mEsp, NUM_ESPUMA)
  espumaMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  espumaMesh.frustumCulled = false
  cena.add(espumaMesh)
  const espumas = Array.from({ length: NUM_ESPUMA }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, vida: 0, max: 1, s: .5 }))
  let iEsp = 0

  function soltarEspuma(x, y, z, vx, vy, vz, max = .65, s = .55) {
    const p = espumas[iEsp]
    iEsp = (iEsp + 1) % NUM_ESPUMA
    p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.vida = max; p.max = max; p.s = s
  }

  // ---------- Jatos do canhão d'água + gotas de respingo (2 InstancedMesh leves)
  const gTiro = new T.SphereGeometry(0.14, 10, 8)
  const mTiro = new T.MeshStandardMaterial({
    color: 0x7ef2ff, emissive: 0x1aa4c8, emissiveIntensity: .45, roughness: .15, metalness: .05,
  })
  const tirosMesh = new T.InstancedMesh(gTiro, mTiro, NUM_TIROS)
  tirosMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  tirosMesh.frustumCulled = false
  cena.add(tirosMesh)
  const tiros = Array.from({ length: NUM_TIROS }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, vida: 0 }))
  let iTiro = 0

  const gPingo = new T.SphereGeometry(0.11, 7, 6)
  const mPingo = new T.MeshStandardMaterial({ color: 0xe6fbff, emissive: 0x5bd7f0, emissiveIntensity: .2, roughness: .22 })
  const pingosMesh = new T.InstancedMesh(gPingo, mPingo, NUM_PINGOS)
  pingosMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  pingosMesh.frustumCulled = false
  cena.add(pingosMesh)
  const pingos = Array.from({ length: NUM_PINGOS }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, vida: 0, max: .55 }))
  let iPingo = 0

  function soltarRespingo(x, y, z, qtd = 6, forca = 4.5) {
    for (let k = 0; k < qtd; k++) {
      const p = pingos[iPingo]
      iPingo = (iPingo + 1) % NUM_PINGOS
      const a = k * (Math.PI * 2 / qtd) + (x + z) * .3
      const r = (.45 + ((k * 7) % 5) * .12) * forca
      p.x = x; p.y = y; p.z = z
      p.vx = Math.cos(a) * r
      p.vy = 2.6 + ((k * 3) % 4) * .65
      p.vz = Math.sin(a) * r
      p.vida = .52; p.max = .52
    }
  }

  const m4 = new T.Matrix4()
  const q0 = new T.Quaternion()
  const pV = new T.Vector3()
  const sV = new T.Vector3()
  const eixoZ = new T.Vector3(0, 0, 1)
  const dirV = new T.Vector3()
  let acumEspuma = 0
  let vibre = 0

  function atualizar(b, dt, onda = () => 0, aoAcertar = null) {
    raiz.position.set(b.x, b.y, b.z)
    raiz.rotation.order = 'YXZ'
    raiz.rotation.set(-b.inclina, b.angulo, -b.rola)

    const t = b.tempo
    if (timao) timao.rotation.z = b.esterco * 1.45
    if (leme) leme.rotation.y = b.esterco * 0.55
    if (helice) helice.rotation.z += (1.8 + b.velocidade * 1.9) * dt
    if (retranca) retranca.rotation.y = b.retranca
    if (velaMalha) {
      const folga = 0.72 + 0.55 * b.eficienciaVento + 0.35 * b.vela + 0.04 * Math.sin(t * 9.5)
      velaMalha.scale.set(folga, 1, 1)
    }
    if (flamula) flamula.rotation.y = b.ventoAngulo - b.angulo + Math.PI + 0.14 * Math.sin(t * 8.2)
    if (canhaoBase) canhaoBase.rotation.y = b.canhaoAngulo
    if (canhaoCano) {
      canhaoCano.position.z = baseCanoZ - b.canhaoRecuo * 0.12
      canhaoCano.rotation.x = baseCanoRotX - b.canhaoRecuo * 0.08
    }

    // Piloto acompanha curvas e balanço; copiloto comemora e acena ao atirar / abrir turbo
    piloto.tronco.rotation.z = -b.esterco * 0.18
    piloto.cabeca.rotation.y = -b.esterco * 0.35
    piloto.esq.rotation.x = -1.12 - b.esterco * 0.22
    piloto.dir.rotation.x = -1.12 + b.esterco * 0.22

    copiloto.g.rotation.y = b.canhaoAngulo * 0.45
    copiloto.cabeca.rotation.y = b.canhaoAngulo * 0.35
    if (b.atirando || b.turbo) {
      vibre += dt * 15
      copiloto.dir.rotation.set(-2.35 + Math.sin(vibre) * .38, 0, .42)
      copiloto.tronco.rotation.x = b.turbo ? .22 : .10
    } else {
      copiloto.dir.rotation.set(-0.98, 0, .14)
      copiloto.tronco.rotation.x = .14
    }

    // Esteira densa na água: espuma contínua na popa + bigode duplo em V saindo da proa!
    const fx = Math.sin(b.angulo), fz = Math.cos(b.angulo)
    const rx = -Math.cos(b.angulo), rz = Math.sin(b.angulo)
    if (b.noMar && b.rapidez > .9) {
      acumEspuma += dt * (14 + b.rapidez * 2.8)
      while (acumEspuma >= 1) {
        acumEspuma -= 1
        const hPopa = onda(b.x - fx * 1.8, b.z - fz * 1.8, t)
        soltarEspuma(
          b.x - fx * 1.82 + rx * (Math.random() - .5) * .60,
          hPopa + .05,
          b.z - fz * 1.82 + rz * (Math.random() - .5) * .60,
          -fx * .9 + rx * (Math.random() - .5) * 1.0,
          .30 + Math.random() * .40,
          -fz * .9 + rz * (Math.random() - .5) * 1.0,
          .78,
          .40 + b.rapidez * .032,
        )
        if (b.rapidez > 3.5 || b.derrapa) {
          for (const lado of [-1, 1]) {
            soltarEspuma(
              b.x + fx * 1.05 + rx * lado * .48,
              b.y + .06,
              b.z + fz * 1.05 + rz * lado * .48,
              rx * lado * (1.8 + b.rapidez * .10), .65, rz * lado * (1.8 + b.rapidez * .10),
              .58, .34 + b.rapidez * .022,
            )
          }
        }
      }
    }
    if (b.impacto > 1.5) {
      soltarRespingo(b.x + fx * .5, b.y + .1, b.z + fz * .5, 10, 5.2)
    }

    // Consumir novos tiros gerados pela física
    const novos = b.consumirTiros()
    for (let i = 0; i < novos.length; i++) {
      const tr = tiros[iTiro]
      iTiro = (iTiro + 1) % NUM_TIROS
      Object.assign(tr, novos[i])
      tr.vida = 2.6
    }

    // Atualizar espumas
    for (let i = 0; i < NUM_ESPUMA; i++) {
      const p = espumas[i]
      if (p.vida > 0) {
        p.vida -= dt
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt
        p.vy -= 2.5 * dt
        const k = Math.max(0, p.vida / p.max)
        const r = p.s * (1.4 - .65 * k)
        pV.set(p.x, p.y, p.z)
        sV.set(r, r * .45 * k, r)
      } else {
        pV.set(0, -50, 0); sV.set(0, 0, 0)
      }
      m4.compose(pV, q0, sV)
      espumaMesh.setMatrixAt(i, m4)
    }
    espumaMesh.instanceMatrix.needsUpdate = true

    // Atualizar jatos d'água + colisão com mar e alvos
    for (let i = 0; i < NUM_TIROS; i++) {
      const tr = tiros[i]
      if (tr.vida > 0) {
        tr.vida -= dt
        tr.x += tr.vx * dt
        tr.y += tr.vy * dt
        tr.z += tr.vz * dt
        tr.vy -= G * dt
        let bateu = aoAcertar ? aoAcertar(tr) : false
        const hMar = onda(tr.x, tr.z, t)
        if (bateu || tr.y <= hMar) {
          soltarRespingo(tr.x, Math.max(tr.y, hMar + .06), tr.z, bateu ? 10 : 5, bateu ? 5.8 : 3.2)
          tr.vida = 0
          pV.set(0, -50, 0); sV.set(0, 0, 0); m4.compose(pV, q0, sV)
        } else {
          dirV.set(tr.vx, tr.vy, tr.vz).normalize()
          q0.setFromUnitVectors(eixoZ, dirV)
          pV.set(tr.x, tr.y, tr.z)
          sV.set(1.0, 1.0, 2.3)
          m4.compose(pV, q0, sV)
        }
      } else {
        pV.set(0, -50, 0); sV.set(0, 0, 0); m4.compose(pV, q0, sV)
      }
      tirosMesh.setMatrixAt(i, m4)
    }
    tirosMesh.instanceMatrix.needsUpdate = true
    q0.identity()

    // Atualizar gotas de respingo
    for (let i = 0; i < NUM_PINGOS; i++) {
      const p = pingos[i]
      if (p.vida > 0) {
        p.vida -= dt
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt
        p.vy -= 12 * dt
        const k = Math.max(0, p.vida / p.max)
        pV.set(p.x, p.y, p.z)
        sV.set(k, k, k)
      } else {
        pV.set(0, -50, 0); sV.set(0, 0, 0)
      }
      m4.compose(pV, q0, sV)
      pingosMesh.setMatrixAt(i, m4)
    }
    pingosMesh.instanceMatrix.needsUpdate = true
  }

  function desmontar() {
    cena.remove(raiz, espumaMesh, tirosMesh, pingosMesh)
    raiz.traverse(o => {
      if (!o.isMesh) return
      o.geometry?.dispose?.()
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      for (const m of mats) {
        if (!m) continue
        m.map?.dispose?.(); m.normalMap?.dispose?.(); m.roughnessMap?.dispose?.()
        m.dispose?.()
      }
    })
    for (const g of [gEsp, gTiro, gPingo]) g.dispose()
    for (const m of [mEsp, mTiro, mPingo]) m.dispose()
  }

  return { raiz, atualizar, desmontar }
}

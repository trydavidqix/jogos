// Renderizador e partículas do Vagonete-foguete (DKC Tropical Freeze + It Takes Two).
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { criarPessoa } from './pessoas.js'
import { G } from './vagonete.js'

export const NOS_VAGONETE = [
  'carroceria', 'roda_fe', 'roda_fd', 'roda_te', 'roda_td',
  'foguete_esq', 'foguete_dir', 'alavanca', 'canhao_base', 'canhao_cano',
  'ancora_piloto', 'ancora_copiloto',
]

const NUM_FAISCAS = 72
const NUM_TIROS = 16

export async function carregarVagonete(cena) {
  const gltf = await new GLTFLoader().loadAsync('./veiculos/vagonete1.glb')
  const raiz = gltf.scene
  raiz.traverse(o => {
    if (!o.isMesh) return
    o.castShadow = true
    o.receiveShadow = true
  })

  const no = n => raiz.getObjectByName(n)
  const rodas = ['roda_fe', 'roda_fd', 'roda_te', 'roda_td'].map(no).filter(Boolean)
  const fogE = no('foguete_esq')
  const fogD = no('foguete_dir')
  const alavanca = no('alavanca')
  const canhaoBase = no('canhao_base')
  const canhaoCano = no('canhao_cano')
  const ap = no('ancora_piloto')
  const ac = no('ancora_copiloto')

  const baseCanoZ = canhaoCano ? canhaoCano.position.z : 0
  const baseCanoRotX = canhaoCano ? canhaoCano.rotation.x : -0.10

  // Chamas em 2 camadas dos barris-foguete (núcleo claro dentro da labareda!)
  const gChama = new T.ConeGeometry(.16, 1.0, 12)
  gChama.rotateX(-Math.PI / 2)
  gChama.translate(0, 0, -.48)
  const mChama = new T.MeshStandardMaterial({
    color: 0xffa624, emissive: 0xff5210, emissiveIntensity: 2.5, roughness: .18, transparent: true, opacity: .88,
  })
  const mMiolo = new T.MeshStandardMaterial({
    color: 0xfff6c0, emissive: 0xffd242, emissiveIntensity: 3.0, roughness: .10,
  })
  const chamaE = new T.Mesh(gChama, mChama)
  const chamaD = new T.Mesh(gChama, mChama)
  const mioloE = new T.Mesh(gChama, mMiolo)
  const mioloD = new T.Mesh(gChama, mMiolo)
  mioloE.scale.set(.52, .52, .62); mioloD.scale.set(.52, .52, .62)
  chamaE.add(mioloE); chamaD.add(mioloD)
  chamaE.position.set(0, 0, -.44); chamaD.position.set(0, 0, -.44)
  if (fogE) fogE.add(chamaE)
  if (fogD) fogD.add(chamaD)

  // Piloto na frente (boné vermelho, segurando alavanca) e Copiloto atrás entre os barris
  const piloto = criarPessoa({ camisa: 0xf6c51b, detalhe: 0xd93a2b, calca: 0x243b6b, bone: 0xe6221a, escala: .86 })
  piloto.g.position.set(0, -0.06, 0.04)
  piloto.tronco.rotation.x = .14
  piloto.esq.rotation.set(-1.12, 0, -.12)
  piloto.dir.rotation.set(-1.12, 0, .12)
  if (ap) ap.add(piloto.g)

  const copiloto = criarPessoa({ camisa: 0x2278d4, detalhe: 0xfff0b8, calca: 0x1c2c4d, bone: 0x1958b8, escala: 1.0 })
  copiloto.g.position.set(0, -0.05, 0.02)
  copiloto.tronco.rotation.x = .10
  copiloto.esq.rotation.set(-1.02, 0, -.14)
  copiloto.dir.rotation.set(-1.02, 0, .14)
  if (ac) ac.add(copiloto.g)

  cena.add(raiz)

  // Faíscas nas rodas e fogo dos barris (1 InstancedMesh)
  const gFaisca = new T.OctahedronGeometry(.11, 0)
  const mFaisca = new T.MeshStandardMaterial({ color: 0xffd040, emissive: 0xff6d10, emissiveIntensity: 2.0 })
  const faiscasMesh = new T.InstancedMesh(gFaisca, mFaisca, NUM_FAISCAS)
  faiscasMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  faiscasMesh.frustumCulled = false
  cena.add(faiscasMesh)
  const faiscas = Array.from({ length: NUM_FAISCAS }, () => ({ x: 0, y: -30, z: 0, vx: 0, vy: 0, vz: 0, vida: 0, max: .45 }))
  let iF = 0

  function soltarFaisca(x, y, z, vx, vy, vz, max = .45) {
    const f = faiscas[iF]; iF = (iF + 1) % NUM_FAISCAS
    f.x = x; f.y = y; f.z = z; f.vx = vx; f.vy = vy; f.vz = vz; f.vida = max; f.max = max
  }

  // Projéteis dourados do lançador lateral (cocos/estrelas brilhantes)
  const gTiro = new T.SphereGeometry(.16, 10, 8)
  const mTiro = new T.MeshStandardMaterial({ color: 0xffe258, emissive: 0xff9218, emissiveIntensity: 1.4, roughness: .22 })
  const tirosMesh = new T.InstancedMesh(gTiro, mTiro, NUM_TIROS)
  tirosMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  tirosMesh.frustumCulled = false
  cena.add(tirosMesh)
  const tiros = Array.from({ length: NUM_TIROS }, () => ({ x: 0, y: -30, z: 0, vx: 0, vy: 0, vz: 0, vida: 0 }))
  let iT = 0

  const m4 = new T.Matrix4()
  const q0 = new T.Quaternion()
  const pV = new T.Vector3()
  const sV = new T.Vector3()
  let acum = 0, vibre = 0

  function atualizar(v, dt, aoAcertar = null) {
    raiz.position.set(v.x, v.y, v.z)
    raiz.rotation.order = 'YXZ'
    raiz.rotation.set(-v.inclina, v.angulo, -v.rola)

    const wRot = (v.velTrilho / .20) * dt
    for (const r of rodas) r.rotation.x += wRot

    if (alavanca) alavanca.rotation.x = -.15 + Math.min(.55, Math.max(-.45, (v.velTrilho - 10) * .04))
    if (canhaoBase) canhaoBase.rotation.y = v.canhaoAngulo
    if (canhaoCano) {
      canhaoCano.position.z = baseCanoZ - v.canhaoRecuo * .10
      canhaoCano.rotation.x = baseCanoRotX - v.canhaoRecuo * .08
    }

    const pot = v.turbo ? (1.1 + .25 * Math.sin(v.tempo * 32)) : .22
    chamaE.scale.set(v.turbo ? 1.15 : .55, v.turbo ? 1.15 : .55, pot)
    chamaD.scale.set(v.turbo ? 1.15 : .55, v.turbo ? 1.15 : .55, pot)

    piloto.tronco.rotation.z = -v.rola * .4
    copiloto.g.rotation.y = v.canhaoAngulo * .45
    if (v.turbo || !v.noTrilho || v.atirando) {
      vibre += dt * 16
      copiloto.dir.rotation.set(-2.4 + Math.sin(vibre) * .35, 0, .4)
    } else {
      copiloto.dir.rotation.set(-1.02, 0, .14)
    }

    const fx = Math.sin(v.angulo), fz = Math.cos(v.angulo)
    const rx = -Math.cos(v.angulo), rz = Math.sin(v.angulo)
    if (v.turbo || v.derrapa) {
      acum += dt * (v.turbo ? 40 : 18)
      while (acum >= 1) {
        acum -= 1
        const lado = (iF % 2 === 0 ? 1 : -1) * .54
        soltarFaisca(
          v.x - fx * 1.15 + rx * lado,
          v.y + (v.turbo ? .52 : .12),
          v.z - fz * 1.15 + rz * lado,
          -fx * 3.5 + (Math.random() - .5) * 2.2,
          1.2 + Math.random() * 2.2,
          -fz * 3.5 + (Math.random() - .5) * 2.2,
          v.turbo ? .48 : .32,
        )
      }
    }
    if (v.impacto > 2) {
      for (let k = 0; k < 10; k++) {
        const lado = k < 5 ? -.54 : .54
        soltarFaisca(
          v.x + rx * lado, v.y + .10, v.z + rz * lado,
          rx * lado * 4 + (Math.random() - .5) * 3, 2.5 + Math.random() * 3, rz * lado * 4 + (Math.random() - .5) * 3,
          .45,
        )
      }
    }

    const novos = v.consumirTiros()
    for (let i = 0; i < novos.length; i++) {
      const tr = tiros[iT]; iT = (iT + 1) % NUM_TIROS
      Object.assign(tr, novos[i])
      tr.vida = 2.0
    }

    for (let i = 0; i < NUM_FAISCAS; i++) {
      const f = faiscas[i]
      if (f.vida > 0) {
        f.vida -= dt
        f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt
        f.vy -= 12 * dt
        const k = Math.max(0, f.vida / f.max)
        pV.set(f.x, f.y, f.z); sV.set(k, k, k)
      } else {
        pV.set(0, -50, 0); sV.set(0, 0, 0)
      }
      m4.compose(pV, q0, sV)
      faiscasMesh.setMatrixAt(i, m4)
    }
    faiscasMesh.instanceMatrix.needsUpdate = true

    for (let i = 0; i < NUM_TIROS; i++) {
      const tr = tiros[i]
      if (tr.vida > 0) {
        tr.vida -= dt
        tr.x += tr.vx * dt; tr.y += tr.vy * dt; tr.z += tr.vz * dt
        tr.vy -= G * .5 * dt
        const bateu = aoAcertar ? aoAcertar(tr) : false
        if (bateu || tr.y < 0) {
          for (let k = 0; k < 6; k++) {
            soltarFaisca(tr.x, tr.y, tr.z, (Math.random() - .5) * 6, 2 + Math.random() * 4, (Math.random() - .5) * 6, .42)
          }
          tr.vida = 0
          pV.set(0, -50, 0); sV.set(0, 0, 0)
        } else {
          pV.set(tr.x, tr.y, tr.z); sV.set(1.15, 1.15, 1.15)
        }
      } else {
        pV.set(0, -50, 0); sV.set(0, 0, 0)
      }
      m4.compose(pV, q0, sV)
      tirosMesh.setMatrixAt(i, m4)
    }
    tirosMesh.instanceMatrix.needsUpdate = true
  }

  function desmontar() {
    cena.remove(raiz, faiscasMesh, tirosMesh)
    raiz.traverse(o => {
      if (!o.isMesh) return
      o.geometry?.dispose?.()
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      for (const m of mats) { m?.map?.dispose?.(); m?.normalMap?.dispose?.(); m?.dispose?.() }
    })
    for (const g of [gChama, gFaisca, gTiro]) g.dispose()
    for (const m of [mChama, mMiolo, mFaisca, mTiro]) m.dispose()
  }

  return { raiz, atualizar, desmontar }
}

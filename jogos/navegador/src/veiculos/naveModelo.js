// Renderizador e efeitos da Nave-estrela (Super Mario Galaxy + It Takes Two).
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { criarPessoa } from './pessoas.js'

export const NOS_NAVE = [
  'casco', 'leme_l', 'leme_r', 'turbina_esq', 'turbina_dir',
  'torre_base', 'torre_cano', 'giro_estrela', 'ancora_piloto', 'ancora_copiloto',
]

const NUM_RASTRO = 72
const NUM_TIROS = 20
const NUM_FAISCAS = 36

export async function carregarNave(cena) {
  const gltf = await new GLTFLoader().loadAsync('./veiculos/nave1.glb')
  const raiz = gltf.scene
  raiz.traverse(o => {
    if (!o.isMesh) return
    o.castShadow = true
    o.receiveShadow = true
  })

  const no = n => raiz.getObjectByName(n)
  const lemeL = no('leme_l')
  const lemeR = no('leme_r')
  const turbE = no('turbina_esq')
  const turbD = no('turbina_dir')
  const torreBase = no('torre_base')
  const torreCano = no('torre_cano')
  const giro = no('giro_estrela')
  const ap = no('ancora_piloto')
  const ac = no('ancora_copiloto')

  const baseCanoZ = torreCano ? torreCano.position.z : 0
  const baseCanoRotX = torreCano ? torreCano.rotation.x : -0.10

  // Chamas em 2 camadas (núcleo branco-quente + pluma externa ciano/âmbar)
  const gChama = new T.ConeGeometry(.15, .95, 12)
  gChama.rotateX(-Math.PI / 2)
  gChama.translate(0, 0, -.45)
  const mChama = new T.MeshStandardMaterial({
    color: 0x7ef2ff, emissive: 0x26d4ff, emissiveIntensity: 2.3, roughness: .15, transparent: true, opacity: .82,
  })
  const mMiolo = new T.MeshStandardMaterial({
    color: 0xffffff, emissive: 0xfff0a0, emissiveIntensity: 3.0, roughness: .10,
  })
  const chamaE = new T.Mesh(gChama, mChama)
  const chamaD = new T.Mesh(gChama, mChama)
  const mioloE = new T.Mesh(gChama, mMiolo)
  const mioloD = new T.Mesh(gChama, mMiolo)
  mioloE.scale.set(.55, .55, .65); mioloD.scale.set(.55, .55, .65)
  chamaE.add(mioloE); chamaD.add(mioloD)
  chamaE.position.set(0, 0, -.30); chamaD.position.set(0, 0, -.30)
  if (turbE) turbE.add(chamaE)
  if (turbD) turbD.add(chamaD)

  // Piloto na frente (camiseta amarela, boné vermelho) + Copiloto atrás no torreão (camisa azul)
  const piloto = criarPessoa({ camisa: 0xf6c51b, detalhe: 0xd93a2b, calca: 0x243b6b, bone: 0xe6221a, escala: .86 })
  piloto.g.position.set(0, 0.02, 0.05)
  piloto.tronco.rotation.x = .12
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

  // Poeira estelar atrás dos propulsores (1 InstancedMesh)
  const gRastro = new T.OctahedronGeometry(.14, 0)
  const mRastro = new T.MeshStandardMaterial({
    color: 0x9ef6ff, emissive: 0x3ce5ff, emissiveIntensity: 1.1, roughness: .25,
  })
  const rastroMesh = new T.InstancedMesh(gRastro, mRastro, NUM_RASTRO)
  rastroMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  rastroMesh.frustumCulled = false
  cena.add(rastroMesh)
  const rastros = Array.from({ length: NUM_RASTRO }, () => ({ x: 0, y: -20, z: 0, vx: 0, vy: 0, vz: 0, vida: 0, max: .55, s: 1 }))
  let iRastro = 0

  // Raios estelares do torreão + faíscas de acerto
  const gTiro = new T.SphereGeometry(.18, 8, 6)
  const mTiro = new T.MeshStandardMaterial({
    color: 0xffe670, emissive: 0xffa818, emissiveIntensity: 2.0, roughness: .15,
  })
  const tirosMesh = new T.InstancedMesh(gTiro, mTiro, NUM_TIROS)
  tirosMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  tirosMesh.frustumCulled = false
  cena.add(tirosMesh)
  const tiros = Array.from({ length: NUM_TIROS }, () => ({ x: 0, y: -20, z: 0, vx: 0, vy: 0, vz: 0, vida: 0 }))
  let iTiro = 0

  const gFaisca = new T.OctahedronGeometry(.13, 0)
  const mFaisca = new T.MeshStandardMaterial({ color: 0xfff099, emissive: 0xffaa22, emissiveIntensity: 1.8 })
  const faiscasMesh = new T.InstancedMesh(gFaisca, mFaisca, NUM_FAISCAS)
  faiscasMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  faiscasMesh.frustumCulled = false
  cena.add(faiscasMesh)
  const faiscas = Array.from({ length: NUM_FAISCAS }, () => ({ x: 0, y: -20, z: 0, vx: 0, vy: 0, vz: 0, vida: 0, max: .45 }))
  let iFaisca = 0

  function soltarFaisca(x, y, z) {
    for (let k = 0; k < 8; k++) {
      const f = faiscas[iFaisca]
      iFaisca = (iFaisca + 1) % NUM_FAISCAS
      const a = k * (Math.PI / 4), b = ((k % 3) - 1) * .6
      f.x = x; f.y = y; f.z = z
      f.vx = Math.cos(a) * 6.5; f.vy = 2.5 + b * 4.5; f.vz = Math.sin(a) * 6.5
      f.vida = .45; f.max = .45
    }
  }

  const m4 = new T.Matrix4()
  const q0 = new T.Quaternion()
  const pV = new T.Vector3()
  const sV = new T.Vector3()
  const dirV = new T.Vector3()
  const eixoZ = new T.Vector3(0, 0, 1)
  let acum = 0, vibre = 0

  function atualizar(n, dt, aoAcertar = null) {
    raiz.position.set(n.x, n.y, n.z)
    raiz.rotation.order = 'YXZ'
    raiz.rotation.set(n.inclina, n.angulo, -n.rola)

    const t = n.tempo
    if (lemeL) lemeL.rotation.x = n.inclina - n.rola * .7
    if (lemeR) lemeR.rotation.x = n.inclina + n.rola * .7
    if (giro) giro.rotation.z = n.giro
    if (torreBase) torreBase.rotation.y = n.canhaoAngulo
    if (torreCano) {
      torreCano.position.z = baseCanoZ - n.canhaoRecuo * .08
      torreCano.rotation.x = baseCanoRotX - n.canhaoRecuo * .07
    }

    const pot = Math.max(.25, Math.min(1.6, Math.abs(n.velocidade) / 14 + (n.turbo ? .8 : 0)))
    const fl = pot * (.9 + .15 * Math.sin(t * 28))
    chamaE.scale.set(.85 + pot * .25, .85 + pot * .25, fl)
    chamaD.scale.set(.85 + pot * .25, .85 + pot * .25, fl)
    mChama.color.setHex(n.turbo ? 0xffd268 : 0x7ef2ff)
    mChama.emissive.setHex(n.turbo ? 0xff8c1a : 0x26d4ff)

    piloto.tronco.rotation.z = -n.esterco * .20
    piloto.cabeca.rotation.y = -n.esterco * .35
    copiloto.g.rotation.y = n.canhaoAngulo * .50
    if (n.atirando || n.turbo) {
      vibre += dt * 16
      copiloto.dir.rotation.set(-2.3 + Math.sin(vibre) * .35, 0, .35)
    } else {
      copiloto.dir.rotation.set(-1.02, 0, .14)
    }

    // Poeira estelar das 2 turbinas
    const fx = Math.sin(n.angulo), fz = Math.cos(n.angulo)
    const rx = -Math.cos(n.angulo), rz = Math.sin(n.angulo)
    if (n.rapidez > 1.5 || n.turbo) {
      acum += dt * (n.turbo ? 42 : 22)
      while (acum >= 1) {
        acum -= 1
        const lado = (iRastro % 2 === 0 ? 1 : -1) * .54
        const p = rastros[iRastro]
        iRastro = (iRastro + 1) % NUM_RASTRO
        p.x = n.x - fx * 1.45 + rx * lado
        p.y = n.y + .08 + (Math.random() - .5) * .12
        p.z = n.z - fz * 1.45 + rz * lado
        p.vx = -fx * 2.5 + (Math.random() - .5) * .8
        p.vy = (Math.random() - .5) * .8
        p.vz = -fz * 2.5 + (Math.random() - .5) * .8
        p.max = n.turbo ? .62 : .44
        p.vida = p.max
        p.s = n.turbo ? 1.35 : .9
      }
    }

    const novos = n.consumirTiros()
    for (let i = 0; i < novos.length; i++) {
      const tr = tiros[iTiro]
      iTiro = (iTiro + 1) % NUM_TIROS
      Object.assign(tr, novos[i])
      tr.vida = 2.0
    }

    for (let i = 0; i < NUM_RASTRO; i++) {
      const p = rastros[i]
      if (p.vida > 0) {
        p.vida -= dt
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt
        const k = Math.max(0, p.vida / p.max) * p.s
        pV.set(p.x, p.y, p.z); sV.set(k, k, k)
      } else {
        pV.set(0, -50, 0); sV.set(0, 0, 0)
      }
      m4.compose(pV, q0, sV)
      rastroMesh.setMatrixAt(i, m4)
    }
    rastroMesh.instanceMatrix.needsUpdate = true

    for (let i = 0; i < NUM_TIROS; i++) {
      const tr = tiros[i]
      if (tr.vida > 0) {
        tr.vida -= dt
        tr.x += tr.vx * dt; tr.y += tr.vy * dt; tr.z += tr.vz * dt
        const bateu = aoAcertar ? aoAcertar(tr) : false
        if (bateu || tr.y < 0) {
          soltarFaisca(tr.x, tr.y, tr.z)
          tr.vida = 0
          pV.set(0, -50, 0); sV.set(0, 0, 0); m4.compose(pV, q0, sV)
        } else {
          dirV.set(tr.vx, tr.vy, tr.vz).normalize()
          q0.setFromUnitVectors(eixoZ, dirV)
          pV.set(tr.x, tr.y, tr.z); sV.set(1.1, 1.1, 3.6)
          m4.compose(pV, q0, sV)
        }
      } else {
        pV.set(0, -50, 0); sV.set(0, 0, 0); m4.compose(pV, q0, sV)
      }
      tirosMesh.setMatrixAt(i, m4)
    }
    tirosMesh.instanceMatrix.needsUpdate = true
    q0.identity()

    for (let i = 0; i < NUM_FAISCAS; i++) {
      const f = faiscas[i]
      if (f.vida > 0) {
        f.vida -= dt
        f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt
        f.vy -= 10 * dt
        const k = Math.max(0, f.vida / f.max)
        pV.set(f.x, f.y, f.z); sV.set(k, k, k)
      } else {
        pV.set(0, -50, 0); sV.set(0, 0, 0)
      }
      m4.compose(pV, q0, sV)
      faiscasMesh.setMatrixAt(i, m4)
    }
    faiscasMesh.instanceMatrix.needsUpdate = true
  }

  function desmontar() {
    cena.remove(raiz, rastroMesh, tirosMesh, faiscasMesh)
    raiz.traverse(o => {
      if (!o.isMesh) return
      o.geometry?.dispose?.()
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      for (const m of mats) { m?.map?.dispose?.(); m?.dispose?.() }
    })
    for (const g of [gChama, gRastro, gTiro, gFaisca]) g.dispose()
    for (const m of [mChama, mMiolo, mRastro, mTiro, mFaisca]) m.dispose()
  }

  return { raiz, atualizar, desmontar }
}

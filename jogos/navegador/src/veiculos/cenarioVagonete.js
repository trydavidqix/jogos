// Circuito elevado de mina/selva em madeira e aço para o Vagonete-foguete (trilhos, dormentes,
// estacas de ponte, 3 vãos de salto sinalizados, anéis dourados no ar e caixotes-alvo).
import * as T from 'three'
import { amostrarTrilho, COMPRIMENTO_TRILHO, VAOS_TRILHO } from './vagonete.js'

const { sin, cos, abs, hypot, PI } = Math

export function criarCenarioVagonete(cena) {
  const grupo = new T.Group()
  cena.add(grupo)

  const disposables = []
  const regG = g => (disposables.push(g), g)
  const regM = m => (disposables.push(m), m)

  // Chão verde de vale e selva + rio turquesa cruzando embaixo da ponte
  const chaoGeo = regG(new T.PlaneGeometry(260, 260, 48, 48))
  chaoGeo.rotateX(-PI / 2)
  {
    const p = chaoGeo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i)
      p.setY(i, .6 * sin(x * .06) * sin(z * .05) - (abs(x) < 12 ? 1.1 * (1 - abs(x) / 12) : 0))
    }
    chaoGeo.computeVertexNormals()
  }
  const chao = new T.Mesh(chaoGeo, regM(new T.MeshStandardMaterial({ color: 0x3f8446, roughness: .92 })))
  chao.receiveShadow = true
  grupo.add(chao)

  const rio = new T.Mesh(
    regG(new T.PlaneGeometry(20, 240)),
    regM(new T.MeshStandardMaterial({ color: 0x1b7c96, roughness: .22 })),
  )
  rio.rotation.x = -PI / 2
  rio.position.y = -.35
  grupo.add(rio)

  // Construir trilhos (esquerdo -0.54 m e direito +0.54 m), dormentes e pilares respeitando os vãos!
  const N_SEG = 260
  const passoS = COMPRIMENTO_TRILHO / N_SEG
  const passoGeoD = regG(new T.BoxGeometry(1.42, .12, .24))
  const madM = regM(new T.MeshStandardMaterial({ color: 0x7c4824, roughness: .88 }))
  const acoM = regM(new T.MeshStandardMaterial({ color: 0xa4b0be, roughness: .28, metalness: .88 }))
  const pilarG = regG(new T.BoxGeometry(.32, 1, .32))
  const placaG = regG(new T.BoxGeometry(1.65, .20, .35))
  const alertaM = regM(new T.MeshStandardMaterial({ color: 0xf4b622, emissive: 0xb85210, emissiveIntensity: .35 }))

  const dormentes = []
  const trilhoBlocos = []
  const pilares = []
  const railBox = regG(new T.BoxGeometry(.10, .12, passoS * 1.14))

  for (let i = 0; i < N_SEG; i++) {
    const s = i * passoS
    const a = amostrarTrilho(s)
    if (a.vao) continue

    const b = amostrarTrilho(s + passoS)
    const rx = -cos(a.angulo), rz = sin(a.angulo)
    const q = new T.Quaternion().setFromEuler(new T.Euler(-a.inclina, a.angulo, 0, 'YXZ'))

    // Dormente de madeira
    dormentes.push(new T.Matrix4().compose(new T.Vector3(a.x, a.y - .08, a.z), q, new T.Vector3(1, 1, 1)))

    // Dois trilhos de aço alinhados às rodas (±0.54 m)
    const ym = (a.y + b.y) * .5 - .02
    const xm = (a.x + b.x) * .5, zm = (a.z + b.z) * .5
    for (const sg of [-1, 1]) {
      trilhoBlocos.push(new T.Matrix4().compose(
        new T.Vector3(xm + rx * (.54 * sg), ym, zm + rz * (.54 * sg)),
        q,
        new T.Vector3(1, 1, 1),
      ))
    }

    // Pilares de madeira da ponte a cada 6 segmentos
    if (i % 6 === 0) {
      const alt = Math.max(1.0, a.y + .6)
      for (const sg of [-1, 1]) {
        pilares.push(new T.Matrix4().compose(
          new T.Vector3(a.x + rx * (.52 * sg), alt * .5 - .6, a.z + rz * (.52 * sg)),
          new T.Quaternion(),
          new T.Vector3(1, alt, 1),
        ))
      }
    }
  }

  const instDorm = new T.InstancedMesh(passoGeoD, madM, dormentes.length)
  dormentes.forEach((m, i) => instDorm.setMatrixAt(i, m))
  instDorm.castShadow = instDorm.receiveShadow = true
  grupo.add(instDorm)

  const instRail = new T.InstancedMesh(railBox, acoM, trilhoBlocos.length)
  trilhoBlocos.forEach((m, i) => instRail.setMatrixAt(i, m))
  instRail.castShadow = true
  grupo.add(instRail)

  const instPilar = new T.InstancedMesh(pilarG, madM, pilares.length)
  pilares.forEach((m, i) => instPilar.setMatrixAt(i, m))
  instPilar.castShadow = true
  grupo.add(instPilar)

  // Sinais amarelos de salto antes de cada vão + anéis dourados no meio dos vãos
  const anelG = regG(new T.TorusGeometry(2.2, .18, 10, 24))
  const anelM = regM(new T.MeshStandardMaterial({ color: 0xffc82a, emissive: 0xd06810, emissiveIntensity: .45, roughness: .22, metalness: .5 }))
  const aneis = []
  for (const [uA, uB] of VAOS_TRILHO) {
    const pre = amostrarTrilho((uA - .012) * COMPRIMENTO_TRILHO)
    const placa = new T.Mesh(placaG, alertaM)
    placa.position.set(pre.x, pre.y - .05, pre.z)
    placa.rotation.set(-pre.inclina, pre.angulo, 0, 'YXZ')
    grupo.add(placa)

    const mid = amostrarTrilho(((uA + uB) * .5) * COMPRIMENTO_TRILHO)
    const anel = new T.Mesh(anelG, anelM)
    anel.position.set(mid.x, mid.y + 2.1, mid.z)
    anel.rotation.y = mid.angulo
    grupo.add(anel)
    aneis.push({ m: anel, x: mid.x, y: mid.y + 2.1, z: mid.z, ang: mid.angulo, brilho: 0 })
  }

  // Árvores nas bordas
  const troncoG = regG(new T.CylinderGeometry(.25, .36, 2.4, 7))
  const copaG = regG(new T.ConeGeometry(2.0, 4.6, 8))
  const mCopa = regM(new T.MeshStandardMaterial({ color: 0x2c7840, roughness: .9 }))
  const trMesh = new T.InstancedMesh(troncoG, madM, 40)
  const cpMesh = new T.InstancedMesh(copaG, mCopa, 40)
  const mm = new T.Matrix4()
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * PI * 2, r = 64 + (i % 4) * 10
    const x = cos(a) * r, z = sin(a) * r
    mm.makeScale(1, 1, 1).setPosition(x, 1.2, z); trMesh.setMatrixAt(i, mm)
    mm.makeScale(1, 1, 1).setPosition(x, 4.2, z); cpMesh.setMatrixAt(i, mm)
  }
  grupo.add(trMesh, cpMesh)

  // Alvos/caixotes-barril flutuando perto dos trilhos para o copiloto explodir com o canhão!
  const alvoG = regG(new T.CylinderGeometry(.75, .75, 1.15, 14))
  const faixaG = regG(new T.CylinderGeometry(.79, .79, .32, 14))
  const faixaM = regM(new T.MeshStandardMaterial({ color: 0xfff3cb, roughness: .4 }))
  const alvos = []
  for (let i = 0; i < 8; i++) {
    const s = ((i + .45) / 8) * COMPRIMENTO_TRILHO
    const p = amostrarTrilho(s)
    const lado = (i % 2 === 0 ? 1 : -1) * 4.2
    const rx = -cos(p.angulo), rz = sin(p.angulo)
    const ax = p.x + rx * lado, ay = p.y + 1.1, az = p.z + rz * lado
    const g = new T.Group()
    const mAlvo = regM(new T.MeshStandardMaterial({ color: 0xe64532, roughness: .35 }))
    g.add(new T.Mesh(alvoG, mAlvo), new T.Mesh(faixaG, faixaM))
    g.position.set(ax, ay, az)
    grupo.add(g)
    alvos.push({ g, x: ax, y: ay, z: az, mAlvo, fase: i * .9, acerto: false, respawna: 0 })
  }

  let t = 0
  let totalAcertos = 0

  function atualizar(dt, vag) {
    t += dt
    for (const a of alvos) {
      if (a.acerto) {
        a.respawna -= dt
        if (a.respawna <= 0) {
          a.acerto = false
          a.mAlvo.color.setHex(0xe64532)
          a.mAlvo.emissive.setHex(0x000000)
          a.g.scale.setScalar(1)
        }
      }
      a.g.position.y = a.y + .35 * sin(t * 2.4 + a.fase)
      a.g.rotation.y += 1.2 * dt
    }

    let passouAnel = false
    for (const an of aneis) {
      if (an.brilho > 0) {
        an.brilho -= dt
        an.m.scale.setScalar(1 + .25 * sin(an.brilho * 12))
      } else {
        an.m.scale.setScalar(1)
      }
      if (an.brilho <= 0 && hypot(vag.x - an.x, vag.y - an.y, vag.z - an.z) < 3.0) {
        an.brilho = 2.4
        passouAnel = true
      }
    }
    return { passouAnel }
  }

  function testarTiro(tr) {
    for (const a of alvos) {
      if (hypot(tr.x - a.x, tr.y - a.g.position.y, tr.z - a.z) < 2.1) {
        if (!a.acerto) totalAcertos += 1
        a.acerto = true
        a.respawna = 9
        a.mAlvo.color.setHex(0x3ce5a8)
        a.mAlvo.emissive.setHex(0x168a62)
        a.g.scale.setScalar(1.30)
        return { acertou: true, totalAcertos }
      }
    }
    return false
  }

  function reiniciaPlacar() {
    totalAcertos = 0
    for (const a of alvos) {
      a.acerto = false; a.respawna = 0
      a.mAlvo.color.setHex(0xe64532); a.mAlvo.emissive.setHex(0x000000)
      a.g.scale.setScalar(1)
    }
  }

  function desmontar() {
    cena.remove(grupo)
    for (const d of disposables) d.dispose()
  }

  return { atualizar, testarTiro, reiniciaPlacar, desmontar }
}

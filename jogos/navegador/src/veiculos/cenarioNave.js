// Arena aérea/espacial da vitrine para a Nave-estrela: ilhotas flutuantes no céu,
// anéis dourados em várias alturas, nuvens macias e cristais-alvo para o torreão estelar.
import * as T from 'three'

const { sin, cos, abs, hypot, PI } = Math

export function soloNave(x, z) {
  return .4 * sin(x * .05) * sin(z * .05)
}

const POS_ILHOTAS = [
  [-30, 10, 26, 7.5],
  [34, 13, 32, 8.0],
  [0, 16, 62, 9.0],
  [-38, 12, -28, 7.0],
  [36, 9, -24, 6.5],
]

const POS_ANEIS = [
  [0, 6.2, 22, 0],
  [18, 9.5, 42, -PI / 5],
  [32, 14.5, 16, -PI / 2],
  [18, 12.0, -18, PI * .7],
  [-20, 11.5, -14, PI / 4],
  [-28, 13.0, 18, -PI / 6],
]

const POS_CRISTAIS = [
  [-14, 7.5, 16], [14, 8.0, 20], [26, 12.5, 42], [-16, 14.0, 48],
  [38, 10.0, -6], [-26, 9.5, -24], [12, 15.0, -34], [-34, 12.0, 6],
]

export function criarCenarioNave(cena) {
  const grupo = new T.Group()
  cena.add(grupo)

  const disposables = []
  const regG = g => (disposables.push(g), g)
  const regM = m => (disposables.push(m), m)

  // Mar sereno abaixo (referência espacial lá embaixo) + nuvens brancas flutuantes
  const chaoGeo = regG(new T.PlaneGeometry(280, 280, 40, 40))
  chaoGeo.rotateX(-PI / 2)
  const mar = new T.Mesh(chaoGeo, regM(new T.MeshStandardMaterial({ color: 0x16648c, roughness: .28, metalness: .08 })))
  mar.receiveShadow = true
  grupo.add(mar)

  // Ilhotas flutuantes estilo Super Mario Galaxy (rocha cônica embaixo, topo verde, cristal ou árvore)
  const pedraM = regM(new T.MeshStandardMaterial({ color: 0x7c5a44, roughness: .9 }))
  const gramaM = regM(new T.MeshStandardMaterial({ color: 0x4ca656, roughness: .85 }))
  const aroM = regM(new T.MeshStandardMaterial({ color: 0xf4bd2e, roughness: .25, metalness: .55 }))
  const nuvemM = regM(new T.MeshStandardMaterial({ color: 0xf9fcff, roughness: .95 }))

  for (const [ix, iy, iz, r] of POS_ILHOTAS) {
    const il = new T.Group()
    il.position.set(ix, iy, iz)
    const cone = new T.Mesh(regG(new T.ConeGeometry(r, r * 1.15, 16)), pedraM)
    cone.rotation.x = PI; cone.position.y = -r * .58
    const tampa = new T.Mesh(regG(new T.CylinderGeometry(r * 1.03, r * .98, .9, 16)), gramaM)
    tampa.receiveShadow = true
    const anelBase = new T.Mesh(regG(new T.TorusGeometry(r * 1.08, .22, 8, 24)), aroM)
    anelBase.rotation.x = PI / 2
    il.add(cone, tampa, anelBase)
    for (const [ox, oz, s] of [[r * .3, -r * .2, 1.0], [-r * .35, r * .25, .85]]) {
      const tr = new T.Mesh(regG(new T.CylinderGeometry(.22 * s, .32 * s, 2.8 * s, 7)), pedraM)
      tr.position.set(ox, 1.6 * s, oz)
      const cp = new T.Mesh(regG(new T.ConeGeometry(1.6 * s, 3.0 * s, 8)), gramaM)
      cp.position.set(ox, 3.4 * s, oz)
      il.add(tr, cp)
    }
    grupo.add(il)
  }

  // Nuvens em InstancedMesh
  const nuvG = regG(new T.IcosahedronGeometry(2.6, 1))
  const nuvens = new T.InstancedMesh(nuvG, nuvemM, 28)
  const m = new T.Matrix4()
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * PI * 2, r = 24 + (i % 4) * 18, y = 3.5 + (i % 5) * 4.2
    m.makeScale(1.6, .65, 1.1).setPosition(cos(a) * r, y, sin(a) * r)
    nuvens.setMatrixAt(i, m)
  }
  grupo.add(nuvens)

  // Estrelinhas brilhantes ao redor do céu
  const estG = regG(new T.OctahedronGeometry(.45, 0))
  const estM = regM(new T.MeshStandardMaterial({ color: 0xfff5aa, emissive: 0xffd040, emissiveIntensity: 1.6 }))
  const estrelas = new T.InstancedMesh(estG, estM, 42)
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * PI * 2, r = 45 + (i % 5) * 16, y = 14 + (i % 6) * 4.5
    m.identity().setPosition(cos(a) * r, y, sin(a) * r)
    estrelas.setMatrixAt(i, m)
  }
  grupo.add(estrelas)

  // Anéis estelares gigantes de travessia
  const anelGeo = regG(new T.TorusGeometry(3.4, .26, 12, 28))
  const anelMat = regM(new T.MeshStandardMaterial({
    color: 0xffcf38, emissive: 0xd97d10, emissiveIntensity: .45, roughness: .22, metalness: .5,
  }))
  const aneis = POS_ANEIS.map(([x, y, z, ang], i) => {
    const mesh = new T.Mesh(anelGeo, anelMat)
    mesh.position.set(x, y, z)
    mesh.rotation.y = ang
    grupo.add(mesh)
    return { m: mesh, x, y, z, ang, fase: i * .9, brilho: 0 }
  })

  // Cristais-alvo flutuantes no céu para o torreão do copiloto
  const crisG = regG(new T.OctahedronGeometry(1.15, 0))
  const aroC = regG(new T.TorusGeometry(1.55, .12, 8, 20))
  const alvos = POS_CRISTAIS.map(([x, y, z], i) => {
    const g = new T.Group()
    const mCris = regM(new T.MeshStandardMaterial({
      color: 0xff4c58, emissive: 0xb01a28, emissiveIntensity: .65, roughness: .18, metalness: .2,
    }))
    const c = new T.Mesh(crisG, mCris)
    const ar = new T.Mesh(aroC, aroM)
    g.add(c, ar)
    g.position.set(x, y, z)
    grupo.add(g)
    return { g, c, x, y, z, fase: i * .8, acerto: false, respawna: 0, mCris }
  })

  let t = 0
  let totalAcertos = 0

  function atualizar(dt, nave) {
    t += dt
    for (const a of alvos) {
      if (a.acerto) {
        a.respawna -= dt
        if (a.respawna <= 0) {
          a.acerto = false
          a.mCris.color.setHex(0xff4c58)
          a.mCris.emissive.setHex(0xb01a28)
          a.g.scale.setScalar(1)
        }
      }
      a.g.position.y = a.y + .45 * sin(t * 2.2 + a.fase)
      a.c.rotation.y += 1.6 * dt
      a.g.rotation.z = .12 * sin(t * 1.8 + a.fase)
    }

    let passouAnel = false
    for (const an of aneis) {
      an.m.rotation.z = .15 * sin(t * 1.4 + an.fase)
      if (an.brilho > 0) {
        an.brilho -= dt
        an.m.scale.setScalar(1 + .25 * sin(an.brilho * 12))
      } else {
        an.m.scale.setScalar(1)
      }
      if (an.brilho <= 0 && hypot(nave.x - an.x, nave.y - an.y, nave.z - an.z) < 3.6) {
        an.brilho = 2.4
        passouAnel = true
      }
    }
    return { passouAnel }
  }

  function testarTiro(tr) {
    for (const a of alvos) {
      if (hypot(tr.x - a.x, tr.y - a.g.position.y, tr.z - a.z) < 2.2) {
        if (!a.acerto) totalAcertos += 1
        a.acerto = true
        a.respawna = 9
        a.mCris.color.setHex(0x4cf4ff)
        a.mCris.emissive.setHex(0x1698b0)
        a.g.scale.setScalar(1.32)
        return { acertou: true, totalAcertos }
      }
    }
    return false
  }

  function reiniciaPlacar() {
    totalAcertos = 0
    for (const a of alvos) {
      a.acerto = false; a.respawna = 0
      a.mCris.color.setHex(0xff4c58); a.mCris.emissive.setHex(0xb01a28)
      a.g.scale.setScalar(1)
    }
  }

  function desmontar() {
    cena.remove(grupo)
    for (const d of disposables) d.dispose()
  }

  return { atualizar, testarTiro, reiniciaPlacar, desmontar }
}

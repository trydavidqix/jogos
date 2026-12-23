// Piloto (criança) e copiloto (pai) estilizados com boné/óculos de corrida, macacão e luvas.
// Origem na superfície do assento, de frente para +Z.
import * as T from 'three'

export function criarPessoa({
  camisa, detalhe = 0xffffff, calca = 0x263b6b, pele = 0xf0c09a,
  cabelo = 0x3b2416, bone = 0xe6221a, sapato = 0xf2f4f8, escala = 1,
}){
  const g = new T.Group()
  g.scale.setScalar(escala)
  const mat = (c, r = .70, met = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: met })
  const peca = (geo, m, x, y, z, pai = g) => {
    const o = new T.Mesh(geo, m)
    o.position.set(x, y, z)
    o.castShadow = true
    o.receiveShadow = true
    pai.add(o)
    return o
  }

  const mc = mat(camisa, .68), md = mat(detalhe, .50), mb = mat(calca, .82)
  const mp = mat(pele, .62), mh = mat(cabelo, .82), mbon = mat(bone, .42)
  const mluva = mat(0xf7f8fa, .40), msap = mat(sapato, .45), msola = mat(0x22262e, .85)
  const mring = mat(0xd8dfe8, .22, .85), mlente = mat(0x16385a, .12, .20)

  // Tronco inclinado para a frente em postura esportiva
  const tronco = new T.Group()
  tronco.position.set(0, .06, 0)
  tronco.rotation.x = .16
  g.add(tronco)

  peca(new T.CapsuleGeometry(.135, .18, 4, 12), mc, 0, .17, 0, tronco)
  peca(new T.CylinderGeometry(.139, .139, .052, 14), md, 0, .17, .005, tronco)
  peca(new T.BoxGeometry(.046, .24, .275), md, 0, .18, .002, tronco)
  peca(new T.TorusGeometry(.084, .022, 6, 14), md, 0, .30, .01, tronco).rotation.x = Math.PI / 2

  // Cabeça com pescoço, orelhas, olhos com brilho, boné e óculos de piloto na testa
  const cabeca = new T.Group()
  cabeca.position.set(0, .43, .02)
  tronco.add(cabeca)
  peca(new T.CylinderGeometry(.045, .052, .08, 10), mp, 0, -.07, -.01, cabeca)
  peca(new T.SphereGeometry(.145, 16, 12), mp, 0, .04, 0, cabeca)
  for (const sx of [-1, 1]) {
    peca(new T.SphereGeometry(.030, 8, 6), mp, sx * .138, .035, 0, cabeca)
  }
  const mbr = mat(0xffffff, .25), miris = mat(0x281b12, .18), mboca = mat(0xc46056, .6), mboche = mat(0xee9588, .75)
  for (const sx of [-1, 1]) {
    peca(new T.SphereGeometry(.027, 8, 6), mbr, sx * .048, .048, .126, cabeca).scale.set(1, 1.15, .5)
    peca(new T.SphereGeometry(.016, 8, 6), miris, sx * .048, .048, .137, cabeca)
    peca(new T.SphereGeometry(.006, 6, 4), mbr, sx * .053, .054, .148, cabeca)
    peca(new T.SphereGeometry(.024, 6, 5), mboche, sx * .078, .015, .120, cabeca).scale.set(1.2, .75, .4)
  }
  peca(new T.SphereGeometry(.024, 10, 8), mp, 0, .028, .148, cabeca)
  const sorriso = peca(new T.TorusGeometry(.034, .008, 6, 10, Math.PI), mboca, 0, -.005, .131, cabeca)
  sorriso.rotation.z = Math.PI

  // Cabelo + boné com aba frontal + tira e lentes de óculos de corrida
  const nuca = peca(new T.SphereGeometry(.150, 14, 10, 0, Math.PI * 2, .25, Math.PI * .65), mh, 0, .048, -.022, cabeca)
  nuca.rotation.x = -.15
  peca(new T.SphereGeometry(.155, 16, 10, 0, Math.PI * 2, 0, Math.PI * .52), mbon, 0, .062, -.005, cabeca)
  const aba = peca(new T.CylinderGeometry(.14, .145, .020, 14, 1, false, -Math.PI * .42, Math.PI * .84), mbon, 0, .072, .075, cabeca)
  aba.rotation.x = .12
  // Óculos de corrida na testa
  peca(new T.TorusGeometry(.151, .012, 6, 20), msola, 0, .105, -.005, cabeca).rotation.x = Math.PI / 2 - .18
  for (const sx of [-1, 1]) {
    const aro = peca(new T.TorusGeometry(.035, .008, 6, 12), mring, sx * .048, .120, .135, cabeca)
    aro.rotation.y = sx * .22
    const vid = peca(new T.CylinderGeometry(.032, .032, .012, 12), mlente, sx * .048, .120, .137, cabeca)
    vid.rotation.set(Math.PI / 2, 0, -sx * .22)
  }

  // Pernas dobradas + tênis esportivos
  for (const sx of [-1, 1]) {
    const coxa = peca(new T.CapsuleGeometry(.062, .22, 4, 8), mb, sx * .082, .055, .14)
    coxa.rotation.x = Math.PI / 2 - .22
    const canela = peca(new T.CapsuleGeometry(.052, .16, 4, 8), mb, sx * .082, -.04, .29)
    canela.rotation.x = .28
    peca(new T.BoxGeometry(.095, .065, .15), msap, sx * .082, -.13, .34)
    peca(new T.BoxGeometry(.10, .024, .158), msola, sx * .082, -.16, .34)
  }

  // Braços articulados com ombro, manga, punho e luva branca
  const braco = lado => {
    const p = new T.Group()
    p.position.set(lado * .168, .28, .01)
    tronco.add(p)
    peca(new T.SphereGeometry(.056, 10, 8), mc, 0, 0, 0, p)
    peca(new T.CapsuleGeometry(.044, .15, 4, 8), mc, 0, -.09, 0, p)
    const ante = new T.Group()
    ante.position.set(0, -.18, 0)
    ante.rotation.x = -.65
    p.add(ante)
    peca(new T.CapsuleGeometry(.038, .12, 4, 8), mp, 0, -.07, 0, ante)
    peca(new T.CylinderGeometry(.044, .048, .035, 10), mluva, 0, -.13, 0, ante)
    peca(new T.SphereGeometry(.050, 10, 8), mluva, 0, -.165, 0, ante)
    return p
  }
  return { g, tronco, cabeca, esq: braco(1), dir: braco(-1) }
}

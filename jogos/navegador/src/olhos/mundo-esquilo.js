// A Floresta dos Antigos vista por um esquilo: a clareira da fase 7 com sete árvores ligadas por galhos, dez marcos e um gaio.
import { criarLuz } from '../fase1/luz.js'
import { carregarMateriais, uni } from '../fase1/materiais.js'
import { criarMata } from '../fase7/mata.js'
import { TRONCOS, DESENHO, GALHO_GAIO, MARCOS, MONTES, NINHOS, TOCA } from './esquilo.js'
import { criarArvores, criarMarcos } from './pecas/arvore.js'
import { criarBolota } from './pecas/esquilo.js'
import { criarGaio } from './pecas/gaio.js'

const { sin, cos, PI, max, min } = Math
export async function criarMundoEsquilo({ T, cena, renderer, jogo, dizer }) {
  const luz = criarLuz(cena, renderer); luz.hemi.color.set(0xbde7ff); luz.hemi.groundColor.set(0x9ca569); luz.sol.color.setRGB(1, .84, .6); luz.sol.intensity = 8; luz.hemi.intensity = 2.4; cena.fog.density = .012
  const M = await carregarMateriais(renderer); dizer('Esticando os galhos', 35)
  const mata = criarMata(cena, M), falso = { modo: 'ponte', emCombate: false, terminada: false, mov: { pos: { x: 0, y: 0, z: -143 } }, correio: { entregues: 9 }, abertura: 0, conforto: null }; dizer('Pondo o gaio no poleiro', 65)
  const arvores = criarArvores(T, { troncos: TRONCOS.map((t) => ({ ...t, alto: 15 + t.id % 3 })), galhos: [...DESENHO, GALHO_GAIO] }), marcos = criarMarcos(T, MARCOS), gaio = criarGaio(T), bolotas = jogo.bolotas.map(() => criarBolota(T)); cena.add(arvores.grupo, marcos.grupo, gaio.grupo); bolotas.forEach((b) => cena.add(b.grupo))
  for (const g of [arvores, marcos, gaio, ...bolotas]) g.grupo.traverse((o) => { if (o.isMesh) { o.castShadow = o.castShadow !== false; o.receiveShadow = true } })
  // toca: um buraco escuro com um anel de casca
  const toca = new T.Group(), fundo = new T.Mesh(new T.CircleGeometry(.42, 32), new T.MeshBasicMaterial({ color: 0x070402 })), aro = new T.Mesh(new T.TorusGeometry(.45, .10, 12, 40), M.cedro ?? M.tronco); aro.scale.y = fundo.scale.y = 1.15; toca.add(fundo, aro); const a = 330 * PI / 180, r = TRONCOS[0].r * .93; toca.position.set(TRONCOS[0].x + sin(a) * r, TOCA.y + .38, TRONCOS[0].z + cos(a) * r); toca.rotation.y = a; cena.add(toca)
  // cheiro: fios que sobem do montinho, só com o faro
  const NC = 90, pos = new Float32Array(NC * 3), geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); const tela = document.createElement('canvas'); tela.width = tela.height = 64; const c2 = tela.getContext('2d'), gr = c2.createRadialGradient(32, 32, 0, 32, 32, 31); gr.addColorStop(0, '#fff'); gr.addColorStop(.35, '#fff8'); gr.addColorStop(1, '#fff0'); c2.fillStyle = gr; c2.fillRect(0, 0, 64, 64); const cheiro = new T.Points(geo, new T.PointsMaterial({ map: new T.CanvasTexture(tela), color: 0xffb050, size: .085, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); cheiro.frustumCulled = false; cena.add(cheiro)
  // folhas a cair quando o outono chega
  const NF = 420, folha = new T.InstancedMesh(new T.CircleGeometry(.11, 5), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .9 }), NF), O = new T.Object3D(), cor = new T.Color(), cai = Array.from({ length: NF }, (_, i) => ({ x: (Math.random() - .5) * 34, z: -143 + (Math.random() - .5) * 34, y: Math.random() * 9, v: .7 + Math.random() * .8, f: Math.random() * 6.3 })); for (let i = 0; i < NF; i++) folha.setColorAt(i, cor.setHSL(.04 + Math.random() * .09, .85, .32 + Math.random() * .2)); folha.frustumCulled = false; folha.visible = false; cena.add(folha)
  const estM = { montes: jogo.remexe, folhas: 0 }, estG = { olha: 1, rumo: 0, voa: 0 }
  return {
    luz, colisores: [], arvores, marcos,
    atualizar(t, dt, j, cam) {
      const p = j.mov.pos; uni.t.value = t; uni.eu.value.set(p.x, p.y, p.z); falso.mov.pos.z = -143; mata(t, falso); luz.atualizar(t, cam.position, cam)
      arvores.atualizar(t, dt, { outono: j.outono }); estM.montes = j.remexe; estM.folhas = j.outono; marcos.atualizar(t, dt, estM)
      const g = j.gaio; gaio.grupo.visible = !j.lembrar; gaio.grupo.position.set(g.x, g.y, g.z); gaio.grupo.rotation.y = g.rumo; estG.olha = g.olha; estG.voa = g.voa && g.y > .3 ? 1 : 0; gaio.atualizar(t, dt, estG)
      j.bolotas.forEach((b, i) => { const o = bolotas[i].grupo; o.visible = b.onde === 'galho'; if (!o.visible) return; const n = NINHOS[b.ninho]; o.position.set(n.x, n.y + .05, n.z); o.rotation.y = t * .6 + i })
      let q = -1, f = 0; MONTES.forEach((_, i) => { const k = j.cheiro(i); if (k > f) { f = k; q = i } }); cheiro.material.opacity = min(.55, f * .9)
      if (q >= 0) { const m = MONTES[q]; for (let i = 0; i < NC; i++) { const s = (i / NC + t * .22) % 1, w = i * 2.4; pos[i * 3] = m.x + sin(w + s * 5) * (.06 + s * .28); pos[i * 3 + 1] = .05 + s * 1.3; pos[i * 3 + 2] = m.z + cos(w + s * 4) * (.06 + s * .28) } geo.attributes.position.needsUpdate = true }
      folha.visible = j.outono > 0; if (folha.visible) { const quantas = j.outono < 1 ? NF : 70; folha.count = quantas; for (let i = 0; i < quantas; i++) { const c = cai[i]; c.y -= c.v * dt * (j.outono < 1 ? 2.6 : 1); if (c.y < .03) c.y = 8 + Math.random(); O.position.set(c.x + sin(t + c.f) * .5, c.y, c.z + cos(t * .8 + c.f) * .5); O.rotation.set(t * 1.4 + c.f, c.f, t + c.f * 2); O.updateMatrix(); folha.setMatrixAt(i, O.matrix) } folha.instanceMatrix.needsUpdate = true }
    },
  }
}

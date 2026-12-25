// Mede e desenha a passada do herói na bancada (`/`), só em desenvolvimento.
// Na consola: const m = await import('/ferramentas/heroi/medir-passo.js'); m.medir('andar', 1.3); m.tira([['andar', 1.3]])
import * as THREE from 'three'

const jogo = () => window.jogo

function solas(heroi) {
  let malha = null
  heroi.modelo.traverse((o) => { if (o.isSkinnedMesh && (!malha || o.geometry.attributes.position.count > malha.geometry.attributes.position.count)) malha = o })
  const { skinIndex: si, skinWeight: sw, position: p } = malha.geometry.attributes, ossos = malha.skeleton.bones, v = new THREE.Vector3(), pes = { E: [], D: [] }
  for (let i = 0; i < p.count; i++) {
    const peso = { E: 0, D: 0 }
    for (let k = 0; k < 4; k++) { const n = /^(?:pe|ponta)([ED])$/.exec(ossos[si.getComponent(i, k)].name); if (n) peso[n[1]] += sw.getComponent(i, k) }
    for (const l of 'ED') if (peso[l] > 0.9) pes[l].push(i)
  }
  for (const l of 'ED') {
    const chao = Math.min(...pes[l].map((i) => p.getY(i))), sola = pes[l].filter((i) => p.getY(i) < chao + 0.012), salta = Math.ceil(sola.length / 160)
    pes[l] = sola.filter((_, i) => i % salta === 0)
  }
  return () => {
    heroi.modelo.updateMatrixWorld(true); malha.skeleton.update()
    return Object.fromEntries(['E', 'D'].map((l) => [l, pes[l].map((i) => { malha.applyBoneTransform(i, v.fromBufferAttribute(p, i)); malha.localToWorld(v); return [v.x, v.y, v.z] })]))
  }
}

export function preparar(nome, velocidade) {
  const h = jogo().heroi
  jogo().renderer.setAnimationLoop(null)
  h.cana(false); h.modelo.position.set(0, 0, 0); h.modelo.rotation.set(0, 0, 0); h.modelo.scale.setScalar(1)
  const f = { velocidade, giro: 0, noChao: true, vy: 0, acelera: 0 }
  h.estado('parado'); for (let i = 0; i < 60; i++) h.atualizar(1 / 60, 1, null, { ...f, velocidade: 0 })
  h.estado(nome); for (let i = 0; i < 90; i++) h.atualizar(1 / 60, 1, null, f)
  return f
}

/** Deslize do pé no chão (m/s), fundo da sola (m), apoio e ângulo do pé (graus, positivo = calcanhar no ar). */
export function medir(nome, velocidade, segundos = 1.6) {
  const h = jogo().heroi, f = preparar(nome, velocidade), ler = solas(h), dt = 1 / 120, desl = [], angulos = []
  let ant = null, fundo = 9, alto = 0, apoio = 0, duplo = 0, n = 0
  for (let i = 0; i < segundos / dt; i++) {
    h.atualizar(dt, 1, null, f)
    const r = ler(); let c = 0
    n++
    for (const l of 'ED') {
      let k = 0; r[l].forEach((q, a) => { if (q[1] < r[l][k][1]) k = a })
      const y = r[l][k][1]; fundo = Math.min(fundo, y); alto = Math.max(alto, y)
      if (y > 0.008) continue
      c++
      if (ant) desl.push(Math.abs((r[l][k][2] - ant[l][k][2]) / dt + velocidade))
      const z = r[l].slice().sort((a, b) => a[2] - b[2]), t = z[0], b = z.at(-1)
      angulos.push(Math.atan2(t[1] - b[1], b[2] - t[2]) * 180 / Math.PI)
    }
    apoio += c; duplo += +(c === 2); ant = r
  }
  const q = (a, x) => +(a.sort((x, y) => x - y)[Math.floor((a.length - 1) * x)] ?? 0).toFixed(3)
  return { idade: h.idade, nome, velocidade, desliza: q(desl, 0.5), desliza90: q(desl, 0.9), fundo: +fundo.toFixed(4), sobe: +alto.toFixed(3), apoioPorPe: +(apoio / 2 / n).toFixed(2), doisPes: +(duplo / n).toFixed(2), pe: [q(angulos, 0.02), q(angulos, 0.98)] }
}

/** Tira de poses de lado: uma linha por [clipe, velocidade]. Fica por cima da página até ser clicada. */
export function tira(linhas, { poses = 8, lado = Math.PI / 2, largura = 1600 } = {}) {
  const { heroi: h, renderer, cena } = jogo(), camera = new THREE.PerspectiveCamera(22, 0.62, 0.05, 50), altura = h.alturaOlhos * 1.22
  const w = Math.floor(largura / poses), a = Math.floor(w / 0.62), folha = Object.assign(document.createElement('canvas'), { width: w * poses, height: a * linhas.length }), g = folha.getContext('2d')
  const antes = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio()
  renderer.setPixelRatio(1); renderer.setSize(w, a, false); renderer.setRenderTarget(null)
  const d = altura * 0.62 / Math.tan(camera.fov * Math.PI / 360)
  camera.position.set(Math.sin(lado) * d, altura * 0.52, Math.cos(lado) * d); camera.lookAt(0, altura * 0.48, 0)
  // terceiro valor: segundos entre poses. Com `parar`, a tecla é largada na segunda pose.
  linhas.forEach(([nome, velocidade, cada, parar], y) => {
    const f = preparar(nome, velocidade), passo = (cada ?? h.duracao(nome) / poses) / 6
    for (let x = 0; x < poses; x++) {
      renderer.render(cena, camera); g.drawImage(renderer.domElement, x * w, y * a)
      if (parar && x >= 1) { h.estado('parado'); f.velocidade = 0 }
      for (let i = 0; i < 6; i++) h.atualizar(passo, 1, null, f)
    }
  })
  renderer.setPixelRatio(pr); renderer.setSize(antes.x, antes.y, false)
  document.querySelector('#tira-passo')?.remove()
  folha.id = 'tira-passo'; folha.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#222;z-index:9999'
  folha.onclick = () => folha.remove(); document.body.append(folha)
  return folha
}

/** Ao parar: quanto cada pé escorrega (m) enquanto está pousado, desde que a tecla é largada até ficar quieto. */
export function medirParagem(nome, velocidade, atraso = 0) {
  const h = jogo().heroi, f = preparar(nome, velocidade), ler = solas(h), dt = 1 / 120, escorrega = { E: 0, D: 0 }
  let ant = null, z = 0, v = velocidade, salto = 0, joelhos = null
  for (let i = 0; i < atraso / dt; i++) h.atualizar(dt, 1, null, f)
  for (let i = 0; i < 1.2 / dt; i++) {
    v = Math.max(0, v - 14 * dt); z += v * dt; h.modelo.position.z = z
    h.estado('parado'); h.atualizar(dt, 1, null, { ...f, velocidade: v })
    const r = ler()
    if (ant) for (const l of 'ED') { let k = 0; r[l].forEach((q, a) => { if (q[1] < r[l][k][1]) k = a }); if (r[l][k][1] < 0.008) escorrega[l] += Math.hypot(r[l][k][0] - ant[l][k][0], r[l][k][2] - ant[l][k][2]) }
    const q = ['coxaE', 'pernaE', 'peE', 'coxaD', 'pernaD', 'peD'].map((n) => h.ossos(n).quaternion.clone())
    if (joelhos) q.forEach((x, j) => { salto = Math.max(salto, x.angleTo(joelhos[j]) * 57.3) })
    joelhos = q; ant = r
  }
  h.modelo.position.z = 0
  return { idade: h.idade, nome, atraso, E: +escorrega.E.toFixed(3), D: +escorrega.D.toFixed(3), maiorSaltoGraus: +salto.toFixed(1) }
}

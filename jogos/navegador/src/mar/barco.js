// O barquinho: casco de tábuas, mastro, lanterna e uma vela de pano que o vento enche de verdade.
import * as T from 'three'
import { tinta, juntar, facetar, mover } from './tinta.js'
import { VENTO } from './veleiro.js'
const { sin, cos, PI, min, max, abs, sqrt, hypot } = Math
const caixa = (x, y, z) => new T.BoxGeometry(x, y, z), cil = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n)
const MAD = '#a9683c', ESC = '#74432a', CLARA = '#c98a52', AZUL = '#1c9a92', AZUL2 = '#157f7c'
/** Meia-largura, borda e quilha ao longo do comprimento (v: 0 popa, 1 proa). */
const largo = (v) => .8 * (v < .45 ? .74 + .26 * sin(v / .45 * PI / 2) : cos((v - .45) / .55 * PI / 2) ** .62), borda = (v) => .46 + .1 * (1 - v) ** 3 + .46 * v ** 3.2, quilha = (v) => -.36 + .12 * (1 - v) ** 2 + .52 * max(0, v - .62) ** 1.5 * 3.2, Zv = (v) => -1.75 + v * 3.75

function casco() {
  const N = 18, M = 6, partes = [], ponto = (v, m, s, d = 0) => { const k = m / M, a = k * PI / 2, w = max(0, largo(v) - d); return [s * w * cos(a) ** .62, borda(v) + (quilha(v) + d - borda(v)) * sin(a) ** .9 * (k === 0 ? 0 : 1), Zv(v) - (v > .97 ? d : 0)] }
  for (let m = 0; m < M; m++) { const fora = [], dentro = []; for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const a = ponto(i / N, m, s), b = ponto((i + 1) / N, m, s), c = ponto(i / N, m + 1, s), d = ponto((i + 1) / N, m + 1, s); s > 0 ? fora.push(...a, ...c, ...b, ...b, ...c, ...d) : fora.push(...a, ...b, ...c, ...b, ...d, ...c); const e = .055, a2 = ponto(i / N, m, s, e), b2 = ponto((i + 1) / N, m, s, e), c2 = ponto(i / N, m + 1, s, e), d2 = ponto((i + 1) / N, m + 1, s, e); s > 0 ? dentro.push(...a2, ...b2, ...c2, ...b2, ...d2, ...c2) : dentro.push(...a2, ...c2, ...b2, ...b2, ...c2, ...d2) }
    for (const [p, c] of [[fora, m === 0 ? CLARA : m % 2 ? AZUL : AZUL2], [dentro, m % 2 ? MAD : '#97582f']]) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); partes.push([g, c]) } }
  // popa, verdugo, cavernas, estrado e bancos
  const pp = []; for (let m = 0; m < M; m++) { const a = ponto(0, m, -1), b = ponto(0, m, 1), c = ponto(0, m + 1, -1), d = ponto(0, m + 1, 1); pp.push(...a, ...c, ...b, ...b, ...c, ...d, ...a, ...b, ...c, ...b, ...d, ...c) } const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.Float32BufferAttribute(pp, 3)); gp.computeVertexNormals(); partes.push([gp, AZUL2])
  for (const s of [-1, 1]) partes.push([new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 16 }, (_, i) => new T.Vector3(...ponto(i / 15, 0, s)).add(new T.Vector3(0, .02, 0)))), 40, .05, 6), ESC], [new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => { const p = ponto(i / 12, 1.02, s); return new T.Vector3(p[0] * 1.02, p[1], p[2]) })), 30, .024, 5), CLARA])
  partes.push([mover(cil(.05, .05, 1.24, 6), 0, borda(0) + .02, Zv(0), 0, 0, PI / 2), ESC], [mover(caixa(.1, .8, .12), 0, .62, 2.0, 0, .34), ESC], [mover(new T.SphereGeometry(.085, 8, 6), 0, 1.04, 2.13), CLARA])
  for (const v of [.18, .36, .54, .7]) for (const s of [-1, 1]) partes.push([new T.TubeGeometry(new T.CatmullRomCurve3([0, 1.5, 3, 4.5].map((m) => new T.Vector3(...ponto(v, m, s, .15)))), 8, .026, 5), ESC])
  for (let k = -2; k <= 2; k++) partes.push([mover(caixa(.17, .03, 1.9 - Math.abs(k) * .35), k * .19, -.12, -.1 - Math.abs(k) * .12), k % 2 ? MAD : CLARA])
  for (const [z, w] of [[.18, 1.42], [1.02, .92]]) partes.push([mover(caixa(w, .055, .32), 0, .24, z), CLARA], [mover(caixa(w, .03, .05), 0, .2, z + .13), ESC])
  // convés da popa, com um caixote para se sentar
  for (let k = 0; k < 5; k++) partes.push([mover(caixa(1.0 + k * .06, .05, .165), 0, .27, -1.62 + k * .175), k % 2 ? MAD : CLARA]); partes.push([mover(caixa(1.3, .2, .05), 0, .16, -.86), ESC], [mover(caixa(.36, .2, .4), .34, .39, -1.3), '#c08a55'], [mover(caixa(.4, .04, .44), .34, .5, -1.3), ESC])
  // leme, balde, cabo enrolado, caixa de pesca
  partes.push([mover(caixa(.05, .78, .34), 0, -.08, -1.95, 0, .1), ESC], [mover(cil(.12, .1, .24, 10), -.32, 0, .55), '#8b98a8'], [mover(new T.TorusGeometry(.13, .035, 6, 14), .34, -.09, .62, 0, PI / 2), '#e0c48c'], [mover(new T.TorusGeometry(.11, .035, 6, 14), .34, -.03, .62, .5, PI / 2), '#e0c48c'], [mover(caixa(.36, .2, .24), .34, -.02, -.42), '#c8452f'], [mover(caixa(.38, .05, .26), .34, .1, -.42), '#8d2c22'])
  return juntar(partes)
}
export function criarBarco(cena) {
  const g = new T.Group(); g.rotation.order = 'YXZ'; cena.add(g); const m = tinta(0xffffff, { cores: true, pincel: .16, escala: 1.1, risco: true, lado: T.DoubleSide }), soma = (geo, mat = m, pai = g) => { const o = new T.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; pai.add(o); return o }
  soma(casco()); const mastroZ = .42, ALTO = 3.3
  soma(juntar([[mover(cil(.045, .07, ALTO, 8), 0, ALTO / 2 - .12, mastroZ), ESC], [mover(new T.SphereGeometry(.075, 8, 6), 0, ALTO - .08, mastroZ), '#d6432f'], [mover(new T.TorusGeometry(.09, .02, 5, 10), 0, 2.72, mastroZ, 0, PI / 2), '#e0c48c']]))
  const cana = new T.Group(); cana.position.set(0, .56, -1.72); g.add(cana); soma(mover(cil(.022, .03, .62, 6), 0, .06, .28, 0, PI / 2 - .12), tinta('#74432a'), cana) // cana do leme
  // verga que roda com o vento, e a vela presa nela
  const verga = new T.Group(); verga.position.set(0, 2.72, mastroZ + .09); g.add(verga); soma(juntar([[mover(cil(.032, .032, 2.35, 7), 0, 0, 0, 0, 0, PI / 2), ESC]]), m, verga)
  const A = 12, B = 13, W = 2.2, H = 2.02, n = A * B, p = [], v0 = [], idx = [], uv = []; for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const u = i / (A - 1) - .5, w = j / (B - 1); p.push(new T.Vector3(u * W * (1 - .1 * w), -w * H, .02)); v0.push(p.at(-1).clone()); uv.push(u + .5, 1 - w) }
  for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) { const k = j * A + i; idx.push(k, k + A, k + 1, k + 1, k + A, k + A + 1) }
  const el = [], liga = (a, b) => el.push([a, b, p[a].distanceTo(p[b]) * 1.045]); for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const k = j * A + i; if (i < A - 1) liga(k, k + 1); if (j < B - 1) liga(k, k + A); if (i < A - 1 && j < B - 1) { liga(k, k + A + 1); liga(k + 1, k + A) } }
  const gv = new T.BufferGeometry(), pv = new T.BufferAttribute(new Float32Array(n * 3), 3); gv.setAttribute('position', pv); gv.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); gv.setIndex(idx)
  // pano pintado: costuras, remendo e o sol do nosso porto
  const k = document.createElement('canvas'); k.width = k.height = 512; const c = k.getContext('2d'); c.fillStyle = '#f7e3b8'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(${i % 2 ? '255,246,220' : '222,178,118'},.12)`; c.beginPath(); c.ellipse((i * 97) % 512, (i * 53) % 512, 40 + i % 50, 9 + i % 8, .3, 0, 7); c.fill() }
  c.strokeStyle = '#d9b57e'; c.lineWidth = 3; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(i * 102, 0); c.lineTo(i * 102, 512); c.stroke() } c.strokeStyle = '#b98a55'; c.lineWidth = 12; c.strokeRect(4, 4, 504, 504); c.fillStyle = '#e2783a'; c.beginPath(); c.arc(190, 330, 74, PI, 0); c.fill(); c.lineWidth = 13; c.strokeStyle = '#e2783a'; c.lineCap = 'round'; for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(96, 356 + i * 28); c.bezierCurveTo(140, 338 + i * 28, 170, 376 + i * 28, 206, 356 + i * 28); c.bezierCurveTo(230, 342 + i * 28, 258, 368 + i * 28, 284, 356 + i * 28); c.stroke() } c.fillStyle = '#efd097'; c.fillRect(350, 96, 84, 64); c.setLineDash([9, 7]); c.lineWidth = 4; c.strokeStyle = '#8c5a34'; c.strokeRect(350, 96, 84, 64)
  const tv = new T.CanvasTexture(k); tv.colorSpace = T.SRGBColorSpace; tv.anisotropy = 8; const mv = tinta(0xffffff, { mapa: tv, lado: T.DoubleSide, pincel: .05, emissivo: 0x5a4426 }); const vela = soma(gv, mv, verga); vela.frustumCulled = false
  const pa = p.map((q) => q.clone()), F = new T.Vector3(), d = new T.Vector3(), ventoL = new T.Vector3(); let tempo = 0, gira = 0, resto = 0, enrola = 0
  const cabos = [-1, 1].map((s) => { const q = new T.Mesh(new T.CylinderGeometry(.009, .009, 1, 4), tinta('#e9d3a2')); g.add(q); return { s, q, a: new T.Vector3(), b: new T.Vector3(s * .66, .5, -1.0) } }), cabo = (o) => { o.q.position.copy(o.a).add(o.b).multiplyScalar(.5); d.copy(o.b).sub(o.a); o.q.scale.y = d.length(); o.q.quaternion.setFromUnitVectors(Y, d.normalize()) }, Y = new T.Vector3(0, 1, 0)
  for (const s of [-1, 1]) { const o = { q: new T.Mesh(new T.CylinderGeometry(.008, .008, 1, 4), tinta('#caa873')), a: new T.Vector3(0, 2.95, mastroZ), b: new T.Vector3(s * .7, .52, -.1) }; g.add(o.q); cabo(o) }
  // bandeirinha
  const gb = new T.PlaneGeometry(.56, .24, 10, 1).translate(.28, 0, 0), pb = gb.attributes.position, bandeira = soma(gb, tinta('#dc3a30', { lado: T.DoubleSide, pincel: .1 })); bandeira.position.set(0, ALTO - .26, mastroZ)
  // lanterna à popa
  const lant = new T.Group(); lant.position.set(-.66, .52, -1.72); g.add(lant); soma(juntar([[mover(cil(.018, .024, .62, 6), 0, .26, 0), ESC], [mover(caixa(.03, .03, .26), 0, .56, -.1), ESC]]), m, lant); const pend = new T.Group(); pend.position.set(0, .55, -.2); lant.add(pend); soma(juntar([[mover(cil(.055, .085, .05, 8), 0, -.07, 0), '#4a3a3a'], [mover(cil(.085, .07, .04, 8), 0, -.29, 0), '#4a3a3a'], ...[0, 1, 2, 3].map((i) => [mover(cil(.008, .008, .2, 4), sin(i * PI / 2) * .07, -.18, cos(i * PI / 2) * .07), '#4a3a3a'])]), m, pend); const chama = new T.Mesh(new T.CylinderGeometry(.056, .056, .17, 10), new T.MeshBasicMaterial({ color: 0xffd070 })); chama.position.y = -.18; pend.add(chama); const luz = new T.PointLight(0xff9a3c, 0, 5, 1.6); luz.position.y = -.18; pend.add(luz); let px = 0, vx = 0, pz = 0, vz = 0
  return {
    grupo: g, chama, luz, cana, 
    /** pesca: enrola a vela na verga para não tapar a vista. */
    atualizar(dt, b, tarde, pesca = false) {
      enrola += ((pesca ? 1 : 0) - enrola) * (1 - Math.exp(-dt * 3.2)); const alto = 1 - .8 * enrola; vela.scale.set(1, alto, 1 + enrola * .2)
      tempo += dt; g.position.set(b.pos.x, b.pos.y, b.pos.z); g.rotation.set(-b.inclina, b.angulo, b.rola); cana.rotation.y = b.leme * .42
      // vento aparente no referencial do barco
      const rel = VENTO.angulo - b.angulo; ventoL.set(sin(rel), 0, cos(rel)).multiplyScalar(7.5); ventoL.z -= b.frente * .25; ventoL.z = max(2.4, ventoL.z); const quer = max(-.62, min(.62, Math.atan2(ventoL.x, ventoL.z) * .62)); gira += (quer - gira) * (1 - Math.exp(-dt * 2)); verga.rotation.y = gira; const cg = cos(gira), sg = sin(gira), wx = ventoL.x * cg - ventoL.z * sg, wz = ventoL.x * sg + ventoL.z * cg, forte = .35 + .75 * b.vela
      resto = min(.05, resto + dt); const h = 1 / 90, abre = 1 - .1 * (1 - b.vela)
      while (resto >= h) { resto -= h
        for (let i = A; i < n; i++) { const q = p[i], o = pa[i], u = i % A / (A - 1), w = Math.floor(i / A) / (B - 1), raj = 1 + .28 * sin(tempo * 2.3 + u * 2) + .2 * sin(tempo * 7.1 + w * 6 + u * 9); F.set(wx * .55, -5 - b.vy * .6, wz * 2.1 * raj * forte + b.vi * 1.5); const vx = (q.x - o.x) * .985, vy = (q.y - o.y) * .985, vz = (q.z - o.z) * .985; o.copy(q); q.x += vx + F.x * h * h; q.y += vy + F.y * h * h; q.z += vz + F.z * h * h }
        // o topo está preso à verga; os punhos à escota
        for (let r = 0; r < 7; r++) { for (const [a, e, L] of el) { d.copy(p[e]).sub(p[a]); const l = d.length() || 1e-6, m = (l - L) / l; const ta = a < A, te = e < A; if (ta && te) continue; if (ta) p[e].addScaledVector(d, -m); else if (te) p[a].addScaledVector(d, m); else { p[a].addScaledVector(d, m * .5); p[e].addScaledVector(d, -m * .5) } } for (let i = 0; i < A; i++) p[i].copy(v0[i]); p[n - A].set(-W * .43 * abre, -H * .985, .16 + .16 * b.vela); p[n - 1].set(W * .43 * abre, -H * .985, .16 + .16 * b.vela) } }
      p.forEach((q, i) => pv.setXYZ(i, q.x, q.y, q.z)); pv.needsUpdate = true; gv.computeVertexNormals()
      cabos.forEach((o, i) => { const q = p[i ? n - 1 : n - A]; o.a.set(q.x * cg + q.z * sg, 2.72 + q.y * alto, mastroZ + .09 - q.x * sg + q.z * cg); cabo(o) })
      bandeira.rotation.y = Math.atan2(-ventoL.z, ventoL.x); for (let i = 0; i < pb.count; i++) { const x = pb.getX(i); pb.setZ(i, sin(x * 11 - tempo * 11) * .07 * x / .56) } pb.needsUpdate = true; gb.computeVertexNormals()
      // a lanterna é um pêndulo
      vx += (-(px - b.inclina) * 40 - vx * 1.4 - b.vi * 2) * dt; px += vx * dt; vz += (-(pz + b.rola) * 40 - vz * 1.4 - b.vr * 2) * dt; pz += vz * dt; pend.rotation.set(max(-.9, min(.9, px)), 0, max(-.9, min(.9, pz))); luz.intensity = tarde * (3.4 + .5 * sin(tempo * 13)); chama.material.color.setRGB(1, .62 + .2 * tarde, .26 + .1 * tarde)
    },
  }
}

// Tenaz, senhor das marés: caranguejo gigante encaixado na muralha, com uma pinça enorme presa por resina de âmbar.
import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { TENAZ, TORRE, PINCA, suave, mistura } from './plano.js'
import { RUIDO } from './polvo.js'
const { sin, cos, min, max, abs, hypot, exp, atan2, acos, PI, pow } = Math
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lim = (v, a = 0, b = 1) => min(b, max(a, v))

/** Casca a partir de secções ao longo de uma linha. sec(t) -> { p, a, b, giro }; saliencia(t, ang) soma ao raio. */
function loft(n, m, linha, raio, saliencia = () => 0) {
  const p = [], ix = [], P = [], tg = V(), up = V(), la = V()
  for (let i = 0; i <= n; i++) P.push(linha(i / n))
  up.set(0, 1, 0); for (let i = 0; i <= n; i++) {
    tg.subVectors(P[min(n, i + 1)], P[max(0, i - 1)]).normalize(); up.addScaledVector(tg, -up.dot(tg)).normalize(); la.crossVectors(up, tg); const [a, b] = raio(i / n)
    for (let j = 0; j <= m; j++) { const g = j / m * 2 * PI, s = 1 + saliencia(i / n, g), x = cos(g) * a * s, y = sin(g) * b * s; p.push(P[i].x + la.x * x + up.x * y, P[i].y + la.y * x + up.y * y, P[i].z + la.z * x + up.z * y) }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, c = a + m + 1; ix.push(a, a + 1, c, a + 1, c + 1, c) }
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix)
  // Solda a costura j=0/j=m e os polos antes de calcular normais: elimina fendas e facetamento na pinça.
  g = mergeVertices(g, 1e-4)
  // Na ponta fechada, dois vértices de cada segundo triângulo viram o mesmo polo.
  const indices = g.index.array, faces = []
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2]
    if (a !== b && b !== c && a !== c) faces.push(a, b, c)
  }
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}
const curva = (...ps) => { const c = new T.CatmullRomCurve3(ps.map((q) => V(...q))); return (t) => c.getPoint(t) }
const cap = (t, r, a = .10, b = .10) => r * pow(lim(min(t / a, (1 - t) / b)), .5)
/** Pele para o material: posição em repouso e quanto é ponta (cor clara). */
const marca = (g, ponta = () => 0) => { g = g.index ? g : g; const p = g.attributes.position, a = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) a.set([p.getX(i), p.getY(i), p.getZ(i), ponta(p.getX(i), p.getY(i), p.getZ(i))], i * 4); g.setAttribute('pele', new T.BufferAttribute(a, 4)); g.deleteAttribute('uv'); return g }

function materialCasca() {
  const m = new T.MeshPhysicalMaterial({ roughness: .6, metalness: 0, clearcoat: .30, clearcoatRoughness: .35, envMapIntensity: .55 })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 pele; varying vec4 vP; varying vec3 vM;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vP=pele; vM=(modelMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec4 vP; varying vec3 vM; ${RUIDO}\nvoid main() {`)
      .replace('#include <color_fragment>', `
 vec3 q=vP.xyz; float a=mancha(q*.7), b=mancha(q*2.1+3.), f=np(q*9.); vec2 ce=celula(q*1.6); vec3 Nw=inverseTransformDirection(normalize(vNormal),viewMatrix);
 vec3 c=mix(vec3(.020,.060,.085),vec3(.055,.16,.18),smoothstep(.32,.66,a)); c=mix(c,vec3(.34,.20,.075),smoothstep(.52,.76,b)*.6); c=mix(c,vec3(.52,.25,.08),vP.w); c=mix(c,vec3(.36,.27,.16),smoothstep(.7,1.,vP.w));
 c*=.72+.5*f; c=mix(c,vec3(.44,.35,.22),smoothstep(.17,.10,ce.x)*.7*(1.-vP.w));
 float musgo=smoothstep(.35,.85,Nw.y+.7*(a-.5))*smoothstep(.42,.6,mancha(q*1.1+9.))*(1.-vP.w); c=mix(c,vec3(.055,.10,.018)*(.6+.8*f),musgo*.85); diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.46,.72,b),.95,musgo);')
      .replace('#include <normal_fragment_maps>', `
 { float hh=np(q*3.)*.07+np(q*8.)*.028+smoothstep(.30,.08,ce.x)*.055+musgo*f*.03; vec3 dx=dFdx(vM),dy=dFdy(vM),N0=inverseTransformDirection(normal,viewMatrix), r1=cross(dy,N0), r2=cross(N0,dx); float det=dot(dx,r1); vec3 g=sign(det)*(dFdx(hh)*r1+dFdy(hh)*r2); normal=normalize((viewMatrix*vec4(normalize(abs(det)*N0-g),0.)).xyz); }`)
  }
  m.customProgramCacheKey = () => 'casca-tenaz'; return m
}
/** Cracas: conezinhos truncados de boca aberta, agarrados à casca. */
function cracas(alvos, quantas, R, esc = 1) {
  const m = new T.LatheGeometry([[.16, 0], [.13, .07], [.085, .13], [.06, .125], [.045, .07], [0, .06]].map(([x, y]) => new T.Vector2(x, y)), 9), gs = [], n = V(), p = V(), q = new T.Quaternion()
  for (let i = 0; i < quantas; i++) { const g = alvos[R() * alvos.length | 0], k = R() * g.attributes.position.count | 0; p.fromBufferAttribute(g.attributes.position, k); n.fromBufferAttribute(g.attributes.normal, k); if (n.y < -.1) continue; for (let j = 0; j < 3; j++) { const c = m.clone(), s = mistura(.5, 1.5, R()) * esc; q.setFromUnitVectors(V(0, 1, 0), n); c.applyMatrix4(new T.Matrix4().compose(V(p.x + (R() - .5) * .4 * esc, p.y - .02 * esc, p.z + (R() - .5) * .4 * esc), q, V(s, s * mistura(.7, 1.3, R()), s))); gs.push(c) } }
  return marca(mergeGeometries(gs), () => .75)
}

export function criarTenaz() {
  let sem = 17; const R = () => (sem = (sem * 16807) % 2147483647) / 2147483647, grupo = new T.Group(), casca = materialCasca(), junta = (...g) => mergeGeometries(g)
  const malha = (g, m = casca) => { const x = new T.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x }
  // ---- carapaça: larga, abaulada, com dentes na beira da frente
  const g0 = new T.SphereGeometry(1, 96, 60), p = g0.attributes.position
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const an = atan2(z, x), beira = 1 - abs(y), dente = z > -.3 ? pow(abs(sin(an * 11)), 1.6) * .07 * pow(beira, 5) : 0, sulco = -.05 * exp(-pow((abs(x) - .34 - .12 * z) / .05, 2)) * max(0, y) + .05 * exp(-(x * x + (z - .1) ** 2) * 9) * max(0, y); const k = 1 + dente + sulco + .025 * sin(x * 9) * sin(z * 8 + 1); y = y > 0 ? y * .92 : y * .62; p.setXYZ(i, x * 4.1 * k * (1 + .12 * z), y * 2.0 * k, z * 2.9 * k) }
  g0.computeVertexNormals(); const carap = marca(g0, (x, y, z) => suave(.94, 1.10, hypot(x / 4.1, z / 2.9)) * .7), corpo = new T.Group(), tronco = malha(carap); corpo.add(tronco); corpo.add(malha(cracas([carap], 46, R)))
  // boca com placas e bigodes
  const boca = []; for (const l of [-1, 1]) for (let k = 0; k < 3; k++) boca.push(loft(10, 10, curva([l * (.16 + k * .30), -.15 - k * .06, 2.75 - k * .12], [l * (.18 + k * .30), -.55, 3.02 - k * .14], [l * (.14 + k * .26), -.98, 2.78 - k * .1]), (t) => [cap(t, .15, .2, .25), cap(t, .10, .2, .25)])); corpo.add(malha(marca(junta(...boca), () => .45)))
  const bigodes = []; for (const l of [-1, 1]) bigodes.push(loft(22, 6, curva([l * .4, .42, 2.8], [l * 1.0, 1.0, 3.9], [l * 2.2, 1.0, 5.0], [l * 3.0, .3, 5.5]), (t) => [.06 * (1 - t) + .008, .06 * (1 - t) + .008])); corpo.add(malha(marca(junta(...bigodes), () => .6)))
  // olhos em hastes
  const mOlho = new T.MeshPhysicalMaterial({ color: 0x0b0d10, roughness: .1, clearcoat: 1 }), mBri = new T.MeshBasicMaterial({ color: 0xfff2dc }), mIris = new T.MeshPhysicalMaterial({ color: 0xc9821e, roughness: .25, clearcoat: 1 })
  const olhos = [-1, 1].map((l) => { const h = new T.Group(); h.position.set(l * 1.02, .75, 2.25); h.add(malha(marca(loft(12, 12, curva([0, -.2, 0], [l * .10, .5, .16], [l * .16, 1.02, .26]), (t) => [mistura(.34, .22, t), mistura(.34, .22, t)]), () => .25))); const o = new T.Group(); o.position.set(l * .17, 1.30, .30); o.add(malha(new T.SphereGeometry(.44, 28, 20), mIris)); const pu = malha(new T.SphereGeometry(.30, 24, 16), mOlho); pu.position.z = .185; o.add(pu); const b = new T.Mesh(new T.SphereGeometry(.07, 10, 8), mBri); b.position.set(-.12, .16, .44); o.add(b); const palp = malha(marca(new T.SphereGeometry(.475, 26, 12, 0, 2 * PI, 0, PI * .5), () => .1)); o.add(palp); h.add(o); corpo.add(h); return { h, o, palp, l } })
  // pernas agarradas à beira da muralha: dianteiras firmes na borda da praça, traseiras descendo pelo paredão de pedra
  const pernas = []
  // A torre é circular. As patas de trás precisam voltar para dentro sob o casco.
  const apoios = [[5.85, -1.55, 2.45], [5.4, -1.78, 1.77], [4.5, -2.25, 1.06], [3.15, -2.9, .42]]
  for (const l of [-1, 1]) for (let k = 0; k < apoios.length; k++) {
    const z = 1 - k * .95, ab = 1 + k * .04
    const [xPe, yPe, zPe] = apoios[k]
    const canela = curva(
      [l * 5.3 * ab, 1.20 - k * .18, z + .50 - k * .52],
      [l * 6.2 * ab, .05 - k * .15, z + .72 - k * .65],
      [l * (6.2 - k * .25), yPe * .78, z + 1.1 - k * .40],
      [l * xPe, yPe, zPe]
    )
    pernas.push(
      loft(12, 12, curva([l * 3.0, -.25, z], [l * 4.5, 1.05 - k * .12, z + .35 - k * .38], [l * 5.4 * ab, 1.15 - k * .18, z + .50 - k * .52]), (t) => [cap(t, mistura(.50, .36, t), .1, .12), cap(t, mistura(.62, .44, t), .1, .12)]),
      loft(20, 12, canela, (t) => [cap(t, mistura(.40, .07, t), .1, .02), cap(t, mistura(.46, .07, t), .1, .02)])
    )
  }
  corpo.add(malha(marca(junta(...pernas), (x, y) => suave(-.5, -2.2, y) * .72)))
  corpo.scale.set(1.16, 1.44, 1.16); corpo.position.set(0, .72, -.85); grupo.add(corpo)

  // ---- pinças: braço, antebraço e mão com dedo móvel. Comprimentos em metros, ao longo de +z
  const L1 = 7.2, L2 = 6.8
  function pinca(esc, grande) {
    const b1 = malha(marca(loft(20, 18, curva([0, 0, 0], [0, .5, L1 * .5], [0, 0, L1]), (t) => [cap(t, .62 + .22 * sin(t * PI) , .08, .06) , cap(t, .72 + .30 * sin(t * PI), .08, .06)], (t, g) => .05 * sin(g * 3 + t * 9))))
    const b2 = malha(marca(loft(20, 18, curva([0, 0, 0], [0, .35, L2 * .5], [0, 0, L2]), (t) => [cap(t, mistura(.62, .85, t), .08, .06), cap(t, mistura(.66, .95, t), .08, .06)], (t, g) => .05 * sin(g * 4 + t * 7))))
    const mao = new T.Group(), palma = marca(loft(48, 36, curva([0, 0, -.5], [0, .12, 1.3], [0, 0, 3.0]), (t) => [cap(t, 1.02 * (.72 + .42 * sin(min(1, t * 1.25) * PI * .62)), .16, .22), cap(t, 1.52 * (.62 + .55 * sin(min(1, t * 1.2) * PI * .60)), .16, .22)], (t, g) => .024 * pow(max(0, sin(g * 5) * sin(t * 14)), 2) * mistura(0, 1.25, suave(-.15, .45, sin(g)))), (x, y, z) => suave(2.3, 3.2, z) * .35)
    const dedo = (dy) => { const c = curva([0, dy * .70, 0], [0, dy * 1.22, 1.35], [0, dy * .95, 2.6], [0, dy * .16, 3.65]); return marca(loft(44, 24, c, (t) => [cap(t, .52 * (1 - t) + .07, .07, .04), cap(t, .74 * (1 - t) + .08, .07, .04)], (t, g) => { const s = sin(g) * -dy; return .14 * pow(abs(sin(t * 13)), 2) * suave(.48, .85, s) * suave(.08, .22, t) * (1 - t * .55) }), (x, y, z) => suave(.9, 3.4, z)) }
    const fixo = malha(dedo(-1)), pm = malha(palma), movel = new T.Group(), dm = malha(dedo(1)); fixo.position.set(0, -.25, 2.25); movel.position.set(0, .30, 2.25); movel.add(dm); mao.add(pm, fixo, movel); mao.add(malha(cracas([palma], grande ? 22 : 8, R, .48)))
    if (grande) { // resina de âmbar profunda e translúcida que prende a pinça, com a corrente a passar
      const am = new T.MeshPhysicalMaterial({ color: 0x7a2b06, roughness: .14, clearcoat: .85, clearcoatRoughness: .18, transparent: true, opacity: .64, emissive: 0x6e2002, emissiveIntensity: .20 }), gr = []
      for (const [x, y, z, r] of [[0, .1, 2.7, .95], [.35, .5, 3.1, .55], [-.4, -.35, 3.2, .6], [.2, -.6, 2.6, .55], [-.3, .75, 2.55, .5]]) { let s = new T.IcosahedronGeometry(r, 5); s.deleteAttribute('uv'); s.deleteAttribute('normal'); s = mergeVertices(s, 1e-3); const q = s.attributes.position; for (let i = 0; i < q.count; i++) { const k = 1 + .13 * sin(q.getX(i) * 6 + x * 9) * sin(q.getY(i) * 5) + (q.getY(i) < 0 ? .16 * max(0, sin(q.getX(i) * 9 + z)) : 0); q.setXYZ(i, q.getX(i) * k + x, q.getY(i) * k * 1.05 + y, q.getZ(i) * k + z) } s.computeVertexNormals(); gr.push(s) }
      mao.resina = malha(mergeGeometries(gr), am); mao.resina.castShadow = false; mao.add(mao.resina)
    }
    mao.scale.setScalar(esc); grupo.add(b1, b2, mao); return { b1, b2, mao, movel, ombro: V(), alvo: V(), dir: V(0, 0, 1), abre: .1, ini: false }
  }
  const dir = pinca(1.18, true), esq = pinca(.78, false); esq.b1.scale.set(.75, .75, 1); esq.b2.scale.set(.75, .75, 1)
  grupo.position.set(TENAZ.x, TORRE.y, TENAZ.z); grupo.rotation.y = TENAZ.rumo; grupo.updateMatrixWorld(true)

  const inv = new T.Matrix4().copy(grupo.matrixWorld).invert(), a = V(), b = V(), c = V(), d = V(), cot = V(), quer = V(), Z = V(0, 0, 1), base = new T.Matrix4(), cima = V(0, 1, 0)
  const olhar = (o, de, para) => { o.position.copy(de); d.subVectors(para, de); const l = d.length(); base.lookAt(para, de, cima); o.quaternion.setFromRotationMatrix(base); return l }
  /** Leva o pulso a `alvo` (referencial do Tenaz) com o cotovelo para cima. */
  function braco(q, alvo, dirMao, abre, k) {
    q.alvo.lerp(alvo, q.ini ? k : 1); q.dir.lerp(dirMao, q.ini ? k : 1).normalize(); q.abre += (abre - q.abre) * (q.ini ? k : 1); q.ini = true
    a.subVectors(q.alvo, q.ombro); let l = min(a.length(), (L1 + L2) * .985); a.normalize(); b.copy(q.ombro).addScaledVector(a, l); const h = (L1 * L1 - L2 * L2 + l * l) / (2 * l), alt = Math.sqrt(max(.01, L1 * L1 - h * h)); c.copy(cima).addScaledVector(a, -cima.dot(a)).normalize(); cot.copy(q.ombro).addScaledVector(a, h).addScaledVector(c, alt)
    olhar(q.b1, q.ombro, cot); olhar(q.b2, cot, b); q.mao.position.copy(b); base.lookAt(c.copy(b).add(q.dir), b, cima); q.mao.quaternion.setFromRotationMatrix(base); q.movel.rotation.x = -q.abre
  }
  let ergue = 0, solta = 0, pisca = 2, f = 0, salto = 0, giroPulso = 0
  return {
    grupo, dir, esq,
    /** Onde a corrente sai da pinça grande, no mundo. */
    presilha: (o) => o.set(0, .1, 3.1).applyMatrix4(dir.mao.matrixWorld),
    atualizar(t, dt, jogo, foco) {
      const pc = jogo?.pinca, luta = jogo?.feitos?.has?.('lanterna') || pc && pc.fase !== 'descansa', livre = jogo?.solta ?? 0, k = 1 - exp(-dt * 5); ergue += ((luta ? 1 : 0) - ergue) * (1 - exp(-dt * 1.6)); solta += (livre - solta) * k
      const resp = sin(t * 1.5); corpo.position.y = mistura(.72, 1.38, ergue) + .06 * resp + salto; salto *= exp(-dt * 6); corpo.rotation.set(-.05 + .03 * resp - .06 * ergue, .05 * sin(t * .7), .03 * sin(t * 1.1))
      dir.ombro.set(-3.6, corpo.position.y + .2, 1.15); esq.ombro.set(3.6, corpo.position.y + .2, 1.15)
      pisca -= dt; if (pisca < 0) { pisca = 2 + (sin(t * 5.1) + 1.2) * 1.6; f = 1 } f = max(0, f - dt * 5)
      for (const o of olhos) { if (foco) { a.copy(foco).applyMatrix4(inv).sub(b.set(o.h.position.x, corpo.position.y + 2, 2.5)); o.o.rotation.y += (lim(atan2(a.x, a.z), -.9, .9) - o.o.rotation.y) * k; o.o.rotation.x += (lim(-atan2(a.y, hypot(a.x, a.z)), -.5, .6) - o.o.rotation.x) * k } o.h.rotation.z = -o.l * (.12 + .05 * sin(t * 2.1 + o.l)); o.h.scale.set(1.12, mistura(.62, .86, ergue), 1.12); o.palp.rotation.x = mistura(-.85, .25, max(sin(f * PI), (1 - ergue) * .55)) }
      // pinça grande
      if (pc && pc.fase !== 'descansa' && !livre) {
        a.set(pc.x, TORRE.y, pc.z).applyMatrix4(inv); const u = lim(pc.t), h = pc.fase === 'aviso' ? mistura(3, 6.1, suave(0, .7, u)) + .15 * sin(t * 22) * suave(.7, 1, u) : pc.fase === 'bate' ? 6.1 * (1 - u * u) : pc.fase === 'presa' ? 0 : 4.5 * u
        // Deita a pinça para bater com a ponta do dedo fixo, não com o
        // centro da palma. O dorso fica à altura da pisada no alvo do jogo.
        c.copy(a).sub(dir.ombro).setY(0).normalize()
        quer.copy(a).addScaledVector(c, -5.97)
        quer.x -= c.z * 1.03
        quer.z += c.x * 1.03
        quer.y = 2.577 + h + (pc.fase === 'presa' ? .025 * (1 + sin(t * 26)) * (1 - u) : 0)
        b.copy(c).setY(mistura(-.39, .02, lim(h / 6)))
        const taxa = pc.fase === 'bate' ? 34 : pc.fase === 'presa' ? 40 : 7
        braco(dir, quer, b, .05 + .18 * lim(h / 7), 1 - exp(-dt * taxa))
      } else if (livre) { quer.set(-6.5, 6.2 + .5 * sin(t * 3), 6); b.set(-.25, .9, .4); braco(dir, quer, b, .75 + .25 * sin(t * 6), k) } else { quer.set(-5.2, 1.9, 6.2); b.set(-.35, -.12, .9); braco(dir, quer, b, .10 + .03 * sin(t * 2), k) }
      const bater = pc && pc.fase !== 'descansa' && !livre
      giroPulso += ((bater ? PI * .5 : 0) - giroPulso) * (1 - exp(-dt * 8))
      dir.mao.rotateZ(giroPulso)
      if (livre) { quer.set(6.2, 5.6 + .5 * sin(t * 3 + 2), 5.6); b.set(.3, .9, .3); braco(esq, quer, b, .6 + .25 * sin(t * 6 + 1), k) } else { quer.set(5.6, 1.6 + ergue * 2.6 + .2 * sin(t * 1.7), 5.4); b.set(-.15, .15 + ergue * .5, .9); braco(esq, quer, b, .2 + .2 * ergue * max(0, sin(t * 3.4)), k) }
      const r = dir.mao.resina, inteiro = 1 - (jogo?.pisadas ?? 0) * .24; r.scale.setScalar(max(.001, inteiro * (1 - suave(0, .5, solta)))); r.position.z = 2.6 * (1 - r.scale.x); r.visible = solta < .5; r.material.emissiveIntensity = .18 + .08 * sin(t * 3)
    },
    evento(e) { if (e.tipo === 'pisada') { salto = -.5; f = 1.2 } },
  }
}

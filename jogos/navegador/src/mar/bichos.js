// Peixes que saltam e que se apanham, gaivotas, tesouros e a baleia do mar.
import * as T from 'three'
import { corpoPeixe } from '../fauna/peixes.js'
import { carregarCriatura } from '../montarias/criaturas.js'
import { PEIXES } from './plano.js'
import { COMPRIDA } from './baleia.js'
import { tinta, uni, juntar, mover } from './tinta.js'
const { sin, cos, PI, min, max, atan2, abs, hypot } = Math

/** Um peixe por espécie: o mesmo corpo de base, com proporções, cores, bico e asas próprios. 1 unidade = 1 m de comprimento. */
export function criarPeixe(q) {
  const g = corpoPeixe().toNonIndexed(), p = g.attributes.position, c = g.attributes.color, [a, b, l] = q.cores.map((k) => new T.Color(k)), k = new T.Color(); g.computeVertexNormals()
  for (let i = 0; i < p.count; i++) { const parte = c.getY(i), y = p.getY(i), z = p.getZ(i); k.copy(a).lerp(b, 1 - min(1, max(0, (y + .055) / .06))); const li = q.id === 'palhaco' ? (abs(z - .17) < .035 || abs(z + .06) < .04 ? 1 : 0) : q.id === 'baiacu' ? (sin(z * 60) * sin(y * 70) > .45 && y > -.02 ? 1 : 0) : q.id === 'marlim' ? (sin(z * 55) > .5 && y > 0 ? 1 : 0) : abs(y - .02) < .014 ? 1 : 0; if (li) k.copy(l); if (parte > .3) k.copy(l).lerp(a, .35); p.setXYZ(i, p.getX(i) * q.forma[0], y * q.forma[1], z * q.forma[2]); c.setXYZ(i, k.r, k.g, k.b) }
  g.computeVertexNormals(); g.deleteAttribute('uv'); const partes = [[g, 0xffffff]], f = q.forma
  for (const s of [-1, 1]) { const x = s * .058 * f[0], y = .022 * f[1], z = .232 * f[2]; partes.push([mover(new T.SphereGeometry(.022, 10, 8), x, y, z), '#ffffff'], [mover(new T.SphereGeometry(.0135, 8, 6), x + s * .0125, y, z + .004), '#1a1626']) }
  if (q.bico) partes.push([mover(new T.ConeGeometry(.013, .3 * q.bico * 1.2, 6), 0, 0, .32 * f[2] + .15 * q.bico, 0, PI / 2), q.cores[2]])
  if (q.asas) for (const s of [-1, 1]) partes.push([mover(new T.ConeGeometry(.09, .34, 3), s * .19, .03, .02, 0, 0, s * -PI / 2 + s * .2, [1, 1, .1]), q.cores[2]])
  if (q.id === 'baiacu') for (let i = 0; i < 26; i++) { const t = i * 2.4, v = (i / 26) * 1.6 - .6, r = Math.sqrt(max(0, 1 - v * v)); partes.push([mover(new T.ConeGeometry(.012, .05, 4), cos(t) * r * .19, v * .2, .06 + sin(t) * r * .17, 0, 0, -cos(t) * 1.2), q.cores[2]]) }
  const o = new T.Mesh(juntar(partes), tinta(0xffffff, { cores: true, pincel: .08, escala: 6 })); o.castShadow = true; return o
}
export const criarPeixes = () => new Map(PEIXES.map((q) => [q.id, criarPeixe(q)]))

export function criarTesouro(id) {
  const c = (...a) => new T.CylinderGeometry(...a), P = []
  if (id === 'garrafa') P.push([mover(c(.13, .13, .36, 12), 0, 0, 0), '#5fc2a4'], [mover(c(.05, .13, .14, 12), 0, .25, 0), '#5fc2a4'], [mover(c(.05, .05, .12, 10), 0, .37, 0), '#7fd6ba'], [mover(c(.045, .055, .1, 8), 0, .46, 0), '#a5683c'], [mover(c(.07, .07, .26, 10), 0, 0, .075), '#f6e4b4'])
  if (id === 'concha') for (let i = 0; i < 9; i++) { const a = (i - 4) * .27; P.push([mover(new T.ConeGeometry(.085, .5, 6), sin(a) * .22, cos(a) * .22, 0, 0, PI, a * -1, [1, 1, .55]), i % 2 ? '#ffb3a0' : '#ffe0cc']) }
  if (id === 'perola') P.push([mover(new T.SphereGeometry(.3, 14, 8), 0, -.12, 0, 0, 0, 0, [1, .4, .8]), '#6d6fa8'], [mover(new T.SphereGeometry(.17, 18, 14), 0, .07, 0), '#8fd6ff'], [mover(new T.SphereGeometry(.3, 14, 8), 0, .3, -.22, 0, -1, 0, [1, .3, .8]), '#8a8cc8'])
  if (id === 'bau') P.push([mover(new T.BoxGeometry(.6, .3, .4), 0, 0, 0), '#8a5230'], [mover(c(.2, .2, .6, 12, 1, false, 0, PI), 0, .15, 0, 0, 0, PI / 2), '#a0633a'], ...[-.24, 0, .24].map((x) => [mover(new T.BoxGeometry(.05, .34, .43), x, .02, 0), '#e2b044']), [mover(new T.BoxGeometry(.12, .14, .05), 0, .1, .22), '#f4cf62'])
  const o = new T.Mesh(juntar(P), tinta(0xffffff, { cores: true, pincel: .1, escala: 3 })); return o
}

/** Peixes que saltam da água onde há cardume. */
export function criarSaltos(cena, modelos) {
  const l = []; return {
    soltar(id, x, z, chapinhar) { if (l.length > 9) return; const m = modelos.get(id).clone(), q = PEIXES.find((p) => p.id === id), s = max(.34, min(1.7, q.tam[1] / 100 * 1.15)), a = Math.random() * 6.28; m.scale.setScalar(s); cena.add(m); l.push({ m, x, z, a, t: 0, v: 2.6 + s * 1.5, s }); chapinhar(x, z, s) },
    atualizar(dt, altura, chapinhar) { for (let i = l.length - 1; i >= 0; i--) { const o = l[i]; o.t += dt; const T_ = 2 * o.v / 9, y = o.v * o.t - 4.5 * o.t * o.t; o.x += sin(o.a) * 1.7 * dt; o.z += cos(o.a) * 1.7 * dt; o.m.position.set(o.x, altura(o.x, o.z) + y - .1, o.z); o.m.rotation.set(-atan2(o.v - 9 * o.t, 1.9), o.a, 0, 'YXZ'); o.m.rotateY(sin(o.t * 26) * .25); if (o.t > T_ + .06) { chapinhar(o.x, o.z, o.s); cena.remove(o.m); l.splice(i, 1) } } },
  }
}

/** Gaivotas em roda por cima dos cardumes de vara. */
export function criarGaivotas(cena, N = 28) {
  const g = juntar([[mover(new T.SphereGeometry(.16, 8, 6), 0, 0, 0, 0, 0, 0, [.8, .75, 2.1]), '#ffffff'], [mover(new T.SphereGeometry(.1, 8, 6), 0, .06, .36), '#ffffff'], [mover(new T.ConeGeometry(.035, .16, 5), 0, .05, .5, 0, PI / 2), '#f0a030'], [mover(new T.ConeGeometry(.13, .3, 3), 0, 0, -.42, 0, -PI / 2, 0, [1, 1, .2]), '#dfe8f2']]); const asa = []; for (const s of [-1, 1]) { const v = [[.1, 0, .16], [.1, 0, -.14], [.62, 0, -.1], [.62, 0, .2], [1.18, 0, -.2]].map(([x, y, z]) => [x * s, y, z]), t = s > 0 ? [0, 2, 1, 0, 3, 2, 3, 4, 2] : [0, 1, 2, 0, 2, 3, 3, 2, 4]; asa.push(...t.flatMap((i) => v[i])) } const ga = new T.BufferGeometry(); ga.setAttribute('position', new T.Float32BufferAttribute(asa, 3)); ga.computeVertexNormals(); const tudo = juntar([[g, 0xffffff], [ga, '#e8eef6']])
  const m = tinta(0xffffff, { cores: true, lado: T.DoubleSide, pincel: 0, emissivo: 0x30343c }), antes = m.onBeforeCompile; m.onBeforeCompile = (s) => { antes(s); s.uniforms.t = uni.t; s.vertexShader = 'uniform float t;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { float w=max(0.,abs(position.x)-.1), f=t*(5.+float(gl_InstanceID%5)*.4)+float(gl_InstanceID)*1.7, plana=smoothstep(-.2,.5,sin(t*.5+float(gl_InstanceID))); transformed.y+=w*sin(f-w*.9)*.55*plana+w*.16; }') }; m.customProgramCacheKey = () => 'gaivota'
  const im = new T.InstancedMesh(tudo, m, N); im.frustumCulled = false; cena.add(im); const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), um = new T.Vector3(1.5, 1.5, 1.5)
  return { atualizar(t, j) { const b = j.mov.pos, l = j.cardumes.filter((s) => s.gaivotas).sort((a, c) => hypot(a.x - b.x, a.z - b.z) - hypot(c.x - b.x, c.z - b.z)).slice(0, 4); let n = 0; for (const s of l) for (let i = 0; i < 7; i++) { const w = (i % 2 ? .52 : .4) + i * .02, a = t * w + i * .9 + s.casa.x, r = 5 + (i * 37 % 5), y = 7.5 + (i * 53 % 6) + sin(t * .7 + i) * 1.1; v.set(s.x + sin(a) * r, y, s.z + cos(a) * r); e.set(.05 * cos(t + i), a + PI / 2, -.38, 'YXZ'); im.setMatrixAt(n++, M.compose(v, q.setFromEuler(e), um)) } im.count = n; im.instanceMatrix.needsUpdate = true } }
}

/** A jubarte das montarias, crescida e pintada como o mar. O corpo dobra-se pelo caminho que faz. */
export async function criarBaleia(cena) {
  const c = await carregarCriatura('jubarte'), g = c.grupo; cena.add(g); const esc = COMPRIDA / c.caixa.z; g.scale.setScalar(esc); g.visible = false
  for (const o of c.malhas) {
    const v = o.material, m = new T.MeshToonMaterial({ map: v.map, color: 0xffffff, gradientMap: tinta().gradientMap }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { ruido: uni.ruido, t: uni.t, tarde: uni.tarde }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vM;').replace('#include <project_vertex>', '#include <project_vertex>\n vM=(modelMatrix*vec4(transformed,1.)).xyz;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vM; uniform sampler2D ruido; uniform float t,tarde;').replace('#include <color_fragment>', `#include <color_fragment>
        { float lz=dot(diffuseColor.rgb,vec3(.3,.6,.1)); vec3 costas=mix(vec3(.012,.1,.27),vec3(.03,.045,.19),tarde), claro=mix(vec3(.09,.45,.68),vec3(.16,.2,.46),tarde), barriga=vec3(.62,.84,.93); vec4 r=texture2D(ruido,vM.xz*.05), k=texture2D(ruido,vM.xz*.17+vec2(t*.03,0.)); vec3 c=mix(costas,claro,smoothstep(.03,.22,lz)); c=mix(c,barriga,smoothstep(.3,.55,lz)); c=mix(c,claro*1.25,smoothstep(.56,.62,r.b)*.4);
          // fios de água a escorrer e manchas claras
          c=mix(c,vec3(.5,.9,1.),smoothstep(.36,.2,abs(k.r-.5)*6.)*.55*smoothstep(-.4,.6,vM.y)); c=mix(c,vec3(.03,.32,.62),smoothstep(.1,-1.6,vM.y)*.85); diffuseColor.rgb=c; }`) }; o.material = m; o.castShadow = o.receiveShadow = false
  }
  const X = new T.Vector3(1, 0, 0), ponta = new T.Vector3()
  return {
    grupo: g, criatura: c, ponta,
    /** nivel: altura da água à volta dela. */
    atualizar(dt, b, nivel = 0) {
      g.visible = b.ativa && b.pos.y > -8.5; if (!g.visible) return; g.rotation.y = b.angulo; const i = b.inclina, meio = c.bancoFixo.y * esc * .62; g.position.set(b.pos.x, b.pos.y + nivel - meio, b.pos.z); c.atualizar(dt, { estado: 'nada', velocidade: b.vel * .55, corre: 9, anda: 4, inclina: i })
      // a cabeça já desce quando a cauda ainda sobe
      const incl = (o) => Math.atan((b.altura(o + 1.5) - b.altura(o - 1.5)) / 3), s = COMPRIDA * .42 / max(1, c.rabo.length); let antes = i; const abana = max(0, min(1, (b.t - 7.9) / 1.1)) * max(0, min(1, (11 - b.t) / 1)) * 1.5 / max(1, c.rabo.length); c.rabo.forEach((o, k) => { const q = incl(-s * (k + 1)), d = max(-.4, min(.4, (q - antes) * 1.15)) - abana; antes = q; c.rodar(o, X, -d) }); const f = c.pescoco.length; let a2 = i; c.pescoco.forEach((o, k) => { const q = incl((k + 1) * 6 / max(1, f)), d = max(-.3, min(.3, q - a2)); a2 = q; c.rodar(o, X, -d) })
      const r = c.rabo.at(-1); if (r) r.getWorldPosition(ponta)
    },
  }
}

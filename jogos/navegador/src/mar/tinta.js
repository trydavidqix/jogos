// Aspeto pintado: luz em degraus macios, pinceladas e uma textura de ruído que serve a tudo.
import * as T from 'three'
const { floor, sin, cos, PI, max, min, sqrt } = Math
export const uni = { t: { value: 0 }, tarde: { value: 0 }, sol: { value: new T.Vector3(.45, .62, .64).normalize() }, ruido: { value: null } }
const sorteio = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647
export { sorteio }

/** R: nuvens; G: bolhas (células); B: pinceladas compridas; A: ruído fino. Repete sem emendas. */
export function criarRuido(N = 512) {
  const d = new Uint8Array(N * N * 4), r = sorteio(77)
  const camada = (f, fy = f) => { const g = Array.from({ length: f * fy }, r); return (x, y) => { const u = x / N * f, v = y / N * fy, i = floor(u), j = floor(v), a = u - i, b = v - j, s = (k) => k * k * (3 - 2 * k), q = (i, j) => g[(j % fy) * f + i % f]; const A = s(a), B = s(b); return (q(i, j) * (1 - A) + q(i + 1, j) * A) * (1 - B) + (q(i, j + 1) * (1 - A) + q(i + 1, j + 1) * A) * B } }
  const n = [4, 8, 16, 32].map((f) => camada(f)), p = [camada(3, 24), camada(6, 48), camada(16, 96)], fino = camada(64), C = 10, pt = Array.from({ length: C * C }, () => [r(), r()])
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = (y * N + x) * 4, u = x / N * C, v = y / N * C, i = floor(u), j = floor(v); let m = 9, m2 = 9
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = pt[((j + b + C) % C) * C + (i + a + C) % C], e = (i + a + q[0] - u) ** 2 + (j + b + q[1] - v) ** 2; if (e < m) { m2 = m; m = e } else if (e < m2) m2 = e }
    d[k] = 255 * min(1, max(0, (n[0](x, y) * .5 + n[1](x, y) * .27 + n[2](x, y) * .15 + n[3](x, y) * .08 - .5) * 1.7 + .5)); d[k + 1] = 255 * min(1, sqrt(m)); d[k + 2] = 255 * min(1, max(0, (p[0](x, y) * .5 + p[1](x, y) * .32 + p[2](x, y) * .18 - .5) * 1.6 + .5)); d[k + 3] = 255 * fino(x, y)
  }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; uni.ruido.value = t; return t
}
const rampa = (() => { const t = new T.DataTexture(new Uint8Array(64).map((_, i) => { const x = i / 63, s = (a, b) => { const k = min(1, max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }; return 255 * (.2 + .33 * s(.42, .52) + .3 * s(.64, .72) + .17 * s(.86, .92)) }), 64, 1, T.RedFormat); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t })()

/** Material pintado. pincel: força das pinceladas; escala: tamanho delas; brilha: não recebe sombra própria. */
export function tinta(cor = 0xffffff, { pincel = .22, escala = .35, cores = false, lado = T.FrontSide, mapa = null, emissivo = 0, risco = false } = {}) {
  const m = new T.MeshToonMaterial({ color: cor, gradientMap: rampa, vertexColors: cores, side: lado, map: mapa, emissive: emissivo })
  m.onBeforeCompile = (s) => {
    s.uniforms.ruido = uni.ruido
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vP; varying vec3 vNm;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vP=position; vNm=abs(normal);')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vP; varying vec3 vNm; uniform sampler2D ruido;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q=vP*${escala.toFixed(3)}; vec2 u=vNm.y>.62?q.xz:(vNm.x>vNm.z?q.${risco ? 'zy' : 'yz'}:q.${risco ? 'xy' : 'yx'}); vec4 r=texture2D(ruido,u); float p=r.b*.62+r.r*.38;
        diffuseColor.rgb*=1.+${pincel.toFixed(3)}*(smoothstep(.36,.42,p)*.6+smoothstep(.56,.63,p)*.8-.75); }`)
  }
  m.customProgramCacheKey = () => ['tinta', pincel, escala, risco].join()
  return m
}
/** Junta geometrias pintando cada uma da sua cor. partes: [geometria, cor][] */
export function juntar(partes) {
  const pos = [], nor = [], cor = [], c = new T.Color()
  for (const [g0, k] of partes) {
    const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position; if (!g.attributes.normal) g.computeVertexNormals(); const n = g.attributes.normal, v = g.attributes.color; c.set(k ?? 0xffffff)
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); cor.push(c.r * (v ? v.getX(i) : 1), c.g * (v ? v.getY(i) : 1), c.b * (v ? v.getZ(i) : 1)) }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); return g
}
/** Faces planas, como recortadas à faca. */
export const facetar = (g) => { const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f }
export const mover = (g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) => { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s)); return g.clone().applyMatrix4(m) }

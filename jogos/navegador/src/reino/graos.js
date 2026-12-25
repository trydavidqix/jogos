// Faíscas, fumo e neve do Reino: uma só nuvem de pontos.
import * as T from 'three'
const { sin, cos, PI, min, random } = Math, NP = 320
export function criarGraos(cena) {
  const graos = [], g = new T.BufferGeometry(), l = new T.BufferAttribute(new Float32Array(NP * 3), 3), c = new T.BufferAttribute(new Float32Array(NP * 4), 4), t = new T.BufferAttribute(new Float32Array(NP), 1), tinta = new T.Color(); g.setAttribute('position', l); g.setAttribute('tom', c); g.setAttribute('tam', t); g.setDrawRange(0, 0)
  const o = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { alt: { value: 900 } }, vertexShader: 'attribute vec4 tom; attribute float tam; varying vec4 c; uniform float alt; void main(){ c=tom; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(tam*alt*projectionMatrix[1][1]*.5/max(.4,-v.z),1.5,160.); }', fragmentShader: 'varying vec4 c; void main(){ float r=length(gl_PointCoord*2.-1.); if(r>1.)discard; float s=1.-r*r; gl_FragColor=vec4(c.rgb,c.a*s*s); }' })); o.frustumCulled = false; o.renderOrder = 6; cena.add(o)
  return {
    altura(h) { o.material.uniforms.alt.value = h },
    solta(p, n, tom, f = 2.2, tam = .16) { for (let i = 0; i < n && graos.length < NP; i++) { const a = random() * 2 * PI, v = f * (.3 + random() * .7); tinta.setHSL(tom ?? random(), .85, .6); graos.push({ x: p.x + sin(a) * .5, y: p.y, z: p.z + cos(a) * .5, vx: cos(a) * v * .7, vy: v, vz: sin(a) * v * .7, r: tinta.r * 1.5, g: tinta.g * 1.5, b: tinta.b * 1.5, a: 1, vida: .7 + random() * .6, tam, g0: 4 }) } },
    um(q) { if (graos.length < NP - 80) graos.push({ vx: 0, vy: 0, vz: 0, g0: 0, a: 1, ...q }) },
    atualizar(dt) {
      for (let i = graos.length - 1; i >= 0; i--) { const q = graos[i]; if ((q.vida -= dt) <= 0) graos.splice(i, 1); else { q.vy -= q.g0 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.cresce) q.tam += q.cresce * dt } }
      graos.forEach((q, i) => { l.setXYZ(i, q.x, q.y, q.z); c.setXYZW(i, q.r, q.g, q.b, q.a * min(1, q.vida * 1.4)); t.setX(i, q.tam) }); g.setDrawRange(0, graos.length); l.needsUpdate = c.needsUpdate = t.needsUpdate = true
    },
  }
}

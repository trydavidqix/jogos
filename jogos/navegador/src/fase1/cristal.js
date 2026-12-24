// Jardim das Marés: o cristal, o pedestal de pedra e a boia com marcas de dentes.
import * as T from 'three'
import { CRISTAL, altura } from './plano.js'

export function criarCristal(cena, pedras) {
  const g = new T.Group(), y = altura(CRISTAL.x, CRISTAL.z); g.position.set(CRISTAL.x, y, CRISTAL.z); cena.add(g)
  const mat = new T.MeshPhysicalMaterial({ color: 0x9fe8ef, emissive: 0x2fb9c8, emissiveIntensity: .8, roughness: .12, metalness: 0, flatShading: true, clearcoat: 1, transparent: true, opacity: .95 })
  // brilha por dentro: claro nas arestas e na ponta, fundo no meio
  mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vH;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vH = position.y;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vH;\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float q = 1. - abs(dot(normal, normalize(vViewPosition))); float veio = .5 + .5 * sin(vH * 9. + sin(vH * 23. + vViewPosition.x * 5.) * 1.4); totalEmissiveRadiance *= .25 + 1.1 * q * q + .55 * smoothstep(.5, 1.7, vH) + .18 * veio; diffuseColor.rgb *= mix(vec3(.25, .55, .75), vec3(1.), smoothstep(0., 1.4, vH)); }') }
  const lasca = (h, r, x, z, rx, rz) => { const p = new T.CylinderGeometry(r * .82, r, h * .72, 6), a = new T.ConeGeometry(r * .82, h * .28, 6); for (const [q, dy] of [[p, h * .36], [a, h * .86]]) { const m = new T.Mesh(q, mat); q.translate(0, dy, 0); m.position.set(x, .25, z); m.rotation.set(rx, 0, rz); m.castShadow = true; g.add(m) } }
  lasca(1.75, .23, 0, 0, .03, .04); lasca(1.05, .15, .30, .06, .1, -.34); lasca(.9, .13, -.27, .10, .14, .38); lasca(.7, .11, .04, .30, .42, -.05); lasca(.62, .10, -.10, -.28, -.45, .1); lasca(.45, .08, .42, -.18, -.2, -.6)
  // pedestal: as mesmas pedras com musgo do resto da mata
  for (const [n, x, z, e, gira, fundo] of [['laje8', 0, 0, 1.45, .4, .42], ['laje10', -.62, .42, .52, 2.1, .30], ['rocha4', .72, -.40, .42, 1, .30], ['laje7', .52, .62, .40, 4, .28], ['rocha6', -.60, -.55, .45, 5, .3]]) for (const { g: q, m } of pedras[n] ?? []) { const p = new T.Mesh(q, m); p.position.set(x, -fundo, z); p.scale.setScalar(e); p.rotation.y = gira; p.castShadow = p.receiveShadow = true; g.add(p) }
  const luz = new T.PointLight(0x62e0ea, 5, 8, 1.8); luz.position.y = 1.3; g.add(luz)
  // boia de cortiça pintada, com as dentadas
  const boia = new T.Group(), cor = [new T.MeshStandardMaterial({ color: 0xc8452a, roughness: .6 }), new T.MeshStandardMaterial({ color: 0xf0e4c8, roughness: .7 })]
  for (let i = 0; i < 8; i++) { const t = new T.Mesh(new T.TorusGeometry(.27, .095, 14, 10, Math.PI / 4 + .01), cor[i % 2]); t.rotation.z = i * Math.PI / 4; t.castShadow = true; boia.add(t) }
  const furo = new T.MeshStandardMaterial({ color: 0x2a120a, roughness: 1 }); for (let i = 0; i < 6; i++) { const f = new T.Mesh(new T.SphereGeometry(.017, 10, 8), furo), an = 1.05 + i * .17; f.scale.set(1, 1.5, .55); f.position.set(Math.cos(an) * (.27 + (i % 2 ? .03 : -.01)), Math.sin(an) * (.27 + (i % 2 ? .03 : -.01)), .088); boia.add(f) }
  boia.position.set(.95, .30, .62); boia.rotation.set(-1.15, .2, .1); g.add(boia)
  let vivo = 0, alvo = 0
  return { grupo: g, acordar() { alvo = 1 }, dormir() { alvo = 0 },
    atualizar(t, dt) { vivo += (alvo - vivo) * (1 - Math.exp(-dt * 1.8)); mat.emissiveIntensity = .55 + .2 * Math.sin(t * 1.4) + vivo * 1.5; luz.intensity = 4 + vivo * 11; const e = 1 - vivo; boia.position.y = .30 + vivo * (.85 + .05 * Math.sin(t * 1.7)); boia.position.z = .62 + vivo * .25; boia.rotation.set(-1.15 * e, .2 + vivo * Math.sin(t * .6) * .5, .1) } }
}

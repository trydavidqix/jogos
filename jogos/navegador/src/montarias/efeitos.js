// Faíscas, anéis de som, flechas e fogo dos dons. Um só desenho para as faíscas e um para os anéis.
import * as T from 'three'
import { uni } from '../fase1/materiais.js'
const { sin, cos, PI, min, max, random } = Math, N = 900, NA = 16
export function criarEfeitos(cena) {
  const g = new T.BufferGeometry(), lp = new T.BufferAttribute(new Float32Array(N * 3), 3), cp = new T.BufferAttribute(new Float32Array(N * 4), 4), tp = new T.BufferAttribute(new Float32Array(N), 1); g.setAttribute('position', lp); g.setAttribute('tom', cp); g.setAttribute('tam', tp)
  const nuvem = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute vec4 tom; attribute float tam; varying vec4 c; void main(){ c=tom; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(tam*400.*projectionMatrix[1][1]/max(.4,-v.z),1.,180.); }', fragmentShader: 'varying vec4 c; void main(){ float r=length(gl_PointCoord*2.-1.); gl_FragColor=vec4(c.rgb,c.a*pow(max(0.,1.-r),1.6)); }' })); nuvem.frustumCulled = false; cena.add(nuvem)
  const mAnel = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec2 q; varying vec3 c; void main(){ q=uv*2.-1.; c=instanceColor; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 q; varying vec3 c; void main(){ float r=length(q); gl_FragColor=vec4(c*exp(-pow((r-.9)*16.,2.)),1.); }' })
  const im = new T.InstancedMesh(new T.PlaneGeometry(2, 2), mAnel, NA); im.setColorAt(0, new T.Color()); im.frustumCulled = false; im.count = 0; cena.add(im)
  const graos = [], aneis = [], flechas = [], c = new T.Color(), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Vector3(), Z = new T.Vector3(0, 0, 1), a = new T.Vector3()
  const haste = new T.Group(); { const m = new T.MeshStandardMaterial({ color: 0xe8d8a8, emissive: 0xffc860, emissiveIntensity: .7 }); haste.add(new T.Mesh(new T.CylinderGeometry(.02, .02, 1.1, 6).rotateX(PI / 2), m)); const p = new T.Mesh(new T.ConeGeometry(.06, .2, 8).rotateX(PI / 2), m); p.position.z = .62; haste.add(p); haste.visible = false; cena.add(haste) }
  const grao = (p, v, cor, vida, tam, peso = 3, brilho = 1.5) => { if (graos.length >= N) return; c.set(cor); graos.push({ x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, r: c.r * brilho, g: c.g * brilho, b: c.b * brilho, vida, dura: vida, tam, peso }) }
  const estouro = (p, n, cor = '#ffc85a', forca = 2.4, tam = .16) => { for (let i = 0; i < n; i++) { const h = random() * 2 * PI, k = forca * (.3 + random() * .7); grao(p, a.set(cos(h) * k * .7, k * (.3 + random()), sin(h) * k * .7), cor, .6 + random() * .7, tam) } }
  return {
    grao, estouro,
    anel(p, dir, cor, raio = 6, vida = 1) { if (aneis.length < NA) aneis.push({ p: p.clone(), q: new T.Quaternion().setFromUnitVectors(Z, dir.clone().normalize()), d: dir.clone().normalize(), cor: new T.Color(cor), raio, vida, dura: vida }) },
    flecha(de, ate, chegou) { flechas.length = 0; flechas.push({ de: de.clone(), ate: ate.clone(), t: 0, dura: max(.35, de.distanceTo(ate) / 34), chegou }) },
    fogo(p, dir) { for (let i = 0; i < 7; i++) grao(p, a.set(dir.x * 13 + (random() - .5) * 3, dir.y * 13 + (random() - .5) * 2.4, dir.z * 13 + (random() - .5) * 3), ['#ff5a14', '#ff9a30', '#ffd070'][i % 3], .45 + random() * .35, .35 + random() * .4, -2.5, 1.1) },
    atualizar(dt) {
      for (let i = graos.length - 1; i >= 0; i--) { const k = graos[i]; if ((k.vida -= dt) <= 0) { graos[i] = graos.at(-1); graos.pop() } else { k.vy -= k.peso * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt } }
      graos.forEach((k, i) => { const u = k.vida / k.dura; lp.setXYZ(i, k.x, k.y, k.z); cp.setXYZW(i, k.r, k.g, k.b, min(1, u * 2.2)); tp.setX(i, k.tam * (k.peso < 0 ? 1.7 - u : 1)) }); g.setDrawRange(0, graos.length); lp.needsUpdate = cp.needsUpdate = tp.needsUpdate = true
      for (let i = aneis.length - 1; i >= 0; i--) if ((aneis[i].vida -= dt) <= 0) aneis.splice(i, 1)
      aneis.forEach((k, i) => { const u = 1 - k.vida / k.dura; e.setScalar(.4 + k.raio * u); im.setMatrixAt(i, M.compose(a.copy(k.p).addScaledVector(k.d, k.raio * u * .9), k.q, e)); im.setColorAt(i, c.copy(k.cor).multiplyScalar((1 - u) * .9)) }); im.count = aneis.length; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true
      const f = flechas[0]; haste.visible = !!f; if (f) { f.t += dt / f.dura; const p = (t) => a.copy(f.de).lerp(f.ate, t).add(e.set(0, sin(PI * t) * 2.2, 0)); const antes = p(max(0, f.t - .03)).clone(); haste.position.copy(p(min(1, f.t))); haste.quaternion.setFromUnitVectors(Z, haste.position.clone().sub(antes).normalize()); grao(haste.position, { x: 0, y: 0, z: 0 }, '#ffd070', .4, .12, 0); if (f.t >= 1) { flechas.length = 0; f.chegou?.() } }
    },
  }
}

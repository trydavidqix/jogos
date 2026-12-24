// Gotas pintadas, linha de pesca, boia e rede.
import * as T from 'three'
import { uni, tinta, juntar, mover } from './tinta.js'
const { sin, cos, PI, min, max, random, sqrt } = Math, N = 1500
export function criarGotas(cena) {
  const g = new T.BufferGeometry(), p = new T.BufferAttribute(new Float32Array(N * 3), 3), d = new T.BufferAttribute(new Float32Array(N * 3), 3); g.setAttribute('position', p); g.setAttribute('d', d)
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tarde: uni.tarde }, vertexShader: 'attribute vec3 d; varying vec3 k; void main(){ k=d; vec4 v=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=clamp(d.x*620.*projectionMatrix[1][1]*.5/max(.5,-v.z),1.,150.); }', fragmentShader: `varying vec3 k; uniform float tarde; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q); vec3 c; float a; if(k.z>1.5){ c=vec3(1.,.78,.26); a=pow(max(0.,1.-r),1.5)*k.y; } else if(k.z>.5){ a=(1.-smoothstep(.2,1.,r))*k.y*.42; c=mix(vec3(.92,.98,1.),vec3(1.,.76,.8),tarde); } else { a=(1.-smoothstep(.72,.9,r))*min(1.,k.y*1.6); c=mix(mix(vec3(.2,.72,.9),vec3(1.),smoothstep(1.,.35,length(q+vec2(.2,.25)))),vec3(1.,.82,.9),tarde*.35); } if(a<.01) discard; gl_FragColor=vec4(c,a);
    #include <colorspace_fragment>
  }` })); m.frustumCulled = false; m.renderOrder = 5; cena.add(m); const l = []
  const gota = (x, y, z, vx, vy, vz, tam = .1, vida = 1, tipo = 0) => { if (l.length < N) l.push({ x, y, z, vx, vy, vz, tam, vida, dura: vida, tipo }) }
  return {
    gota, get quantas() { return l.length },
    chapa(x, y, z, forca = 1, n = 22) { for (let i = 0; i < n; i++) { const a = random() * 6.28, r = random(), v = forca * (.6 + random()); gota(x + sin(a) * r * .3 * forca, y, z + cos(a) * r * .3 * forca, sin(a) * v * 1.3, v * (1.8 + 2.4 * (1 - r)), cos(a) * v * 1.3, (.05 + random() * .1) * sqrt(forca), .5 + random() * .5 + forca * .1) } },
    nevoa(x, y, z, n = 1, tam = 1, sobe = 1) { for (let i = 0; i < n; i++) gota(x + (random() - .5) * tam, y, z + (random() - .5) * tam, (random() - .5) * .8, sobe * (.5 + random()), (random() - .5) * .8, tam * (.5 + random() * .6), 1.2 + random(), 1) },
    ouro(x, y, z, n = 24) { for (let i = 0; i < n; i++) { const a = random() * 6.28, v = 1 + random() * 2; gota(x, y, z, sin(a) * v, 1 + random() * 2.6, cos(a) * v, .1 + random() * .12, .9 + random() * .7, 2) } },
    atualizar(dt) { for (let i = l.length - 1; i >= 0; i--) { const o = l[i]; if ((o.vida -= dt) <= 0) { l[i] = l.at(-1); l.pop(); continue } const k = o.tipo; o.vy -= (k === 1 ? .25 : k === 2 ? 2.4 : 9.2) * dt; if (k === 1) { o.vx *= 1 - dt; o.vz *= 1 - dt; o.vy *= 1 - dt * .8 } o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt } l.forEach((o, i) => { p.setXYZ(i, o.x, o.y, o.z); const v = o.vida / o.dura; d.setXYZ(i, o.tam * (o.tipo === 1 ? 1.9 - v : .6 + .4 * v), min(1, v * 2), o.tipo) }); g.setDrawRange(0, l.length); p.needsUpdate = d.needsUpdate = true },
  }
}
export function criarLinha(cena) {
  const S = 28, L = 5, pos = new Float32Array((S + 1) * L * 3), idx = []; for (let i = 0; i < S; i++) for (let k = 0; k < L; k++) { const a = i * L + k, b = i * L + (k + 1) % L; idx.push(a, b, b + L, a, b + L, a + L) }
  const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(pos, 3)).setIndex(idx), fio = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xfff6e2, side: T.DoubleSide })); fio.frustumCulled = false; cena.add(fio); const m = tinta(0xffffff, { cores: true, pincel: 0 })
  const boia = new T.Mesh(juntar([[mover(new T.SphereGeometry(.13, 14, 8, 0, 6.3, 0, PI / 2), 0, 0, 0), '#e0402e'], [mover(new T.SphereGeometry(.13, 14, 8, 0, 6.3, PI / 2, PI / 2), 0, 0, 0), '#fff4dc'], [mover(new T.CylinderGeometry(.018, .018, .2, 6), 0, .2, 0), '#5b3a24']]), m); cena.add(boia)
  // a rede: um disco de malha que abre no ar
  const RN = 7, RA = 20, pr = [], ir = []; for (let i = 0; i <= RN; i++) for (let a = 0; a < RA; a++) pr.push(sin(a / RA * 2 * PI) * i / RN, 0, cos(a / RA * 2 * PI) * i / RN); for (let i = 0; i <= RN; i++) for (let a = 0; a < RA; a++) { const k = i * RA + a, b = i * RA + (a + 1) % RA; if (i) ir.push(k, b); if (i < RN) ir.push(k, k + RA, k, b + RA) } const gr = new T.BufferGeometry(); gr.setAttribute('position', new T.Float32BufferAttribute(pr, 3)); gr.setIndex(ir); const rede = new T.LineSegments(gr, new T.LineBasicMaterial({ color: 0xfff0cc })); rede.frustumCulled = false; cena.add(rede); const pesos = new T.InstancedMesh(new T.SphereGeometry(.07, 8, 6), tinta('#d9803a'), RA); pesos.frustumCulled = false; cena.add(pesos)
  const mira = new T.Mesh(new T.RingGeometry(.84, 1, 48).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .85, depthTest: false, side: T.DoubleSide })); mira.renderOrder = 6; cena.add(mira)
  const d = new T.Vector3(), l = new T.Vector3(), e = new T.Vector3(), M = new T.Matrix4(), pts = Array.from({ length: S + 1 }, () => new T.Vector3())
  return {
    boia, rede, mira,
    /** Tubo fino de `a` a `b`; folga em fração do comprimento. A grossura cresce com a distância para nunca desaparecer. */
    fio(a, b, folga, olho, minimo) { fio.visible = !!a; if (!a) return; const T_ = a.distanceTo(b); for (let i = 0; i <= S; i++) { const s = i / S; pts[i].lerpVectors(a, b, s); pts[i].y -= 4 * s * (1 - s) * folga * T_; if (minimo && s > .1) pts[i].y = max(pts[i].y, minimo(pts[i].x, pts[i].z) + .02) } for (let i = 0; i <= S; i++) { d.subVectors(pts[min(S, i + 1)], pts[max(0, i - 1)]).normalize(); l.set(d.z, 0, -d.x); if (l.lengthSq() < 1e-4) l.set(1, 0, 0); l.normalize(); e.crossVectors(d, l); const r = .0011 * pts[i].distanceTo(olho); for (let k = 0; k < L; k++) { const an = k / L * 6.2832, j = (i * L + k) * 3, c = cos(an) * r, z = sin(an) * r; pos[j] = pts[i].x + l.x * c + e.x * z; pos[j + 1] = pts[i].y + l.y * c + e.y * z; pos[j + 2] = pts[i].z + l.z * c + e.z * z } } g.attributes.position.needsUpdate = true },
    /** abre: 0 a 1; alto: altura do centro acima da borda. */
    lancarRede(vis, x, y, z, raio, alto, altura) { rede.visible = pesos.visible = vis; if (!vis) return; const q = gr.attributes.position; for (let i = 0; i <= RN; i++) for (let a = 0; a < RA; a++) { const an = a / RA * 2 * PI, u = i / RN, px = x + sin(an) * raio * u, pz = z + cos(an) * raio * u, py = altura ? max(y + alto * (1 - u * u), altura(px, pz) + .05) : y + alto * (1 - u * u); q.setXYZ(i * RA + a, px, py, pz); if (i === RN) pesos.setMatrixAt(a, M.makeTranslation(px, py, pz)) } q.needsUpdate = true; pesos.instanceMatrix.needsUpdate = true },
  }
}

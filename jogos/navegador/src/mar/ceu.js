// Céu pintado: degradê, nuvens de algodão desenhadas à mão por código e serras ao longe. Vai do dia ao pôr do sol.
import * as T from 'three'
import { uni, sorteio } from './tinta.js'
import { HORIZONTE } from './agua.js'
const { sin, cos, PI, min, max } = Math, c = (h) => ({ value: new T.Color(h) })

/** Um cúmulo: bolas de trás para a frente, cada uma com o cimo claro. A cor vem depois, no shader. */
function desenhar(semente, W = 640, H = 400) {
  const r = sorteio(semente), k = document.createElement('canvas'); k.width = W; k.height = H; const g = k.getContext('2d'), base = H * .8, bolas = [], torres = 3 + Math.floor(r() * 3)
  for (let i = 0; i < torres; i++) { const cx = W * (.24 + .52 * (i + .5) / torres + (r() - .5) * .08), alto = H * (.34 + r() * .34) * (1 - Math.abs(cx / W - .5) * .85); for (let n = 0; n < 17; n++) { const y = r(), l = W * .125 * (1 - y * .55); bolas.push([cx + (r() - .5) * 2 * l, base - y * alto, 20 + (1 - y * .45) * 34 * (.7 + r() * .6)]) } }
  for (let i = 0; i < 26; i++) { const u = r() * 2 - 1; bolas.push([W * .5 + u * W * .36, base - r() * H * .1 * (1 - u * u), 14 + r() * 26 * (1.1 - Math.abs(u) * .7)]) }
  bolas.sort((a, b) => a[1] - b[1] + (a[2] - b[2]) * .15)
  for (const [x, y, q] of bolas) {
    const v = max(0, min(1, (y - H * .16) / (base - H * .16))), alt = (l) => { const t = Math.round(255 * max(0, min(1, l - v * .3))); return `rgb(${t},${t},${t})` }
    // luz de cima e da direita; as bordas fundem-se umas nas outras
    const d = g.createLinearGradient(x + q * .45, y - q * .9, x - q * .4, y + q * .95); d.addColorStop(0, alt(1.08)); d.addColorStop(.34, alt(.98)); d.addColorStop(.5, alt(.82)); d.addColorStop(.72, alt(.7)); d.addColorStop(1, alt(.66)); g.fillStyle = d; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill()
    if (r() < .5) { g.fillStyle = alt(1.1); g.globalAlpha = .55; g.beginPath(); g.ellipse(x + q * .22, y - q * .5, q * .5, q * .3, .5, 0, 7); g.fill(); g.globalAlpha = 1 }
  }
  // base lisa, esfiapada pelo vento
  g.globalCompositeOperation = 'destination-out'; const a = g.createLinearGradient(0, base - 6, 0, base + 40); a.addColorStop(0, '#0000'); a.addColorStop(.7, '#000'); g.fillStyle = a; g.fillRect(0, base - 6, W, H); g.globalCompositeOperation = 'source-over'
  for (let i = 0; i < 9; i++) { const y = base + r() * 24 - 2, l = W * (.12 + r() * .24), x = W * (.2 + r() * .6); g.fillStyle = `rgba(190,190,190,${.5 + r() * .4})`; g.beginPath(); g.ellipse(x, y, l, 2 + r() * 4, 0, 0, 7); g.fill() }
  const t = new T.CanvasTexture(k); t.colorSpace = T.NoColorSpace; t.anisotropy = 4; return t
}
export function criarCeu(cena) {
  const grupo = new T.Group(); cena.add(grupo)
  const u = { t: uni.t, tarde: uni.tarde, sol: uni.sol, ruido: uni.ruido, a0: c('#0a63d8'), a1: c('#2ea0f0'), a2: { value: HORIZONTE[0] }, b0: c('#3a1470'), b1: c('#9a2d92'), b2: { value: HORIZONTE[1] }, b3: c('#ff9a62') }
  const dome = new T.Mesh(new T.SphereGeometry(1500, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform float tarde,t; uniform sampler2D ruido; uniform vec3 sol,a0,a1,a2,b0,b1,b2,b3; void main(){ vec3 n=normalize(d); float y=max(0.,n.y); vec3 dia=mix(mix(a2,a1,smoothstep(0.,.22,y)),a0,smoothstep(.16,.62,y)); vec2 s=normalize(vec2(sol.x,sol.z)); float perto=dot(normalize(n.xz),s)*.5+.5; vec3 por=mix(mix(mix(b2,b3,pow(perto,3.)),b1,smoothstep(.03,.24,y)),b0,smoothstep(.18,.6,y));
      // fiapos altos
      vec4 r=texture2D(ruido,vec2(atan(n.x,n.z)*.32+t*.0006,y*3.2)); float fi=smoothstep(.62,.8,r.b)*smoothstep(.07,.2,y)*(1.-smoothstep(.36,.6,y)); dia=mix(dia,vec3(.86,.96,1.),fi*.5); por=mix(por,vec3(.86,.34,.5),fi*.45); gl_FragColor=vec4(mix(dia,por,tarde),1.);
      #include <colorspace_fragment>
    }` })); dome.renderOrder = -10; grupo.add(dome)
  const pal = { luz: [new T.Color('#ffffff'), new T.Color('#ff9f7c')], meio: [new T.Color('#c2e0fb'), new T.Color('#b1489f')], sombra: [new T.Color('#6fa3e4'), new T.Color('#4f2683')] }
  const nuvem = (mapa) => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { mapa: { value: mapa }, tarde: uni.tarde, luz: { value: pal.luz }, meio: { value: pal.meio }, sombra: { value: pal.sombra } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform sampler2D mapa; uniform float tarde; uniform vec3 luz[2],meio[2],sombra[2]; void main(){ vec4 m=texture2D(mapa,v); if(m.a<.01) discard; float l=m.r/max(m.a,.001); l=mix(m.r,l,0.); vec3 a=mix(sombra[0],sombra[1],tarde), b=mix(meio[0],meio[1],tarde), c=mix(luz[0],luz[1],tarde); vec3 k=mix(a,b,smoothstep(.2,.52,l)); k=mix(k,c,smoothstep(.6,.84,l)); gl_FragColor=vec4(k,m.a*.98);
      #include <colorspace_fragment>
    }` })
  const mats = [3, 17, 29, 41, 58, 73].map((s) => nuvem(desenhar(s))), plano = new T.PlaneGeometry(1, .625), nuvens = [], r = sorteio(12)
  for (let i = 0; i < 25; i++) { const alta = i >= 15, a = (alta ? (i - 15) / 10 : i / 15) * 2 * PI + (r() - .5) * .2, m = new T.Mesh(plano, mats[i % 6]), w = alta ? 560 + r() * 330 : 270 + r() * 250, R = alta ? 1080 : 1230; m.scale.set(w * (r() < .5 ? -1 : 1), w, 1); m.material.side = T.DoubleSide; m.userData = { a, R, y: alta ? 390 + r() * 170 : w * .245 + 6 + r() * 44, v: alta ? .0011 : .0005 }; m.renderOrder = alta ? -7 : -8; grupo.add(m); nuvens.push(m) }
  // serras: duas camadas recortadas, a de trás mais clara
  const serras = [[1180, 74, 5, '#8fb9e2', '#a84fa0', 0], [1120, 52, 9, '#6d9acb', '#7b3a92', 2]].map(([R, alto, s, dia, tarde, z]) => {
    const n = 260, q = sorteio(s), p = [], idx = [], fase = Array.from({ length: 5 }, () => q() * 6.28); for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, h = max(0, .3 + .5 * sin(a * 3 + fase[0]) + .34 * sin(a * 7 + fase[1]) + .22 * Math.abs(sin(a * 19 + fase[2])) + .1 * sin(a * 41 + fase[3])); p.push(sin(a) * R, -14, cos(a) * R, sin(a) * R, h * alto, cos(a) * R); if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, depthWrite: false, uniforms: { a: c(dia), b: c(tarde), h0: { value: HORIZONTE }, tarde: uni.tarde }, vertexShader: 'varying float y; void main(){ y=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying float y; uniform vec3 a,b,h0[2]; uniform float tarde; void main(){ gl_FragColor=vec4(mix(mix(h0[0],h0[1],tarde),mix(a,b,tarde),.35+.65*smoothstep(0.,46.,y)),1.);
      #include <colorspace_fragment>
    }` })); m.renderOrder = -9 + z * .1; grupo.add(m); return m })
  return { atualizar(cam, t) { grupo.position.set(cam.position.x, 0, cam.position.z); for (const n of nuvens) { const o = n.userData, a = o.a + t * o.v; n.position.set(sin(a) * o.R, o.y, cos(a) * o.R); n.rotation.y = a + PI } }, serras }
}

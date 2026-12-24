// O fundo do mar da fase 3: areia com ondinhas, paredes de rocha, recife de corais, floresta de algas,
// cardumes, feixes de sol e partículas a boiar.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as P from './plano.js'
import { SOL } from '../fase1/luz.js'
import { mar } from './luz3.js'
import { sorte } from '../fase1/mata.js'
import { corpoPeixe, aleteo, escamas } from '../fauna/peixes.js'
import { alface, anemona, cerebro, chifre, esponja, estrela, kelp, leque, mesa, relva, vivo } from './corais.js'

const { PI, sin, cos, min, max, hypot, abs, floor, exp, sqrt } = Math
const V = (x, y, z) => new T.Vector3(x, y, z), mix = P.mistura

/** Meio do caminho e meia largura livre naquele z. */
function corredor(x, z) {
  if (z < 4 && z > -40) { const f = P.naFenda(x, z); return { d: f.d, l: f.l - 1.3 } }
  return { d: abs(x), l: z < -36 ? 5.4 : z < 34 ? 6 : 4.2 }
}

/** Chão que se vê: igual ao plano, com as paredes roídas e, dentro da sala, por baixo do piso. */
function criarChao(M, areia) {
  const passo = .32, { x0, x1, z0, z1 } = { x0: P.LIMITES.x0 - 14, x1: P.LIMITES.x1 + 14, z0: P.LIMITES.z0 - 6, z1: P.LIMITES.z1 + 14 }, nx = Math.round((x1 - x0) / passo) + 1, nz = Math.round((z1 - z0) / passo) + 1
  const pos = new Float32Array(nx * nz * 3), idx = new Uint32Array((nx - 1) * (nz - 1) * 6)
  const H = (x, z) => { const y = P.altura(x, z); return P.naSala(x, z) || (z < P.SALA.z0 + .6 && abs(x) < P.SALA.meia + .5 && z > P.SALA.z1 - .5) ? y - .35 : y }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = (j * nx + i) * 3, x = x0 + i * passo, z = z0 + j * passo, y = H(x, z), n = P.normal(x, z), ing = P.suave(.86, .5, n.y) * (z < P.SALA.z0 + 1 ? 0 : 1)
    const r = (P.ondas(y * .55 + x * .2, z * .5 + 3) * .75 + P.ondas(y * 1.5, z * 1.3 + x) * .3) * ing // prateleiras e reentrâncias, sempre para dentro da rocha
    pos[k] = x - n.x * (.45 + r) * ing; pos[k + 1] = y + (P.ondas(x * 1.9, z * 1.9) * .10 * ing); pos[k + 2] = z - n.z * (.45 + r) * ing
  }
  let q = 0; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; if ((i + j) & 1) idx.set([a, c, b, b, c, d], q); else idx.set([a, c, d, a, d, b], q); q += 6 }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals()
  const mat = new T.MeshStandardMaterial({ roughness: .95 }); mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tA: { value: areia }, tR: { value: M.tx.rocha }, nR: { value: M.tx.rochaN }, tS: { value: M.tx.seixos } })
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vW, vWn;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=position; vWn=normal;')
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vW, vWn; uniform sampler2D tA,tR,nR,tS; float pedra=0.; vec3 pes3;
      float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float ns(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(hs(i),hs(i+vec2(1,0)),q.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),q.x),q.y); }
      float ondinha(vec2 p){ float w=ns(p*.35)*5.+ns(p*1.1)*1.1; float a=sin(dot(p,vec2(1.2,5.4))+w); return a*.5+.5-.18*a*a; }
      void main() {`).replace('#include <map_fragment>', `
      vec3 w0=normalize(vWn); pes3=pow(abs(w0),vec3(5.)); pes3/=pes3.x+pes3.y+pes3.z; float n=ns(vW.xz*.42)*.6+ns(vW.xz*1.9)*.4, m=ns(vW.xy*.7+vW.z*.5);
      pedra=smoothstep(.20,.52,(1.-w0.y)*1.5+(n-.5)*.35);
      vec3 ca=mix(texture2D(tA,vW.xz*.23).rgb,texture2D(tA,mat2(.8,.6,-.6,.8)*vW.xz*.071).rgb,.4); ca=mix(vec3(dot(ca,vec3(.34))),ca,.6)*vec3(1.06,.98,.80); ca*=.80+.36*ondinha(vW.xz);
      ca=mix(ca,texture2D(tS,vW.xz*.4).rgb*vec3(1.1,1.02,.9),smoothstep(.62,.82,n)*.75);
      vec3 cr=texture2D(tR,vW.zy*.21).rgb*pes3.x+texture2D(tR,vW.xz*.21).rgb*pes3.y+texture2D(tR,vW.xy*.21).rgb*pes3.z; cr=cr*vec3(.92,.90,.86);
      cr=mix(cr,cr*vec3(1.9,.72,1.05),smoothstep(.50,.80,m)*.62); cr=mix(cr,cr*vec3(.62,1.15,.55),smoothstep(.46,.75,n)*.60*smoothstep(-.1,.6,w0.y)); cr=mix(cr,cr*vec3(1.7,1.05,.45),smoothstep(.70,.86,ns(vW.zy*1.7+3.))*.5);
      cr*=.66+.6*ns(vec2(vW.y*1.3,(vW.x+vW.z)*.35)); diffuseColor.rgb*=mix(ca,cr,pedra);`)
      .replace('#include <normal_fragment_maps>', `
      vec3 wn=normalize(vWn); float e=.03, h0=ondinha(vW.xz); vec3 na=normalize(wn-vec3(ondinha(vW.xz+vec2(e,0.))-h0,0.,ondinha(vW.xz+vec2(0.,e))-h0)*(.030/e)*smoothstep(26.,5.,length(vViewPosition)));
      vec3 tx=texture2D(nR,vW.zy*.21).xyz*2.-1., ty=texture2D(nR,vW.xz*.21).xyz*2.-1., tz=texture2D(nR,vW.xy*.21).xyz*2.-1.;
      vec3 nr=normalize(wn+(vec3(0.,tx.y,tx.x)*pes3.x+vec3(ty.x,0.,ty.y)*pes3.y+vec3(tz.x,tz.y,0.)*pes3.z)*1.35); normal=normalize((viewMatrix*vec4(normalize(mix(na,nr,pedra)),0.)).xyz);`)
  }
  const c = new T.Mesh(g, mat); c.receiveShadow = c.castShadow = true; c.name = 'fundo'; return c
}

export async function criarFundo(cena, M) {
  const gl = new GLTFLoader(), [pd, tt, areia] = await Promise.all([gl.loadAsync('fase1/pedras.glb'), gl.loadAsync('mapa/acervo/tartaruga.glb'), new T.TextureLoader().loadAsync('mapa/materiais/areia_cor.jpg')])
  areia.colorSpace = T.SRGBColorSpace; areia.wrapS = areia.wrapT = T.RepeatWrapping; areia.anisotropy = 8
  const grupo = new T.Group(), colisores = [], R = sorte(311); cena.add(grupo); grupo.add(criarChao(M, areia))

  /** Reparte por faixas de z, para a câmera e a sombra só desenharem as que veem. */
  const semear = (g, mat, lista, { sombra = true, faixa = 20 } = {}) => {
    const f = new Map(); for (const o of lista) { const k = floor(o.z / faixa); if (!f.has(k)) f.set(k, []); f.get(k).push(o) }
    for (const l of f.values()) { const m = new T.InstancedMesh(g, mat, l.length); l.forEach((o, i) => { m.setMatrixAt(i, o.m); if (o.c) m.setColorAt(i, o.c) }); m.castShadow = sombra; m.receiveShadow = true; m.computeBoundingSphere(); grupo.add(m) }
  }
  const cima = V(0, 1, 0), q1 = new T.Quaternion(), q2 = new T.Quaternion()
  const posto = (x, z, s, { inclina = .6, enterra = 0, cor = null, y = null } = {}) => { const n = P.normal(x, z), v = V(n.x * inclina, 1 - inclina + n.y * inclina, n.z * inclina).normalize(); q1.setFromUnitVectors(cima, v); q2.setFromAxisAngle(cima, R() * 6.283); return { x, z, m: new T.Matrix4().compose(V(x, (y ?? P.altura(x, z)) - enterra * s, z), q1.clone().multiply(q2), V(s, s * mix(.86, 1.16, R()), s)), c: cor } }

  // ---- rochas soltas e prateleiras nas paredes
  const pecas = {}; pd.scene.updateMatrixWorld(true); pd.scene.traverse((o) => { if (o.isMesh) { const n = o.parent && o.parent !== pd.scene && o.parent.name ? o.parent.name : o.name; (pecas[n] ??= []).push({ g: o.geometry.clone().applyMatrix4(o.matrixWorld), m: o.material }) } })
  const rochas = Object.keys(pecas).filter((n) => /^(rocha|laje)/.test(n)), porTipo = Object.fromEntries(rochas.map((n) => [n, []]))
  const caixa = (n) => { const g = pecas[n][0].g; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox }
  for (let i = 0; i < 420; i++) {
    const x = mix(-24, 24, R()), z = mix(-51, 58, R()), c = corredor(x, z), n = rochas[R() * rochas.length | 0], b = caixa(n), nn = P.normal(x, z), parede = nn.y < .72, s = parede ? mix(1.2, 2.6, R()) : mix(.4, 1.7, R() ** 1.7), r = min(b.max.x - b.min.x, b.max.z - b.min.z) * s * .42
    if (c.d < c.l + r * 1.1 || z < 34 && z > 3 && abs(x) < 10 && abs(x) > 6.5 && s > 1) continue
    const h = (b.max.y - b.min.y) * s, o = posto(x, z, s, { inclina: .5, enterra: (b.max.y - b.min.y) * .3, cor: new T.Color().setHSL(mix(.02, .14, R()), mix(.05, .28, R()), mix(.56, .82, R())) }); porTipo[n].push(o)
    if (!parede && h > .9) colisores.push({ x, z, r, y0: P.altura(x, z) - 1, y1: P.altura(x, z) + h * .62 })
  }
  for (const n of rochas) for (const { g, m } of pecas[n]) { const mm = m.clone(); mm.roughness = .95; semear(g, mm, porTipo[n], { faixa: 20 }) }

  // ---- a fenda é forrada de rocha empilhada
  const flanco = (t, lado, d) => { const n = P.FENDA.linha.length - 1, i = min(n - 1, t * n | 0), u = t * n - i, [ax, az] = P.FENDA.linha[i], [bx, bz] = P.FENDA.linha[i + 1], l = hypot(bx - ax, bz - az), nx = -(bz - az) / l * lado, nz = (bx - ax) / l * lado, k = P.larguraFenda(t) + d; return { x: ax + (bx - ax) * u + nx * k, z: az + (bz - az) * u + nz * k, nx: -nx, nz: -nz } }
  const muro = Object.fromEntries(rochas.map((n) => [n, []])), eu = new T.Euler()
  for (const lado of [-1, 1]) for (let t = .05; t < .97; t += .021) for (let c = 0; c < 6; c++) {
    const f = flanco(t + (R() - .5) * .02, lado, 1.55 + c * .16 + R() * .5), n = rochas[R() * rochas.length | 0], b = caixa(n), s = mix(2.6, 4.2, R()) / max(b.max.x - b.min.x, b.max.y - b.min.y), y = -20.4 + c * 2.9 + R() * 1.4; if (P.naFenda(f.x, f.z).d < P.naFenda(f.x, f.z).l + 1.1) continue
    muro[n].push({ x: f.x, z: f.z, c: new T.Color().setHSL(mix(.55, .80, R()), mix(.08, .22, R()), mix(.42, .66, R())), m: new T.Matrix4().compose(V(f.x, y, f.z), new T.Quaternion().setFromEuler(eu.set((R() - .5) * .9, R() * 6.28, (R() - .5) * .9)), V(s, s * mix(.8, 1.2, R()), s)) })
  }
  for (const n of rochas) for (const { g, m } of pecas[n]) { const mm = m.clone(); mm.roughness = .9; semear(g, mm, muro[n], { faixa: 15 }) }

  // ---- corais. Cores quentes ao sol; violeta, azul e rosa na fenda
  const quente = [0xff6b4a, 0xff9a3c, 0xffc44d, 0xf2587a, 0xe8e0c0, 0xd94f8f, 0x9ccc5a], fria = [0x7a4cf0, 0x3fb8e8, 0xd850c8, 0x5a6cf5, 0x38d6c0, 0xb060f0]
  const cor = (z, sab = 1) => { const f = P.suave(6, -4, z), l = R() < f ? fria : quente; return new T.Color(l[(R() * l.length * sab) | 0]).offsetHSL((R() - .5) * .03, -.06, (R() - .5) * .06) }
  const E = {
    chifre: { gs: [chifre(R, 1, 8), chifre(R, 1, 6, .07)], mat: vivo({ grao: .035 }), n: 330, tam: [.55, 1.35], beira: .2 },
    mesa: { gs: [mesa(R, 1)], mat: vivo({ grao: .05, lado: T.DoubleSide }), n: 90, tam: [.6, 1.5], beira: .9 },
    cerebro: { gs: [cerebro(R, .6)], mat: vivo({ sulco: 9, ponta: [1.05, 1.05, 1.02], brilha: .5 }), n: 120, tam: [.5, 1.7], beira: .5, enterra: .12 },
    leque: { gs: [leque(R, 1), leque(R, 1)], mat: vivo({ balanco: .06, alto: 1, passa: .10, brilha: 1.2 }), n: 230, tam: [.7, 1.9], beira: .3, inclina: .35 },
    esponja: { gs: [esponja(R, 1, 7), esponja(R, 1, 4)], mat: vivo({ grao: .06, lado: T.DoubleSide, aspero: .9 }), n: 130, tam: [.45, 1.2], beira: .1 },
    anemona: { gs: [anemona(R, .5)], mat: vivo({ balanco: .05, alto: .5, passa: .18, aspero: .45, brilha: 2, ponta: [1.8, 1.5, 1.7] }), n: 130, tam: [.5, 1.15], beira: -.6 },
    alface: { gs: [alface(R, .7, 9)], mat: vivo({ lado: T.DoubleSide, passa: .10, brilha: 1.2 }), n: 190, tam: [.5, 1.35], beira: .1 },
    estrela: { gs: [estrela(R)], mat: vivo({ grao: .02, brilha: .5 }), n: 70, tam: [.6, 1.2], beira: -3, inclina: 1 },
  }
  for (const [nome, e] of Object.entries(E)) {
    const l = e.gs.map(() => []); let feitos = 0
    for (let t = 0; t < e.n * 14 && feitos < e.n; t++) {
      const x = mix(-19, 19, R()), z = mix(-49, 57, R()), c = corredor(x, z), s = mix(e.tam[0], e.tam[1], R() ** 1.3), n = P.normal(x, z), junto = P.ruido(x * .22 + nome.length * 7, z * .22)
      if (c.d < c.l + s * .55 + e.beira * .5 || (nome !== 'leque' && nome !== 'esponja' && n.y < .42)) continue
      if (R() > P.suave(.30, .62, junto) * (c.d < c.l + 6 ? 1 : .45) || z < 34 && z > 3 && abs(x) > 7.4 && abs(x) < 9.4 && s > .8) continue // junto aos pés dos arcos só coisas pequenas
      const k = R() * e.gs.length | 0; l[k].push(posto(x, z, s, { inclina: e.inclina ?? .75, enterra: e.enterra ?? 0, cor: cor(z) })); feitos++
      if (nome === 'cerebro' && s > .8 || nome === 'mesa' && s > 1) colisores.push({ x, z, r: .5 * s, y0: P.altura(x, z) - 1, y1: P.altura(x, z) + .45 * s })
    }
    const naParede = { chifre: 34, leque: 44, esponja: 30, anemona: 40, alface: 44 }[nome] ?? 0 // agarrados às paredes da fenda, virados para dentro
    for (let i = 0; i < naParede; i++) { const f = flanco(mix(.06, .95, R()), R() < .5 ? -1 : 1, mix(.75, 1.25, R())), s = mix(e.tam[0], e.tam[1], R()) * 1.1, q = P.naFenda(f.x, f.z); if (q.d < q.l + .5) continue; const v = V(f.nx, mix(.35, 1.1, R()), f.nz).normalize(); q1.setFromUnitVectors(cima, v); q2.setFromAxisAngle(cima, R() * 6.28); l[R() * l.length | 0].push({ x: f.x, z: f.z, c: cor(f.z), m: new T.Matrix4().compose(V(f.x, mix(-18.8, -5.5, R()), f.z), q1.clone().multiply(q2), V(s, s, s)) }) }
    e.gs.forEach((g, i) => semear(g, e.mat, l[i], { sombra: ['mesa', 'cerebro', 'chifre', 'leque'].includes(nome) }))
  }

  // ---- erva-marinha na areia e floresta de algas nas margens
  const mRelva = vivo({ balanco: .13, alto: .7, passa: .12, lado: T.DoubleSide, brilha: .7, ponta: [1.4, 1.4, .8] }), relvas = [[], []], gr = [relva(R, 13, .62), relva(R, 9, .42)]
  for (let i = 0; i < 9000; i++) { const x = mix(-18, 18, R()), z = mix(-50, 58, R()), n = P.normal(x, z), c = corredor(x, z), m = P.ruido(x * .16 + 40, z * .16); if (n.y < .84 || R() > P.suave(.46, .66, m) * (c.d < c.l * .5 ? .5 : 1) || z < 5 && z > -40 && R() < .55) continue; const k = R() * 2 | 0; relvas[k].push(posto(x, z, mix(.7, 1.5, R()), { inclina: .3, cor: new T.Color().setHSL(mix(.24, .40, R()), .55, mix(.24, .40, R())) })) }
  gr.forEach((g, i) => semear(g, mRelva, relvas[i], { sombra: false, faixa: 11 }))
  const mKelp = vivo({ balanco: .85, alto: 9, passa: .16, lado: T.DoubleSide, aspero: .5, brilha: .25, ponta: [1.35, 1.25, .7] }), alt = [8.5, 6.2], gk = alt.map((a) => kelp(R, a)), kl = [[], []]
  for (let t = 0; t < 2600; t++) { const x = mix(-23, 23, R()), z = mix(5, 58, R()), c = corredor(x, z), y = P.altura(x, z), k = R() * 2 | 0; if (c.d < c.l + 3.4 || P.normal(x, z).y < .5 || P.ruido(x * .15 + 90, z * .13) < .50 || kl[0].length + kl[1].length > 150) continue; const s = min(1.25, (-.9 - y) / alt[k]) * mix(.72, 1, R()); if (s < .4 || kl[k].some((o) => hypot(o.x - x, o.z - z) < .9)) continue; kl[k].push(posto(x, z, s, { inclina: .1, cor: new T.Color().setHSL(mix(.15, .24, R()), .62, mix(.24, .36, R())) })) }
  gk.forEach((g, i) => semear(g, mKelp, kl[i]))

  // ---- peixes: cardumes que dão voltas e se abrem quando o menino passa
  const olhos = [-1, 1].flatMap((s) => [[0xe4ba64, .062, .034, .208, .014, .026], [0x0b1621, .072, .035, .211, .009, .019]].map(([c, x, y, z, w, h]) => { const g = new T.SphereGeometry(1, 7, 5); g.scale(w, h, h).translate(x * s, y, z); const k = new T.Color(c), a = []; for (let i = 0; i < g.attributes.position.count; i++) a.push(k.r, k.g, k.b); g.setAttribute('color', new T.Float32BufferAttribute(a, 3)); return g }))
  const C = [ // centro, raios, fundura, quantos, espécie, tamanho, voltas por segundo
    [-3, 46, 7, 5, -5, 16, 0, .62, .10], [6, 38, 5, 6, -7.5, 14, 1, .6, -.09], [0, 24, 5, 9, -8, 130, 6, .34, .13], [-7, 18, 4, 6, -11, 12, 3, .7, .10], [6, 13, 4, 5, -9.5, 12, 4, .8, -.08], [0, 5, 6, 4, -9, 20, 2, .5, .12],
    [2, -14, 6, 9, -9, 60, 6, .32, .10], [0, -30, 5, 8, -13, 14, 5, .6, -.09], [0, -42, 6, 5, -10.5, 50, 6, .34, .11], [0, -79.5, 3.2, 3.2, -10.1, 9, 0, .42, .12]]
  const total = C.reduce((s, c) => s + c[5], 0), gp = mergeGeometries([corpoPeixe(), ...olhos]), especie = new T.InstancedBufferAttribute(new Float32Array(total), 1); gp.setAttribute('especie', especie)
  const mp = new T.MeshStandardMaterial({ vertexColors: true, roughness: .29, metalness: .14, side: T.DoubleSide }); mp.onBeforeCompile = (s) => { s.uniforms.marP = { value: mar }; escamas(s); s.vertexShader = 'uniform vec4 marP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fase=marP.x+float(gl_InstanceID)*.73;' + aleteo); s.fragmentShader = s.fragmentShader.replace('diffuseColor.rgb=c;', 'if(variedade>5.5) c=mix(vec3(.55,.66,.70),vec3(.05,.16,.24),smoothstep(-.02,.07,vPele.y)); diffuseColor.rgb=c;') }
  const peixes = new T.InstancedMesh(gp, mp, total); peixes.instanceMatrix.setUsage(T.DynamicDrawUsage); peixes.frustumCulled = false; grupo.add(peixes)
  const cada = []; C.forEach((c, k) => { for (let i = 0; i < c[5]; i++) { especie.setX(cada.length, c[6]); cada.push({ c, f: (i / c[5]) * (c[5] > 40 ? 4.2 : 1.6) + R() * .5, r: mix(.62, 1.15, R()), y: (R() - .5) * (c[5] > 40 ? 2.6 : 1.5), s: c[7] * mix(.8, 1.2, R()), g: R() * 6.28, fx: 0, fy: 0, fz: 0, k }) } })
  const mt = new T.Matrix4(), pp = V(), pa = V(), qq = new T.Quaternion(), mm = new T.Matrix4(), es = V()
  const lugar = (o, t, v) => { const c = o.c, a = t * c[8] * 6.283 + o.f * Math.sign(c[8]) + c[1]; return v.set(c[0] + cos(a) * c[2] * o.r, c[4] + o.y + .35 * sin(t * .5 + o.g) + .7 * sin(a * 2), c[1] + sin(a) * c[3] * o.r) }
  // tartaruga que atravessa o recife
  let tarta = null; tt.scene.traverse((o) => { if (o.isMesh) tarta ??= o }); tarta.removeFromParent(); const caixaT = new T.Box3().setFromObject(tarta), tamT = caixaT.getSize(V()), casco = new T.Group(); tarta.scale.multiplyScalar(1.7 / max(tamT.x, tamT.y, tamT.z)); tarta.castShadow = true; tarta.frustumCulled = false; casco.add(tarta); grupo.add(casco)

  // ---- feixes de sol: lâminas de luz ao longo da direção do sol, sempre viradas para a câmera
  const nf = 64, bf = new T.PlaneGeometry(1, 1, 1, 10), gf = new T.InstancedBufferGeometry(); gf.index = bf.index; gf.setAttribute('position', bf.attributes.position); gf.setAttribute('uv', bf.attributes.uv); const base = new Float32Array(nf * 4)
  for (let i = 0; i < nf; i++) { const z = i < 44 ? mix(2, 60, i / 44) + R() * 2 : mix(-46, 0, (i - 44) / 20) + R() * 2, x = i < 44 ? mix(-13, 13, R()) : (() => { let m = 0, d = 99; for (let u = -8; u <= 8; u += .5) { const q = P.naFenda(u, z).d; if (q < d) { d = q; m = u } } return m })() + mix(-3, 3, R()); base.set([x, z, mix(.5, 2.4, R() ** 1.6), R() * 60], i * 4) }
  gf.setAttribute('onde', new T.InstancedBufferAttribute(base, 4)); gf.instanceCount = nf
  const mf = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { mar: { value: mar }, forca: { value: 1 }, S: { value: SOL } },
    vertexShader: `attribute vec4 onde; uniform vec3 S; uniform vec4 mar; varying vec2 u; varying vec4 vO; varying vec3 vW; void main(){ u=uv; vO=onde; float c=19.; vec3 topo=vec3(onde.x,-.3,onde.y)+S/S.y*0.; vec3 p=topo-S*c*(1.-uv.y); vec3 l=normalize(cross(S,cameraPosition-p)); p+=l*(uv.x-.5)*onde.z*(1.+.5*(1.-uv.y)); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec2 u; varying vec4 vO; varying vec3 vW; uniform vec4 mar; uniform float forca; float h(float n){ return fract(sin(n)*43758.5); } float r(float x){ float i=floor(x),q=fract(x); q=q*q*(3.-2.*q); return mix(h(i),h(i+1.),q); }
      void main(){ float x=abs(u.x-.5)*2., b=pow(max(1.-x,0.),1.6); b*=.45+.75*r(u.x*7.+vO.w+mar.x*.22)*r(u.x*3.-mar.x*.13+vO.w*2.); float pisca=.35+.65*smoothstep(.2,.8,r(mar.x*.19+vO.w)); float d=distance(vW,cameraPosition);
        float a=b*pisca*smoothstep(0.,.55,u.y)*smoothstep(1.2,5.,d)*exp(-d*.035); gl_FragColor=vec4(vec3(.42,.86,.80)*a*forca*.24,1.); }` })
  const feixes = new T.Mesh(gf, mf); feixes.frustumCulled = false; feixes.renderOrder = 6; grupo.add(feixes)

  // ---- partículas a boiar à volta da câmera
  const np = 900, gs = new T.BufferGeometry(), ps = new Float32Array(np * 3); for (let i = 0; i < ps.length; i++) ps[i] = R(); gs.setAttribute('position', new T.BufferAttribute(ps, 3))
  const mn = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { mar: { value: mar }, alto: { value: 900 }, seco: { value: 0 }, brilho: { value: 0 } },
    vertexShader: `uniform vec4 mar; uniform float alto; varying float a; varying float q; void main(){ vec3 L=vec3(18.,12.,18.), o=position*L+vec3(sin(mar.x*.21+position.y*30.)*.5,-mar.x*.05*(.4+position.x),cos(mar.x*.17+position.x*40.)*.5); vec3 p=mod(o-cameraPosition+L*.5,L)-L*.5+cameraPosition; vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; float d=-v.z; q=fract(position.x*91.7); gl_PointSize=min(9.,alto*(.006+.014*q*q)/max(d,.4)); a=smoothstep(.5,2.,d)*smoothstep(9.,4.,d)*(.35+.65*q)*step(p.y,-.4); }`,
    fragmentShader: `varying float a,q; uniform float seco,brilho; void main(){ float d=length(gl_PointCoord-.5)*2.; float k=exp(-d*d*3.)*step(d,1.); vec3 c=mix(vec3(.55,.85,.85),mix(vec3(.4,.6,1.),vec3(1.,.45,.95),step(.5,fract(q*7.))),brilho); c=mix(c,vec3(1.,.75,.4),seco); gl_FragColor=vec4(c*k*a*(.30+.9*brilho*q-.12*seco),1.); }` })
  const neve = new T.Points(gs, mn); neve.frustumCulled = false; neve.renderOrder = 7; grupo.add(neve)

  // ---- bolhas que o menino solta
  const nb = 72, gb = new T.BufferGeometry(), bp = new Float32Array(nb * 3), bi = new Float32Array(nb * 2).fill(-50); gb.setAttribute('position', new T.BufferAttribute(bp, 3)); gb.setAttribute('nasce', new T.BufferAttribute(bi, 2))
  const mb = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { mar: { value: mar }, alto: { value: 900 } },
    vertexShader: `attribute vec2 nasce; uniform vec4 mar; uniform float alto; varying float a; void main(){ float i=mar.x-nasce.x; vec3 p=position; p.y+=i*(.75+.5*nasce.y); p.x+=.07*sin(i*6.+nasce.y*40.); p.z+=.07*cos(i*5.+nasce.y*30.); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; a=smoothstep(3.4,2.4,i)*step(0.,i)*step(p.y,-.2); gl_PointSize=alto*(.02+.045*nasce.y)*min(1.,.4+i)/max(-v.z,.3); }`,
    fragmentShader: `varying float a; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q); if(d>1.||a<.01) discard; float aro=smoothstep(.55,.95,d)*smoothstep(1.,.93,d), luz=smoothstep(.34,.0,length(q-vec2(-.35,-.42))); gl_FragColor=vec4(vec3(.75,1.,1.)*(.55*aro+1.5*luz)+vec3(.12,.30,.32),a*(.16+.7*aro+luz)); }` })
  const bolhas = new T.Points(gb, mb); bolhas.frustumCulled = false; bolhas.renderOrder = 8; grupo.add(bolhas); let prox = 0

  const naAgua = [feixes]
  return {
    grupo, colisores, pecas,
    soltar(x, y, z, t, n = 1) { for (let i = 0; i < n; i++) { bp.set([x + (R() - .5) * .16, y + (R() - .5) * .12, z + (R() - .5) * .16], prox * 3); bi.set([t + i * .05, R()], prox * 2); prox = (prox + 1) % nb } gb.attributes.position.needsUpdate = gb.attributes.nasce.needsUpdate = true },
    atualizar(t, dt, eu, pesos, camera, altura) {
      const seco = pesos.sala ?? 0, fenda = pesos.fenda ?? 0; mf.uniforms.forca.value = (1 - .55 * fenda) * (1 - seco); for (const o of naAgua) o.visible = seco < .99; mn.uniforms.seco.value = seco; mn.uniforms.brilho.value = fenda; mn.uniforms.alto.value = mb.uniforms.alto.value = altura
      cada.forEach((o, i) => {
        lugar(o, t, pp); lugar(o, t + .12, pa); const longe = (pp.z - camera.position.z) ** 2 > 2500; if (longe) { mm.makeScale(0, 0, 0); peixes.setMatrixAt(i, mm); return }
        const dx = pp.x + o.fx - eu.x, dy = pp.y + o.fy - eu.y - .6, dz = pp.z + o.fz - eu.z, d = sqrt(dx * dx + dy * dy + dz * dz) + .01, e = max(0, 1.9 - d) * 6 * dt, volta = exp(-dt * .9); o.fx = (o.fx + dx / d * e) * volta; o.fy = (o.fy + dy / d * e * .5) * volta; o.fz = (o.fz + dz / d * e) * volta
        pp.x += o.fx; pp.y += o.fy; pp.z += o.fz; pa.x += o.fx; pa.y += o.fy; pa.z += o.fz; if (o.k < 9) pp.y = max(pp.y, P.altura(pp.x, pp.z) + .4); mt.lookAt(pa, pp, cima); qq.setFromRotationMatrix(mt); es.setScalar(o.s); mm.compose(pp, qq, es); peixes.setMatrixAt(i, mm)
      }); peixes.instanceMatrix.needsUpdate = true
      const a = t * .11 + 1.2, x = sin(a) * 9, z = 38 + cos(a) * 15; casco.position.set(x, -4.4 + sin(t * .35) * .7, z); casco.rotation.set(0, Math.atan2(cos(a) * 9, -sin(a) * 15), .22 * sin(a * 2), 'YXZ'); casco.visible = camera.position.z > -5
      const inf = tarta.morphTargetInfluences; if (inf) { const u = (t * .55 % 1) * inf.length, i = floor(u), k = u - i; inf.fill(0); inf[i] = 1 - k; inf[(i + 1) % inf.length] += k }
    },
  }
}

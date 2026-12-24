// O vale: chão, lagoa, mar, matas, ruínas e as peças das provas.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { criarChao } from '../fase1/chao.js'
import { Tapete, usarPlano, samambaia, erva, flor, sorte } from '../fase1/mata.js'
import { carregarMateriais, vestir, uni } from '../fase1/materiais.js'
import { criarPecas } from './pecas.js'
import { LUGARES, SOLIDOS, ZONAS, piso, distanciaLago, bloqueia, naFenda } from './plano.js'
const { sin, cos, min, max, hypot, abs, PI, exp } = Math
const suave = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const ondas = (x, z) => sin(x + 1.3 * sin(z * .7)) * .5 + sin(z * 1.1 + 1.7 * sin(x * .6)) * .5
const normal = (x, z) => { const e = .6, a = piso(x - e, z) - piso(x + e, z), c = piso(x, z - e) - piso(x, z + e), m = hypot(a, 2 * e, c); return { x: a / m, y: 2 * e / m, z: c / m } }
const RUIDO = 'float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }'
// Ar limpo com cor própria, que troca para água funda quando a câmera mergulha.
T.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n varying vec3 vAr; uniform vec3 fogColor; uniform float fogDensity;\n#endif'
T.ShaderChunk.fog_fragment = '#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1.-exp(-pow(length(vAr)*fogDensity,1.35)));\n#endif'
export const AR = new T.Color(.44, .68, .82), FUNDO = new T.Color(.012, .15, .22)

function criarAgua() {
  const u = { t: uni.t, dentro: { value: 0 }, sol: { value: new T.Vector3(-.74, .62, -.36).normalize() }, ar: { value: AR }, fundo: { value: FUNDO } }
  const m = new T.ShaderMaterial({ uniforms: u, transparent: true, side: T.DoubleSide, depthWrite: false, vertexShader: 'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: `varying vec3 w; uniform float t,dentro; uniform vec3 sol,ar,fundo; ${RUIDO}
    float alt(vec2 p){ return n(p*.55+vec2(t*.35,t*.2))*.55+n(p*1.35-vec2(t*.4,-t*.3))*.3+n(p*3.1+t*.6)*.15; }
    void main(){ vec3 v=cameraPosition-w; float d=length(v); v/=d; vec2 p=w.xz; float e=.12, k=exp(-d*.016);
      vec3 N=normalize(vec3((alt(p)-alt(p+vec2(e,0.)))*1.1*k,e*2.,(alt(p)-alt(p+vec2(0.,e)))*1.1*k));
      float rl=length(p-vec2(${ZONAS.mar.x}.,${ZONAS.mar.z}.)), lago=${ZONAS.mar.raio}.-rl, fundura=lago>-3.?lago*.88:(length(p)-125.)*.7;
      if(dentro>.5){ float ab=smoothstep(.55,.95,abs(v.y)); vec3 c=mix(fundo*2.2,vec3(.55,.95,1.),ab*(.55+.6*pow(alt(p*1.5),2.))); gl_FragColor=vec4(mix(c,fundo,1.-exp(-d*.045)),.96); return; }
      vec3 c=mix(vec3(.16,.62,.62),vec3(.02,.20,.36),smoothstep(.2,9.,fundura)); float fr=pow(1.-max(dot(N,v),0.),4.);
      vec3 r=reflect(-v,N); c=mix(c,mix(ar,vec3(.13,.40,.74),max(r.y,0.)),.08+.7*fr); c+=vec3(1.,.85,.6)*pow(max(dot(r,sol),0.),260.)*3.;
      float borda=fundura+.35*sin(t*.9+n(p*.3)*7.); float espuma=(1.-smoothstep(.0,.55,abs(borda-.35)))*smoothstep(.35,.7,n(p*2.2+t*.3)+.15); c+=espuma*.65;
      float a=mix(.42,.95,smoothstep(0.,7.,fundura)); gl_FragColor=vec4(mix(c,ar,smoothstep(120.,620.,d)),max(max(a,fr),espuma)*smoothstep(-.35,.1,fundura)); }` })
  const o = new T.Mesh(new T.CircleGeometry(760, 72).rotateX(-PI / 2), m); o.renderOrder = 4; o.userData.u = u; return o
}

export async function criarCenario(cena, renderer) {
  const grupo = new T.Group(); cena.add(grupo); const M = await carregarMateriais(renderer), pecas = criarPecas(T, M), R = sorte(77)
  const plano = { LIMITE: 122, altura: piso, normal, ALDEIA: { y: 0 }, ondas, suave }
  usarPlano(plano)
  // chão: relva na planície, terra batida à volta dos ninhos, seixo na água e rocha onde é íngreme
  const batido = [...Object.values(LUGARES.casas).map((c) => [c.x, c.z, 4.6]), ...LUGARES.provas.map((c) => [c.x, c.z, 4.2]), [LUGARES.inicio.x, LUGARES.inicio.z, 5.5]]
  const rota = [[-12, 42], [-32, 34], [-52, 14], [-30, 5], [-30, -20], [-14, -44], [0, -66], [28, -62], [48, -52]]
  const naRota = (x, z) => { let m = 99; for (let i = 1; i < rota.length; i++) { const [ax, az] = rota[i - 1], [bx, bz] = rota[i], ux = bx - ax, uz = bz - az, t = min(1, max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))); m = min(m, hypot(x - ax - ux * t, z - az - uz * t)) } return m }
  const gasto = (x, z) => { let k = suave(2.6, 1, naRota(x, z) + ondas(x * .3, z * .3) * .6); for (const [a, b, r] of batido) k = max(k, suave(r, r * .45, hypot(x - a, z - b) + ondas(x * .7, z * .7) * .5)); return k }
  const chao = criarChao(M, plano, (x, z, h, ny) => [gasto(x, z), max(suave(1.3, .3, h), h < .2 ? 1 : 0), suave(.82, .62, ny) * (h < -1 ? .35 : 1), .75 + .25 * ondas(x * .13, z * .13)], { passo: 1, x0: -140, x1: 140, z0: -140, z1: 140 })
  chao.material.color.setRGB(1.55, 1.6, 1.12); grupo.add(chao)
  const agua = criarAgua(); grupo.add(agua)

  // peças repetidas: uma chamada por material, com a mesma pose para todas as partes
  const Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3()
  const pose = (x, y, z, s, a = 0, i = 0, j = 0) => new T.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E.set(i, a, j)), S.setScalar(s))
  function espalhar(modelo, poses, { sombra = true, perto = 0 } = {}) {
    if (!poses.length) return; modelo.updateMatrixWorld(true)
    // em quadrados, para não desenhar o que está atrás da câmera
    const grupos = new Map(); for (const m of poses) { const k = perto ? Math.floor(m.elements[12] / perto) + ',' + Math.floor(m.elements[14] / perto) : ''; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(m) }
    modelo.traverse((o) => { if (!o.isMesh) return; for (const l of grupos.values()) { const im = new T.InstancedMesh(o.geometry, o.material, l.length); l.forEach((m, i) => im.setMatrixAt(i, m.clone().multiply(o.matrixWorld))); im.castShadow = sombra; im.receiveShadow = true; im.computeBoundingSphere(); grupo.add(im) } })
  }
  const de = (tipo) => SOLIDOS.filter((s) => s.tipo === tipo).map((s) => pose(s.x, piso(s.x, s.z) - .12, s.z, s.s, s.a))
  espalhar(pecas.araucaria(), de('araucaria'), { perto: 80 }); espalhar(pecas.cicadacea(), de('cicadacea'), { perto: 80 })
  espalhar(pecas.coluna(false), de('coluna')); espalhar(pecas.coluna(true), de('colunaPartida')); espalhar(pecas.estatua(), de('estatua')); espalhar(pecas.templo(), de('templo'))
  const gl = new GLTFLoader(), pd = await gl.loadAsync('/fase1/pedras.glb'), rochas = []
  pd.scene.updateMatrixWorld(true); pd.scene.traverse((o) => { if (o.isMesh) { const nome = o.parent?.name?.startsWith('rocha') ? o.parent.name : o.name; if (!nome.startsWith('rocha')) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale(1 / max(b.max.x - b.min.x, b.max.z - b.min.z), 1 / max(b.max.x - b.min.x, b.max.z - b.min.z), 1 / max(b.max.x - b.min.x, b.max.z - b.min.z)); const m = o.material.clone(); m.roughness = .88; m.metalness = 0; m.metalnessMap = null; m.color.set(0xb8ae9c); vestir(m, { musgo: { cima: .8, base: .1, ruido: 1.5, de: .5 } }); rochas.push(new T.Mesh(g, m)) } })
  const lr = rochas.map(() => []); const pedra = (x, z, s, afunda = .22) => lr[R() * rochas.length | 0].push(pose(x, piso(x, z) - s * afunda, z, s, R() * 6.28, (R() - .5) * .3, (R() - .5) * .3))
  for (const s of SOLIDOS) if (s.tipo === 'rocha') { pedra(s.x, s.z, s.r * 2.5, .18); for (let i = 0; i < 2; i++) { const a = R() * 6.28; pedra(s.x + sin(a) * s.r, s.z + cos(a) * s.r, s.r * .8) } }
  const f = LUGARES.fenda; for (let i = 0; i < 46; i++) { const a = i / 46 * 2 * PI, x = f.x + sin(a) * f.largura * .5, z = f.z + cos(a) * f.vao * .5; if (naFenda(x, z, .2)) pedra(x, z, 1 + R() * 1.3, .5) }
  for (let i = 0; i < 70; i++) { const a = R() * 6.28, r = 38 - R() * R() * 30, x = 54 + sin(a) * r, z = 32 + cos(a) * r; pedra(x, z, .6 + R() * 2.2, .4) }
  for (let i = 0; i < 90; i++) { const a = i / 90 * 6.28, r = 123 + R() * 4; pedra(sin(a) * r, cos(a) * r, 1 + R() * 2.4, .4) }
  rochas.forEach((m, i) => espalhar(m, lr[i], { perto: 130 }))
  // mata baixa, ossos e corais
  const feto = [], osso = [], coral = [[], [], []]
  for (let i = 0; i < 900 && feto.length < 260; i++) { const x = (R() * 2 - 1) * 116, z = (R() * 2 - 1) * 116; if (!bloqueia(x, z, .5) && gasto(x, z) < .1 && normal(x, z).y > .8 && piso(x, z) > 1 && ondas(x * .09, z * .09) > -.1) feto.push(pose(x, piso(x, z) - .05, z, .5 + R() * .6, R() * 6.28)) }
  for (const [x, z, a] of [[-70, 26, .4], [-44, 58, 2], [-76, 40, 1.2], [-28, 28, 2.8]]) osso.push(pose(x, piso(x, z) - .1, z, 1.3, a))
  for (let i = 0; i < 170; i++) { const a = R() * 6.28, r = sqrtR(R) * 35, x = 54 + sin(a) * r, z = 32 + cos(a) * r; if (hypot(x - 54, z - 32) > 5) coral[i % 3].push(pose(x, piso(x, z) - .06, z, .8 + R() * 1.5, R() * 6.28)) }
  espalhar(pecas.feto(), feto, { sombra: false, perto: 80 }); espalhar(pecas.osso(), osso); coral.forEach((l, i) => espalhar(pecas.coral(i), l, { sombra: false }))

  const tap = new Tapete(cena), cache = new Map(), cabe = (x, z) => { const k = Math.round(x * 2) * 4096 + Math.round(z * 2); let v = cache.get(k); if (v === undefined) { const h = piso(x, z); v = h < .9 || naFenda(x, z, .6) ? 0 : (1 - gasto(x, z)) * suave(.9, 2, h); cache.set(k, v) } return v }
  const mancha = (x, z, e, d, a, b) => suave(a, b, ondas(x * e + d, z * e - d)), Rs = sorte(5)
  const mErva = vestir(new T.MeshStandardMaterial({ vertexColors: true, color: new T.Color(1.12, 1.2, .85), roughness: .8, side: T.DoubleSide }), { luzPassa: .55, foge: true, alto: .5, some: [24, 38], vento: .06, pe: .5, varia: .8, cartao: true, raso: true })
  tap.tipo([erva(Rs, 20, .42, .011), erva(Rs, 16, .56, .013), erva(Rs, 22, .30, .010)], mErva, 38, 6, (x, z) => cabe(x, z) * (.45 + .55 * mancha(x, z, .11, 23, -.5, .2)), [.8, 1.6], 15)
  tap.tipo([samambaia(Rs, 9, .5), samambaia(Rs, 11, .7)], M.samambaia, 42, .1, (x, z) => cabe(x, z) * mancha(x, z, .11, 5, .1, .4), [.8, 1.6], 11)
  const mFlor = vestir(new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: T.DoubleSide }), { luzPassa: .7, foge: true, alto: .5, some: [26, 40], vento: .03, raso: true })
  tap.tipo([flor('margarida', Rs), flor('tremoco', Rs)], mFlor, 38, .16, (x, z) => cabe(x, z) * mancha(x, z, .13, 17, .1, .4), [1.1, 1.8], 12)

  // ninhos, petiscos, provas e a roda das seis pedras
  const solta = (o, x, z, a = 0, y = piso(x, z)) => { o.position.set(x, y, z); o.rotation.y = a; o.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true }); grupo.add(o); return o }
  const itens = LUGARES.petiscos.map((p, i) => { const o = solta(pecas.petisco(p.tipo), p.x, p.z, i); o.scale.setScalar(1.5); return o })
  const L = Object.fromEntries(LUGARES.provas.map((p) => [p.id, p])), provas = {
    pedra: solta(pecas.pedraRachada(), L.pedra.x, L.pedra.z, 1.2), tronco: solta(pecas.tronco(), L.tronco.x, L.tronco.z), pira: solta(pecas.pira(), L.pira.x, L.pira.z),
    alvo: solta(pecas.alvo(), L.alvo.x, L.alvo.z, 2.4, piso(L.alvo.x, L.alvo.z) + 4.2), coral: solta(pecas.portaCoral(), L.coral.x, L.coral.z, -PI / 2),
  }
  // o alvo fica no alto de uma coluna, onde só chega quem é alto ou acerta de longe
  const poste = solta(pecas.coluna(false), L.alvo.x, L.alvo.z); poste.scale.set(.75, .81, .75)
  const argolas = [-1, 1].map((s) => { const o = solta(pecas.argola(), f.x, f.z, 0, 6.2); o.position.z += s * 2.2; return o }); provas.fenda = argolas[0]
  const icones = { pedra: 'rugido', tronco: 'forca', fenda: 'voo', alvo: 'arco', pira: 'fogo', coral: 'canto' }, luzes = {}, bola = new T.IcosahedronGeometry(.17, 2)
  LUGARES.provas.forEach((p, i) => {
    const a = PI + (i - 2.5) * .36, x = LUGARES.inicio.x + sin(a) * 8.4, z = LUGARES.inicio.z + cos(a) * 8.4; solta(pecas.placa(icones[p.id]), x, z, a + PI)
    const m = new T.Mesh(bola, new T.MeshStandardMaterial({ color: 0x8a8f86, emissive: 0xffb84a, emissiveIntensity: 0, roughness: .35 })); m.position.set(x, piso(x, z) + 1.86, z); grupo.add(m); luzes[p.id] = m
  })
  const col = SOLIDOS.filter((s) => s.tipo !== 'prova' && s.tipo !== 'cicadacea').map((s) => ({ x: s.x, z: s.z, r: s.r, y1: piso(s.x, s.z) + ({ araucaria: 9, rocha: s.r * 1.3, templo: 10 }[s.tipo] ?? 5) }))
  let rolou = 0
  const feito = {}
  return {
    grupo, M, pecas, chao, agua, itens, provas, colisores: col, tapete: tap, luzes,
    atualizar(dt, t, jogo, cam, dentro) {
      agua.userData.u.dentro.value = dentro ? 1 : 0; plano.ALDEIA.y = max(0, piso(cam.position.x, cam.position.z)); tap.atualizar(cam)
      itens.forEach((o, i) => { o.userData.atualizar?.(dt, t + i); const levado = jogo.coleta === LUGARES.petiscos[i]; o.scale.setScalar(o.scale.x + ((levado ? .01 : 1.5) - o.scale.x) * (1 - exp(-dt * 6))) })
      for (const p of LUGARES.provas) { const tem = jogo.provas.has(p.id); feito[p.id] = (feito[p.id] ?? (tem ? 1 : 0)) + ((tem ? 1 : 0) - (feito[p.id] ?? 0)) * (1 - exp(-dt * 1.6)); const k = feito[p.id]; luzes[p.id].material.emissiveIntensity = k * 2.6; luzes[p.id].scale.setScalar(1 + k * .25) }
      provas.pedra.userData.atualizar?.(dt, t, { quebrada: feito.pedra }); provas.pira.userData.atualizar?.(dt, t, { acesa: feito.pira }); provas.alvo.userData.atualizar?.(dt, t, { acertado: feito.alvo }); provas.coral.userData.atualizar?.(dt, t, { aberta: feito.coral })
      argolas.forEach((o) => o.userData.atualizar?.(dt, t, { passou: feito.fenda }))
      rolou = feito.tronco; provas.tronco.position.z = L.tronco.z + rolou * 7.5; provas.tronco.position.y = piso(L.tronco.x, provas.tronco.position.z); provas.tronco.userData.atualizar?.(dt, t, { rola: rolou * 11 })
    },
  }
}
const sqrtR = (R) => Math.sqrt(R())

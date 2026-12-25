// Página da fase 5: junta luz, ilhota, forte, navios, mar, polvo, Tenaz, regras, herói e raposa num só ciclo.
import * as T from 'three'
import { criarLuz } from './luz5.js'
import { criarImagem } from '../fase1/luz.js'
import { carregarMateriais, uni } from '../fase1/materiais.js'
import { criarCamera } from '../fase1/camera.js'
import { desfaz } from '../fase2/desfaz.js'
import { criarMata5 } from './mata5.js'
import { criarCameraFuga } from './camera5.js'
import { criarPolvo, criarCorrente } from './polvo.js'
import { criarTenaz } from './tenaz.js'
import { criarLugares } from './lugares.js'
import { criarMar } from './mar.js'
import { criarHud } from './hud.js'
import { JogoFase5 } from './jogo.js'
import * as P from './plano.js'
import { ligarMochila } from '../mochila/ligar.js'
import { ligarEntradas } from '../heroi/controlo.js'
import { criarArticulacao } from '../heroi/articula.js'
import { criarPoseAgil } from '../heroi/pose-agil.js'
import { carregarHeroi, VISUAL } from '../heroi/heroi.js'
import { carregarRaposa } from '../companheiro/raposa.js'
import { preferencias, ler } from '../conforto/regras.js'
import { ligarGuia } from '../conforto/ligar.js'
import { Passeio, retomar, SAVE } from './ritmo.js'

const { min, max, abs, exp, atan2, sin, cos, sqrt, PI } = Math, IDADE = 2
const abre = document.getElementById('abre'), corte = document.getElementById('corte'), passoTexto = document.getElementById('passo'), diz = (t, p) => { passoTexto.textContent = t; abre.style.setProperty('--p', p + '%') }, folga = () => new Promise((r) => setTimeout(r))
const tela = document.getElementById('tela'), renderer = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', stencil: false })
renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.info.autoReset = false
const cena = new T.Scene(), luz = criarLuz(cena, renderer); diz('Juntando as nuvens', 12)
const chegaHeroi = carregarHeroi(renderer, IDADE), chegaRaposa = carregarRaposa().catch((e) => { console.warn('raposa', e); return null })
const M = await carregarMateriais(renderer); diz('Pondo as redes a secar', 35); await folga()
const mata = await criarMata5(cena, M); diz('Encalhando os navios', 55); await folga()
const lugares = criarLugares(T, M, mata.pecas); cena.add(lugares.grupo); diz('Levantando a ressaca', 72); await folga()
const mar = criarMar(T, M); cena.add(mar.grupo); const polvo = criarPolvo(), tenaz = criarTenaz(), corrente = criarCorrente(150, .42), presa = criarCorrente(110, .42); cena.add(polvo.grupo, tenaz.grupo, corrente.malha, presa.malha)
const heroi = await chegaHeroi, raposa = await chegaRaposa; diz('Acordando quem dorme', 88); desfaz(mata.grupo); desfaz(lugares.grupo)
// A pinça, a corrente e o tentáculo podem cobrir o corpo inteiro ao bater. Dissolve só a parte entre
// a lente e a silhueta do menino, sem alterar a malha ou o alcance do golpe.
const protecao = { value: new T.Vector3() }
const tratados = new Set()
function protegerMenino(obj) {
  const m = obj.material
  if (!m?.isMeshStandardMaterial || tratados.has(m)) return
  tratados.add(m)
  const anterior = m.onBeforeCompile, chave = m.customProgramCacheKey()
  m.customProgramCacheKey = () => chave+'|visibilidade5'
  m.onBeforeCompile = function(shader,gl) {
    anterior.call(this,shader,gl)
    shader.uniforms.menino5 = protecao
    shader.fragmentShader = 'uniform vec3 menino5;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
      #include <clipping_planes_fragment>
      if(vViewPosition.z < menino5.z+.24) {
        vec2 delta = vViewPosition.xy * (menino5.z/max(.01,vViewPosition.z)) - menino5.xy;
        delta.y -= clamp(delta.y,-.48,.46);
        float borda5 = smoothstep(.34,.66,length(delta));
        float grao5 = fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if (borda5 < grao5) discard;
      }`)
  }
}
tenaz.grupo.traverse(protegerMenino)
protegerMenino(corrente.malha)
protegerMenino(polvo.bracos)
const colisores = [...mata.colisores, ...lugares.colisores], jogo = new JogoFase5({ colisores }), pref = preferencias(), hud = criarHud(document.getElementById('hud'), pref), passeio = new Passeio(jogo, pref)
const retomou = pref.iniciado && retomar(passeio, ler(SAVE))
const chaoCam = (x, z) => z < -60 ? Math.hypot(x - P.TORRE.x, z - P.TORRE.z) < P.TORRE.r + 1 ? P.TORRE.y : P.altura(x, z) : max(P.altura(x, z), abs(x) < 3.2 && z < 42 && z > 24 ? P.ILHOTA.y : -9)
const vista = criarCamera(tela, colisores, chaoCam, null, 2.4), { cam } = vista, corre = criarCameraFuga(cam), treme = (q) => { if (!pref.calmo) corre.tremer(q) }, imagem = criarImagem(renderer, cena, cam)
cena.add(heroi.modelo); heroi.cana(false); heroi.modelo.traverse((o) => { if (o.isMesh) o.castShadow = true }); const corpo = criarArticulacao(heroi), agil = criarPoseAgil(heroi)
const NL = 6, pontos = Array.from({ length: NL }, () => { const l = new T.PointLight(0xffa04a, 0, 9, 1.8); cena.add(l); return l }), acesas = lugares.luzes.map((l) => ({ ...l, p: new T.Vector3(l.x, l.y, l.z), alc: l.alcance ?? 11 }))

// ---- sombra redonda que avisa onde cai o tentáculo ou a pinça
const mAviso = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { u: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `
  varying vec2 q;
  uniform float u,t;
  void main(){
    float r=length(q);
    float sombra=(1.-smoothstep(.7,1.,r))*mix(.48,.78,u);
    float orla=1.-smoothstep(.025,.065,abs(r-.93));
    float pulso=1.-smoothstep(.018,.056,abs(r-mix(.89,.22,u)));
    float sinal=max(orla*(.81+.16*sin(t*16.)),pulso);
    vec3 cor=mix(vec3(.025,.012,.04),vec3(1.35,.49,.075),sinal);
    gl_FragColor=vec4(cor,max(sombra,sinal));
  }` })
const avisos = Array.from({ length: 4 }, () => { const x = new T.Mesh(new T.CircleGeometry(1, 40), mAviso()); x.rotation.order = 'YXZ'; x.renderOrder = 6; x.visible = false; cena.add(x); return x })
// ---- chamas dos braseiros: cartões virados para a câmera
const fogos = lugares.luzes.filter((l) => l.fogo), chamas = new T.InstancedMesh(new T.PlaneGeometry(1.0, 1.7).translate(0, .62, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: uni.t }, vertexShader: 'varying vec2 q; varying float k; void main(){ q=uv; vec3 c=instanceMatrix[3].xyz; k=c.x+c.z; vec3 d=normalize(vec3(cameraPosition.x-c.x,0.,cameraPosition.z-c.z)); gl_Position=projectionMatrix*viewMatrix*vec4(c+vec3(d.z,0.,-d.x)*position.x+vec3(0.,position.y,0.),1.); }', fragmentShader: `varying vec2 q; varying float k; uniform float t; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  void main(){ float y=q.y, m=n(vec2(q.x*4.+k,y*3.-t*2.6))*.6+n(vec2(q.x*9.,y*7.-t*4.4+k))*.4; float x=(q.x-.5+(m-.5)*.34*y)*2.; float l=mix(.62,.05,pow(y,.75))*smoothstep(0.,.10,y); float f=smoothstep(l,l*.35,abs(x))*smoothstep(1.,.35,y+(m-.5)*.7); gl_FragColor=vec4(mix(vec3(1.7,.32,.04),vec3(3.,1.7,.62),smoothstep(.35,1.,f)*(1.-y*.7))*f,1.); }` }), Math.max(1, fogos.length)); fogos.forEach((l, i) => chamas.setMatrixAt(i, new T.Matrix4().makeTranslation(l.x, l.fogo, l.z))); chamas.count = fogos.length; chamas.frustumCulled = false; chamas.renderOrder = 7; cena.add(chamas)
// Lascas com espessura e pontas desiguais. Água, poeira e faíscas dividem um lote.
const NP = 300, gs = []
const fibra = new T.BoxGeometry(1,1,1)
const vertices = fibra.attributes.position
for (let i=0;i<vertices.count;i++) {
  const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i)
  vertices.setXYZ(i,x*(1-.65*z)+.12*z,y,z+x*.25+y*.11)
}
fibra.computeVertexNormals()
const lascas = new T.InstancedMesh(fibra,new T.MeshStandardMaterial({roughness:.94}),NP)
lascas.frustumCulled = false
// Atribui instanceColor antes de compileAsync para o primeiro impacto
// reutilizar o mesmo programa da GPU, mesmo sem lascas na vila.
lascas.setColorAt(0, new T.Color())
lascas.count = 0
const respingo = new T.BufferGeometry()
const locais = new T.BufferAttribute(new Float32Array(3*NP),3).setUsage(T.DynamicDrawUsage)
const dados = new T.BufferAttribute(new Float32Array(3*NP),3).setUsage(T.DynamicDrawUsage)
respingo.setAttribute('position',locais)
respingo.setAttribute('gota',dados)
respingo.setDrawRange(0,0)
const gotas = new T.Points(respingo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
    attribute vec3 gota;
    varying vec2 efeito;
    void main(){
      vec4 v=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*v;
      gl_PointSize=clamp(gota.z*projectionMatrix[1][1]/max(.5,-v.z),1.,22.);
      efeito=gota.xy;
    }`,
  fragmentShader:`
    varying vec2 efeito;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float r=length(p);
      vec3 cor=vec3(.39,.28,.2);
      float op=.34*(1.-smoothstep(.0,1.,r));
      if(efeito.x>.5){
        float brilho=1.-smoothstep(.03,.46,length(p+vec2(.26,.32)));
        cor=mix(vec3(.12,.28,.31),vec3(.86,1.,.98),brilho+.48*r);
        op=(.4+.5*brilho)*(1.-smoothstep(.58,1.,r));
      }
      if(efeito.x>1.5){
        cor=mix(vec3(1.,.31,.04),vec3(3.,1.9,.55),1.-smoothstep(.1,.6,r));
        op=1.-smoothstep(.12,1.,r);
      }
      gl_FragColor=vec4(cor,op*efeito.y);
    }`
}))
gotas.frustumCulled=false
cena.add(lascas,gotas)
let grao=52
const sorte=()=> (grao=(Math.imul(grao,1664525)+1013904223)>>>0)/4294967296
function solta(tipo,p,n,f=4) {
  for(let i=0;i<n && gs.length<NP;i++){
    const a=sorte()*2*PI,v=f*(.3+sorte()*.7)
    gs.push({tipo,x:p.x+sorte()-.5,y:p.y+.15+sorte()*.36,z:p.z+sorte()-.5,
      vx:cos(a)*v*.6,vy:v*(.6+sorte()*.6),vz:sin(a)*v*.6,r:sorte()*6,g:sorte()*19-9,
      s:.6+sorte()*.75,vida:(tipo==='ouro' ? .36:.68)+sorte()*.32})
  }
}
const mg=new T.Matrix4(),qg=new T.Quaternion(),eg=new T.Euler(),pg=new T.Vector3(),sg=new T.Vector3(),cg=new T.Color()
function voarGotas(dt) {
  let k=0, l=0
  for(let i=gs.length-1;i>=0;i--){
    const g=gs[i]
    if((g.vida-=dt)<=0){ gs.splice(i,1);continue }
    g.vy-=12*dt;g.x+=g.vx*dt;g.y+=g.vy*dt;g.z+=g.vz*dt;g.r+=g.g*dt
    const fade=min(1,g.vida*4),s=g.s*fade
    if(g.tipo==='lasca'){
      mg.compose(pg.set(g.x,g.y,g.z),qg.setFromEuler(eg.set(g.r,g.r*1.3,g.g)),sg.set(.033*s,.012*s,.19*s))
      lascas.setMatrixAt(l,mg)
      lascas.setColorAt(l++,cg.setRGB(.22,.094,.035).multiplyScalar(g.s))
    }else{
      const tipo=g.tipo==='ouro'?2:g.tipo==='agua'?1:0
      locais.setXYZ(k,g.x,g.y,g.z)
      dados.setXYZ(k++,tipo,fade,g.s*(tipo===0?78:tipo===1?25:19))
    }
  }
  lascas.count=l
  if(l) lascas.instanceMatrix.needsUpdate=lascas.instanceColor.needsUpdate=true
  respingo.setDrawRange(0,k)
  if(k) locais.needsUpdate=dados.needsUpdate=true
}

const mochila = await ligarMochila({ fase: 5, cena, jogo, plano: P, guia: passeio, tela, save: SAVE, retomou })
let entradas = ligarEntradas(window), voltar = false, congelado = false; const teclas = new Set()
addEventListener('keydown', (e) => { teclas.add(e.code); if (e.repeat) return; if (e.code === 'KeyR') voltar = true }); addEventListener('keyup', (e) => teclas.delete(e.code)); addEventListener('blur', () => teclas.clear()); vista.por(jogo.mov.angulo + PI, .02)
const conforto = ligarGuia(passeio, tela, () => { entradas.desligar(); entradas = ligarEntradas(window); teclas.clear(); voltar = false }, () => vista.por(P.INICIO.rumo + PI, .02))
let escala = 1, larg = 0, alt = 0
function medir() { const r = min(devicePixelRatio, 1.5) * escala, w = max(320, innerWidth * r | 0) & ~1, h = max(200, innerHeight * r | 0) & ~1; if (w === larg && h === alt) return; larg = w; alt = h; renderer.setSize(w, h, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); imagem.tamanho(w, h); if (congelado) imagem.desenhar(tempo, jogo.modo === 'pe' && !combate ? vista.dist : corre.dist) }
addEventListener('resize', medir); medir()

const olhoRaposa = { get pos() { return jogo.mov.pos }, get angulo() { return jogo.mov.angulo }, get noChao() { return jogo.mov.noChao }, get velocidade() { return jogo.mov.velocidade }, get vy() { return jogo.mov.vy }, get vx() { return jogo.mov.vx }, get vz() { return jogo.mov.vz }, nadando: false, galeria: { bloqueado: (x, z) => jogo.mov.bloqueado(x, z, jogo.mov.pos.y) }, piso: (x, z) => jogo.mov.piso(x, z, jogo.mov.pos.y + .4), get estado() { return jogo.mov.estado }, get agil() { return null } }
// Na fuga a raposa vai à frente e mostra o que fazer: desvia-se, salta os vãos e os obstáculos.
const guiaFuga = { lado: 0, s: 0 }
function raposaFoge(dt) {
  const c = jogo.corrida, g = raposa.guia, s = min(P.FIM, c.s + (c.trecho.camera === 'frente' ? 1.1 : 2.3)); let quer = c.lado > 0 ? -.95 : .95, salta = 0
  for (const o of P.OBSTACULOS) { const d = o.s - s; if (o.tipo === 'desviar' && d > -1.4 && d < 5) quer = -o.lado * 1.15; if (o.tipo === 'saltar' && abs(d) < 1.7) salta = max(salta, cos(d / 1.7 * PI / 2) * 1.05) }
  for (const [a, b] of P.VAOS) { const m = (a + b) / 2, l = (b - a) / 2 + 1.1; if (abs(s - m) < l) salta = max(salta, (1 - ((s - m) / l) ** 2) * 1.25) }
  // Mostra a faixa segura antes da batida, inclusive na troca de câmera.
  for (const alvo of P.GOLPES) {
    const falta = alvo.s - s
    if (falta > -2.6 && falta < 6) quer = -Math.sign(alvo.lado) * 1.15
  }
  if (abs(s - guiaFuga.s) > 6) guiaFuga.lado = quer; guiaFuga.s = s; guiaFuga.lado += (quer - guiaFuga.lado) * (1 - exp(-dt * 4.5)); const p = P.fuga(s, guiaFuga.lado)
  Object.assign(g.pos, { x: p.x, y: p.y + salta, z: p.z }); g.angulo = p.rumo; g.estado = salta > .12 ? 'saltar' : 'correr'; g.ritmo = 3.1; g.fracaoSalto = salta > .12 ? .5 : 1; g.visivel = true; g.presenca = 1; g.subida = 0; g.tempo += dt
}
const fingido = { agil: { modo: null, correndo: false, progresso: 0, lado: 1, impulso: null }, noChao: true, tempo: 0, vy: 0, velocidade: 0, angulo: 0 }

let combate = false
const tinta = new T.Vector3()
let tempo = 0, antes = { chao: true, vy: 0, saltos: 0, angulo: jogo.mov.angulo }, gesto = null, resta = 0, derrapava = false, quieto = 0, triangulos = 0, chamadas = 0, modoAntes = 'pe', veu = 0, tontura = 0, pego = 0, bracoSolto = false
const fazer = (n) => { gesto = n; resta = heroi.duracao(n); quieto = 0 }, foco = new T.Vector3(), a0 = new T.Vector3(), a1 = new T.Vector3(), boia = new T.Vector3()
function quadro(dt, desenhar = true) {
  if (mochila.passo(dt)) return
  dt = min(dt, .05); passeio.tempo(dt); conforto(); congelado = !!passeio.tela && triangulos > 0; if (congelado) { hud.congelar(passeio.som, passeio.tela === 'lago'); passeio.som = ''; return }
  tempo += dt; const e = entradas.ler(), m = jogo.mov, p = m.pos; e.agir = teclas.has('KeyF'); e.deslizar = teclas.has('ShiftLeft') || teclas.has('ShiftRight') || teclas.has('KeyC') || !!e.deslizar; if (voltar) { e.voltar = true; voltar = false }
  jogo.passo(dt, e, combate ? corre.az : vista.az); passeio.observar(dt); if (passeio.festa) { passeio.festa = false; heroi.expressao('feliz'); setTimeout(() => heroi.expressao(null), 2600) } const { modo } = jogo, fuga = modo === 'fuga', apanhado = modo === 'apanhado', cenaP = modo === 'cena', mexe = e.x || e.z || fuga
  if (modo !== modoAntes) { if (fuga) { corre.novo(); if (modoAntes !== 'cena' && tempo > .1) veu = 1 } if (cenaP) corre.novo(); if (modo === 'pe') { vista.por(modoAntes === 'fuga' ? m.angulo + PI : vista.az, .24); veu = 1 } modoAntes = modo; antes.angulo = m.angulo }
  veu = max(0, veu - dt * 1.5); corte.style.opacity = min(1, veu * 1.5)
  for (const v of jogo.eventos) {
    polvo.evento?.(v, jogo); tenaz.evento(v, jogo); mar.evento?.(v, jogo)
    if (v.tipo === 'golpe') { const g = P.GOLPES[v.indice], q = P.fuga(g.s, g.lado); solta('lasca', q, 12, 5); solta('agua', q, 20, 6); treme(1) }
    if (v.tipo === 'partiu') { const q = P.fuga(v.s, 0); solta(v.s > 309 ? 'po' : 'lasca', q, 22, 5) }
    if (v.tipo === 'tropeca') { tontura = .9; treme(.8) } if (v.tipo === 'agarra') { treme(1.3); solta('agua', p, 26, 6) }
    if (v.tipo === 'tesouro' || v.tipo === 'conchinha') solta('ouro', { x: p.x, y: p.y + .8, z: p.z }, 7, 3); if (v.tipo === 'pisada') { solta('ouro', p, 26, 6); treme(1) }
    if (['torre', 'pisada', 'solta', 'arco'].includes(v.tipo)) { heroi.expressao('feliz'); setTimeout(() => heroi.expressao(null), 2400) } if (v.tipo === 'agarra' || v.tipo === 'acorda') { heroi.expressao('surpresa'); setTimeout(() => heroi.expressao(null), 2000) } if (v.tipo === 'fim') fazer('festejar')
  }
  jogo.eventos.length = 0

  // corpo do menino
  const pisa = m.noChao, aterrou = m.noChao && !antes.chao ? max(0, -antes.vy) : 0
  if (mexe || !pisa || apanhado || cenaP) { if (gesto !== 'travar' || !m.derrapa || fuga) gesto = null; quieto = 0 } else if (aterrou > 1.5) fazer('aterrar'); else if (m.derrapa && !derrapava) fazer('travar'); else if (!gesto && (quieto += dt) > 8) fazer(Math.random() < .6 ? 'olhar' : 'espreguicar')
  derrapava = m.derrapa; if (gesto && (resta -= dt) <= 0) gesto = null
  const nome = apanhado ? 'parado' : cenaP ? 'parado' : gesto ?? m.estado, ritmo = VISUAL[IDADE].passo[nome]; let giro = m.angulo - antes.angulo; giro = dt ? atan2(sin(giro), cos(giro)) / dt : 0
  agil.restaurar(); corpo.restaurar(); heroi.estado(nome, nome === 'saltar' && m.saltos !== antes.saltos); heroi.modelo.position.set(p.x, p.y, p.z); heroi.modelo.rotation.set(0, m.angulo, 0, 'YXZ')
  const mole = heroi.atualizar(dt, ritmo && !gesto ? min(fuga ? 1.9 : 1.5, max(.55, m.velocidade / ritmo)) : 1, gesto ? cam : null, { velocidade: m.velocidade, giro: fuga ? giro + jogo.corrida.lateral * .5 : giro, noChao: m.noChao, vy: m.vy, fracaoSalto: m.fracaoSalto, acelera: m.acelera, derrapa: m.derrapa, aterrou })
  const incl = fuga ? (jogo.corrida.lateral ?? 0) * .045 : 0, lado = 1 - mole.achata * .5; tontura = max(0, tontura - dt); heroi.modelo.rotation.set(mole.inclinaX + (fuga ? .08 + .32 * sin(min(1, tontura) * PI) : 0), m.angulo, mole.inclinaZ + incl, 'YXZ'); heroi.modelo.scale.set(lado, 1 + mole.achata, lado)
  pego += ((apanhado ? 1 : 0) - pego) * (1 - exp(-dt * 12))
  if (pego > .02) { // suspenso pelo tentáculo, a espernear
    agil.restaurar(); corpo.guardar(); bracoSolto = true; const w = tempo * 13; corpo.inclinar(corpo.tronco, .22 * pego, .15 * sin(w * .5) * pego, 0)
    for (const { s, braco, manga, cotovelo, coxa, joelho } of corpo.lados) { corpo.apontar(braco, s * .75, .75 + .3 * sin(w + s), .25, pego, manga); corpo.apontar(cotovelo, s * .2, 1, .3 * sin(w * 1.3 + s), pego); corpo.apontar(coxa, s * .2, -.8, .55 * sin(w + s * 1.6), pego); corpo.apontar(joelho, s * .05, -1, -.6 + .4 * sin(w + s), pego) } corpo.limitar(dt); heroi.modelo.rotation.z += .28 * sin(tempo * 7) * pego
  } else {
    if (bracoSolto) { corpo.esquecer(); bracoSolto = false } const c = jogo.corrida; Object.assign(fingido, { noChao: m.noChao, vy: m.vy, velocidade: m.velocidade, angulo: m.angulo, tempo }); fingido.agil.correndo = fuga && !tontura; fingido.agil.modo = fuga && c.desliza > .02 ? 'deslizar' : null; agil.animar(fingido, dt)
  }
  if (raposa) { if (fuga || apanhado) raposa.guia.passo = raposaFoge; else delete raposa.guia.passo; raposa.atualizar(dt, olhoRaposa, heroi, false) }
  antes = { chao: m.noChao, vy: m.vy, saltos: m.saltos, angulo: m.angulo }

  // bichos e correntes
  foco.set(p.x, p.y + 1, p.z); const naTorre = p.z > -135 && p.z < -60 && p.x < -10; polvo.atualizar(tempo, dt, jogo, foco); tenaz.grupo.visible = jogo.corrida.s > 300 || jogo.feitos.has('torre'); if (tenaz.grupo.visible) tenaz.atualizar(tempo, dt, jogo, foco)
  const b = jogo.polvo, livre = jogo.solta ?? 0; a1.copy(polvo.linha[4][14]); const puxa = jogo.feitos.has('molinete')
  if (naTorre) { tenaz.presilha(a0); corrente.malha.visible = livre < .98; boia.copy(a1).lerp(a0, .0); boia.y -= livre * 14; a0.y -= livre * 4; corrente.por(a0, boia, 1.5 + livre * 5) } else { corrente.malha.visible = p.z > -120 && !jogo.feitos.has('torre'); a0.set(P.MOLINETE.x, P.ILHOTA.y + 1.0, P.MOLINETE.z - .9); if (!puxa) a1.set(-3, -1.5, 8); corrente.por(a0, a1, puxa ? .8 : .25) }
  presa.malha.visible = livre < .5 && !naTorre && puxa; if (presa.malha.visible) { const c = P.fuga(P.FIM); a0.set(c.x, c.y - 1, c.z); a0.sub(a1).setLength(min(38, a0.length())).add(a1); a0.y = -1.4; presa.por(a1, a0, -.4) }
  avisos.forEach((x, i) => { let q = jogo.tentaculos[i], r = 1.45; if (i === 3) { q = jogo.pinca; r = 1.75; if (q?.fase !== 'aviso' || !jogo.feitos.has('lanterna') || jogo.pisadas === 3) q = null } x.visible = !!q && q.fase === 'aviso'; if (!x.visible) return; const y = (i === 3 ? P.TORRE.y : q.y) + .045; x.position.set(q.x, y, q.z); const f = i === 3 ? null : P.fuga(q.s); x.rotation.set(-PI / 2 + (f ? -f.inclina * -1 : 0), f ? f.rumo + PI : 0, 0); x.scale.setScalar(r); x.material.uniforms.u.value = q.t; x.material.uniforms.t.value = pref.calmo ? 0 : tempo })
  voarGotas(dt)

  // câmera, luz e cenário
  const torre = modo==='pe' && jogo.feitos.has('lanterna') && jogo.desfecho<5.55
  if (torre || (combate && jogo.pisadas===3)) corre.torre(dt,tempo,jogo,vista,e)
  else if (cenaP) corre.cena(dt, tempo, jogo, jogo.cena / 5); else if (fuga) corre.fuga(dt, tempo, jogo); else if (apanhado) corre.agarrado(dt, tempo, p); else { if (jogo.feitos.has('torre') && !jogo.feitos.has('fim')) e.inclina = .30; vista.atualizar(dt, m, modo, e) }
  if (combate && !torre) corre.sair()
  combate = torre
  hud.atualizar(jogo,dt,combate ? corre.az : vista.az,cam)
  if (passeio.som) { hud.tocar(passeio.som); passeio.som = '' }
  // No resgate a volta do tentáculo deve continuar visível na cintura.
  if (apanhado) protecao.value.set(0,0,-1)
  else protecao.value.set(p.x,p.y+.74,p.z).applyMatrix4(cam.matrixWorldInverse).negate()
  const sol = jogo.sol ?? 0; uni.t.value = tempo; uni.eu.value.copy(heroi.modelo.position); luz.atualizar(tempo, dt, heroi.modelo.position, cam, sol); imagem.fim.tinta.value.lerp(tinta.copy(luz.at.tinta).multiplyScalar(.78 + .22 * pref.brilho / 100), 1 - exp(-dt * 4)); imagem.fim.forca.value = pref.calmo ? 0 : (fuga ? .55 : .9) * pref.desfoque / 100
  mata.atualizar(tempo, cam, alt, sol); lugares.atualizar(tempo, dt, jogo); mar.atualizar(tempo, dt, jogo, cam)
  for (const l of acesas) l.d = l.ligada && !l.ligada(jogo) ? 1e9 : l.p.distanceToSquared(heroi.modelo.position) / (l.alc * l.alc); acesas.sort((x, y) => x.d - y.d)
  pontos.forEach((l, i) => { const a = acesas[i]; if (!a || a.d > 1e6) { l.intensity *= .9; return } if (!l.position.equals(a.p)) { l.position.copy(a.p); l.intensity = 0; l.color.set(a.cor ?? 0xffa04a); l.distance = a.alc } const q = 7 * min(3, a.forca ?? 1) * (.9 + (pref.calmo ? 0 : .1) * sin(tempo * 7 + i * 3) * sin(tempo * 3.1 + i)); l.intensity += (q * T.MathUtils.smoothstep(2.6 - sqrt(a.d), 0, .8) - l.intensity) * (1 - exp(-dt * 6)) })
  if (desenhar) { renderer.info.reset(); imagem.desenhar(tempo, modo === 'pe' && !combate ? vista.dist : corre.dist); triangulos = renderer.info.render.triangles; chamadas = renderer.info.render.calls }
}
diz('Pronto', 100); quadro(1 / 60); tenaz.grupo.visible = true; await renderer.compileAsync(cena, cam); quadro(1 / 60)
abre.classList.add('sai'); setTimeout(() => abre.remove(), 1300); if (!passeio.tela) tela.focus()

let ant = performance.now(), media = 14, conta = 0
renderer.setAnimationLoop((agora) => { const d = agora - ant; ant = agora; if (window.jogo?.pausa) return; quadro(d / 1000); if (congelado) return; if (d < 200) media += (d - media) * .03; if (++conta > 90) { if (media > 17.8 && escala > .62) { escala = max(.62, escala * .92); conta = 0; medir() } else if (media < 12.5 && escala < 1) { escala = min(1, escala * 1.05); conta = 0; medir() } } })
if (import.meta.env.DEV) window.jogo = { quadro, jogo, passeio, vista, corre, cam, cena, renderer, luz, imagem, mata, lugares, mar, polvo, tenaz, heroi, raposa, P, T, pausa: false, get medida() { return { fps: 1000 / media, escala, larg, alt, triangulos, chamadas } } }

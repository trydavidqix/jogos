import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { carregarHeroi, ROUPAS, VISUAL } from './heroi/heroi.js';
import { criarCana } from './heroi/cana.js';
import { Evolucao, IDADES } from './heroi/evolucao.js';
import { ligarEntradas, Movimento } from './heroi/controlo.js';
import { criarCenario } from './bancada/cenario.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { criarPainel } from './sistemas/painel.js';
import './sistemas/painel.css';

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

const cena = new THREE.Scene();
const FUNDO = new THREE.Color('#5b3d2a');
cena.background = FUNDO;
cena.fog = new THREE.Fog(FUNDO, 9, 30);
const pm = new THREE.PMREMGenerator(renderer);
cena.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
cena.environmentIntensity = 0.34;

const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 40);
camera.position.set(1.1, 1.15, 4.0);
const orbita = new OrbitControls(camera, renderer.domElement);
orbita.target.set(0, 0.58, 0);
Object.assign(orbita, { enableDamping: true, enablePan: false, minDistance: 0.6, maxDistance: 7, maxPolarAngle: 1.53 });

const sol = new THREE.DirectionalLight('#ffd9a8', 3.3);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -1.7, right: 1.7, top: 1.8, bottom: -1.0, near: 0.5, far: 9 });
sol.shadow.radius = 5; sol.shadow.bias = -0.0003; sol.shadow.normalBias = 0.006;
const recorte = new THREE.DirectionalLight('#a9cfff', 2.0);
const enche = new THREE.DirectionalLight('#ffd9c0', 0.35);
cena.add(sol, sol.target, recorte, recorte.target, enche, enche.target);

const cenario = criarCenario({ anisotropia: renderer.capabilities.getMaxAnisotropy() });
cena.add(cenario.grupo);

const evo = new Evolucao();
let heroi, cana, painel, trocando = false;
const mov = new Movimento({ raio: 4.5 }), ALTURA_SALTO = { 1: 0.36, 2: 0.5, 3: 0.58, 4: 0.64 };
const entradas = ligarEntradas(window);

let forcado = null; // animacao pedida pelos botoes, ate o jogador mexer
const ACOES = [
  { id: 'argila', nome: 'Com / sem textura' }, { id: 'rosto', nome: 'Ver o rosto' }, { id: 'corpo', nome: 'Ver o corpo' },
  { id: 'sorrir', nome: 'Sorrir' }, { id: 'abrir', nome: 'Abrir a boca' }, { id: 'feliz', nome: 'Rir' }, { id: 'surpreso', nome: 'Surpreso' }, { id: 'piscar', nome: 'Piscar um olho' }, { id: 'bravo', nome: 'Bravo' }, { id: 'triste', nome: 'Triste' },
  { id: 'dedos', nome: 'Mexer os dedos' }, { id: 'bracos', nome: 'Abrir os braços' }, { id: 'pes', nome: 'Mexer os pés' }, { id: 'saltar', nome: 'Pular' },
  { id: 'parado', nome: 'Parado' }, { id: 'andar', nome: 'Andar' }, { id: 'correr', nome: 'Correr' }, { id: 'acenar', nome: 'Acenar' }, { id: 'festejar', nome: 'Festejar' }, { id: 'olhar', nome: 'Olhar em volta' }, { id: 'espreguicar', nome: 'Espreguiçar' }, { id: 'pescar', nome: 'Pescar' }]
const CARAS = ['feliz', 'surpreso', 'piscar', 'sorrir', 'abrir', 'bravo', 'triste'];
let foco = null;
// gesto que toca uma vez e devolve o comando ao movimento
let argila = true, derrapava = false; // textura de lado enquanto se afina o esqueleto e o movimento
let pular = 0, gesto = null, resta = 0, quieto = 0, antes = { chao: true, vy: 0, saltos: 0, angulo: 0, estado: 'parado' };
function fazer(nome) { gesto = nome; resta = heroi.duracao(nome); quieto = 0; }
const DE_ROUPA = ['casaco', 'calcas', 'tenis', 'colete', 'detalhe']; // cores da roupa original, sem efeito com outra vestida
async function vestir(id) {
  const h = heroi; try { await h.vestir(id); } catch (erro) { console.error('A roupa nao carregou.', erro); }
  if (h === heroi) { if (argila) agir('argila'); montarPainel(); }
}
function agir(id) {
  if (id.startsWith('roupa:')) { vestir(id.slice(6)); return; }
  if (id === 'argila') { argila = !argila; heroi.argila(argila); return; }
  if (CARAS.includes(id)) { heroi.expressao(id); return; }
  if (id === 'rosto' || id === 'corpo') { foco = id; return; }
  if (id === 'pescar') { pescar(); return; }
  largarPesca();
  heroi.expressao(null);
  gesto = null; resta = 0;
  if (id === 'saltar') { forcado = null; pular = 1; return; }
  if (['acenar', 'festejar', 'mostrar', 'olhar', 'espreguicar', 'bracos', 'dedos', 'pes'].includes(id)) { forcado = null; heroi.estado('parado'); fazer(id); return; }
  forcado = id === 'parado' ? null : id;
}

// ---- pescar: lanca, espera, o peixe puxa, recolhe e ganha XP
let pesca = null, tp = 0, morde = 0, bonus = 0;
function largarPesca() { if (!pesca) return; pesca = null; cana.recolher(); if (['lancar', 'esperar', 'puxar'].includes(forcado)) forcado = null; }
function pescar() {
  if (trocando || !mov.noChao) return;
  if (!pesca) { pesca = 'lancar'; tp = 0; bonus = 0; heroi.expressao(null); heroi.estado('parado'); forcado = 'lancar'; cana.soltar(); return; }
  if (pesca === 'puxar') { bonus = 40; tp = Math.max(tp, 1.5); } else if (pesca === 'esperar') largarPesca(); // recolheu cedo demais
}
function passoPesca(dt) {
  if (!pesca) return 0;
  tp += dt;
  if (pesca === 'lancar') {
    if (tp > 0.70 && cana.fase === 'solta') cana.largar(mov.angulo, 1.5 * VISUAL[heroi.idade].escala + 0.5);
    if (tp > 1.30) { pesca = 'esperar'; forcado = 'esperar'; tp = 0; morde = 1.6 + Math.random() * 1.8; }
    return 0;
  }
  if (pesca === 'esperar') { if (tp > morde) { pesca = 'puxar'; forcado = 'puxar'; tp = 0; } return 0.12; }
  if (tp > 2.0) { largarPesca(); fazer('mostrar'); if (evo.ganhar(20 + bonus).subiu) trocar(evo.idade); return 0; }
  return 0.75 + 0.25 * Math.sin(tp * 11);
}

function montarPainel() {
  let pronto = false; // o painel repoe as cores guardadas ao nascer
  const cores = VISUAL[heroi.idade].cores, outras = (ROUPAS[heroi.idade] ?? []).filter((r) => r.id !== heroi.roupa).map((r) => ({ id: `roupa:${r.id}`, nome: `Vestir: ${r.nome}` })), recolhido = painel?.recolhido;
  painel?.desligar();
  for (const c of cores) heroi.cor(c.chave, c.valor);
  painel = criarPainel(document.querySelector('#painel'), { cores, acoes: [...outras, ...ACOES], idades: IDADES, chaveCores: `heroi-cores-v3-idade${heroi.idade}`, ...(recolhido === undefined ? {} : { recolhido }),
    aoMudarCor: (c, h) => { heroi.cor(c, h); if (pronto && argila) agir('argila'); }, // para ver a cor escolhida
    aoAgir: agir, aoIdade: (id) => { if (!trocando) { evo.escolher(id); trocar(id); } } });
  document.querySelectorAll('#painel .heroi-grupo').forEach((g, i) => { g.hidden = heroi.roupa !== 'original' && DE_ROUPA.includes(cores[i].chave); });
  pronto = true; painel.definirProgresso(evo.progresso());
}
let xpSeguro = evo.xp; // ultimo XP com o modelo certo no ecra
evo.aoMudar(() => { if (evo.idade === heroi?.idade) xpSeguro = evo.xp; painel?.definirProgresso(evo.progresso()); });

let cresce = 1; // 0..1: o heroi novo incha ate ao tamanho certo
async function trocar(id) {
  if (trocando || heroi?.idade === id) return;
  trocando = true;
  if (heroi) largarPesca(); // o peixe da idade anterior nao conta para a nova
  try {
    const novo = await carregarHeroi(renderer, id);
    if (heroi) { cana.desligar(); heroi.desligar(); cresce = 0; }
    heroi = novo; if (heroi.roupa !== 'original') argila = false; heroi.argila(argila); Object.assign(mov, VISUAL[id].anda, { altura: ALTURA_SALTO[id] }); cena.add(heroi.modelo); cana = criarCana(cena, heroi);
    montarPainel();
    xpSeguro = evo.xp; gesto = null; if (cresce === 0) fazer('festejar');
  } catch (erro) {
    if (!heroi) throw erro;
    console.error('A idade nova nao carregou; fica a anterior.', erro);
    evo.repor(xpSeguro);
  } finally { trocando = false; }
  if (evo.idade !== heroi.idade) trocar(evo.idade);
}
await trocar(evo.idade);

// lente de miniatura: so o heroi fica nitido
const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
const lente = new BokehPass(cena, camera, { focus: 4, aperture: 0.0012, maxblur: 0.006 });
comp.addPass(new RenderPass(cena, camera)); comp.addPass(lente); comp.addPass(new OutputPass());

function medir() {
  renderer.setSize(innerWidth, innerHeight);
  comp.setPixelRatio(renderer.getPixelRatio()); comp.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  // deixa livre o lado do painel
  const largo = innerWidth > 900 ? 300 : 0;
  camera.setViewOffset(innerWidth, innerHeight, largo / 2, 0, innerWidth, innerHeight);
  camera.updateProjectionMatrix();
}
addEventListener('resize', medir);
medir();

const relogio = new THREE.Timer();
const ant = new THREE.Vector3(), agora = new THREE.Vector3(), v = new THREE.Vector3();
orbita.addEventListener('start', () => { foco = null; });
function quadro(dt) {
  const e = { ...entradas.ler() };
  if (pular) { if (pular === 1) e.saltar = true; e.segurarSalto = true; pular = pular === 1 || mov.vy > 0 ? 2 : 0; } // botao: salto completo
  if (e.pescar) pescar();
  if (e.x || e.z || e.saltar || e.acenar) { largarPesca(); forcado = null; if (gesto !== 'travar' || !mov.derrapa) gesto = null; heroi.expressao(null); }
  const forca = passoPesca(dt);
  const az = Math.atan2(camera.position.x - orbita.target.x, camera.position.z - orbita.target.z);
  mov.passo(dt, e, az);
  if (mov.saltos !== antes.saltos) gesto = null; // saltar interrompe qualquer gesto, mesmo a meio da derrapagem
  // aterrar, travar e, depois de um tempo quieto, um gesto de quem espera
  const aterrou = mov.noChao && !antes.chao ? Math.max(0, -antes.vy) : 0, mexe = e.x || e.z;
  if (!mexe && aterrou) fazer('aterrar');
  else if (mov.derrapa && !derrapava && !forcado) fazer('travar');
  derrapava = mov.derrapa;
  if (mov.estado !== 'parado' || forcado || gesto || pesca) quieto = 0;
  else if ((quieto += dt) > 7) fazer(Math.random() < 0.6 ? 'olhar' : 'espreguicar');
  if (gesto && (resta -= dt) <= 0) gesto = null;
  const nome = forcado ?? gesto ?? mov.estado;
  const comCana = !!pesca || cana.fase !== 'solta'; heroi.cana(comCana); cana.mostrar(comCana); // de maos livres, a cana so aparece a pescar
  heroi.estado(nome, nome === 'saltar' && mov.saltos !== antes.saltos);
  const passo = VISUAL[heroi.idade].passo[nome];
  let giro = mov.angulo - antes.angulo; giro = dt > 0 ? Math.atan2(Math.sin(giro), Math.cos(giro)) / dt : 0;
  heroi.modelo.position.set(mov.pos.x, mov.pos.y, mov.pos.z);
  heroi.modelo.rotation.set(0, mov.angulo, 0, 'YXZ');
  const mole = heroi.atualizar(dt, passo && !forcado && !gesto ? THREE.MathUtils.clamp(mov.velocidade / passo, 0.55, 1.3) : 1, camera, { velocidade: mov.velocidade, giro, noChao: mov.noChao, vy: mov.vy, aterrou, acelera: mov.acelera, fracaoSalto: mov.fracaoSalto });
  heroi.modelo.rotation.set(mole.inclinaX, mov.angulo, mole.inclinaZ, 'YXZ');
  antes = { chao: mov.noChao, vy: mov.vy, saltos: mov.saltos, angulo: mov.angulo, estado: mov.estado };
  const tam = VISUAL[heroi.idade].escala;
  if (cresce < 1) { cresce = Math.min(1, cresce + dt / 0.7); const c = cresce - 1; heroi.modelo.scale.setScalar(tam * (0.55 + 0.45 * (1 + 2.7 * c * c * c + 1.7 * c * c))); }
  else heroi.modelo.scale.setScalar(tam);
  const alarga = 1 - mole.achata * 0.5; heroi.modelo.scale.multiply(v.set(alarga, 1 + mole.achata, alarga));
  cana.atualizar(dt, forca);
  agora.set(mov.pos.x, 0, mov.pos.z);
  v.subVectors(agora, ant); ant.copy(agora);
  camera.position.add(v); orbita.target.add(v);
  if (foco) {
    const y = foco === 'rosto' ? heroi.alturaOlhos - 0.03 : 0.58 * tam, d = foco === 'rosto' ? 1.15 * tam : 4.3 * tam;
    const f = new THREE.Vector3(Math.sin(mov.angulo + 0.22), foco === 'rosto' ? 0.04 : 0.13, Math.cos(mov.angulo + 0.32)).multiplyScalar(d).add(agora).setY(y + (foco === 'rosto' ? 0.05 : 0.5 * tam));
    const k = 1 - Math.exp(-6 * dt);
    camera.position.lerp(f, k); orbita.target.lerp(v.set(agora.x, y, agora.z), k);
    if (camera.position.distanceTo(f) < 0.004) foco = null;
  }
  orbita.update();
  // luz principal acompanha a camera de lado: rosto sempre bem modelado
  for (const [l, a, h, d] of [[sol, -0.62, 2.9, 3.2], [recorte, 2.75, 2.2, 3.0], [enche, 0.95, 1.0, 3.0]]) {
    l.position.set(agora.x + Math.sin(az + a) * d, h, agora.z + Math.cos(az + a) * d); l.target.position.set(agora.x, 0.6, agora.z);
  }
  lente.uniforms.focus.value = camera.position.distanceTo(v.set(agora.x, 0.7 * tam, agora.z));
  comp.render(dt);
}
renderer.setAnimationLoop((t) => { relogio.update(t); quadro(Math.min(relogio.getDelta(), 0.05)); });
document.querySelector('#aviso').hidden = true;
if (import.meta.env.DEV) window.jogo = { get heroi() { return heroi; }, get cana() { return cana; }, get pesca() { return pesca; }, evo, trocar, pescar, mov, camera, orbita, renderer, cena, quadro, agir };

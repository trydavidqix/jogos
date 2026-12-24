// Campo de treino das armas de pescador (armas.html).
// Boneco simples original (sem ficheiros de src/heroi/) segura os GLBs de /armas/
// e testa cana, arpão, lança e iscas contra 3 alvos (leve, pesado e móvel) + 1 argola.

import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CombateArmas } from './combate.js';
import { InventarioArmas, ligarTrocaArmas } from './inventario.js';
import { criarEfeitos } from './efeitos.js';
import { materialIscaElemental } from './iscas.js';

const { sin, cos, atan2, hypot, min, max } = Math;

// ---------- Cena, iluminação e câmera
const tela = document.getElementById('tela');
const renderer = new T.WebGLRenderer({ antialias: true, canvas: tela });
renderer.setPixelRatio(min(devicePixelRatio, 2));
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;

const cena = new T.Scene();
cena.background = new T.Color(0x6ec3dc);
cena.fog = new T.Fog(0x6ec3dc, 24, 60);
const camera = new T.PerspectiveCamera(50, 1, 0.05, 120);
cena.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
cena.environmentIntensity = 0.55;

cena.add(new T.HemisphereLight(0xd9f4ff, 0x266573, 0.9));
const sol = new T.DirectionalLight(0xfff1d6, 2.5);
sol.position.set(10, 18, 9);
sol.castShadow = true;
sol.shadow.mapSize.set(1024, 1024);
Object.assign(sol.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 45 });
sol.shadow.bias = -0.0004;
cena.add(sol);

// ---------- Arena de treino (cais circular + água turquesa)
const RAIO_ARENA = 10.5;
const mar = new T.Mesh(
  new T.CircleGeometry(48, 48),
  new T.MeshStandardMaterial({ color: 0x1c94a8, roughness: 0.25, metalness: 0.1 }),
);
mar.rotation.x = -Math.PI / 2;
mar.position.y = -0.22;
cena.add(mar);

const piso = new T.Mesh(
  new T.CylinderGeometry(RAIO_ARENA, RAIO_ARENA + 0.4, 0.45, 48),
  new T.MeshStandardMaterial({ color: 0xc99a62, roughness: 0.72 }),
);
piso.position.y = -0.225;
piso.receiveShadow = true;
cena.add(piso);

const borda = new T.Mesh(
  new T.TorusGeometry(RAIO_ARENA, 0.16, 10, 48),
  new T.MeshStandardMaterial({ color: 0x7c5330, roughness: 0.65 }),
);
borda.rotation.x = Math.PI / 2;
borda.position.y = 0.02;
cena.add(borda);

// ---------- Boneco simples de treino (sem src/heroi/)
function criarBoneco() {
  const raiz = new T.Group();
  const matCorpo = new T.MeshStandardMaterial({ color: 0x2a7a94, roughness: 0.5 });
  const matPele = new T.MeshStandardMaterial({ color: 0xf4c79c, roughness: 0.55 });
  const matChapeu = new T.MeshStandardMaterial({ color: 0xf0be48, roughness: 0.55 });
  const matBota = new T.MeshStandardMaterial({ color: 0x3b2c24, roughness: 0.7 });

  const pernaE = new T.Mesh(new T.CapsuleGeometry(0.11, 0.36, 4, 8), matBota);
  pernaE.position.set(-0.14, 0.30, 0);
  const pernaD = pernaE.clone();
  pernaD.position.x = 0.14;
  pernaE.castShadow = pernaD.castShadow = true;

  const tronco = new T.Mesh(new T.CapsuleGeometry(0.22, 0.44, 6, 12), matCorpo);
  tronco.position.y = 0.86;
  tronco.castShadow = true;

  const cabeca = new T.Mesh(new T.SphereGeometry(0.21, 14, 12), matPele);
  cabeca.position.y = 1.38;
  cabeca.castShadow = true;

  const aba = new T.Mesh(new T.CylinderGeometry(0.34, 0.36, 0.04, 18), matChapeu);
  aba.position.y = 1.52;
  const copa = new T.Mesh(new T.CylinderGeometry(0.18, 0.22, 0.16, 16), matChapeu);
  copa.position.y = 1.61;

  const bracoE = new T.Mesh(new T.CapsuleGeometry(0.08, 0.34, 4, 8), matCorpo);
  bracoE.position.set(-0.30, 0.92, 0);
  bracoE.rotation.z = 0.18;

  const ombroD = new T.Group();
  ombroD.position.set(0.30, 1.08, 0);
  const bracoD = new T.Mesh(new T.CapsuleGeometry(0.08, 0.34, 4, 8), matCorpo);
  bracoD.position.set(0, -0.18, 0.12);
  bracoD.rotation.x = 0.65;
  const mao = new T.Group();
  mao.position.set(0, -0.26, 0.30);
  ombroD.add(bracoD, mao);

  raiz.add(pernaE, pernaD, tronco, cabeca, aba, copa, bracoE, ombroD);
  cena.add(raiz);
  return { raiz, pernaE, pernaD, ombroD, mao };
}

const boneco = criarBoneco();

// ---------- Alvos de treino (leve, pesado, móvel + argola para puxar o herói)
function criarAlvos() {
  const matLeve = new T.MeshStandardMaterial({ color: 0xff704d, roughness: 0.45 });
  const matPesado = new T.MeshStandardMaterial({ color: 0x455866, roughness: 0.65, metalness: 0.35 });
  const matMovel = new T.MeshStandardMaterial({ color: 0x3ed18c, roughness: 0.42 });
  const matOuro = new T.MeshStandardMaterial({ color: 0xf2be3a, roughness: 0.28, metalness: 0.8 });

  function fazerMalha(tipo, corMat) {
    const g = new T.Group();
    if (tipo === 'leve') {
      const corpo = new T.Mesh(new T.CapsuleGeometry(0.34, 0.56, 6, 12), corMat);
      corpo.position.y = 0.65;
      const faixa = new T.Mesh(new T.TorusGeometry(0.35, 0.05, 8, 20), matOuro);
      faixa.rotation.x = Math.PI / 2; faixa.position.y = 0.68;
      corpo.castShadow = true;
      g.add(corpo, faixa);
    } else if (tipo === 'pesado') {
      const base = new T.Mesh(new T.CylinderGeometry(0.58, 0.68, 1.45, 10), corMat);
      base.position.y = 0.725;
      const topo = new T.Mesh(new T.TorusGeometry(0.28, 0.07, 8, 18), matOuro);
      topo.position.y = 1.62;
      base.castShadow = true;
      g.add(base, topo);
    } else if (tipo === 'movel') {
      const corpo = new T.Mesh(new T.SphereGeometry(0.42, 14, 12), corMat);
      corpo.scale.set(0.85, 0.9, 1.35);
      corpo.position.y = 0.58;
      const cauda = new T.Mesh(new T.ConeGeometry(0.24, 0.38, 6), matOuro);
      cauda.rotation.x = -Math.PI / 2; cauda.position.set(0, 0.58, -0.62);
      corpo.castShadow = true;
      g.add(corpo, cauda);
    } else {
      const poste = new T.Mesh(new T.CylinderGeometry(0.14, 0.18, 1.5, 10), matPesado);
      poste.position.y = 0.75;
      const argola = new T.Mesh(new T.TorusGeometry(0.32, 0.06, 10, 20), matOuro);
      argola.position.y = 1.55;
      poste.castShadow = true;
      g.add(poste, argola);
    }
    cena.add(g);
    return g;
  }

  return [
    {
      id: 'alvo_leve', nome: 'Alvo Leve', peso: 'leve', raio: 0.52,
      origemX: -3.2, origemZ: 3.4, x: -3.2, y: 0, z: 3.4, vivo: true,
      atordoado: 0, distraido: 0, preso: 0, bolha: 0, queimando: 0, congelado: 0, envenenado: 0,
      flash: 0, malha: fazerMalha('leve', matLeve),
    },
    {
      id: 'alvo_pesado', nome: 'Alvo Pesado', peso: 'pesado', raio: 0.75,
      origemX: 3.6, origemZ: 3.8, x: 3.6, y: 0, z: 3.8, vivo: true,
      atordoado: 0, distraido: 0, preso: 0, bolha: 0, queimando: 0, congelado: 0, envenenado: 0,
      flash: 0, malha: fazerMalha('pesado', matPesado),
    },
    {
      id: 'alvo_movel', nome: 'Alvo Móvel', peso: 'leve', raio: 0.55,
      origemX: 0, origemZ: 6.4, x: 0, y: 0, z: 6.4, vivo: true,
      patrulhaT: 0, atordoado: 0, distraido: 0, preso: 0, bolha: 0, queimando: 0, congelado: 0, envenenado: 0,
      flash: 0, malha: fazerMalha('movel', matMovel),
    },
    {
      id: 'argola_cais', nome: 'Argola', peso: 'argola', raio: 0.55,
      origemX: 0, origemZ: -6.8, x: 0, y: 0, z: -6.8, vivo: true,
      atordoado: 0, distraido: 0, preso: 0, bolha: 0, queimando: 0, congelado: 0, envenenado: 0,
      flash: 0, malha: fazerMalha('argola', matOuro),
    },
  ];
}

const alvos = criarAlvos();

// ---------- Estado de combate, inventário e efeitos
const inv = new InventarioArmas();
const combate = new CombateArmas({ arma: inv.armaAtual(), isca: inv.iscaAtual });
const efeitos = criarEfeitos(cena, { mostrarNumeros: true });
const heroi = { x: 0, y: 0, z: -1.8, angulo: 0 };

// ---------- Carregamento dos GLBs das armas com cache
const loader = new GLTFLoader();
const cacheGlb = new Map();
let armaNaMao = null;
let armaCarregadaId = null;

async function carregarModeloArma(arma) {
  if (!arma || arma.id === armaCarregadaId) return;
  armaCarregadaId = arma.id;
  if (armaNaMao) { boneco.mao.remove(armaNaMao); armaNaMao = null; }

  let base = cacheGlb.get(arma.ficheiro);
  if (!base) {
    try {
      const gltf = await loader.loadAsync(`/armas/${arma.ficheiro}`);
      base = gltf.scene;
      cacheGlb.set(arma.ficheiro, base);
    } catch {
      base = new T.Mesh(
        new T.CylinderGeometry(0.03, 0.04, arma.altura, 8),
        new T.MeshStandardMaterial({ color: arma.cor ?? '#5ceeff' }),
      );
      base.position.y = arma.altura * 0.4;
      cacheGlb.set(arma.ficheiro, base);
    }
  }
  if (armaCarregadaId !== arma.id) return;
  armaNaMao = base.clone(true);
  // Escudo fica em pé com o umbo para a frente (+Z); demais armas inclinam à frente
  if (arma.tipo === 'escudo') armaNaMao.rotation.set(0, 0, 0);
  else armaNaMao.rotation.set(Math.PI * 0.42, 0, 0);
  boneco.mao.add(armaNaMao);
}

// ---------- HUD
const hud = {
  nome: document.getElementById('nomeArma'),
  sub: document.getElementById('subtitulo'),
  desc: document.getElementById('descricao'),
  dano: document.getElementById('dano'),
  alcance: document.getElementById('alcance'),
  combo: document.getElementById('combo'),
  acertos: document.getElementById('acertos'),
  barraFolego: document.getElementById('barraFolego'),
  barraCarga: document.getElementById('barraCarga'),
  registro: document.getElementById('registro'),
  recursos: document.getElementById('recursos'),
  btnEspacos: [...document.querySelectorAll('#grupoEspacos button')],
  btnArsenal: [...document.querySelectorAll('#grupoArsenal button')],
  btnNiveis: [...document.querySelectorAll('#grupoNiveis button')],
  btnIscas: [...document.querySelectorAll('#grupoIscas button')],
  btnMelhorar: document.getElementById('btnMelhorar'),
  btnRecursos: document.getElementById('btnRecursos'),
  btnSimularGolpe: document.getElementById('btnSimularGolpe'),
  btnReset: document.getElementById('btnReset'),
  btnNumeros: document.getElementById('btnNumeros'),
};

const ROTULO_TIPO = {
  cana: 'Cana', arpao: 'Arpão', lanca: 'Lança',
  tridente: 'Tridente', rede: 'Rede', ancora: 'Âncora', estilingue: 'Estilingue',
  bolhas: 'Bolhas', lanca_agua: 'Lança-água', baiacu: 'Baiacu',
  remo: 'Remo', escudo: 'Escudo', gancho: 'Gancho',
};

let totalAcertos = 0;

function sincronizarHud() {
  const arma = inv.armaAtual();
  const isca = inv.iscaInfo();
  const maxN = inv.nivelMaximo(arma.tipo);
  combate.equipar(arma, inv.iscaAtual);
  carregarModeloArma(arma);

  const matElem = materialIscaElemental(inv.iscaAtual);
  hud.nome.textContent = arma.nome;
  hud.sub.textContent = `Nível ${arma.nivel}/${maxN} · Isca: ${isca.nome} (${isca.efeito})${matElem ? ' · Elemental' : ''}`;
  hud.desc.textContent = arma.descricao;
  hud.dano.textContent = String(arma.dano);
  hud.alcance.textContent = `${arma.alcance.toFixed(1)} m`;

  const slots = inv.espacos;
  hud.btnEspacos.forEach((b, i) => {
    b.classList.toggle('ativo', i === inv.espaco);
    b.textContent = `${i + 1} · ${ROTULO_TIPO[slots[i]] ?? slots[i]}`;
  });
  hud.btnArsenal.forEach((b) => b.classList.toggle('ativo', b.dataset.tipo === arma.tipo));
  hud.btnNiveis.forEach((b) => {
    const n = Number(b.dataset.n);
    b.disabled = n > maxN;
    b.classList.toggle('ativo', n === arma.nivel);
  });
  hud.btnIscas.forEach((b) => b.classList.toggle('ativo', b.dataset.isca === inv.iscaAtual));

  const r = inv.recursos;
  const custo = inv.custoMelhoria();
  hud.recursos.textContent = `Peixes: ${r.peixes} · Conchas: ${r.conchas} · Chefe: ${r.pecasChefe}`;
  if (!custo) {
    hud.btnMelhorar.textContent = `Nível máximo (${maxN})`;
    hud.btnMelhorar.disabled = true;
  } else {
    hud.btnMelhorar.textContent = `Melhorar (${custo.peixes}P ${custo.conchas}C ${custo.pecasChefe}★)`;
    hud.btnMelhorar.disabled = !inv.podeMelhorar();
  }
}

hud.btnEspacos.forEach((b, i) => b.addEventListener('click', () => { b.blur(); inv.selecionarEspaco(i); sincronizarHud(); }));
hud.btnArsenal.forEach((b) => b.addEventListener('click', () => { b.blur(); inv.equiparNoEspaco(inv.espaco, b.dataset.tipo); sincronizarHud(); }));
hud.btnNiveis.forEach((b) => b.addEventListener('click', () => { b.blur(); inv.definirNivel(inv.tipoAtual, Number(b.dataset.n)); sincronizarHud(); }));
hud.btnIscas.forEach((b) => b.addEventListener('click', () => { b.blur(); inv.selecionarIsca(b.dataset.isca); sincronizarHud(); }));
hud.btnMelhorar.addEventListener('click', () => { hud.btnMelhorar.blur(); inv.melhorar(); sincronizarHud(); });
hud.btnRecursos.addEventListener('click', () => { hud.btnRecursos.blur(); inv.adicionarRecursos({ peixes: 6, conchas: 4, pecasChefe: 1 }); sincronizarHud(); });
function simularGolpeInimigo() {
  const res = combate.receberDano(20);
  efeitos.reagir(combate.eventos);
  if (res.bloqueou) {
    hud.registro.textContent = 'Escudo bloqueou 20 de dano! (0 recebido)';
  } else {
    hud.registro.textContent = `Sofreu ${res.danoFinal} de dano — equipe Escudo e segure para bloquear.`;
  }
}

hud.btnSimularGolpe?.addEventListener('click', () => { hud.btnSimularGolpe.blur(); simularGolpeInimigo(); });
hud.btnReset.addEventListener('click', () => { hud.btnReset.blur(); reporTreino(); });
hud.btnNumeros.addEventListener('click', () => {
  hud.btnNumeros.blur();
  efeitos.mostrarNumeros = !efeitos.mostrarNumeros;
  hud.btnNumeros.classList.toggle('ativo', efeitos.mostrarNumeros);
});

function reporTreino() {
  heroi.x = 0; heroi.z = -1.8; heroi.angulo = 0;
  for (const a of alvos) {
    a.x = a.origemX; a.y = 0; a.z = a.origemZ;
    a.atordoado = 0; a.distraido = 0; a.preso = 0; a.bolha = 0;
    a.queimando = 0; a.congelado = 0; a.envenenado = 0;
    a.flash = 0; a.focoIsca = null;
  }
  combate.repor();
  efeitos.limpar();
  totalAcertos = 0;
  hud.acertos.textContent = '0';
  hud.registro.textContent = 'Campo de treino reiniciado.';
}

ligarTrocaArmas(inv, window, () => sincronizarHud());

// ---------- Entradas (WASD + clique/segurar + teclas N, Q, F, R, V)
const teclas = new Set();
const raycaster = new T.Raycaster();
const planoChao = new T.Plane(new T.Vector3(0, 1, 0), 0);
const mouseNdc = new T.Vector2();
const pontoMira = new T.Vector3();

addEventListener('keydown', (e) => {
  if (e.target?.tagName === 'BUTTON') return;
  teclas.add(e.code);
  if (e.code === 'KeyN') {
    const maxN = inv.nivelMaximo(inv.tipoAtual);
    const prox = (inv.armaAtual().nivel % maxN) + 1;
    inv.definirNivel(inv.tipoAtual, prox);
    sincronizarHud();
  } else if (e.code === 'Digit4') {
    inv.equiparNoEspaco(inv.espaco, 'tridente'); sincronizarHud();
  } else if (e.code === 'Digit5') {
    inv.equiparNoEspaco(inv.espaco, 'rede'); sincronizarHud();
  } else if (e.code === 'Digit6') {
    inv.equiparNoEspaco(inv.espaco, 'ancora'); sincronizarHud();
  } else if (e.code === 'Digit7') {
    inv.equiparNoEspaco(inv.espaco, 'estilingue'); sincronizarHud();
  } else if (e.code === 'KeyQ') {
    inv.proximaIsca(1);
    sincronizarHud();
  } else if (e.code === 'KeyF') {
    combate.atacar('forte');
  } else if (e.code === 'KeyB') {
    simularGolpeInimigo();
  } else if (e.code === 'KeyR') {
    reporTreino();
  } else if (e.code === 'KeyV') {
    hud.btnNumeros.click();
  }
});
addEventListener('keyup', (e) => teclas.delete(e.code));
addEventListener('blur', () => { teclas.clear(); combate.segurar(false); });

function mirarNoMouse(clientX, clientY) {
  const w = max(1, innerWidth);
  const h = max(1, innerHeight);
  mouseNdc.set((clientX / w) * 2 - 1, -(clientY / h) * 2 + 1);
  raycaster.setFromCamera(mouseNdc, camera);
  if (raycaster.ray.intersectPlane(planoChao, pontoMira)) {
    const dx = pontoMira.x - heroi.x;
    const dz = pontoMira.z - heroi.z;
    if (dx * dx + dz * dz > 0.04) heroi.angulo = atan2(dx, dz);
  }
}

tela.addEventListener('pointermove', (e) => mirarNoMouse(e.clientX, e.clientY));
tela.addEventListener('pointerdown', (e) => {
  mirarNoMouse(e.clientX, e.clientY);
  if (e.button === 2) { combate.atacar('forte'); return; }
  if (e.button === 0) combate.segurar(true);
});
addEventListener('pointerup', (e) => { if (e.button === 0) combate.segurar(false); });
tela.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- Ajuste de tela
function ajustar() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', ajustar);
ajustar();
sincronizarHud();

// ---------- Ciclo principal
let tempoWalk = 0;
let ultimo = performance.now();
const camAlvo = new T.Vector3();

function laco(agora) {
  requestAnimationFrame(laco);
  const dt = min((agora - ultimo) / 1000, 0.05);
  ultimo = agora;

  // Movimento simples do boneco com WASD
  const mx = (teclas.has('KeyD') || teclas.has('ArrowRight') ? 1 : 0) - (teclas.has('KeyA') || teclas.has('ArrowLeft') ? 1 : 0);
  const mz = (teclas.has('KeyS') || teclas.has('ArrowDown') ? 1 : 0) - (teclas.has('KeyW') || teclas.has('ArrowUp') ? 1 : 0);
  const len = hypot(mx, mz);
  if (len > 0) {
    const vel = 4.6;
    heroi.x += (mx / len) * vel * dt;
    heroi.z += (mz / len) * vel * dt;
    tempoWalk += dt * 10;
  }

  // Manter dentro do cais circular
  const distH = hypot(heroi.x, heroi.z);
  if (distH > RAIO_ARENA - 0.6) {
    heroi.x *= (RAIO_ARENA - 0.6) / distH;
    heroi.z *= (RAIO_ARENA - 0.6) / distH;
  }

  // Patrulha do alvo móvel (pára quando preso na rede, em bolha, congelado, atordoado ou distraído)
  const movel = alvos[2];
  if (movel.atordoado <= 0 && movel.distraido <= 0 && movel.preso <= 0 && movel.bolha <= 0 && movel.congelado <= 0) {
    movel.patrulhaT += dt * 1.15;
    const alvoX = sin(movel.patrulhaT) * 4.4;
    const alvoZ = 6.2 + cos(movel.patrulhaT * 0.7) * 1.1;
    movel.x += (alvoX - movel.x) * min(1, dt * 3.0);
    movel.z += (alvoZ - movel.z) * min(1, dt * 3.0);
  }

  // Passo de combate (passo fixo interno 1/120 s)
  const { eventos, estado } = combate.passo(dt, heroi, alvos);
  efeitos.reagir(eventos);

  for (const ev of eventos) {
    if (ev.tipo === 'acertou') {
      totalAcertos += 1;
      hud.acertos.textContent = String(totalAcertos);
      const alvo = alvos.find((a) => a.id === ev.alvoId);
      if (alvo) alvo.flash = 0.2;
      hud.registro.textContent = `Acertou ${alvo?.nome ?? ev.alvoId}: ${ev.dano} de dano${ev.atordoa ? ' (atordoado!)' : ''}`;
    } else if (ev.tipo === 'prendeu') {
      hud.registro.textContent = ev.flutuando
        ? `Bolha prendeu ${ev.alvoId} flutuando por ${ev.duracao.toFixed(1)} s!`
        : (ev.tipoArma === 'rede'
          ? `Rede prendeu ${ev.alvoId} por ${ev.duracao.toFixed(1)} s!`
          : `Prendeu em ${ev.alvoId} (${ev.peso ?? 'alvo'})!`);
    } else if (ev.tipo === 'explosao_bolhas') {
      hud.registro.textContent = 'Explosão de bolhas em área!';
    } else if (ev.tipo === 'apagou_fogo') {
      hud.registro.textContent = 'Jato de água apagou o fogo!';
    } else if (ev.tipo === 'efeito_elemental') {
      hud.registro.textContent = `Isca elemental ativou ${ev.elemento} em ${ev.alvoId}!`;
    } else if (ev.tipo === 'dano_continuo') {
      hud.registro.textContent = `Dano contínuo (${ev.elemento}): ${ev.dano} em ${ev.alvoId}`;
    } else if (ev.tipo === 'impacto_pesado') {
      hud.registro.textContent = 'Impacto pesado da âncora (parte pedras e atordoa)!';
    } else if (ev.tipo === 'onda') {
      hud.registro.textContent = 'Onda de água lançada à frente!';
    } else if (ev.tipo === 'puxou') {
      hud.registro.textContent = ev.quem === 'heroi' ? 'Corda puxou o herói até o alvo!' : 'Puxou o alvo para perto!';
    } else if (ev.tipo === 'distraiu') {
      hud.registro.textContent = 'Isca articulada distraiu o alvo em ziguezague!';
    } else if (ev.tipo === 'atraiu') {
      hud.registro.textContent = 'Brilho da isca colher atraiu o alvo!';
    } else if (ev.tipo === 'sem_folego') {
      hud.registro.textContent = 'Sem fôlego! Aguarde recarregar.';
    }
  }

  // Limitar alvos dentro do cais
  for (const a of alvos) {
    if (a.peso === 'argola' || a.peso === 'pesado') continue;
    const d = hypot(a.x, a.z);
    if (d > RAIO_ARENA - 0.7) { a.x *= (RAIO_ARENA - 0.7) / d; a.z *= (RAIO_ARENA - 0.7) / d; }
  }

  // Atualizar pose do boneco e da arma na mão
  boneco.raiz.position.set(heroi.x, 0, heroi.z);
  boneco.raiz.rotation.y = heroi.angulo;
  const passoPerna = len > 0 ? sin(tempoWalk) * 0.35 : 0;
  boneco.pernaE.rotation.x = passoPerna;
  boneco.pernaD.rotation.x = -passoPerna;

  if (armaNaMao) armaNaMao.visible = !estado.semArmaNaMao;
  if (estado.bloqueando) boneco.ombroD.rotation.set(-0.25, -0.55, 0);
  else if (estado.fase === 'preparacao') boneco.ombroD.rotation.set(-0.65, -0.35, 0);
  else if (estado.fase === 'acerto' || estado.fase === 'voo') boneco.ombroD.rotation.set(0.55, 0.4, 0);
  else if (estado.fase === 'puxando') boneco.ombroD.rotation.set(-0.35, 0, 0);
  else boneco.ombroD.rotation.set(0, 0, 0);

  // Atualizar visual dos alvos (flutuando em bolha, preso na rede ou atordoado)
  for (const a of alvos) {
    const tremor = a.atordoado > 0 && a.congelado <= 0 ? Math.abs(sin(agora * 0.02)) * 0.1 : 0;
    a.malha.position.set(a.x, (a.y ?? 0) + tremor, a.z);
    if (a.preso > 0) {
      a.malha.scale.set(0.92 + sin(agora * 0.015) * 0.06, 0.85, 0.92 + sin(agora * 0.015) * 0.06);
    } else if (a.flash > 0) {
      a.flash = max(0, a.flash - dt);
      a.malha.scale.setScalar(1 + a.flash * 0.55);
    } else {
      a.malha.scale.setScalar(1);
    }
  }

  // Câmera acompanhando suavemente o campo de treino
  camAlvo.set(heroi.x * 0.45, 9.2, heroi.z * 0.45 - 10.5);
  camera.position.lerp(camAlvo, min(1, dt * 5));
  camera.lookAt(heroi.x * 0.35, 0.8, heroi.z * 0.35 + 1.8);

  efeitos.atualizar(dt, estado, camera);

  // HUD dinâmico
  hud.barraFolego.style.width = `${Math.round((estado.folego / estado.folegoMax) * 100)}%`;
  hud.barraCarga.style.width = `${Math.round(estado.fracaoCarga * 100)}%`;
  hud.combo.textContent = estado.tipoArma === 'lanca' ? `${estado.golpe || 0}/3` : '—';

  renderer.render(cena, camera);
}

requestAnimationFrame(laco);

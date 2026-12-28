import { passoPorIdade } from './controlo.js'
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { criarRosto } from './rosto.js';
import { criarMolas } from './molas.js';
import { criarAssentar } from './assentar.js';

const PELE = ['#f7cfae', '#e6ae8c', '#cc9067', '#a8704a', '#7f5034', '#5a3826'];
const CABELO = ['#2d2624', '#33221a', '#5a3522', '#8a4526', '#c9803a', '#e0b45c'];
const base = [
  { chave: 'pele', nome: 'Pele', valor: '#e6ae8c', amostras: PELE },
  { chave: 'cabelo', nome: 'Cabelo', valor: '#2d2624', amostras: CABELO },
  { chave: 'olho', nome: 'Olhos', valor: '#4a2614', amostras: ['#4a2614', '#6b3a1c', '#8a5a26', '#4d6b34', '#3f8a86', '#4a7fb5'] },
];
const camisa = (nome, valor) => ({ chave: 'casaco', nome, valor, amostras: [valor, '#f3ecdd', '#1f5fae', '#d9672a', '#1f9a78', '#b8452f', '#54585f'].slice(0, 6) });
const pano = (nome, valor) => ({ chave: 'calcas', nome, valor, amostras: [valor, '#ffffff', '#45698c', '#2b3a52', '#c4ae86', '#6f7a48', '#8a4a34'].slice(0, 6) });
const sapato = (nome, valor) => ({ chave: 'tenis', nome, valor, amostras: [valor, '#2d3038', '#8a5230', '#4a3024', '#b3482f', '#e9e2d2', '#3d4f58'].slice(0, 6) });
const detalhe = (nome, valor) => ({ chave: 'detalhe', nome, valor, amostras: [valor, '#24385c', '#c9582f', '#5a3a26', '#2f7f7a', '#d9992e', '#8a3f52'].slice(0, 6) });
const colete = (valor) => ({ chave: 'colete', nome: 'Colete', valor, amostras: [valor, '#c6b189', '#8c8a5c', '#5f7050', '#3d4f58', '#a8623a', '#d9992e'].slice(0, 6) });
const fio = (valor) => ({ chave: 'fio', nome: 'Linha da cana', valor, amostras: ['#d2452f', '#e0a52e', '#2f8a84', '#4a6fb0', '#8f5aa0', '#efe3cc'] });

/** Cada idade: tamanho no mundo e cores de origem. `passo` = velocidade para que a animacao foi feita; `anda` = velocidade no jogo (m/s). */
export const VISUAL = {
  1: { escala: 1, passo: { andar: 0.65, correr: 1.6 }, anda: passoPorIdade(1), cores: [...base, camisa('Camisa', '#dfc9b3'), detalhe('Suspensórios', '#35455d'), pano('Calção', '#485b74'), sapato('Tênis', '#a53f36'), fio('#d2452f')] },
  2: { escala: 1, passo: { andar: 1.3, correr: 3.2 }, anda: passoPorIdade(2), cores: [...base, camisa('Blusa', '#2a3682'), pano('Calção', '#ffffff'), sapato('Tênis', '#494344'), fio('#d2452f')] },
  3: { escala: 1, passo: { andar: 1.3, correr: 3.2 }, anda: passoPorIdade(3), cores: [...base, camisa('Camisa', '#c45d21'), colete('#cdaa85'), pano('Calças', '#516077'), detalhe('Remendo', '#6e7f5b'), sapato('Botas', '#755039'), fio('#e0a52e')] },
  4: { escala: 1, passo: { andar: 1.3, correr: 3.2 }, anda: passoPorIdade(4), cores: [...base, camisa('Camisa', '#232e73'), colete('#63613d'), pano('Calças', '#ae8c62'), detalhe('Fita do chapéu', '#5a3a26'), sapato('Botas', '#423429'), fio('#d2452f')] },
};

/** Roupas alem da original, por idade. A escolha fica guardada e vale nas duas paginas. */
export const ROUPAS = { 2: [{ id: 'circo', nome: 'Circo' }, { id: 'explorador', nome: 'Explorador' }, { id: 'treinador', nome: 'Treinador' }, { id: 'palhaco', nome: 'Palhaço' }, { id: 'original', nome: 'Blusa azul' }] };
const VESTIR = { circo: () => import('./roupas/circo.js'), explorador: () => import('./roupas/explorador.js'), treinador: () => import('./roupas/treinador.js'), palhaco: () => import('./roupas/palhaco.js') }, chaveRoupa = (idade) => `heroi-roupa-v1-idade${idade}`;
function roupaGuardada(idade) {
  const ha = ROUPAS[idade]; if (!ha) return 'original';
  try { const r = localStorage.getItem(chaveRoupa(idade)); if (ha.some((x) => x.id === r)) return r; } catch { /* armazenamento bloqueado */ }
  return ha[0].id;
}

/** Animacoes que tocam uma vez e param no fim. */
const UMA_VEZ = ['saltar', 'acenar', 'lancar', 'aterrar', 'travar', 'olhar', 'espreguicar', 'festejar', 'mostrar', 'bracos', 'dedos', 'pes'];
const ENTRADA = { saltar: 0.12, aterrar: 0.13, travar: 0.14, andar: 0.12, correr: 0.12 };

/** Riscas finas ao longo de cada cacho: relevo que da a leitura de fios. */
function fios() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 128; c.height = 4;
  for (let x = 0; x < 128; x++) { const a = x / 128 * Math.PI * 2, k = 0.5 + 0.22 * Math.sin(a * 5) + 0.16 * Math.sin(a * 11 + 1) + 0.12 * Math.sin(a * 23 + 2); g.fillStyle = `rgb(${[k, k, k].map((q) => Math.round(q * 255))})`; g.fillRect(x, 0, 1, 4); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// Pele: cor limpa com rubor calculado na pose de repouso (a pintura projetada deixava manchas) e passagem quente da luz para a sombra.
const PELE_GLSL = `
      uniform vec3 corPele; uniform vec4 rosto0; uniform vec4 boca0; uniform float grao;
      vec3 pele(vec3 p) {
        vec3 q = vec3(abs(p.x - rosto0.x), p.y - rosto0.y, p.z) / rosto0.z, c = corPele; // unidade = distancia do meio a cada olho
        float frente = smoothstep(0.0, 0.05, p.z), m;
        c *= mix(vec3(1.0), vec3(1.02, 1.02, 0.97), smoothstep(0.2, 1.2, q.y)); // testa mais dourada
        m = exp(-pow((q.x - 1.10) / 0.46, 2.0) - pow((q.y + 0.84) / 0.36, 2.0)) * frente; c = mix(c, corPele * vec3(1.04, 0.70, 0.62), 0.72 * m);
        m = exp(-pow(q.x / 0.24, 2.0) - pow((q.y + 0.50) / 0.19, 2.0)) * frente; c = mix(c, corPele * vec3(1.05, 0.80, 0.72), 0.60 * m);
        m = smoothstep(rosto0.w, rosto0.w + 0.45, q.x) * smoothstep(-1.4, -1.0, q.y) * smoothstep(1.0, 0.6, q.y); c = mix(c, corPele * vec3(1.03, 0.74, 0.65), 0.55 * m);
        // sombras de contacto: por baixo do nariz, narinas, prega da palpebra e queixo
        m = exp(-pow(q.x / 0.24, 2.0) - pow((q.y + 0.73) / 0.055, 2.0)) * frente; c *= mix(vec3(1.0), vec3(0.80, 0.66, 0.60), 0.75 * m);
        m = exp(-pow((q.x - 0.105) / 0.050, 2.0) - pow((q.y + 0.655) / 0.026, 2.0)) * frente; c *= mix(vec3(1.0), vec3(0.42, 0.25, 0.20), 0.85 * m);
        float olho = length(vec2((q.x - 1.0) / 0.545, q.y / (q.y > 0.0 ? 0.45 : 0.40)));
        m = smoothstep(1.26, 1.0, olho) * frente; c *= mix(vec3(1.0), vec3(0.80, 0.62, 0.55), 0.55 * m);
        m = exp(-pow((olho - 1.36) / 0.045, 2.0)) * smoothstep(0.12, 0.30, q.y) * frente; c *= mix(vec3(1.0), vec3(0.84, 0.70, 0.64), 0.28 * m);
        vec2 b = vec2(p.x - boca0.x, p.y - boca0.y) / boca0.z; float arco = b.y + 0.17 - 0.32 * b.x * b.x;
        m = smoothstep(1.02, 0.60, abs(b.x)) * smoothstep(0.17, 0.05, arco) * smoothstep(-0.30, -0.12, arco) * frente; c = mix(c, corPele * vec3(0.94, 0.56, 0.50), 0.55 * m);
        m = exp(-pow(b.x / 0.50, 2.0) - pow((arco + 0.46) / 0.12, 2.0)) * frente; c *= mix(vec3(1.0), vec3(0.88, 0.76, 0.70), 0.6 * m);
        m = exp(-pow((abs(b.x) - 1.10) / 0.10, 2.0) - pow((arco - 0.02) / 0.16, 2.0)) * frente; c *= mix(vec3(1.0), vec3(0.84, 0.66, 0.60), 0.7 * m);
        // grao muito leve: tira o ar de plastico
        vec3 k = p * 190.0; float gr = sin(k.x * 1.3 + sin(k.y * 1.7 + k.z)) * sin(k.y * 1.1 + sin(k.z * 1.9 + k.x)) + 0.6 * sin(k.x * 3.1 + 2.0 * sin(k.y * 2.3)) * sin(k.y * 3.7 + 2.0 * sin(k.x * 2.9 + k.z * 3.0));
        c *= 1.0 + 0.016 * gr;
        return min(c, vec3(0.98));
      }`;
// Luz suave da pele: passa um pouco para o lado da sombra, sobretudo no vermelho. So na cor difusa:
// no reflexo, onde a luz ja e zero, dava brilhos enormes no contorno e a lente espalhava-os em pontinhos.
const REFLEXO = 'reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;';
const luzPele = (cond) => THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.indirectDiffuse += ', `reflectedLight.indirectDiffuse += ((${cond}) ? vec3(1.16, 0.98, 0.98) : vec3(1.0)) * `).replace(REFLEXO, `${REFLEXO}
	if (${cond}) {
		float nl = dot( geometryNormal, directLight.direction ); irradiance = directLight.color * vec3( saturate( ( nl + 0.34 ) / 1.34 ), saturate( ( nl + 0.12 ) / 1.12 ), saturate( ( nl + 0.06 ) / 1.06 ) );
		#ifdef USE_SHEEN
			irradiance *= sheenEnergyComp;
		#endif
	}`);
const PARTE = { pele: 1, cabelo: 2, casaco: 3, calcas: 4, tenis: 5, detalhe: 6, colete: 7 };

const DIREITO = /^(ombroD|bracoD|antebracoD|maoD|dedos\d[abc]D|polegar[abc]D)\./;

export async function carregarHeroi(renderer, idade = 2) {
  const visual = VISUAL[idade], tl = new THREE.TextureLoader(), n = (v) => new THREE.Vector2(v, v);
  const tex = async (nome, cor = false) => {
    const t = await tl.loadAsync(`heroi/${nome}.webp`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (cor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const [gltf, pintura, partes, madeiraC, madeiraN, cortica, linhoC, linhoN, trico, ganga, couro] = await Promise.all([
    new GLTFLoader().loadAsync(`heroi/heroi${idade}.glb`), tex(`heroi${idade}_cor`, true), tex(`heroi${idade}_parte`), tex('tecidos/madeira_c', true), tex('tecidos/madeira_n'), tex('tecidos/cortica_c', true), tex('tecidos/linho_c', true), tex('tecidos/linho_n'), tex('tecidos/trico_n'), tex('tecidos/ganga_n'), tex('tecidos/couro_n')]);
  pintura.flipY = partes.flipY = false;
  partes.minFilter = partes.magFilter = THREE.NearestFilter; partes.generateMipmaps = false;
  const dados = gltf.asset.extras, rosto = criarRosto(gltf.scene, renderer);

  // Corpo: uma so malha pintada. As cores do painel multiplicam cada parte.
  const tinta = Array.from({ length: 8 }, () => new THREE.Vector3(1, 1, 1));
  const uni = { trico: { value: trico }, ganga: { value: ganga }, couro: { value: couro }, partes: { value: partes }, tinta: { value: tinta }, argila: { value: 0 } };
  const cd = dados.cara, meio = (cd.olhos[0][0] + cd.olhos[1][0]) / 2, passoOlho = Math.abs(cd.olhos[1][0] - cd.olhos[0][0]) / 2;
  const uniPele = { corPele: { value: new THREE.Color(base[0].valor) }, rosto0: { value: new THREE.Vector4(meio, cd.olhos[0][1], passoOlho, 1.95) }, boca0: { value: new THREE.Vector4(meio, cd.olhos[0][1] - passoOlho * 0.95, passoOlho * 0.48, 0) } };
  const corpo = new THREE.MeshPhysicalMaterial({ map: pintura, bumpMap: pintura, bumpScale: 0.5, roughness: 0.8, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffd9c0'), specularIntensity: 0.5 });
  corpo.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni, uniPele);
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vBase;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vBase = position;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vBase;
      uniform sampler2D partes, trico, ganga, couro; uniform vec3 tinta[8]; uniform float argila;
      ${PELE_GLSL}
      // Relevo do tecido: normal map visto dos tres eixos na pose de repouso, por isso acompanha a roupa.
      vec2 inclina(sampler2D t, vec2 uv, vec2 dx, vec2 dy) { vec3 n = textureGrad(t, uv, dx, dy).xyz * 2.0 - 1.0; return -n.xy / max(n.z, 0.35); }
      vec3 tecido(sampler2D t, vec3 p, vec3 dx, vec3 dy, vec3 w) {
        vec2 a = inclina(t, p.zy, dx.zy, dy.zy), b = inclina(t, p.xz, dx.xz, dy.xz), c = inclina(t, p.xy, dx.xy, dy.xy);
        return vec3(0.0, a.y, a.x) * w.x + vec3(b.x, 0.0, b.y) * w.y + vec3(c, 0.0) * w.z;
      }
      void main() {`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        parte = floor(texture2D(partes, vMapUv).r * 255.0 / 32.0 + 0.5);
        if (parte > 1.5 && parte < 2.5) diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.33))), diffuseColor.rgb, 0.35) * 0.32; // cabelo mais preto, como no desenho
        diffuseColor.rgb = min(diffuseColor.rgb * tinta[int(parte)], vec3(0.98));
        if (parte > 0.5 && parte < 1.5) diffuseColor.rgb = pele(vBase);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.584, 0.376, 0.258), argila);
`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // derivadas fora do if: dentro dele ficam indefinidas na fronteira entre pele e roupa
        vec3 bx = dFdx(vBase), by = dFdy(vBase), g = vec3(0.0);
        vec2 passoVista = max(vec2(length(dFdx(vViewPosition)), length(dFdy(vViewPosition))), vec2(1e-7));
        if (parte > 2.5) {
          vec3 w = abs(normalize(cross(bx, by))); w = pow(w, vec3(4.0)); w /= w.x + w.y + w.z;
          float k;
          if (parte < 3.5) { k = 9.0; g = tecido(trico, vBase * k, bx * k, by * k, w) * 0.55; }
          else if (parte > 4.5 && parte < 5.5) { k = 6.0; g = tecido(couro, vBase * k, bx * k, by * k, w) * 0.35; }
          else { k = 8.0; g = tecido(ganga, vBase * k, bx * k, by * k, w) * 0.5; }
        }
        vec3 comTecido = perturbNormalArb(-vViewPosition, normal, vec2(dot(g, bx), dot(g, by)) / passoVista, faceDirection);
        if (parte > 2.5 && argila < 0.5) normal = comTecido;`)
      .replace('#include <lights_physical_pars_fragment>', `float parte;\n${luzPele('parte > 0.5 && parte < 1.5')}`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n if (parte > 1.5 && parte < 2.5) material.sheenColor *= 0.12;')
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = parte < 0.5 ? 0.75 : parte < 1.5 ? 0.50 : parte < 2.5 ? 0.50 : parte < 4.5 ? 0.92 : parte < 5.5 ? 0.62 : 0.92;`);
  };
  const F = (o) => new THREE.MeshPhysicalMaterial(o), riscas = fios();
  const mats = {
    corpo, ...rosto.mats,
    metal: F({ color: '#c9b27a', metalness: 0.9, roughness: 0.32 }),
    carbono: F({ color: '#1c2530', roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.12 }),
    cortica: F({ map: cortica, bumpMap: cortica, bumpScale: 0.8, color: '#e0b37c', roughness: 0.92 }),
    madeira: F({ map: madeiraC, normalMap: madeiraN, color: '#d39a5c', roughness: 0.42, normalScale: n(0.6), clearcoat: 0.25, clearcoatRoughness: 0.35 }),
    chapeu: F({ map: linhoC, normalMap: linhoN, normalScale: n(1.0), color: '#8f9560', roughness: 0.95, sheen: 0.4, sheenRoughness: 0.6, side: THREE.DoubleSide }),
    fita: F({ normalMap: linhoN, normalScale: n(0.8), color: '#5a3a26', roughness: 0.85 }),
    mao: F({ color: '#e6ae8c', roughness: 0.62, sheen: 0.3, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffd9c0') }),
    cabelo: F({ color: '#2d2624', roughness: 0.5, bumpMap: riscas, bumpScale: 1.6, sheen: 0.25, sheenRoughness: 0.45, sheenColor: new THREE.Color('#8a6f60') }),
    cabelo_curto: F({ color: '#2d2624', roughness: 0.95, specularIntensity: 0.25, bumpMap: riscas, bumpScale: 2.5, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color('#6b5548') }),
    punho: F({ color: visual.cores.find((c) => c.chave === 'casaco').valor, normalMap: linhoN, normalScale: n(0.5), roughness: 0.9, sheen: 0.4, sheenRoughness: 0.6 }),
    fio: F({ color: '#d2452f', roughness: 0.62, sheen: 0.6, sheenRoughness: 0.35 }),
  };

  Object.assign(mats.sobrancelha, { bumpMap: riscas, bumpScale: 2.2, roughness: 0.8 });
  mats.mao.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', luzPele('true')); };

  const barro = F({ color: '#c9a58b', roughness: 0.72, sheen: 0.25, sheenRoughness: 0.7, side: THREE.DoubleSide }), pecas = [], varas = []; // modo sem textura, para julgar so a forma e o movimento
  const modelo = gltf.scene;
  modelo.traverse((o) => {
    if (!o.isMesh) return;
    o.material = mats[o.material.name.replace(/\.\d+$/, '')] ?? o.material; if (o.name.startsWith('Cana')) varas.push(o);
    if (o.material !== corpo && !o.name.startsWith('Cabelo') && !Object.values(rosto.mats).includes(o.material)) pecas.push([o, o.material]);
    o.castShadow = !o.name.startsWith('Cana'); // a cana riscava a cara de sombra
    o.receiveShadow = true; o.frustumCulled = false;
  });
  const osso = (nome) => modelo.getObjectByName(nome);
  const mixer = new THREE.AnimationMixer(modelo);
  const acoes = {}, livres = {};
  // cada clipe normal leva a cana na mao direita; o `_livre` traz so esse braco, solto
  for (const l of gltf.animations.filter((c) => c.name.endsWith('_livre'))) {
    const nome = l.name.slice(0, -6), base = gltf.animations.find((c) => c.name === nome), troca = l.tracks.filter((t) => DIREITO.test(t.name)), sai = new Set(troca.map((t) => t.name));
    livres[nome] = mixer.clipAction(new THREE.AnimationClip(l.name, base.duration, [...base.tracks.filter((t) => !sai.has(t.name)), ...troca]));
    livres[nome].play(); livres[nome].setEffectiveWeight(0); livres[nome].paused = true;
  }
  let comCana = true, solto = 0;
  for (const c of gltf.animations) {
    if (c.name.endsWith('_livre')) continue;
    const a = acoes[c.name] = mixer.clipAction(c);
    if (UMA_VEZ.includes(c.name)) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; }
  }
  // Mistura propria: 'andar' e 'correr' sao um so movimento, com a mesma fase e pesos pela velocidade real.
  let atual = 'parado', fase = 0, entrada = 0.2, embalo = 0;
  const pesos = { parado: 1, mover: 0 }, tempos = {}, no = (n) => (n === 'andar' || n === 'correr' ? 'mover' : n);
  for (const n in acoes) { const a = acoes[n]; tempos[n] = a.getClip().duration; pesos[no(n)] ??= 0; a.play(); a.setEffectiveWeight(n === 'parado' ? 1 : 0); if (UMA_VEZ.includes(n) || no(n) === 'mover') a.paused = true; }
  const suave = (x) => x * x * (3 - 2 * x), corre = (v) => Math.min(1, Math.max(0, (v - visual.passo.andar) / (visual.passo.correr - visual.passo.andar)));
  const zero = { sorriso: 0.4, abrir: 0, redonda: 0, sobe: 0, brava: 0, riso: 0, triste: 0, arregala: 0, piscaE: 0, piscaD: 0 };
  const HUMOR = {
    acenar: { ...zero, sorriso: 1, abrir: 0.62, sobe: 0.14, riso: 0.25 }, saltar: { ...zero, sorriso: 1, abrir: 0.7, sobe: 0.2 }, correr: { ...zero, sorriso: 0.8, abrir: 0.22, brava: 0.15 },
    lancar: { ...zero, sorriso: 0.5, abrir: 0.2, brava: 0.5 }, puxar: { ...zero, sorriso: 0.1, abrir: 0.45, brava: 0.9, riso: 0.3 }, esperar: { ...zero, sorriso: 0.3 },
    feliz: { ...zero, sorriso: 1, abrir: 0.85, sobe: 0.5, riso: 0.7 }, surpreso: { ...zero, sorriso: 0, abrir: 0.35, redonda: 1, sobe: 1, arregala: 1 }, piscar: { ...zero, sorriso: 0.8, piscaE: 1, sobe: 0.2 },
    sorrir: { ...zero, sorriso: 1, riso: 0.55 }, abrir: { ...zero, sorriso: 0.1, abrir: 1, sobe: 0.4, arregala: 0.3 }, bravo: { ...zero, sorriso: 0, triste: 0.75, brava: 2.3 }, triste: { ...zero, sorriso: 0, triste: 1, sobe: 0.25 },
    bracos: { ...zero, sorriso: 1, abrir: 0.5, sobe: 0.4, riso: 0.4 }, dedos: { ...zero, sorriso: 0.6, sobe: 0.3 }, pes: { ...zero, sorriso: 0.5, abrir: 0.1, sobe: 0.3 },
    aterrar: { ...zero, sorriso: 0.7, abrir: 0.15 }, travar: { ...zero, sorriso: 0.2, abrir: 0.3, redonda: 0.5, sobe: 0.2 }, olhar: { ...zero, sorriso: 0.25, redonda: 0.25, abrir: 0.08, sobe: 0.25 },
    espreguicar: { ...zero, sorriso: 0.1, abrir: 0.6, redonda: 0.8 }, festejar: { ...zero, sorriso: 1, abrir: 0.85, sobe: 0.22, riso: 0.45 }, mostrar: { ...zero, sorriso: 1, abrir: 0.55, sobe: 0.2, riso: 0.3 },
  };
  const expr = { ...zero, piscar: 0, olhar: new THREE.Vector2() };
  let piscarEm = 1.5, piscar = -1, fixo = null, mudaOlhar = 0, giroX = 0, giroY = 0;
  const olhar = new THREE.Vector2(), olharAlvo = new THREE.Vector2(), vista = new THREE.Vector3(), eu = new THREE.Euler(), qu = new THREE.Quaternion();
  const cabeca = osso('cabeca'), limpa = cabeca.quaternion.clone(), altura = dados.cara.olhos[0][1];
  // o osso da cabeca vem com o eixo do Blender: o giro e feito nos eixos do modelo
  modelo.scale.setScalar(1); modelo.updateMatrixWorld(true);
  const repouso = cabeca.getWorldQuaternion(new THREE.Quaternion()), repInv = repouso.clone().invert();
  const coluna = [['tronco', 0.45, 0.3, 0.25], ['peito', 0.55, 0.45, 0.25], ['pescoco', -0.7, 0.35, -0.35]].map(([n, x, y, z]) => { const o = osso(n), r = o.getWorldQuaternion(new THREE.Quaternion()); return { osso: o, x, y, z, repouso: r, inv: r.clone().invert(), limpa: o.quaternion.clone() }; });
  // ombros: a pele corrige-se conforme a direcao do braco, vista do peito
  const troncoMalha = []; modelo.traverse((o) => { if (o.morphTargetDictionary && 'ombroLadoE' in o.morphTargetDictionary) troncoMalha.push(o); });
  const paraPeito = osso('peito').getWorldQuaternion(new THREE.Quaternion()).invert(), dir = new THREE.Vector3();
  const ombros = [['E', 1], ['D', -1]].map(([l, s]) => {
    const o = osso(`ombro${l}`), b = osso(`braco${l}`), a = osso(`antebraco${l}`).position.clone().normalize(), r = a.clone().applyQuaternion(b.quaternion).applyQuaternion(o.quaternion);
    return { o, b, a, g: osso(`giro${l}`), qr: b.quaternion.clone(), u: a.clone().applyQuaternion(b.quaternion), alvos: [['Lado', s, 0, 0], ['Frente', s * 0.25, 0, 1], ['Cima', s * 0.34, 1, 0]].map(([n, x, y, z]) => { const t = new THREE.Vector3(x, y, z).normalize().applyQuaternion(paraPeito); return { nome: `ombro${n}${l}`, t, abre: Math.min(1.5, r.angleTo(t)) }; }) };
  });
  function corrigirOmbros() {
    for (const { o, b, a, g, qr, u, alvos } of ombros) {
      dir.copy(a).applyQuaternion(b.quaternion); g.quaternion.setFromUnitVectors(u, dir).multiply(qr); // so levanta, sem torcer
      dir.applyQuaternion(o.quaternion);
      for (const { nome, t, abre } of alvos) { const x = Math.max(0, 1 - dir.angleTo(t) / abre); for (const m of troncoMalha) m.morphTargetInfluences[m.morphTargetDictionary[nome]] = suave(x); }
    }
  }
  let viraT = 0, puxaT = 0;
  modelo.scale.setScalar(visual.escala); modelo.updateMatrixWorld(true);
  // A anca segue as pernas; os braços terminam a curva um pouco depois.
  const atraso = ['anca','bracoD','bracoE'].map((nome,i) => {
    const o = osso(nome);
    return { o, taxa: i ? 31 : 48, limpa: o.quaternion.clone(), pose: o.quaternion.clone() };
  });
  let antecipa = 0;
  const molas = criarMolas(modelo), assentar = criarAssentar(modelo);
  const cor1 = new THREE.Color(), cor2 = new THREE.Color();
  const originais = Object.fromEntries(visual.cores.map((c) => [c.chave, c.valor]));

  let roupa = null, roupaId = 'original', emArgila = false, desligado = false, pedido = 0;
  async function vestir(id) {
    const n = ++pedido, modulo = ROUPAS[idade]?.some((r) => r.id === id) ? await VESTIR[id]?.() : null, pecas = await modulo?.carregar();
    if (desligado || n !== pedido || id === roupaId) return; // entretanto escolheu outra
    roupa?.despir(); roupa = null; roupaId = 'original'; // despir primeiro: cada roupa esconde partes do corpo
    if (modulo) { roupa = modulo.vestir(modelo, pecas, mats); roupaId = id; roupa.argila(emArgila ? barro : null); }
  }
  try { await vestir(roupaGuardada(idade)); } catch (erro) { console.error('A roupa nao carregou; fica a original.', erro); }

  return {
    get roupa() { return roupaId; }, get pano() { return roupa?.est; },
    /** Troca de roupa ('circo', 'original') e guarda a escolha. */
    async vestir(id) { await vestir(id); if (roupaId === id) try { localStorage.setItem(chaveRoupa(idade), id); } catch { /* vale so nesta sessao */ } },
    modelo, acoes, mats, ossos: osso, idade, pontaCana: new THREE.Vector3(...dados.ponta), rosto,
    duracao: (nome) => acoes[nome]?.getClip().duration ?? 0,
    get tempoAcao() { return acoes[atual].time; },
    cor(chave, hex) {
      if (chave === 'olho' || chave === 'cabelo') rosto.cor(chave, hex);
      if (chave === 'cabelo') { mats.cabelo.color.set(hex).multiplyScalar(0.55); mats.cabelo_curto.color.set(hex).multiplyScalar(1.9); return; }
      if (chave === 'fio') { mats.fio.color.set(hex); return; }
      if (chave === 'colete') mats.chapeu.color.set(hex);
      if (chave === 'detalhe') mats.fita.color.set(hex);
      if (chave === 'pele') { mats.mao.color.set(hex); uniPele.corPele.value.set(hex); }
      if (chave === 'casaco') mats.punho.color.set(hex);
      const p = PARTE[chave]; if (!p) return;
      cor1.set(hex); cor2.set(originais[chave]);
      tinta[p].set(...['r', 'g', 'b'].map((c) => (cor1[c] + 0.004) / (cor2[c] + 0.004)));
    },
    /** Liga ou desliga o modo sem textura. */
    argila(sim) { emArgila = sim; roupa?.argila(sim ? barro : null); uni.argila.value = +sim; corpo.bumpScale = sim ? 0 : 0.5; for (const [o, m] of pecas) o.material = sim ? barro : m; },
    /** Com a cana na mao direita (por omissao) ou de maos livres. `vara` false: a mao segura outra arma. */
    cana(sim, vara = sim) { comCana = sim; for (const o of varas) o.visible = vara; },
    /** `denovo` recomeca a animacao, mesmo que ja seja a atual (salto logo a seguir a outro). */
    estado(nome, denovo = false) {
      if (!acoes[nome] || nome === atual && !denovo) return;
      if (UMA_VEZ.includes(nome)) { acoes[nome].reset(); acoes[nome].time = 0; acoes[nome].paused = false; }
      if (no(nome) === 'mover' && pesos.mover < 0.02) { fase = 0; embalo = nome === 'correr' ? 0.4 : 0; }
      if (nome === 'parado' && no(atual) === 'mover' && pesos.mover > 0.5) assentar.comecar(); // da o ultimo passo
      if (nome !== atual) entrada = ENTRADA[nome] ?? (atual === 'aterrar' ? 0.12 : 0.2);
      atual = nome;
    },
    /** Fixa a expressao: 'feliz', 'surpreso', 'piscar', 'sorrir', 'abrir', 'bravo', 'triste' ou null para voltar ao normal. */
    expressao(nome) { fixo = nome; },
    alturaOlhos: altura * visual.escala,
    desligar() { desligado = true; roupa?.despir(); roupa = null; rosto.desligar(); modelo.removeFromParent(); modelo.traverse((o) => { o.geometry?.dispose(); o.skeleton?.dispose(); }); for (const m of [barro, ...Object.values(mats)]) m.dispose(); for (const t of [riscas, pintura, partes, madeiraC, madeiraN, cortica, linhoC, linhoN, trico, ganga, couro]) t.dispose(); },
    /** `fisica` = {velocidade, giro, noChao, vy, aterrou, acelera?, fracaoSalto?}; devolve a inclinacao e o achatamento do corpo. */
    atualizar(dt, ritmo = 1, camera = null, fisica = undefined) {
      // parado a mostrar 'andar' ou 'correr' (botoes do painel): usa a velocidade nominal
      const mexe = no(atual) === 'mover', v = mexe && fisica?.velocidade < 0.05 ? visual.passo[atual] : fisica?.velocidade;
      for (const n in acoes) if (no(n) !== 'mover') acoes[n].setEffectiveTimeScale(n === atual ? ritmo : 1);
      // a passada segue o chao: a fase avanca com a distancia andada, nao com o relogio
      const e = mexe ? (v === undefined ? +(atual === 'correr') : corre(v)) : embalo;
      embalo += (e - embalo) * (1 - Math.exp(-14 * dt));
      const { andar: pa, correr: pc } = visual.passo, passada = pa * tempos.andar * (1 - embalo) + pc * tempos.correr * embalo;
      // Aumenta a distância no ar entre apoios. Na parte baixa da passada,
      // o tênis ainda volta na velocidade do chão.
      const alonga = v === undefined ? 0 : .46 * embalo * Math.max(0, Math.min(1, (v / pc - 1)))
      fase = (fase + (v === undefined ? ritmo * (pa + (pc - pa) * embalo) : Math.max(v, pa * 0.4)) * dt / (passada * (1 + alonga))) % 1;
      const ciclo = (fase + alonga * Math.sin(4 * Math.PI * (fase - .08)) / (4 * Math.PI) + 1) % 1;
      solto = comCana ? Math.max(0, solto - dt / 0.2) : Math.min(1, solto + dt / 0.2);
      let soma = 0;
      for (const n in pesos) { const q = n === no(atual) ? 1 : 0; pesos[n] = q ? Math.min(1, pesos[n] + dt / entrada) : Math.max(0, pesos[n] - dt / entrada); soma += suave(pesos[n]); }
      for (const n in acoes) {
        const m = no(n) === 'mover', w = suave(pesos[no(n)]) / soma * (m ? (n === 'correr' ? embalo : 1 - embalo) : 1);
        if (m) acoes[n].time = ciclo * tempos[n];
        acoes[n].setEffectiveWeight(livres[n] ? w * (1 - solto) : w); livres[n]?.setEffectiveWeight(w * solto);
      }
      // o salto segue a altura real: subida, topo e queda caem sempre na pose certa
      const salto = atual === 'saltar' && fisica?.noChao === false && fisica.fracaoSalto !== undefined;
      acoes.saltar.paused = salto || acoes.saltar.time >= tempos.saltar;
      if (salto) {
        const quer = (0.1 + 0.86 * fisica.fracaoSalto) * tempos.saltar, tem = acoes.saltar.time;
        acoes.saltar.time = quer >= tem ? quer : tem + (quer - tem) * (1 - Math.exp(-10 * dt)); // recuar (abrir a asa a cair) e gradual
      }
      // o par solto fica onde o clipe normal vai estar depois do mixer avancar
      for (const n in livres) { const a = acoes[n], t = a.time + (a.paused ? 0 : dt * a.getEffectiveTimeScale()); livres[n].time = a.loop === THREE.LoopOnce ? Math.min(t, tempos[n]) : t % tempos[n]; }
      // O mixer so escreve quando o valor muda: repor a pose limpa, senao o olhar acumula-se.
      cabeca.quaternion.copy(limpa); assentar.repor();
      for (const c of coluna) c.osso.quaternion.copy(c.limpa);
      roupa?.reporBracos?.();
      for (const a of atraso) a.o.quaternion.copy(a.limpa);
      mixer.update(dt);
      for (const a of atraso) {
        a.limpa.copy(a.o.quaternion);
        if (mexe || atual === 'saltar' || atual === 'travar' || atual === 'aterrar')
          a.o.quaternion.copy(a.pose.slerp(a.limpa, 1 - Math.exp(-a.taxa * dt)));
        else a.pose.copy(a.limpa);
      }
      limpa.copy(cabeca.quaternion);
      // peso: o tronco entra na curva antes das pernas, atrasa no arranque e cai para tras a travar
      const kp = 1 - Math.exp(-13 * dt), rapido = v === undefined ? 0 : Math.min(1, v / pc);
      antecipa += (THREE.MathUtils.clamp((fisica?.giro ?? 0) * .028, -.2, .2) * rapido - antecipa) * (1 - Math.exp(-21 * dt));
      viraT += (THREE.MathUtils.clamp((fisica?.giro ?? 0) * 0.075 * rapido, -0.34, 0.34) - viraT) * kp;
      puxaT += (THREE.MathUtils.clamp((fisica?.noChao === false ? 0 : fisica?.acelera ?? 0) / (pc * 7), -1, 1) * 0.2 - puxaT) * kp;
      for (const c of coluna) {
        c.limpa.copy(c.osso.quaternion);
        qu.setFromEuler(eu.set(puxaT * c.x, viraT * c.y, -viraT * c.z, 'YXZ')).premultiply(c.inv).multiply(c.repouso);
        c.osso.quaternion.multiply(qu);
      }
      const f = HUMOR[fixo ?? atual] ?? zero, k = 1 - Math.exp(-11 * dt);
      for (const c in zero) expr[c] += (f[c] - expr[c]) * k;
      if ((piscarEm -= dt) < 0) { piscar = 0; piscarEm = 1.8 + Math.random() * 3.4; }
      let p = 0;
      if (piscar >= 0) { piscar += dt; p = piscar < 0.07 ? piscar / 0.07 : 1 - (piscar - 0.07) / 0.13; if (piscar > 0.2) { piscar = -1; p = 0; } }
      expr.piscar = p;
      if ((mudaOlhar -= dt) < 0) { mudaOlhar = 0.8 + Math.random() * 2.2; olharAlvo.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.25); }
      olhar.lerp(olharAlvo, 1 - Math.exp(-22 * dt));
      // Olha para quem esta a ver, primeiro com os olhos e depois com a cabeca.
      let alvoX = 0, alvoY = 0;
      if (camera) {
        modelo.worldToLocal(vista.copy(camera.position)); vista.y -= altura;
        const lado = Math.atan2(vista.x, vista.z), cima = Math.atan2(vista.y, Math.hypot(vista.x, vista.z));
        if (Math.abs(lado) < 1.5) { alvoX = lado; alvoY = cima; }
      }
      const kc = 1 - Math.exp(-5 * dt), lim = THREE.MathUtils.clamp;
      giroX += (lim(alvoX * 0.6, -0.6, 0.6) - giroX) * kc;
      giroY += (lim(alvoY * 0.4, -0.25, 0.3) - giroY) * kc;
      qu.setFromEuler(eu.set(-giroY, giroX + antecipa, 0, 'YXZ')).premultiply(repInv).multiply(repouso);
      cabeca.quaternion.multiply(qu);
      expr.olhar.set(lim(olhar.x * 0.5 + (alvoX - giroX) * 1.1, -0.75, 0.75), lim(olhar.y * 0.5 + (alvoY - giroY) * 0.9, -0.5, 0.5));
      assentar.apoiar(dt, mexe && fisica?.noChao && fisica.velocidade > .25 && pesos.mover > .8, idade === 1 ? .55 : 1);
      assentar.atualizar(dt, atual === 'parado' && fisica?.noChao !== false, pesos.parado >= 1);
      rosto.desenhar(expr); roupa?.afastarBracos?.(dt); corrigirOmbros(); roupa?.atualizar(dt);
      return molas.atualizar(dt, fisica);
    },
  };
}

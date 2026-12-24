// Efeitos visuais das armas em Three.js:
// 1. Corda / corrente / cabo fino e redondo com sombreamento (1 Mesh)
// 2. Rasto fino e curvo seguindo a ponta da arma + onda curva de água com espuma (1 Mesh RGBA)
// 3. Salpicos, bolhas flutuantes, bolhas presas e partículas elementais — sem sangue (1 InstancedMesh)
// 4. Projéteis (ponta de arpão metálica com farpas e haste curta, lança, baiacu, bolhas, iscas) (1 Mesh)
// 5. Rede aberta em losangos que abre no ar e cai sobre o alvo (1 LineSegments)
// 6. Números de dano opcionais (1 Mesh)
// Total: no máximo 6 chamadas de desenho (<= 6), zero objetos criados a cada quadro.

import * as T from 'three';

const { sin, cos, min, max, random, sqrt, pow } = Math;

const SEG_CORDA = 16;
const LADOS_CORDA = 6;
const SEG_RASTO = 18;
const SEG_ONDA = 16;
const VERTS_RASTO = (SEG_RASTO + 1) * 3; // borda interna (alpha 0), miolo, borda da frente brilhante
const VERTS_ONDA = (SEG_ONDA + 1) * 3;   // base na água, meio da curva, crista branca de espuma
const MAX_BOLHAS = 120;
const MAX_PROJ = 24;
const MAX_VERTS_PROJ = MAX_PROJ * 108;
const MAX_IDX_PROJ = MAX_PROJ * 260;
const MAX_REDES = 4;
const GRADE_REDE = 4;
const SEGS_POR_REDE = GRADE_REDE * (GRADE_REDE + 1) * 2 + 12;
const MAX_NUMEROS = 10;
const MAX_QUADS_NUM = 32;
const ATLAS_CHARS = '0123456789!';
const LISTA_VAZIA = Object.freeze([]);

function criarAtlasDigitos() {
  if (typeof document === 'undefined') return null;
  const cw = 64, ch = 64, n = ATLAS_CHARS.length;
  const canvas = document.createElement('canvas');
  canvas.width = cw * n;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = '800 46px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < n; i++) {
    const cx = i * cw + cw * 0.5;
    const cy = ch * 0.54;
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#072432';
    ctx.strokeText(ATLAS_CHARS[i], cx, cy);
    ctx.fillStyle = '#fff9d6';
    ctx.fillText(ATLAS_CHARS[i], cx, cy);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Constrói molde imutável de ponta de arpão metálica com duas farpas voltadas para trás e haste curta. */
function criarTemplateArpao() {
  const pos = [];
  const nrm = [];
  const col = [];
  const idx = [];

  const addTri = (ax, ay, az, bx, by, bz, cx, cy, cz, r, g, b) => {
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const l = sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const base = pos.length / 3;
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    nrm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    col.push(r, g, b, r, g, b, r, g, b);
    idx.push(base, base + 1, base + 2);
  };

  const addTuboZ = (z0, z1, r0, r1, lados, cr, cg, cb) => {
    const base = pos.length / 3;
    for (let k = 0; k < lados; k++) {
      const a = (k / lados) * Math.PI * 2;
      const ca = cos(a), sa = sin(a);
      pos.push(ca * r0, sa * r0, z0, ca * r1, sa * r1, z1);
      nrm.push(ca, sa, 0, ca, sa, 0);
      col.push(cr, cg, cb, cr, cg, cb);
    }
    for (let k = 0; k < lados; k++) {
      const n = (k + 1) % lados;
      const a0 = base + k * 2, a1 = a0 + 1;
      const b0 = base + n * 2, b1 = b0 + 1;
      idx.push(a0, b0, b1, a0, b1, a1);
    }
  };

  // 1) Haste metálica curta em aço polido (z de -0.44 a +0.14)
  addTuboZ(-0.44, 0.14, 0.015, 0.016, 6, 0.68, 0.76, 0.82);
  // 2) Anel de latão na base da ponta e olhal de amarração na cauda
  addTuboZ(0.06, 0.11, 0.024, 0.024, 6, 0.86, 0.66, 0.28);
  addTuboZ(-0.48, -0.43, 0.022, 0.022, 6, 0.82, 0.64, 0.30);

  // 3) Ponta afiada em losango metálico claro (+Z)
  const tipZ = 0.34, baseZ = 0.10, midZ = 0.16, wx = 0.036, hy = 0.022;
  // Quatro faces dianteiras até a ponta
  addTri(0, 0, tipZ, wx, 0, midZ, 0, hy, midZ, 0.92, 0.96, 1.0);
  addTri(0, 0, tipZ, 0, hy, midZ, -wx, 0, midZ, 0.88, 0.94, 0.99);
  addTri(0, 0, tipZ, -wx, 0, midZ, 0, -hy, midZ, 0.78, 0.86, 0.94);
  addTri(0, 0, tipZ, 0, -hy, midZ, wx, 0, midZ, 0.82, 0.89, 0.96);
  // Quatro faces traseiras ligando à haste
  addTri(0, 0, baseZ, 0, hy, midZ, wx, 0, midZ, 0.74, 0.82, 0.90);
  addTri(0, 0, baseZ, -wx, 0, midZ, 0, hy, midZ, 0.72, 0.80, 0.88);
  addTri(0, 0, baseZ, 0, -hy, midZ, -wx, 0, midZ, 0.66, 0.74, 0.84);
  addTri(0, 0, baseZ, wx, 0, midZ, 0, -hy, midZ, 0.68, 0.76, 0.86);

  // 4) Duas farpas metálicas pontiagudas voltadas para trás (esquerda e direita)
  for (const s of [-1, 1]) {
    const fx0 = s * 0.020, fz0 = 0.21;
    const fx1 = s * 0.098, fz1 = 0.00;
    const fx2 = s * 0.018, fz2 = 0.08;
    const esp = 0.011;
    if (s > 0) {
      addTri(fx0, esp, fz0, fx1, 0, fz1, fx2, esp, fz2, 0.90, 0.95, 1.0);
      addTri(fx0, -esp, fz0, fx2, -esp, fz2, fx1, 0, fz1, 0.74, 0.82, 0.90);
      addTri(fx0, esp, fz0, fx0, -esp, fz0, fx1, 0, fz1, 0.84, 0.90, 0.96);
      addTri(fx2, esp, fz2, fx1, 0, fz1, fx2, -esp, fz2, 0.70, 0.78, 0.86);
    } else {
      addTri(fx0, esp, fz0, fx2, esp, fz2, fx1, 0, fz1, 0.90, 0.95, 1.0);
      addTri(fx0, -esp, fz0, fx1, 0, fz1, fx2, -esp, fz2, 0.74, 0.82, 0.90);
      addTri(fx0, esp, fz0, fx1, 0, fz1, fx0, -esp, fz0, 0.84, 0.90, 0.96);
      addTri(fx2, esp, fz2, fx2, -esp, fz2, fx1, 0, fz1, 0.70, 0.78, 0.86);
    }
  }

  return {
    pos: new Float32Array(pos),
    nrm: new Float32Array(nrm),
    col: new Float32Array(col),
    idx: new Uint16Array(idx),
    vCount: pos.length / 3,
    iCount: idx.length,
  };
}

/** Constrói molde imutável de esfera suave para baiacu, bolhas, jatos, pedras e iscas. */
function criarTemplateEsfera(raio = 0.16, segU = 8, segV = 5) {
  const pos = [];
  const nrm = [];
  const col = [];
  const idx = [];
  for (let v = 0; v <= segV; v++) {
    const phi = (v / segV) * Math.PI;
    const sp = sin(phi), cp = cos(phi);
    for (let u = 0; u <= segU; u++) {
      const th = (u / segU) * Math.PI * 2;
      const nx = sp * cos(th), ny = cp, nz = sp * sin(th);
      pos.push(nx * raio, ny * raio, nz * raio);
      nrm.push(nx, ny, nz);
      col.push(1, 1, 1);
    }
  }
  const stride = segU + 1;
  for (let v = 0; v < segV; v++) {
    for (let u = 0; u < segU; u++) {
      const a = v * stride + u;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  return {
    pos: new Float32Array(pos),
    nrm: new Float32Array(nrm),
    col: new Float32Array(col),
    idx: new Uint16Array(idx),
    vCount: pos.length / 3,
    iCount: idx.length,
  };
}

const TEMPLATE_ARPAO = criarTemplateArpao();
const TEMPLATE_ESFERA = criarTemplateEsfera();

/**
 * Cria o gerenciador de efeitos reutilizáveis das armas (máximo 6 chamadas de desenho).
 * @param {T.Scene} cena
 * @param {{ mostrarNumeros?: boolean }} [opcoes]
 */
export function criarEfeitos(cena, { mostrarNumeros = true } = {}) {
  const grupo = new T.Group();
  grupo.name = 'efeitos_armas';
  cena.add(grupo);

  // ---------- 1. CORDA / CORRENTE / CABO FINO E REDONDO (1 chamada de desenho)
  const cordaVerts = (SEG_CORDA + 1) * LADOS_CORDA;
  const cordaPos = new Float32Array(cordaVerts * 3);
  const cordaNrm = new Float32Array(cordaVerts * 3);
  const cordaIdx = [];
  for (let i = 0; i < SEG_CORDA; i++) {
    for (let k = 0; k < LADOS_CORDA; k++) {
      const a = i * LADOS_CORDA + k;
      const b = i * LADOS_CORDA + ((k + 1) % LADOS_CORDA);
      cordaIdx.push(a, b, b + LADOS_CORDA, a, b + LADOS_CORDA, a + LADOS_CORDA);
    }
  }
  const cordaGeo = new T.BufferGeometry();
  cordaGeo.setAttribute('position', new T.BufferAttribute(cordaPos, 3));
  cordaGeo.setAttribute('normal', new T.BufferAttribute(cordaNrm, 3));
  cordaGeo.setIndex(cordaIdx);
  const cordaMat = new T.MeshStandardMaterial({
    color: 0xe8d5ae,
    roughness: 0.72,
    metalness: 0.08,
  });
  const malhaCorda = new T.Mesh(cordaGeo, cordaMat);
  malhaCorda.frustumCulled = false;
  malhaCorda.visible = false;
  grupo.add(malhaCorda);

  // ---------- 2. RASTO FINO E CURVO + ONDA CURVA COM ESPUMA (1 chamada de desenho, RGBA por vértice)
  const totalVertsRasto = VERTS_RASTO + VERTS_ONDA;
  const rastoPos = new Float32Array(totalVertsRasto * 3);
  const rastoCol = new Float32Array(totalVertsRasto * 4);
  const rastoIdx = [];
  // Triângulos do rasto do golpe (2 faixas: borda interna 0 -> miolo -> borda externa luminosa)
  for (let i = 0; i < SEG_RASTO; i++) {
    const a0 = i * 3;
    const b0 = a0 + 3;
    rastoIdx.push(a0, a0 + 1, b0 + 1, a0, b0 + 1, b0);
    rastoIdx.push(a0 + 1, a0 + 2, b0 + 2, a0 + 1, b0 + 2, b0 + 1);
  }
  // Triângulos da onda curva em arco (2 faixas: corpo turquesa + crista de espuma branca)
  const offOnda = VERTS_RASTO;
  for (let i = 0; i < SEG_ONDA; i++) {
    const a0 = offOnda + i * 3;
    const b0 = a0 + 3;
    rastoIdx.push(a0, a0 + 1, b0 + 1, a0, b0 + 1, b0);
    rastoIdx.push(a0 + 1, a0 + 2, b0 + 2, a0 + 1, b0 + 2, b0 + 1);
  }
  const rastoGeo = new T.BufferGeometry();
  rastoGeo.setAttribute('position', new T.BufferAttribute(rastoPos, 3));
  rastoGeo.setAttribute('color', new T.BufferAttribute(rastoCol, 4));
  rastoGeo.setIndex(rastoIdx);
  const rastoMat = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const malhaRasto = new T.Mesh(rastoGeo, rastoMat);
  malhaRasto.frustumCulled = false;
  malhaRasto.visible = false;
  grupo.add(malhaRasto);

  // ---------- 3. SALPICOS, BOLHAS E PARTÍCULAS ELEMENTAIS (1 chamada de desenho: InstancedMesh)
  const bolhaGeo = new T.SphereGeometry(1, 10, 8);
  const bolhaMat = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.16,
    metalness: 0.05,
    transparent: true,
    opacity: 0.82,
  });
  const malhaBolhas = new T.InstancedMesh(bolhaGeo, bolhaMat, MAX_BOLHAS);
  malhaBolhas.instanceMatrix.setUsage(T.DynamicDrawUsage);
  malhaBolhas.frustumCulled = false;
  malhaBolhas.count = 0;
  grupo.add(malhaBolhas);

  const bAtiva = new Uint8Array(MAX_BOLHAS);
  const bPos = new Float32Array(MAX_BOLHAS * 3);
  const bVel = new Float32Array(MAX_BOLHAS * 3);
  const bVida = new Float32Array(MAX_BOLHAS);
  const bVidaMax = new Float32Array(MAX_BOLHAS);
  const bRaio = new Float32Array(MAX_BOLHAS);
  const bTipo = new Uint8Array(MAX_BOLHAS); // 0 = salpico (gravidade), 1 = bolha (sobe)
  const bCor = new Float32Array(MAX_BOLHAS * 3);
  let proxBolha = 0;

  // ---------- 4. PROJÉTEIS METÁLICOS (ARPÃO COM FARPAS + HASTE) E ESFERAS (1 chamada de desenho)
  const projPos = new Float32Array(MAX_VERTS_PROJ * 3);
  const projNrm = new Float32Array(MAX_VERTS_PROJ * 3);
  const projCol = new Float32Array(MAX_VERTS_PROJ * 3);
  const projIdx = new Uint16Array(MAX_IDX_PROJ);
  const projGeo = new T.BufferGeometry();
  projGeo.setAttribute('position', new T.BufferAttribute(projPos, 3));
  projGeo.setAttribute('normal', new T.BufferAttribute(projNrm, 3));
  projGeo.setAttribute('color', new T.BufferAttribute(projCol, 3));
  projGeo.setIndex(new T.BufferAttribute(projIdx, 1));
  projGeo.setDrawRange(0, 0);
  const projMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.30,
    metalness: 0.52,
  });
  const malhaProj = new T.Mesh(projGeo, projMat);
  malhaProj.frustumCulled = false;
  malhaProj.visible = false;
  grupo.add(malhaProj);

  // ---------- 5. REDE ABERTA EM LOSANGOS (1 chamada de desenho: LineSegments reutilizada)
  const redePos = new Float32Array(MAX_REDES * SEGS_POR_REDE * 2 * 3);
  const redeGeo = new T.BufferGeometry();
  redeGeo.setAttribute('position', new T.BufferAttribute(redePos, 3));
  redeGeo.setDrawRange(0, 0);
  const redeMat = new T.LineBasicMaterial({ color: 0xf4ead2, transparent: true, opacity: 0.92 });
  const malhaRede = new T.LineSegments(redeGeo, redeMat);
  malhaRede.frustumCulled = false;
  malhaRede.visible = false;
  grupo.add(malhaRede);

  // ---------- 6. NÚMEROS DE DANO OPCIONAIS (1 chamada de desenho: quads pré-alocados)
  const atlasTex = criarAtlasDigitos();
  const numPos = new Float32Array(MAX_QUADS_NUM * 4 * 3);
  const numUv = new Float32Array(MAX_QUADS_NUM * 4 * 2);
  const numIdx = [];
  for (let i = 0; i < MAX_QUADS_NUM; i++) {
    const o = i * 4;
    numIdx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const numGeo = new T.BufferGeometry();
  numGeo.setAttribute('position', new T.BufferAttribute(numPos, 3));
  numGeo.setAttribute('uv', new T.BufferAttribute(numUv, 2));
  numGeo.setIndex(numIdx);
  numGeo.setDrawRange(0, 0);
  const numMat = new T.MeshBasicMaterial({
    map: atlasTex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const malhaNumeros = new T.Mesh(numGeo, numMat);
  malhaNumeros.frustumCulled = false;
  malhaNumeros.renderOrder = 20;
  malhaNumeros.visible = false;
  grupo.add(malhaNumeros);

  const poolNumeros = Array.from({ length: MAX_NUMEROS }, () => ({
    ativo: false, texto: '', x: 0, y: 0, z: 0, vida: 0, vidaMax: 0.85,
  }));
  let proxNumero = 0;
  let exibirNumeros = Boolean(mostrarNumeros);

  // Temporários reutilizáveis (zero alocações em atualizar)
  const tmpM4 = new T.Matrix4();
  const tmpPos = new T.Vector3();
  const tmpEsc = new T.Vector3();
  const tmpQuat = new T.Quaternion();
  const tmpCor = new T.Color();
  const tmpDir = new T.Vector3();
  const tmpLado = new T.Vector3();
  const tmpCima = new T.Vector3();
  const tmpRight = new T.Vector3(1, 0, 0);
  const tmpUp = new T.Vector3(0, 1, 0);
  const tmpRedeA = new T.Vector3();
  const tmpRedeB = new T.Vector3();

  let rastoTimer = 0;
  const rastoDur = 0.17;
  const rastoCache = {
    tipo: 'arco', x: 0, y: 0.9, z: 0, angulo: 0,
    alcance: 3, arco: 1.5, largura: 0.6, progresso: 0.5, cor: '#5ceeff',
  };

  function gerarBolha(x, y, z, vx, vy, vz, raio, vida, tipo, hexCor) {
    const i = proxBolha;
    proxBolha = (proxBolha + 1) % MAX_BOLHAS;
    bAtiva[i] = 1;
    const j = i * 3;
    bPos[j] = x; bPos[j + 1] = y; bPos[j + 2] = z;
    bVel[j] = vx; bVel[j + 1] = vy; bVel[j + 2] = vz;
    bRaio[i] = raio;
    bVida[i] = vida;
    bVidaMax[i] = vida;
    bTipo[i] = tipo;
    tmpCor.set(hexCor);
    bCor[j] = tmpCor.r; bCor[j + 1] = tmpCor.g; bCor[j + 2] = tmpCor.b;
  }

  function salpicar(x, y, z, qtd = 14, corBase = '#5ceeff', forca = 3.2) {
    for (let k = 0; k < qtd; k++) {
      const ang = (k / qtd) * Math.PI * 2 + random() * 0.45;
      const spd = (0.45 + random() * 0.85) * forca;
      const ehBolha = (k % 3) === 0;
      const vy = ehBolha ? (1.0 + random() * 1.4) : (2.2 + random() * 2.6);
      const cor = ehBolha ? '#e6fcff' : (k % 2 === 0 ? corBase : '#88e8ff');
      gerarBolha(
        x + cos(ang) * 0.12,
        y + random() * 0.18,
        z + sin(ang) * 0.12,
        cos(ang) * spd * (ehBolha ? 0.35 : 1.0),
        vy,
        sin(ang) * spd * (ehBolha ? 0.35 : 1.0),
        ehBolha ? (0.06 + random() * 0.08) : (0.045 + random() * 0.05),
        ehBolha ? (0.55 + random() * 0.45) : (0.35 + random() * 0.25),
        ehBolha ? 1 : 0,
        cor,
      );
    }
  }

  function mostrarNumero(x, y, z, dano) {
    if (!exibirNumeros || !atlasTex) return;
    const item = poolNumeros[proxNumero];
    proxNumero = (proxNumero + 1) % MAX_NUMEROS;
    item.ativo = true;
    item.texto = String(Math.max(1, Math.round(dano)));
    item.x = x + (random() - 0.5) * 0.22;
    item.y = y + 0.35;
    item.z = z + (random() - 0.5) * 0.22;
    item.vida = item.vidaMax;
  }

  function reagir(eventos) {
    if (!eventos?.length) return;
    for (let i = 0; i < eventos.length; i++) {
      const ev = eventos[i];
      if (ev.tipo === 'acertou' || ev.tipo === 'dano_continuo') {
        salpicar(ev.x, ev.y ?? 0.7, ev.z, ev.golpe === 3 ? 20 : 12, ev.cor ?? '#4ef2ea', ev.golpe === 3 ? 4.0 : 3.0);
        mostrarNumero(ev.x, ev.y ?? 0.7, ev.z, ev.dano);
      } else if (ev.tipo === 'prendeu') {
        salpicar(ev.x, ev.y ?? 0.7, ev.z, ev.flutuando ? 16 : 12, ev.flutuando ? '#a8f6ff' : (ev.tipoArma === 'rede' ? '#f4ead2' : '#fff0a6'), 2.4);
      } else if (ev.tipo === 'onda' || ev.tipo === 'explosao_bolhas' || ev.tipo === 'impacto_pesado') {
        salpicar(ev.x, ev.y ?? 0.5, ev.z, 24, ev.cor ?? '#3de8df', 4.6);
      } else if (ev.tipo === 'efeito_elemental' || ev.tipo === 'apagou_fogo') {
        salpicar(ev.x, ev.y ?? 0.7, ev.z, 12, ev.cor ?? '#62f5ff', 2.6);
      } else if (ev.tipo === 'bloqueou') {
        salpicar(ev.x ?? 0, 1.0, ev.z ?? 0, 10, '#ffe08a', 2.2);
      } else if (ev.tipo === 'atraiu' || ev.tipo === 'distraiu') {
        salpicar(ev.x, ev.y ?? 0.4, ev.z, 7, ev.tipo === 'atraiu' ? '#ffd257' : '#6cf082', 1.8);
      } else if (ev.tipo === 'errou' && (ev.modo === 'forte' || ev.tipoArma === 'arpao')) {
        salpicar(ev.x, ev.y ?? 0.3, ev.z, 6, '#c2f3ff', 1.5);
      }
    }
  }

  function atualizarCorda(corda) {
    if (!corda || !corda.ativa) {
      malhaCorda.visible = false;
      return;
    }
    const dx = corda.x1 - corda.x0;
    const dy = corda.y1 - corda.y0;
    const dz = corda.z1 - corda.z0;
    tmpDir.set(dx, dy, dz);
    const comp = tmpDir.length();
    if (comp < 1e-4) {
      malhaCorda.visible = false;
      return;
    }
    malhaCorda.visible = true;
    const ehCorrente = corda.cor === '#c2a46c';
    cordaMat.color.set(corda.cor ?? '#e8d5ae');
    cordaMat.metalness = ehCorrente ? 0.55 : 0.08;
    cordaMat.roughness = ehCorrente ? 0.38 : 0.72;
    const folga = (1 - (corda.tensao ?? 0.5)) * 0.24;
    tmpDir.divideScalar(comp);
    tmpLado.set(tmpDir.z, 0, -tmpDir.x);
    if (tmpLado.lengthSq() < 1e-4) tmpLado.set(1, 0, 0);
    tmpLado.normalize();
    tmpCima.crossVectors(tmpDir, tmpLado).normalize();

    // Corda fina e redonda (6.5 mm de raio; corrente ligeiramente mais espessa)
    const r = ehCorrente ? 0.0095 : 0.0065;
    for (let i = 0; i <= SEG_CORDA; i++) {
      const s = i / SEG_CORDA;
      const px = corda.x0 + dx * s;
      const py = max(0.06, corda.y0 + dy * s - 4 * s * (1 - s) * folga * min(comp, 4));
      const pz = corda.z0 + dz * s;
      for (let k = 0; k < LADOS_CORDA; k++) {
        const a = (k / LADOS_CORDA) * Math.PI * 2;
        const ca = cos(a), sa = sin(a);
        const nx = tmpLado.x * ca + tmpCima.x * sa;
        const ny = tmpLado.y * ca + tmpCima.y * sa;
        const nz = tmpLado.z * ca + tmpCima.z * sa;
        const j = (i * LADOS_CORDA + k) * 3;
        cordaPos[j] = px + nx * r;
        cordaPos[j + 1] = py + ny * r;
        cordaPos[j + 2] = pz + nz * r;
        cordaNrm[j] = nx;
        cordaNrm[j + 1] = ny;
        cordaNrm[j + 2] = nz;
      }
    }
    cordaGeo.attributes.position.needsUpdate = true;
    cordaGeo.attributes.normal.needsUpdate = true;
  }

  function zerarVerts(ini, fim) {
    for (let v = ini; v < fim; v++) {
      const j = v * 3, c = v * 4;
      rastoPos[j] = 0; rastoPos[j + 1] = -99; rastoPos[j + 2] = 0;
      rastoCol[c + 3] = 0;
    }
  }

  function atualizarRastoEOnda(rasto, livres, dt) {
    if (rasto) {
      rastoCache.tipo = rasto.tipo;
      rastoCache.x = rasto.x;
      rastoCache.y = rasto.y;
      rastoCache.z = rasto.z;
      rastoCache.angulo = rasto.angulo;
      rastoCache.alcance = rasto.alcance;
      rastoCache.arco = rasto.arco;
      rastoCache.largura = rasto.largura;
      rastoCache.progresso = rasto.progresso ?? 0.65;
      rastoCache.cor = rasto.cor ?? '#5ceeff';
      rastoTimer = rastoDur;
    } else if (rastoTimer > 0) {
      rastoTimer = max(0, rastoTimer - dt);
      rastoCache.progresso = min(1, rastoCache.progresso + dt * 2.2);
    }

    let onda = null;
    for (let i = 0; i < livres.length; i++) {
      if (livres[i].tipo === 'onda_agua') { onda = livres[i]; break; }
    }

    if (rastoTimer <= 0 && !onda) {
      malhaRasto.visible = false;
      return;
    }
    malhaRasto.visible = true;

    // Parte A: Rasto fino e curvo seguindo a ponta da arma (mais claro na borda da frente, desvanece atrás e dentro)
    if (rastoTimer > 0) {
      const fade = pow(rastoTimer / max(1e-4, rastoDur), 1.15);
      tmpCor.set(rastoCache.cor);
      const { tipo, x, y, z, angulo, alcance, arco, largura, progresso } = rastoCache;
      if (tipo === 'arco') {
        const angIni = angulo - arco * 0.5;
        const angFrente = angIni + arco * min(1, 0.22 + progresso * 0.85);
        const angCauda = max(angIni, angFrente - arco * 0.78);
        const largMax = min(0.36, max(0.14, alcance * 0.13));

        for (let i = 0; i <= SEG_RASTO; i++) {
          const s = i / SEG_RASTO; // 0 = cauda atrás, 1 = ponta da arma na frente
          const a = angCauda + (angFrente - angCauda) * s;
          const sx = sin(a), sz = cos(a);
          // Largura fina afinando em ponta na cauda e acompanhando a curva da ponta da arma
          const afilamento = pow(s, 0.72) * (1 - 0.28 * pow(s, 6));
          const largFita = largMax * afilamento;
          const rOut = alcance * (0.93 + 0.08 * s);
          const rMid = max(0.25, rOut - largFita * 0.40);
          const rIn = max(0.20, rOut - largFita);
          const yCurva = y + sin(s * Math.PI) * 0.13 - 0.04;

          const caudaFade = pow(s, 1.85);
          const pontaSuave = s > 0.92 ? max(0.28, (1 - s) / 0.08) : 1.0;
          const aBase = caudaFade * pontaSuave * fade;

          const v0 = i * 3;
          const v1 = v0 + 1;
          const v2 = v0 + 2;

          // Borda interna: desvanece totalmente para dentro (alpha = 0)
          rastoPos[v0 * 3] = x + sx * rIn; rastoPos[v0 * 3 + 1] = yCurva - 0.02; rastoPos[v0 * 3 + 2] = z + sz * rIn;
          rastoCol[v0 * 4] = tmpCor.r; rastoCol[v0 * 4 + 1] = tmpCor.g; rastoCol[v0 * 4 + 2] = tmpCor.b; rastoCol[v0 * 4 + 3] = 0.0;

          // Miolo translúcido com a cor da arma
          rastoPos[v1 * 3] = x + sx * rMid; rastoPos[v1 * 3 + 1] = yCurva; rastoPos[v1 * 3 + 2] = z + sz * rMid;
          rastoCol[v1 * 4] = min(1, tmpCor.r * 0.85 + 0.20);
          rastoCol[v1 * 4 + 1] = min(1, tmpCor.g * 0.85 + 0.22);
          rastoCol[v1 * 4 + 2] = min(1, tmpCor.b * 0.85 + 0.24);
          rastoCol[v1 * 4 + 3] = 0.40 * aBase;

          // Borda externa da frente: clara/luminosa seguindo a ponta da arma
          rastoPos[v2 * 3] = x + sx * rOut; rastoPos[v2 * 3 + 1] = yCurva + 0.02; rastoPos[v2 * 3 + 2] = z + sz * rOut;
          rastoCol[v2 * 4] = min(1, tmpCor.r * 0.28 + 0.72);
          rastoCol[v2 * 4 + 1] = min(1, tmpCor.g * 0.28 + 0.74);
          rastoCol[v2 * 4 + 2] = min(1, tmpCor.b * 0.25 + 0.78);
          rastoCol[v2 * 4 + 3] = 0.86 * aBase;
        }
      } else {
        // Estocada fina e luminosa (lança / tridente) com bordas desvanecendo suavemente
        const fx = sin(angulo), fz = cos(angulo);
        const lx = cos(angulo), lz = -sin(angulo);
        for (let i = 0; i <= SEG_RASTO; i++) {
          const s = i / SEG_RASTO;
          const dist = 0.35 + s * (alcance - 0.35);
          const meio = min(0.24, largura * 0.26) * sin(s * Math.PI);
          const aBase = pow(s, 1.3) * sin(s * Math.PI) * fade;
          const v0 = i * 3, v1 = v0 + 1, v2 = v0 + 2;

          rastoPos[v0 * 3] = x + fx * dist - lx * meio; rastoPos[v0 * 3 + 1] = y; rastoPos[v0 * 3 + 2] = z + fz * dist - lz * meio;
          rastoCol[v0 * 4] = tmpCor.r; rastoCol[v0 * 4 + 1] = tmpCor.g; rastoCol[v0 * 4 + 2] = tmpCor.b; rastoCol[v0 * 4 + 3] = 0.0;

          rastoPos[v1 * 3] = x + fx * dist; rastoPos[v1 * 3 + 1] = y + 0.02; rastoPos[v1 * 3 + 2] = z + fz * dist;
          rastoCol[v1 * 4] = min(1, tmpCor.r * 0.3 + 0.7); rastoCol[v1 * 4 + 1] = min(1, tmpCor.g * 0.3 + 0.72); rastoCol[v1 * 4 + 2] = min(1, tmpCor.b * 0.25 + 0.76); rastoCol[v1 * 4 + 3] = 0.85 * aBase;

          rastoPos[v2 * 3] = x + fx * dist + lx * meio; rastoPos[v2 * 3 + 1] = y; rastoPos[v2 * 3 + 2] = z + fz * dist + lz * meio;
          rastoCol[v2 * 4] = tmpCor.r; rastoCol[v2 * 4 + 1] = tmpCor.g; rastoCol[v2 * 4 + 2] = tmpCor.b; rastoCol[v2 * 4 + 3] = 0.0;
        }
      }
    } else {
      zerarVerts(0, VERTS_RASTO);
    }

    // Parte B: Onda curva em arco rente ao chão com crista branca de espuma e pontas desvanecendo
    if (onda) {
      const fx = sin(onda.angulo), fz = cos(onda.angulo);
      const lx = cos(onda.angulo), lz = -sin(onda.angulo);
      const meiaLarg = max(0.8, (onda.largura ?? 2.4) * 0.55);
      tmpCor.set(onda.cor ?? '#2ac4e8');
      for (let i = 0; i <= SEG_ONDA; i++) {
        const s = i / SEG_ONDA;
        const u = (s - 0.5) * 2;
        const perfil = max(0, 1 - u * u);
        const alphaPonta = pow(perfil, 0.75);
        const avancoArco = perfil * 0.65;
        const lat = u * meiaLarg;
        const bx = onda.x + lx * lat + fx * (avancoArco - 0.45);
        const bz = onda.z + lz * lat + fz * (avancoArco - 0.45);
        const mx = onda.x + lx * lat + fx * (avancoArco + 0.05);
        const mz = onda.z + lz * lat + fz * (avancoArco + 0.05);
        const cx = onda.x + lx * lat + fx * (avancoArco + 0.34);
        const cz = onda.z + lz * lat + fz * (avancoArco + 0.34);

        const hOnda = 0.14 + perfil * 0.58;
        const v0 = offOnda + i * 3;
        const v1 = v0 + 1;
        const v2 = v0 + 2;

        rastoPos[v0 * 3] = bx; rastoPos[v0 * 3 + 1] = 0.04; rastoPos[v0 * 3 + 2] = bz;
        rastoCol[v0 * 4] = tmpCor.r * 0.55; rastoCol[v0 * 4 + 1] = tmpCor.g * 0.85; rastoCol[v0 * 4 + 2] = min(1, tmpCor.b * 1.1); rastoCol[v0 * 4 + 3] = 0.58 * alphaPonta;

        rastoPos[v1 * 3] = mx; rastoPos[v1 * 3 + 1] = hOnda * 0.78; rastoPos[v1 * 3 + 2] = mz;
        rastoCol[v1 * 4] = tmpCor.r * 0.85 + 0.15; rastoCol[v1 * 4 + 1] = tmpCor.g * 0.92 + 0.08; rastoCol[v1 * 4 + 2] = min(1, tmpCor.b + 0.15); rastoCol[v1 * 4 + 3] = 0.82 * alphaPonta;

        rastoPos[v2 * 3] = cx; rastoPos[v2 * 3 + 1] = hOnda * 0.96; rastoPos[v2 * 3 + 2] = cz;
        rastoCol[v2 * 4] = 0.96; rastoCol[v2 * 4 + 1] = 0.99; rastoCol[v2 * 4 + 2] = 1.0; rastoCol[v2 * 4 + 3] = 0.94 * alphaPonta;
      }
    } else {
      zerarVerts(VERTS_RASTO, totalVertsRasto);
    }

    rastoGeo.attributes.position.needsUpdate = true;
    rastoGeo.attributes.color.needsUpdate = true;
  }

  function atualizarRedes(redes) {
    if (!redes || redes.length === 0) {
      malhaRede.visible = false;
      redeGeo.setDrawRange(0, 0);
      return;
    }

    let segs = 0;
    const maxSegsTotal = MAX_REDES * SEGS_POR_REDE;
    const addLinha = (x0, y0, z0, x1, y1, z1) => {
      if (segs >= maxSegsTotal) return;
      const o = segs * 6;
      redePos[o] = x0; redePos[o + 1] = y0; redePos[o + 2] = z0;
      redePos[o + 3] = x1; redePos[o + 4] = y1; redePos[o + 5] = z1;
      segs++;
    };

    const nRedes = min(MAX_REDES, redes.length);
    const pontoRede = (out, r, raio, copa, u, v) => {
      const rx = (u - v) * 0.5;
      const rz = (u + v) * 0.5;
      const dist2 = rx * rx + rz * rz;
      const f = dist2 > 1 ? 1 / sqrt(dist2) : 1;
      const lx = rx * f * raio;
      const lz = rz * f * raio;
      const dNorm = min(1, sqrt(lx * lx + lz * lz) / raio);
      const ly = max(0.05, r.y + (1 - dNorm * dNorm) * copa - (r.caindo ? dNorm * 0.45 : 0));
      out.set(r.x + lx, ly, r.z + lz);
    };

    for (let rIdx = 0; rIdx < nRedes; rIdx++) {
      const r = redes[rIdx];
      const raio = max(0.35, r.raio ?? 1.0);
      const copa = r.caindo ? 0.55 : 0.25;

      for (let i = 0; i <= GRADE_REDE; i++) {
        const u = (i / GRADE_REDE) * 2 - 1;
        for (let j = 0; j < GRADE_REDE; j++) {
          const v0 = (j / GRADE_REDE) * 2 - 1;
          const v1 = ((j + 1) / GRADE_REDE) * 2 - 1;
          pontoRede(tmpRedeA, r, raio, copa, u, v0);
          pontoRede(tmpRedeB, r, raio, copa, u, v1);
          addLinha(tmpRedeA.x, tmpRedeA.y, tmpRedeA.z, tmpRedeB.x, tmpRedeB.y, tmpRedeB.z);
          pontoRede(tmpRedeA, r, raio, copa, v0, u);
          pontoRede(tmpRedeB, r, raio, copa, v1, u);
          addLinha(tmpRedeA.x, tmpRedeA.y, tmpRedeA.z, tmpRedeB.x, tmpRedeB.y, tmpRedeB.z);
        }
      }
      for (let k = 0; k < 12; k++) {
        const a0 = (k / 12) * Math.PI * 2;
        const a1 = ((k + 1) / 12) * Math.PI * 2;
        const yBorda = max(0.05, r.y - (r.caindo ? 0.45 : 0.05));
        addLinha(
          r.x + cos(a0) * raio, yBorda, r.z + sin(a0) * raio,
          r.x + cos(a1) * raio, yBorda, r.z + sin(a1) * raio,
        );
      }
    }

    redeGeo.setDrawRange(0, segs * 2);
    malhaRede.visible = segs > 0;
    if (segs > 0) redeGeo.attributes.position.needsUpdate = true;
  }

  function atualizarBolhas(dt, bolhasPresas) {
    let n = 0;
    for (let i = 0; i < MAX_BOLHAS; i++) {
      if (!bAtiva[i]) continue;
      bVida[i] -= dt;
      if (bVida[i] <= 0) { bAtiva[i] = 0; continue; }
      const j = i * 3;
      if (bTipo[i] === 0) {
        bVel[j + 1] -= 9.5 * dt;
      } else {
        bVel[j + 1] += 0.6 * dt;
        bVel[j] *= (1 - 2.2 * dt);
        bVel[j + 2] *= (1 - 2.2 * dt);
      }
      bPos[j] += bVel[j] * dt;
      bPos[j + 1] = max(0.05, bPos[j + 1] + bVel[j + 1] * dt);
      bPos[j + 2] += bVel[j + 2] * dt;

      const frac = bVida[i] / max(1e-4, bVidaMax[i]);
      const sc = bRaio[i] * (0.35 + 0.65 * frac);
      tmpPos.set(bPos[j], bPos[j + 1], bPos[j + 2]);
      tmpEsc.set(sc, sc, sc);
      tmpQuat.identity();
      tmpM4.compose(tmpPos, tmpQuat, tmpEsc);
      malhaBolhas.setMatrixAt(n, tmpM4);
      tmpCor.setRGB(bCor[j], bCor[j + 1], bCor[j + 2]);
      malhaBolhas.setColorAt(n, tmpCor);
      n++;
    }
    const presas = bolhasPresas ?? LISTA_VAZIA;
    for (let i = 0; i < presas.length && n < MAX_BOLHAS; i++) {
      const bp = presas[i];
      const sc = max(0.55, bp.raio ?? 0.78);
      tmpPos.set(bp.x, bp.y, bp.z);
      tmpEsc.set(sc, sc, sc);
      tmpQuat.identity();
      tmpM4.compose(tmpPos, tmpQuat, tmpEsc);
      malhaBolhas.setMatrixAt(n, tmpM4);
      tmpCor.set(bp.cor ?? '#a8f6ff');
      malhaBolhas.setColorAt(n, tmpCor);
      n++;
    }
    malhaBolhas.count = n;
    malhaBolhas.visible = n > 0;
    if (n > 0) {
      malhaBolhas.instanceMatrix.needsUpdate = true;
      if (malhaBolhas.instanceColor) malhaBolhas.instanceColor.needsUpdate = true;
    }
  }

  function atualizarProjeteis(estado, dt) {
    let vOut = 0;
    let iOut = 0;

    const copiarMolde = (tpl, px, py, pz, ang, sx, sy, sz, tr, tg, tb) => {
      if (vOut + tpl.vCount > MAX_VERTS_PROJ || iOut + tpl.iCount > MAX_IDX_PROJ) return;
      const ca = cos(ang), sa = sin(ang);
      const baseV = vOut;
      const tPos = tpl.pos, tNrm = tpl.nrm, tCol = tpl.col, tIdx = tpl.idx;
      for (let v = 0; v < tpl.vCount; v++) {
        const s3 = v * 3;
        const d3 = (baseV + v) * 3;
        const rx = tPos[s3] * sx;
        const ry = tPos[s3 + 1] * sy;
        const rz = tPos[s3 + 2] * sz;
        projPos[d3] = px + rx * ca + rz * sa;
        projPos[d3 + 1] = py + ry;
        projPos[d3 + 2] = pz - rx * sa + rz * ca;

        const nx = tNrm[s3] / (sx || 1);
        const ny = tNrm[s3 + 1] / (sy || 1);
        const nz = tNrm[s3 + 2] / (sz || 1);
        const nl = sqrt(nx * nx + ny * ny + nz * nz) || 1;
        const ux = nx / nl, uy = ny / nl, uz = nz / nl;
        projNrm[d3] = ux * ca + uz * sa;
        projNrm[d3 + 1] = uy;
        projNrm[d3 + 2] = -ux * sa + uz * ca;

        projCol[d3] = tCol[s3] * tr;
        projCol[d3 + 1] = tCol[s3 + 1] * tg;
        projCol[d3 + 2] = tCol[s3 + 2] * tb;
      }
      for (let k = 0; k < tpl.iCount; k++) {
        projIdx[iOut + k] = baseV + tIdx[k];
      }
      vOut += tpl.vCount;
      iOut += tpl.iCount;
    };

    // Projétil principal preso à ação (arpão metálico com farpas, lança, gancho, âncora ou isca)
    const p = estado?.projetil;
    if (p && p.ativo) {
      const ang = p.angulo ?? 0;
      if (p.tipo === 'arpao') {
        // Ponta metálica de arpão com farpas e haste curta (cor de aço + latão)
        copiarMolde(TEMPLATE_ARPAO, p.x, p.y, p.z, ang, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0);
      } else if (p.tipo === 'lanca') {
        tmpCor.set(p.cor ?? '#b6d2e8');
        copiarMolde(TEMPLATE_ARPAO, p.x, p.y, p.z, ang, 0.92, 0.92, 1.48, 0.55 + tmpCor.r * 0.45, 0.55 + tmpCor.g * 0.45, 0.55 + tmpCor.b * 0.45);
      } else if (p.tipo === 'gancho') {
        copiarMolde(TEMPLATE_ARPAO, p.x, p.y, p.z, ang, 1.25, 1.25, 0.92, 0.92, 0.96, 1.0);
      } else if (p.tipo === 'ancora') {
        tmpCor.set(p.cor ?? '#8fb4c9');
        copiarMolde(TEMPLATE_ESFERA, p.x, p.y, p.z, ang, 1.8, 1.8, 1.8, tmpCor.r, tmpCor.g, tmpCor.b);
      } else {
        tmpCor.set(p.cor ?? '#5ceeff');
        copiarMolde(TEMPLATE_ESFERA, p.x, p.y, p.z, ang, 0.55, 0.55, 0.55, tmpCor.r, tmpCor.g, tmpCor.b);
      }
    }

    const livres = estado?.projeteis ?? LISTA_VAZIA;
    for (let i = 0; i < livres.length; i++) {
      const lp = livres[i];
      if (lp.tipo === 'onda_agua') {
        if (random() < dt * 18) {
          gerarBolha(lp.x + (random() - 0.5) * (lp.largura ?? 2) * 0.6, 0.35, lp.z, (random() - 0.5) * 1.4, 1.4, (random() - 0.5) * 1.4, 0.065, 0.38, 1, '#e8fcff');
        }
        continue;
      }
      if (lp.tipo === 'rede') continue;

      tmpCor.set(lp.cor ?? '#5ceeff');
      const ang = lp.angulo ?? 0;
      if (lp.tipo === 'baiacu') {
        const s = (lp.escala ?? 1.0) * 1.25;
        copiarMolde(TEMPLATE_ESFERA, lp.x, lp.y, lp.z, ang, s, s, s, tmpCor.r, tmpCor.g, tmpCor.b);
      } else if (lp.tipo === 'bolha') {
        copiarMolde(TEMPLATE_ESFERA, lp.x, lp.y, lp.z, ang, 1.5, 1.5, 1.5, tmpCor.r, tmpCor.g, tmpCor.b);
      } else if (lp.tipo === 'jato_agua') {
        copiarMolde(TEMPLATE_ESFERA, lp.x, lp.y, lp.z, ang, 0.8, 0.8, 2.2, tmpCor.r, tmpCor.g, tmpCor.b);
      } else {
        copiarMolde(TEMPLATE_ESFERA, lp.x, lp.y, lp.z, ang, 0.65, 0.65, 0.85, tmpCor.r, tmpCor.g, tmpCor.b);
      }

      if ((lp.tipo === 'jato_agua' || lp.tipo === 'bolha') && random() < dt * 16) {
        gerarBolha(lp.x, lp.y, lp.z, (random() - 0.5) * 1.0, 1.0, (random() - 0.5) * 1.0, 0.055, 0.35, 1, lp.cor ?? '#80ecff');
      }
    }

    const ativas = estado?.iscasAtivas ?? LISTA_VAZIA;
    for (let i = 0; i < ativas.length; i++) {
      const a = ativas[i];
      tmpCor.set(a.cor ?? '#ffd257');
      copiarMolde(TEMPLATE_ESFERA, a.x, a.y + sin(a.tempo * 7) * 0.04, a.z, a.angulo ?? 0, 0.75, 0.75, 1.05, tmpCor.r, tmpCor.g, tmpCor.b);
      if (random() < dt * 10) {
        gerarBolha(a.x, a.y, a.z, (random() - 0.5) * 0.5, 0.9, (random() - 0.5) * 0.5, 0.045, 0.4, 1, a.cor ?? '#7ef5ff');
      }
    }

    projGeo.setDrawRange(0, iOut);
    malhaProj.visible = iOut > 0;
    if (iOut > 0) {
      projGeo.attributes.position.needsUpdate = true;
      projGeo.attributes.normal.needsUpdate = true;
      projGeo.attributes.color.needsUpdate = true;
      projGeo.index.needsUpdate = true;
    }
  }

  function atualizarNumeros(dt, camera) {
    if (!exibirNumeros || !atlasTex) {
      malhaNumeros.visible = false;
      return;
    }
    if (camera) {
      tmpRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
      tmpUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
    } else {
      tmpRight.set(1, 0, 0);
      tmpUp.set(0, 1, 0);
    }

    let q = 0;
    const invN = 1 / ATLAS_CHARS.length;
    for (let i = 0; i < MAX_NUMEROS; i++) {
      const it = poolNumeros[i];
      if (!it.ativo) continue;
      it.vida -= dt;
      if (it.vida <= 0) { it.ativo = false; continue; }
      it.y += 1.05 * dt;
      const str = it.texto;
      const tam = 0.26 * (0.75 + 0.25 * (it.vida / max(1e-4, it.vidaMax)));
      const larguraTot = str.length * tam * 0.72;
      for (let c = 0; c < str.length && q < MAX_QUADS_NUM; c++) {
        const gi = ATLAS_CHARS.indexOf(str[c]);
        if (gi < 0) continue;
        const offX = -larguraTot * 0.5 + (c + 0.5) * tam * 0.72;
        const cx = it.x + tmpRight.x * offX;
        const cy = it.y + tmpRight.y * offX;
        const cz = it.z + tmpRight.z * offX;
        const hw = tam * 0.5, hh = tam * 0.5;
        const pOff = q * 12;
        numPos[pOff]     = cx - tmpRight.x * hw - tmpUp.x * hh;
        numPos[pOff + 1] = cy - tmpRight.y * hw - tmpUp.y * hh;
        numPos[pOff + 2] = cz - tmpRight.z * hw - tmpUp.z * hh;

        numPos[pOff + 3] = cx + tmpRight.x * hw - tmpUp.x * hh;
        numPos[pOff + 4] = cy + tmpRight.y * hw - tmpUp.y * hh;
        numPos[pOff + 5] = cz + tmpRight.z * hw - tmpUp.z * hh;

        numPos[pOff + 6] = cx + tmpRight.x * hw + tmpUp.x * hh;
        numPos[pOff + 7] = cy + tmpRight.y * hw + tmpUp.y * hh;
        numPos[pOff + 8] = cz + tmpRight.z * hw + tmpUp.z * hh;

        numPos[pOff + 9]  = cx - tmpRight.x * hw + tmpUp.x * hh;
        numPos[pOff + 10] = cy - tmpRight.y * hw + tmpUp.y * hh;
        numPos[pOff + 11] = cz - tmpRight.z * hw + tmpUp.z * hh;

        const u0 = gi * invN, u1 = (gi + 1) * invN;
        const uOff = q * 8;
        numUv[uOff] = u0; numUv[uOff + 1] = 0;
        numUv[uOff + 2] = u1; numUv[uOff + 3] = 0;
        numUv[uOff + 4] = u1; numUv[uOff + 5] = 1;
        numUv[uOff + 6] = u0; numUv[uOff + 7] = 1;
        q++;
      }
    }

    numGeo.setDrawRange(0, q * 6);
    malhaNumeros.visible = q > 0;
    if (q > 0) {
      numGeo.attributes.position.needsUpdate = true;
      numGeo.attributes.uv.needsUpdate = true;
    }
  }

  return {
    grupo,
    /** Máximo de chamadas de desenho deste módulo (6 <= 6). */
    get maxChamadas() { return 6; },
    get mostrarNumeros() { return exibirNumeros; },
    set mostrarNumeros(v) { exibirNumeros = Boolean(v); if (!exibirNumeros) malhaNumeros.visible = false; },
    reagir,
    atualizar(dt, estado, camera = null) {
      const h = min(max(dt || 0, 0), 0.05);
      const livres = estado?.projeteis ?? LISTA_VAZIA;
      atualizarCorda(estado?.corda);
      atualizarRastoEOnda(estado?.rasto, livres, h);
      atualizarRedes(estado?.redesAtivas);
      atualizarBolhas(h, estado?.bolhasPresas);
      atualizarProjeteis(estado, h);
      atualizarNumeros(h, camera);
    },
    limpar() {
      bAtiva.fill(0);
      rastoTimer = 0;
      for (const it of poolNumeros) it.ativo = false;
      malhaCorda.visible = false;
      malhaRasto.visible = false;
      malhaRede.visible = false;
      malhaBolhas.visible = false;
      malhaProj.visible = false;
      malhaNumeros.visible = false;
    },
    desligar() {
      cena.remove(grupo);
      cordaGeo.dispose(); cordaMat.dispose();
      rastoGeo.dispose(); rastoMat.dispose();
      redeGeo.dispose(); redeMat.dispose();
      bolhaGeo.dispose(); bolhaMat.dispose();
      projGeo.dispose(); projMat.dispose();
      numGeo.dispose(); numMat.dispose();
      atlasTex?.dispose?.();
    },
  };
}

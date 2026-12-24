// Efeitos visuais das armas em Three.js: corda, rasto do golpe, salpicos e bolhas (sem sangue),
// projéteis/iscas em voo e números de dano opcionais.
// Reutiliza todas as malhas e vetores (zero criações por quadro) e usa no máximo 5 chamadas de desenho (<= 6).

import * as T from 'three';

const { sin, cos, min, max, random } = Math;

const SEG_CORDA = 16;
const LADOS_CORDA = 4;
const SEG_RASTO = 14;
const MAX_BOLHAS = 96;
const MAX_PROJ = 24;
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

/**
 * Cria o gerenciador de efeitos reutilizáveis das armas.
 * @param {T.Scene} cena
 * @param {{ mostrarNumeros?: boolean }} [opcoes]
 */
export function criarEfeitos(cena, { mostrarNumeros = true } = {}) {
  const grupo = new T.Group();
  grupo.name = 'efeitos_armas';
  cena.add(grupo);

  // ---------- 1. CORDA (1 chamada de desenho: tubo dinâmico pré-alocado)
  const cordaPos = new Float32Array((SEG_CORDA + 1) * LADOS_CORDA * 3);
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
  cordaGeo.setIndex(cordaIdx);
  const cordaMat = new T.MeshBasicMaterial({ color: 0xf4e3be, side: T.DoubleSide });
  const malhaCorda = new T.Mesh(cordaGeo, cordaMat);
  malhaCorda.frustumCulled = false;
  malhaCorda.visible = false;
  grupo.add(malhaCorda);

  // ---------- 2. RASTO DO GOLPE (1 chamada de desenho: fita curva/lâmina pré-alocada)
  const rastoPos = new Float32Array((SEG_RASTO + 1) * 2 * 3);
  const rastoIdx = [];
  for (let i = 0; i < SEG_RASTO; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    rastoIdx.push(a, b, d, a, d, c);
  }
  const rastoGeo = new T.BufferGeometry();
  rastoGeo.setAttribute('position', new T.BufferAttribute(rastoPos, 3));
  rastoGeo.setIndex(rastoIdx);
  const rastoMat = new T.MeshBasicMaterial({
    color: 0x62f5ec,
    transparent: true,
    opacity: 0.72,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const malhaRasto = new T.Mesh(rastoGeo, rastoMat);
  malhaRasto.frustumCulled = false;
  malhaRasto.visible = false;
  grupo.add(malhaRasto);

  // ---------- 3. SALPICOS E BOLHAS (1 chamada de desenho: InstancedMesh)
  const bolhaGeo = new T.SphereGeometry(1, 8, 6);
  const bolhaMat = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.85,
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

  // ---------- 4. PROJÉTEIS E ISCAS ATIVAS (1 chamada de desenho: InstancedMesh)
  const projGeo = new T.ConeGeometry(0.09, 0.34, 8);
  projGeo.rotateX(Math.PI / 2);
  const projMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.35 });
  const malhaProj = new T.InstancedMesh(projGeo, projMat, MAX_PROJ);
  malhaProj.instanceMatrix.setUsage(T.DynamicDrawUsage);
  malhaProj.frustumCulled = false;
  malhaProj.count = 0;
  grupo.add(malhaProj);

  // ---------- 5. NÚMEROS DE DANO OPCIONAIS (1 chamada de desenho: malha de quads pré-alocada)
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

  // Pool de textos de dano pré-alocado (zero objetos novos por golpe)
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
  const tmpEuler = new T.Euler();
  const tmpCor = new T.Color();
  const tmpDir = new T.Vector3();
  const tmpLado = new T.Vector3();
  const tmpCima = new T.Vector3();
  const tmpRight = new T.Vector3(1, 0, 0);
  const tmpUp = new T.Vector3(0, 1, 0);

  let rastoTimer = 0;
  let rastoDur = 0.16;
  const rastoCache = { tipo: 'arco', x: 0, y: 0.9, z: 0, angulo: 0, alcance: 3, arco: 1.5, largura: 0.6 };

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

  /** Consome a lista de acontecimentos emitida por combate.passo(). */
  function reagir(eventos) {
    if (!eventos?.length) return;
    for (let i = 0; i < eventos.length; i++) {
      const ev = eventos[i];
      if (ev.tipo === 'acertou') {
        salpicar(ev.x, ev.y ?? 0.7, ev.z, ev.golpe === 3 ? 20 : 13, ev.cor ?? '#4ef2ea', ev.golpe === 3 ? 4.0 : 3.0);
        mostrarNumero(ev.x, ev.y ?? 0.7, ev.z, ev.dano);
      } else if (ev.tipo === 'prendeu') {
        salpicar(ev.x, ev.y ?? 0.7, ev.z, ev.tipoArma === 'rede' ? 14 : 10, ev.tipoArma === 'rede' ? '#7ef0cc' : '#fff0a6', 2.4);
      } else if (ev.tipo === 'onda' || ev.tipo === 'explosao_bolhas' || ev.tipo === 'impacto_pesado') {
        salpicar(ev.x, ev.y ?? 0.5, ev.z, 24, ev.cor ?? '#3de8df', 4.6);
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
    malhaCorda.visible = true;
    cordaMat.color.set(corda.cor ?? '#f4e3be');
    const folga = (1 - (corda.tensao ?? 0.5)) * 0.28;
    const dx = corda.x1 - corda.x0;
    const dy = corda.y1 - corda.y0;
    const dz = corda.z1 - corda.z0;
    tmpDir.set(dx, dy, dz);
    const comp = tmpDir.length();
    if (comp < 1e-4) {
      malhaCorda.visible = false;
      return;
    }
    tmpDir.divideScalar(comp);
    tmpLado.set(tmpDir.z, 0, -tmpDir.x);
    if (tmpLado.lengthSq() < 1e-4) tmpLado.set(1, 0, 0);
    tmpLado.normalize();
    tmpCima.crossVectors(tmpDir, tmpLado).normalize();

    const r = 0.015;
    for (let i = 0; i <= SEG_CORDA; i++) {
      const s = i / SEG_CORDA;
      const px = corda.x0 + dx * s;
      const py = max(0.06, corda.y0 + dy * s - 4 * s * (1 - s) * folga * min(comp, 4));
      const pz = corda.z0 + dz * s;
      for (let k = 0; k < LADOS_CORDA; k++) {
        const a = (k / LADOS_CORDA) * Math.PI * 2;
        const ca = cos(a) * r, sa = sin(a) * r;
        const j = (i * LADOS_CORDA + k) * 3;
        cordaPos[j] = px + tmpLado.x * ca + tmpCima.x * sa;
        cordaPos[j + 1] = py + tmpLado.y * ca + tmpCima.y * sa;
        cordaPos[j + 2] = pz + tmpLado.z * ca + tmpCima.z * sa;
      }
    }
    cordaGeo.attributes.position.needsUpdate = true;
  }

  function atualizarRasto(rasto, dt) {
    if (rasto) {
      rastoCache.tipo = rasto.tipo;
      rastoCache.x = rasto.x;
      rastoCache.y = rasto.y;
      rastoCache.z = rasto.z;
      rastoCache.angulo = rasto.angulo;
      rastoCache.alcance = rasto.alcance;
      rastoCache.arco = rasto.arco;
      rastoCache.largura = rasto.largura;
      rastoMat.color.set(rasto.cor ?? '#5ceeff');
      rastoTimer = rastoDur;
    } else if (rastoTimer > 0) {
      rastoTimer = max(0, rastoTimer - dt);
    }

    if (rastoTimer <= 0) {
      malhaRasto.visible = false;
      return;
    }

    malhaRasto.visible = true;
    rastoMat.opacity = 0.72 * (rastoTimer / rastoDur);
    const { tipo, x, y, z, angulo, alcance, arco, largura } = rastoCache;

    if (tipo === 'arco') {
      const rIn = max(0.35, alcance * 0.36);
      const rOut = alcance;
      for (let i = 0; i <= SEG_RASTO; i++) {
        const s = i / SEG_RASTO;
        const a = angulo - arco * 0.5 + arco * s;
        const sx = sin(a), sz = cos(a);
        const j = i * 6;
        rastoPos[j] = x + sx * rIn;
        rastoPos[j + 1] = y;
        rastoPos[j + 2] = z + sz * rIn;
        rastoPos[j + 3] = x + sx * rOut;
        rastoPos[j + 4] = y + 0.04;
        rastoPos[j + 5] = z + sz * rOut;
      }
    } else {
      // Estocada longa e fina (lâmina de luz à frente)
      const fx = sin(angulo), fz = cos(angulo);
      const lx = cos(angulo), lz = -sin(angulo);
      for (let i = 0; i <= SEG_RASTO; i++) {
        const s = i / SEG_RASTO;
        const dist = 0.35 + s * (alcance - 0.35);
        const meio = largura * 0.32 * sin(s * Math.PI);
        const j = i * 6;
        rastoPos[j] = x + fx * dist - lx * meio;
        rastoPos[j + 1] = y;
        rastoPos[j + 2] = z + fz * dist - lz * meio;
        rastoPos[j + 3] = x + fx * dist + lx * meio;
        rastoPos[j + 4] = y;
        rastoPos[j + 5] = z + fz * dist + lz * meio;
      }
    }
    rastoGeo.attributes.position.needsUpdate = true;
  }

  function atualizarBolhas(dt) {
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
    malhaBolhas.count = n;
    malhaBolhas.visible = n > 0;
    if (n > 0) {
      malhaBolhas.instanceMatrix.needsUpdate = true;
      if (malhaBolhas.instanceColor) malhaBolhas.instanceColor.needsUpdate = true;
    }
  }

  function atualizarProjeteis(estado, dt) {
    let n = 0;
    const p = estado?.projetil;
    if (p && p.ativo && n < MAX_PROJ) {
      tmpPos.set(p.x, p.y, p.z);
      tmpEuler.set(0, p.angulo ?? 0, 0);
      tmpQuat.setFromEuler(tmpEuler);
      if (p.tipo === 'lanca') tmpEsc.set(0.65, 0.65, 3.2);
      else if (p.tipo === 'arpao') tmpEsc.set(0.75, 0.75, 1.5);
      else if (p.tipo === 'ancora') tmpEsc.set(2.2, 2.2, 2.2);
      else tmpEsc.set(0.7, 0.7, 0.7);
      tmpM4.compose(tmpPos, tmpQuat, tmpEsc);
      malhaProj.setMatrixAt(n, tmpM4);
      tmpCor.set(p.cor ?? '#5ceeff');
      malhaProj.setColorAt(n, tmpCor);
      n++;
    }

    const livres = estado?.projeteis ?? LISTA_VAZIA;
    for (let i = 0; i < livres.length && n < MAX_PROJ; i++) {
      const lp = livres[i];
      tmpPos.set(lp.x, lp.y, lp.z);
      tmpEuler.set(0, lp.angulo ?? 0, 0);
      tmpQuat.setFromEuler(tmpEuler);
      if (lp.tipo === 'onda_agua') tmpEsc.set(max(4.0, (lp.largura ?? 2.0) * 3.8), 2.4, 2.2);
      else if (lp.tipo === 'rede') tmpEsc.set(3.2, 1.2, 3.2);
      else tmpEsc.set(0.85, 0.85, 1.0);
      tmpM4.compose(tmpPos, tmpQuat, tmpEsc);
      malhaProj.setMatrixAt(n, tmpM4);
      tmpCor.set(lp.cor ?? '#5ceeff');
      malhaProj.setColorAt(n, tmpCor);
      n++;

      if ((lp.tipo === 'onda_agua' || lp.tipo === 'rede') && random() < dt * 16) {
        gerarBolha(lp.x, lp.y, lp.z, (random() - 0.5) * 1.4, 1.2, (random() - 0.5) * 1.4, 0.06, 0.35, 1, lp.cor ?? '#62f5ec');
      }
    }

    const ativas = estado?.iscasAtivas ?? LISTA_VAZIA;
    for (let i = 0; i < ativas.length && n < MAX_PROJ; i++) {
      const a = ativas[i];
      tmpPos.set(a.x, a.y + sin(a.tempo * 7) * 0.04, a.z);
      tmpEuler.set(0, a.angulo ?? 0, 0);
      tmpQuat.setFromEuler(tmpEuler);
      tmpEsc.set(0.95, 0.95, 1.15);
      tmpM4.compose(tmpPos, tmpQuat, tmpEsc);
      malhaProj.setMatrixAt(n, tmpM4);
      tmpCor.set(a.cor ?? '#ffd257');
      malhaProj.setColorAt(n, tmpCor);
      n++;

      // Soltar rasto de bolhinhas suave na isca ativa (sem criar objetos)
      if (random() < dt * 10) {
        gerarBolha(a.x, a.y, a.z, (random() - 0.5) * 0.5, 0.9, (random() - 0.5) * 0.5, 0.045, 0.4, 1, a.cor ?? '#7ef5ff');
      }
    }

    malhaProj.count = n;
    malhaProj.visible = n > 0;
    if (n > 0) {
      malhaProj.instanceMatrix.needsUpdate = true;
      if (malhaProj.instanceColor) malhaProj.instanceColor.needsUpdate = true;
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
        // 4 vértices do billboard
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
    /** Máximo de chamadas de desenho deste módulo (5 <= 6). */
    get maxChamadas() { return 5; },
    get mostrarNumeros() { return exibirNumeros; },
    set mostrarNumeros(v) { exibirNumeros = Boolean(v); if (!exibirNumeros) malhaNumeros.visible = false; },
    reagir,
    atualizar(dt, estado, camera = null) {
      const h = min(max(dt || 0, 0), 0.05);
      atualizarCorda(estado?.corda);
      atualizarRasto(estado?.rasto, h);
      atualizarBolhas(h);
      atualizarProjeteis(estado, h);
      atualizarNumeros(h, camera);
    },
    limpar() {
      bAtiva.fill(0);
      rastoTimer = 0;
      for (const it of poolNumeros) it.ativo = false;
      malhaCorda.visible = false;
      malhaRasto.visible = false;
      malhaBolhas.visible = false;
      malhaProj.visible = false;
      malhaNumeros.visible = false;
    },
    desligar() {
      cena.remove(grupo);
      cordaGeo.dispose(); cordaMat.dispose();
      rastoGeo.dispose(); rastoMat.dispose();
      bolhaGeo.dispose(); bolhaMat.dispose();
      projGeo.dispose(); projMat.dispose();
      numGeo.dispose(); numMat.dispose();
      atlasTex?.dispose?.();
    },
  };
}

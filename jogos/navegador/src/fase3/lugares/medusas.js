// Medusas da Fenda (MEDUSAS) — imagem principal da Fase 3!
// Sino duplo transparente que pulsa, borda em babado ondulada, órgãos internos bioluminescentes,
// 4 braços de renda em espiral e 14 tentáculos longos com atraso físico no vertex shader.
// Usa 2 chamadas de desenho no total (órgãos + sino/renda/tentáculos), com fog completo do Three.js.
import { MEDUSAS, medusaY } from '../plano.js'
import { criarRng, hexLin } from './base3.js'

const { sin, cos, max, min, PI } = Math

// Paletas das medusas: violeta, ciano e rosa (cor do sino + cor quente dos órgãos)
const PALETAS = [
  { sino: hexLin(0x9a5eff), borda: hexLin(0xe2b8ff), orgao: hexLin(0xff74d4) }, // violeta
  { sino: hexLin(0x2ce2ff), borda: hexLin(0xb8fbff), orgao: hexLin(0x70ffda) }, // ciano
  { sino: hexLin(0xff5ea8), borda: hexLin(0xffc6e0), orgao: hexLin(0xffc068) }, // rosa
]

const N_MAX = 10 // MEDUSAS tem 10 entradas

/** Constrói todas as medusas em 2 malhas com ShaderMaterial próprio (+ fog) e devolve atualizador. */
export function construirMedusas(ctx) {
  const { T, grupo, luzes } = ctx
  const rng = criarRng(3031)
  const nMed = min(N_MAX, MEDUSAS.length)

  // Acumuladores de atributos para (1) camada translúcida (sino + babado + braços de renda + tentáculos)
  // e (2) órgãos internos brilhantes
  const accCorpo = criarAcc()
  const accOrgao = criarAcc()

  for (let id = 0; id < nMed; id++) {
    const m = MEDUSAS[id]
    const pal = PALETAS[id % PALETAS.length]
    const nTent = 12 + (id % 3) * 2 // 12, 14 ou 16 tentáculos por medusa!
    construirUmaMedusa(accCorpo, accOrgao, m, id, pal, nTent, rng)
  }

  const posY = new Float32Array(N_MAX)
  const velY = new Float32Array(N_MAX)
  const toque = new Float32Array(N_MAX)
  for (let i = 0; i < nMed; i++) posY[i] = medusaY(MEDUSAS[i], 0)

  const uniBase = {
    uT: { value: 0 },
    uPosY: { value: posY },
    uVelY: { value: velY },
    uToque: { value: toque },
  }

  // 1. Material translúcido do sino, borda ondulada, braços de renda e tentáculos (com fog!)
  const matCorpo = new T.ShaderMaterial({
    uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, uniBase]),
    vertexShader: VERTEX_MEDUSA,
    fragmentShader: FRAG_CORPO,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.NormalBlending,
    fog: true,
  })

  // 2. Material dos órgãos internos brilhantes (fundo escuro + borda acesa + fog!)
  const matOrgao = new T.ShaderMaterial({
    uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, uniBase]),
    vertexShader: VERTEX_MEDUSA,
    fragmentShader: FRAG_ORGAO,
    transparent: true,
    depthWrite: true,
    side: T.FrontSide,
    fog: true,
  })

  // Reatribui os mesmos Float32Arrays após o merge (UniformsUtils.merge clona arrays!)
  matCorpo.uniforms.uPosY.value = posY
  matCorpo.uniforms.uVelY.value = velY
  matCorpo.uniforms.uToque.value = toque
  matOrgao.uniforms.uPosY.value = posY
  matOrgao.uniforms.uVelY.value = velY
  matOrgao.uniforms.uToque.value = toque

  const meshOrgao = finalizarAcc(T, accOrgao, matOrgao, 'medusas-orgaos')
  const meshCorpo = finalizarAcc(T, accCorpo, matCorpo, 'medusas-corpo')
  meshOrgao.renderOrder = 1
  meshCorpo.renderOrder = 2
  grupo.add(meshOrgao, meshCorpo)

  // 3 luzes suaves ao longo da fenda das medusas (violeta, ciano e rosa)
  const pontosLuz = [
    { idx: 1, cor: 0x52e0ff, forca: 2.8 },
    { idx: 4, cor: 0xb672ff, forca: 2.9 },
    { idx: 7, cor: 0xff70b8, forca: 2.8 },
  ]
  for (const pl of pontosLuz) {
    const m = MEDUSAS[pl.idx]
    if (!m) continue
    luzes.push({ x: m.x, y: (m.y0 + m.y1) * 0.5, z: m.z, cor: pl.cor, forca: pl.forca })
  }

  const prevY = new Float32Array(posY)

  return function atualizarMedusas(t, dt, jogo) {
    uniBase.uT.value = t
    matCorpo.uniforms.uT.value = t
    matOrgao.uniforms.uT.value = t
    const invDt = dt > 0.002 ? 1 / min(dt, 0.05) : 0

    for (let i = 0; i < nMed; i++) {
      const m = MEDUSAS[i]
      const jm = jogo?.medusas?.[i]
      const yNovo = jm?.y !== undefined ? jm.y : medusaY(m, t)
      const tk = jm?.toque ?? 0

      // Velocidade vertical suavizada (para atraso fluido dos tentáculos sem trancos!)
      let vy
      if (invDt > 0) {
        vy = (yNovo - prevY[i]) * invDt
      } else {
        // Derivada analítica no quadro 0
        vy = 0.5 * (m.y1 - m.y0) * (2 * PI / m.ciclo) * cos(t * 2 * PI / m.ciclo + m.fase)
      }
      vy = max(-4.5, min(4.5, vy))
      velY[i] = velY[i] * 0.86 + vy * 0.14
      posY[i] = yNovo
      prevY[i] = yNovo
      toque[i] = tk
    }
  }
}

function criarAcc() {
  return { pos: [], nor: [], col: [], meta: [], idx: [] }
  // meta = vec4(id, tipo, lag, fase)
  // tipo: 0 = sino externo, 1 = sino interno, 2 = babado/renda, 3 = tentáculo, 4 = órgão interno
}

function finalizarAcc(T, acc, mat, nome) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(acc.pos, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(acc.nor, 3))
  geo.setAttribute('aCor', new T.Float32BufferAttribute(acc.col, 3))
  geo.setAttribute('aMeta', new T.Float32BufferAttribute(acc.meta, 4))
  const nVerts = acc.pos.length / 3
  const ind = nVerts > 65535 ? new Uint32Array(acc.idx) : new Uint16Array(acc.idx)
  geo.setIndex(new T.BufferAttribute(ind, 1))
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  const mesh = new T.Mesh(geo, mat)
  mesh.name = nome
  mesh.castShadow = false
  mesh.receiveShadow = false
  mesh.frustumCulled = false // posição Y é controlada no vertex shader
  return mesh
}

/** Gera a geometria rica de uma medusa centrada em (m.x, 0, m.z) — o Y vem do uniform uPosY[id]. */
function construirUmaMedusa(accCorpo, accOrgao, m, id, pal, nTent, rng) {
  const r = m.r
  const ox = m.x, oz = m.z
  const faseBase = m.fase

  // 1. Sino externo abobadado + borda em babado ondulado (26 lados x 12 anéis)
  addSinoCamada(accCorpo, ox, oz, r, r * 0.86, 26, 11, id, 0, faseBase, pal.sino, pal.borda, true)

  // 2. Sino interno (subumbrella translúcida mais fina, dá profundidade real de camadas!)
  addSinoCamada(accCorpo, ox, oz, r * 0.82, r * 0.64, 20, 7, id, 1, faseBase, pal.borda, pal.orgao, false)

  // 3. Órgãos internos bioluminescentes (4 lóbulos em trevo sob o topo do sino + núcleo central)
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * PI * 2 + 0.4
    const cx = ox + cos(a) * r * 0.28
    const cz = oz - sin(a) * r * 0.28
    addOrgaoLobulo(accOrgao, cx, r * 0.34, cz, r * 0.20, r * 0.26, id, faseBase + k * 0.6, pal.orgao, pal.borda)
  }
  addOrgaoLobulo(accOrgao, ox, r * 0.44, oz, r * 0.18, r * 0.22, id, faseBase, pal.borda, pal.orgao)

  // 4. Quatro braços de renda (oral arms) espiralados com franjas saindo do centro sob o sino
  for (let k = 0; k < 4; k++) {
    const a0 = (k / 4) * PI * 2 + rng.faixa(-0.2, 0.2)
    addBracoRenda(accCorpo, ox, oz, r, a0, id, faseBase + k * 1.4, pal.orgao, pal.borda)
  }

  // 5. 12 a 16 tentáculos longos e finos saindo da borda do sino (com atraso alto aLag = 0..1!)
  for (let k = 0; k < nTent; k++) {
    const a = (k / nTent) * PI * 2 + rng.faixa(-0.08, 0.08)
    const comp = r * rng.faixa(2.8, 4.4)
    const radIni = r * rng.faixa(0.84, 0.98)
    const esp = r * rng.faixa(0.018, 0.032)
    addTentaculo(accCorpo, ox, oz, radIni, a, comp, esp, id, faseBase + k * 0.77, pal.sino, pal.borda)
  }
}

/** Sino em cúpula orgânica (com babado na borda se externo). */
function addSinoCamada(acc, ox, oz, rMax, hMax, segA, segV, id, tipo, fase, corBase, corBorda, comBabado) {
  const off = acc.pos.length / 3
  const passo = segA + 1

  for (let j = 0; j <= segV; j++) {
    const v = j / segV // 0 = topo da cúpula, 1 = borda inferior
    // Perfil de água-viva: topo arredondado, bojo largo em v=0.65, borda curva levemente para fora
    const th = v * PI * 0.56
    const radBase = rMax * sin(th) * (1 + (v > 0.78 ? (v - 0.78) * 0.45 : 0))
    const yBase = hMax * cos(th) - (comBabado && v > 0.85 ? (v - 0.85) * rMax * 0.35 : 0)
    const lag = v * 0.25 // borda acompanha a pulsação e atrasa levemente

    for (let i = 0; i <= segA; i++) {
      const a = (i / segA) * PI * 2
      const babado = comBabado && v > 0.7 ? sin(a * 12) * rMax * 0.055 * ((v - 0.7) / 0.3) : 0
      const rr = radBase + babado
      const vy = yBase + (comBabado && v > 0.75 ? cos(a * 12) * rMax * 0.045 * ((v - 0.75) / 0.25) : 0)
      acc.pos.push(ox + cos(a) * rr, vy, oz - sin(a) * rr)
      acc.nor.push(cos(a) * sin(th), cos(th), -sin(a) * sin(th))
      const tCor = min(1, v * 1.15)
      acc.col.push(
        corBase[0] + (corBorda[0] - corBase[0]) * tCor,
        corBase[1] + (corBorda[1] - corBase[1]) * tCor,
        corBase[2] + (corBorda[2] - corBase[2]) * tCor,
      )
      acc.meta.push(id, tipo, lag, fase + a * 0.25)
    }
  }
  for (let j = 0; j < segV; j++) {
    const r0 = off + j * passo, r1 = off + (j + 1) * passo
    for (let i = 0; i < segA; i++) {
      acc.idx.push(r0 + i, r1 + i, r1 + i + 1)
      if (j > 0) acc.idx.push(r0 + i, r1 + i + 1, r0 + i + 1)
    }
  }
}

/** Lóbulo de órgão interno bioluminescente. */
function addOrgaoLobulo(acc, ox, oy, oz, rx, ry, id, fase, corBase, corTopo) {
  const segU = 10, segV = 6
  const off = acc.pos.length / 3
  const passo = segU + 1
  for (let j = 0; j <= segV; j++) {
    const v = j / segV
    const phi = v * PI
    const sp = sin(phi), cp = cos(phi)
    for (let i = 0; i <= segU; i++) {
      const a = (i / segU) * PI * 2
      const ond = 1 + 0.14 * sin(a * 3 + phi * 2)
      const x = cos(a) * sp * rx * ond
      const y = cp * ry
      const z = -sin(a) * sp * rx * ond
      acc.pos.push(ox + x, oy + y, oz + z)
      acc.nor.push(cos(a) * sp, cp, -sin(a) * sp)
      acc.col.push(
        corTopo[0] + (corBase[0] - corTopo[0]) * v,
        corTopo[1] + (corBase[1] - corTopo[1]) * v,
        corTopo[2] + (corBase[2] - corTopo[2]) * v,
      )
      acc.meta.push(id, 4, 0.08 + v * 0.12, fase)
    }
  }
  for (let j = 0; j < segV; j++) {
    const r0 = off + j * passo, r1 = off + (j + 1) * passo
    for (let i = 0; i < segU; i++) {
      acc.idx.push(r0 + i, r1 + i, r1 + i + 1, r0 + i, r1 + i + 1, r0 + i + 1)
    }
  }
}

/** Braço de renda (fita espiralada com bordas frisadas) descendo do interior do sino. */
function addBracoRenda(acc, ox, oz, r, angIni, id, fase, corCentro, corBorda) {
  const segV = 18
  const off = acc.pos.length / 3
  const comp = r * 2.35
  const largMax = r * 0.24

  // 3 vértices transversais por anel (borda esq, nervura central, borda dir) para formar fita frisada em V!
  for (let j = 0; j <= segV; j++) {
    const t = j / segV
    const y = r * 0.22 - comp * t
    const a = angIni + t * 2.4
    const rad = r * (0.22 + 0.12 * sin(t * PI))
    const cx = ox + cos(a) * rad
    const cz = oz - sin(a) * rad
    const larg = largMax * (1 - t * 0.72) * (0.75 + 0.25 * sin(t * 22))
    const tx = -sin(a), tz = -cos(a)
    const lag = 0.15 + t * 0.78

    for (let s = -1; s <= 1; s++) {
      const friso = s !== 0 ? sin(t * 32 + s * 1.5) * larg * 0.28 : 0
      const px = cx + tx * (s * larg) + cos(a) * friso
      const pz = cz + tz * (s * larg) - sin(a) * friso
      const c = s === 0 ? corCentro : corBorda
      acc.pos.push(px, y, pz)
      acc.nor.push(cos(a), 0, -sin(a))
      acc.col.push(c[0], c[1], c[2])
      acc.meta.push(id, 2, lag, fase + t * 2.0)
    }
  }
  for (let j = 0; j < segV; j++) {
    const r0 = off + j * 3, r1 = off + (j + 1) * 3
    acc.idx.push(r0, r1, r1 + 1, r0, r1 + 1, r0 + 1)
    acc.idx.push(r0 + 1, r1 + 1, r1 + 2, r0 + 1, r1 + 2, r0 + 2)
  }
}

/** Tentáculo longo e fino (fita em cruz / prisma de 3 lados) com atraso forte no vertex shader. */
function addTentaculo(acc, ox, oz, radIni, a, comp, esp, id, fase, corIni, corFim) {
  const segV = 14
  const lados = 3
  const passo = lados + 1
  const off = acc.pos.length / 3
  const x0 = ox + cos(a) * radIni
  const z0 = oz - sin(a) * radIni

  for (let j = 0; j <= segV; j++) {
    const t = j / segV
    const y = -comp * t
    const rr = esp * (1 - t * 0.72)
    // Leve curva inicial natural saindo da borda
    const cx = x0 + cos(a) * sin(t * PI) * 0.14
    const cz = z0 - sin(a) * sin(t * PI) * 0.14
    const lag = 0.20 + t * 0.95

    for (let i = 0; i <= lados; i++) {
      const th = (i / lados) * PI * 2
      acc.pos.push(cx + cos(th) * rr, y, cz - sin(th) * rr)
      acc.nor.push(cos(th), 0, -sin(th))
      acc.col.push(
        corIni[0] + (corFim[0] - corIni[0]) * t,
        corIni[1] + (corFim[1] - corIni[1]) * t,
        corIni[2] + (corFim[2] - corIni[2]) * t,
      )
      acc.meta.push(id, 3, lag, fase)
    }
  }
  for (let j = 0; j < segV; j++) {
    const r0 = off + j * passo, r1 = off + (j + 1) * passo
    for (let i = 0; i < lados; i++) {
      acc.idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
    }
  }
}

const VERTEX_MEDUSA = /* glsl */ `
#include <fog_pars_vertex>
attribute vec3 aCor;
attribute vec4 aMeta; // x=id, y=tipo, z=lag, w=fase
uniform float uT;
uniform float uPosY[${N_MAX}];
uniform float uVelY[${N_MAX}];
uniform float uToque[${N_MAX}];

varying vec3 vCor;
varying vec3 vNorV;
varying vec3 vViewPos;
varying float vTipo;
varying float vLag;
varying float vToque;
varying float vPulso;

void main() {
  int id = clamp(int(aMeta.x + 0.5), 0, ${N_MAX - 1});
  float tipo = aMeta.y;
  float lag = aMeta.z;
  float fase = aMeta.w;

  float posY = uPosY[id];
  float velY = uVelY[id];
  float tk = uToque[id];

  // Pulsação orgânica do sino (acelera ligeiramente ao ser tocada)
  float freq = 2.0 + tk * 0.9;
  float pulso = sin(uT * freq + fase * 0.6 - lag * 2.2);

  vec3 p = position;
  p.y += posY;

  // Movimento no sino e borda ondulada (tipo 0, 1)
  if (tipo < 1.5) {
    float expand = 1.0 + pulso * (0.09 + 0.08 * lag);
    // Centro local aproximado do sino pela direção da normal horizontal
    p.x += normal.x * (expand - 1.0) * (0.45 + lag * 0.9);
    p.z += normal.z * (expand - 1.0) * (0.45 + lag * 0.9);
    // Onda viajante na borda do sino
    float ondaBorda = sin(uT * 3.4 + fase * 6.0) * 0.06 * smoothstep(0.10, 0.25, lag);
    p.y += ondaBorda - pulso * 0.05;
  } else if (tipo < 3.5) {
    // Braços de renda (tipo 2) e tentáculos longos (tipo 3): atraso físico em relação ao movimento!
    float lag2 = lag * lag;
    // Quando a medusa sobe (velY > 0), tentáculos ficam para trás; quando desce, flutuam e abrem!
    p.y -= velY * lag * 0.68;
    float abre = max(0.0, -velY) * lag2 * 0.35;
    float ondaX = sin(uT * 1.9 - lag * 5.6 + fase) * (0.18 + 0.26 * lag2);
    float ondaZ = cos(uT * 1.6 - lag * 4.9 + fase * 1.3) * (0.18 + 0.26 * lag2);
    p.x += ondaX + normal.x * abre;
    p.z += ondaZ + normal.z * abre;
  } else {
    // Órgãos internos (tipo 4): pulsam em sintonia com o sino
    p.y += pulso * 0.04;
  }

  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>

  vCor = aCor;
  vNorV = normalize(normalMatrix * normal);
  vViewPos = -mvPosition.xyz;
  vTipo = tipo;
  vLag = lag;
  vToque = tk;
  vPulso = 0.5 + 0.5 * pulso;
}
`

const FRAG_CORPO = /* glsl */ `
#include <fog_pars_fragment>
varying vec3 vCor;
varying vec3 vNorV;
varying vec3 vViewPos;
varying float vTipo;
varying float vLag;
varying float vToque;
varying float vPulso;

void main() {
  vec3 N = normalize(vNorV);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(vViewPos);
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float fres = pow(1.0 - ndv, 2.0);

  // Fundo translúcido escuro-azulado e borda acesa (nunca chapado!)
  vec3 fundo = vCor * 0.28;
  vec3 borda = vCor * (1.45 + 0.35 * vPulso + 1.55 * vToque) + vec3(0.18, 0.22, 0.28) * fres;

  float alpha = mix(0.14, 0.84, fres);
  vec3 corFinal = mix(fundo, borda, fres);

  if (vTipo > 1.5 && vTipo < 2.5) {
    // Braços de renda: mais rendados e luminosos nas bordas
    alpha = mix(0.32, 0.78, fres) * (1.0 - vLag * 0.35);
    corFinal = mix(vCor * 0.45, borda * 1.1, 0.45 + 0.55 * fres);
  } else if (vTipo > 2.5) {
    // Tentáculos: fios luminosos que esvaecem suavemente na ponta
    float ponta = 1.0 - smoothstep(0.65, 1.15, vLag);
    alpha = (0.38 + 0.44 * fres) * ponta;
    corFinal = mix(vCor * 0.55, borda * 1.15, 0.5 + 0.5 * fres);
  } else if (vTipo > 0.5) {
    // Sino interno mais etéreo
    alpha *= 0.65;
  }

  alpha *= smoothstep(1.2, 3.4, length(vViewPos)); // não tapa a câmera
  gl_FragColor = vec4(corFinal, alpha);
  #include <fog_fragment>
}
`

const FRAG_ORGAO = /* glsl */ `
#include <fog_pars_fragment>
varying vec3 vCor;
varying vec3 vNorV;
varying vec3 vViewPos;
varying float vToque;
varying float vPulso;

void main() {
  vec3 N = normalize(vNorV);
  vec3 V = normalize(vViewPos);
  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
  float fres = pow(1.0 - ndv, 1.6);

  // Órgãos bioluminescentes: miolo profundo e contorno aceso pulsante
  vec3 miolo = vCor * (0.42 + 0.18 * vPulso);
  vec3 halo = (vCor * 1.65 + vec3(0.28, 0.22, 0.25)) * (1.0 + 1.45 * vToque);
  vec3 corFinal = mix(miolo, halo, fres);

  gl_FragColor = vec4(corFinal, 0.92 * smoothstep(1.2, 3.4, length(vViewPos)));
  #include <fog_fragment>
}
`

// Rasto na água do voo rasante (falcão) e do nado à superfície (golfinho) — O Segredo das Oito Ilhas.
// criarRasto(cena) -> { atualizar(dt, { ativo, x, z, rumo, altura, velocidade }), desligar() }
// Limites: <= 6.000 triângulos, 2 chamadas, buffers reaproveitados (zero alocações em atualizar()).
// Com prefers-reduced-motion: mostra só o sulco, sem gotas.
import * as T from 'three'
import { BancoIlha, lim, suave, criarMatIlha } from '../ilha/pecas/base.js'

const { sin, cos, max, min, hypot, PI } = Math

const VIDA_SULCO = 1.6
const N_FATIAS = 64
const LARG_VERTS = 9 // 9 vértices transversais -> (63 * 8 * 2) = 1.008 triângulos
const N_GOTAS = 96   // 96 gotas * 40 tris = 3.840 triângulos (total: 4.848 <= 6.000!)
const PASSO_TEMPO = 0.024
const PASSO_DIST = 0.34
const NIVEL_AGUA = 0.045

const PERFIL_U = [-1.0, -0.74, -0.52, -0.26, 0.0, 0.26, 0.52, 0.74, 1.0]
const PERFIL_CRISTA = [0.0, 0.96, 0.42, 0.20, 0.28, 0.20, 0.42, 0.96, 0.0]

function prefereReduzido() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
}

/** Cria o material shader de espuma em V com renda animada e nevoeiro do mapa. */
function criarMatSulco() {
  return new T.ShaderMaterial({
    uniforms: T.UniformsUtils.merge([
      T.UniformsLib.fog,
      { uTempo: { value: 0 } },
    ]),
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    fog: true,
    vertexShader: /* glsl */ `
      attribute vec4 aMeta;
      varying vec4 vMeta;
      varying vec3 vMundo;
      #include <fog_pars_vertex>
      void main() {
        vMeta = aMeta;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vMundo = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTempo;
      varying vec4 vMeta;
      varying vec3 vMundo;
      #include <fog_pars_fragment>

      float hash2(vec2 p) {
        vec3 q = fract(vec3(p.xyx) * 0.1031);
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }

      float ruido(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
          mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float idade = clamp(vMeta.x, 0.0, 1.0);
        float trans = abs(vMeta.y);
        float forca = clamp(vMeta.z, 0.0, 1.0);
        float crista = clamp(vMeta.w, 0.0, 1.0);
        if (forca <= 0.005 || idade >= 0.995) discard;

        // Renda de espuma viva correndo pelo rasto
        vec2 p1 = vMundo.xz * 2.3 + vec2(uTempo * 0.55, -uTempo * 0.42);
        vec2 p2 = vMundo.xz * 6.80 - vec2(uTempo * 0.85, uTempo * 0.65);
        float espuma = ruido(p1) * 0.62 + ruido(p2) * 0.38;

        // Duas cristas fortes em V + filete central arejado
        float bracoV = smoothstep(0.32, 0.88, crista);
        float meio = (1.0 - smoothstep(0.0, 0.36, trans)) * 0.48 * (1.0 - idade * 0.65);
        float borda = 1.0 - smoothstep(0.84, 1.0, trans);
        float desfaz = (1.0 - smoothstep(0.08, 1.0, idade));
        float renda = smoothstep(0.42 + idade * 0.30, 0.66 + idade * 0.24, espuma + bracoV * 0.16);

        float alpha = (bracoV * (0.10 + 0.90 * renda) + meio * renda * 0.8) * borda * desfaz * forca * 0.86;
        if (alpha < 0.015) discard;

        vec3 corAgua = vec3(0.42, 0.84, 0.93);
        vec3 corEspuma = vec3(0.95, 0.98, 1.00);
        vec3 cor = mix(corAgua, corEspuma, clamp(bracoV * 0.78 + renda * 0.32, 0.0, 1.0));
        gl_FragColor = vec4(cor, alpha);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

/** Constrói a geometria leve de uma gotícula arredondada (40 triângulos). */
function criarGeoGota() {
  const b = new BancoIlha()
  b.addVolume(0, 0, 0, 0.055, 0.075, 0.055, [0.58, 0.90, 0.98], [0.96, 0.99, 1.0], {
    nu: 5, nv: 4, rug: 0.05, varCor: 0.06,
  })
  return b.construirGeo(T)
}

/** Cria o rasto dinâmico de espuma em V + gotas de voo rasante/nado à superfície. */
export function criarRasto(cena) {
  const grupo = new T.Group()
  grupo.name = 'formas-rasto'

  // === CHAMADA 1: SULCO EM V DE ESPUMA (um só buffer reaproveitado, 1.008 triângulos) ===
  const totalV = N_FATIAS * LARG_VERTS
  const posArr = new Float32Array(totalV * 3)
  const metaArr = new Float32Array(totalV * 4)
  const idx = []
  for (let i = 0; i < N_FATIAS - 1; i++) {
    const r0 = i * LARG_VERTS
    const r1 = (i + 1) * LARG_VERTS
    for (let j = 0; j < LARG_VERTS - 1; j++) {
      idx.push(r0 + j, r1 + j, r1 + j + 1, r0 + j, r1 + j + 1, r0 + j + 1)
    }
  }

  const geoSulco = new T.BufferGeometry()
  const atrPos = new T.BufferAttribute(posArr, 3)
  const atrMeta = new T.BufferAttribute(metaArr, 4)
  atrPos.setUsage(T.DynamicDrawUsage)
  atrMeta.setUsage(T.DynamicDrawUsage)
  geoSulco.setAttribute('position', atrPos)
  geoSulco.setAttribute('aMeta', atrMeta)
  geoSulco.setIndex(idx)

  const matSulco = criarMatSulco()
  const malhaSulco = new T.Mesh(geoSulco, matSulco)
  malhaSulco.name = 'rasto-sulco'
  malhaSulco.frustumCulled = false
  malhaSulco.renderOrder = 2
  malhaSulco.visible = false
  grupo.add(malhaSulco)

  // === CHAMADA 2: GOTAS LEVANTADAS ATRÁS DAS ASAS (InstancedMesh, 3.840 triângulos) ===
  const geoGota = criarGeoGota()
  const matGota = criarMatIlha(T, {
    roughness: 0.16,
    transparent: true,
    opacity: 0.80,
    depthWrite: false,
    emissive: 0x8adcf2,
    emissiveIntensity: 0.22,
  })
  const malhaGotas = new T.InstancedMesh(geoGota, matGota, N_GOTAS)
  malhaGotas.name = 'rasto-gotas'
  malhaGotas.frustumCulled = false
  malhaGotas.visible = false
  grupo.add(malhaGotas)

  if (cena?.add) cena.add(grupo)

  // Estado em arrays tipados planos (zero alocações por quadro!)
  const fx = new Float32Array(N_FATIAS)
  const fz = new Float32Array(N_FATIAS)
  const frx = new Float32Array(N_FATIAS)
  const frz = new Float32Array(N_FATIAS)
  const fIdade = new Float32Array(N_FATIAS).fill(VIDA_SULCO + 1)
  const fForca = new Float32Array(N_FATIAS)
  const fVel = new Float32Array(N_FATIAS)

  const gx = new Float32Array(N_GOTAS)
  const gy = new Float32Array(N_GOTAS)
  const gz = new Float32Array(N_GOTAS)
  const gvx = new Float32Array(N_GOTAS)
  const gvy = new Float32Array(N_GOTAS)
  const gvz = new Float32Array(N_GOTAS)
  const gIdade = new Float32Array(N_GOTAS).fill(9)
  const gVida = new Float32Array(N_GOTAS).fill(1)
  const gEsc = new Float32Array(N_GOTAS)

  const _m = new T.Matrix4()
  const _p = new T.Vector3()
  const _q = new T.Quaternion()
  const _s = new T.Vector3()

  let tempo = 0
  let acumAmostra = 0
  let acumGota = 0
  let proxGota = 0
  let tinhaAtivo = false
  let ultX = 0
  let ultZ = 0
  let seed = 13579

  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  function empurrarFatia(x, z, rx, rz, forca, vel) {
    fx.copyWithin(1, 0, N_FATIAS - 1)
    fz.copyWithin(1, 0, N_FATIAS - 1)
    frx.copyWithin(1, 0, N_FATIAS - 1)
    frz.copyWithin(1, 0, N_FATIAS - 1)
    fIdade.copyWithin(1, 0, N_FATIAS - 1)
    fForca.copyWithin(1, 0, N_FATIAS - 1)
    fVel.copyWithin(1, 0, N_FATIAS - 1)
    fx[0] = x
    fz[0] = z
    frx[0] = rx
    frz[0] = rz
    fIdade[0] = 0
    fForca[0] = forca
    fVel[0] = vel
  }

  function soltarGota(x, z, fxDir, fzDir, rx, rz, forca, vel, lado) {
    const i = proxGota
    proxGota = (proxGota + 1) % N_GOTAS
    const afasta = 0.34 + rand() * 0.72 * (0.45 + 0.55 * forca)
    const atras = 0.20 + rand() * 0.55
    gx[i] = x + rx * lado * afasta - fxDir * atras
    gy[i] = NIVEL_AGUA + 0.04 + rand() * 0.08
    gz[i] = z + rz * lado * afasta - fzDir * atras
    const impLat = (1.35 + rand() * 2.15) * (0.55 + 0.75 * forca)
    const impFrente = vel * (0.16 + rand() * 0.14)
    gvx[i] = rx * lado * impLat + fxDir * impFrente + (rand() - 0.5) * 0.6
    gvy[i] = (1.65 + rand() * 2.35) * (0.45 + 0.75 * forca)
    gvz[i] = rz * lado * impLat + fzDir * impFrente + (rand() - 0.5) * 0.6
    gIdade[i] = 0
    gVida[i] = 0.42 + rand() * 0.42
    gEsc[i] = (0.72 + rand() * 0.95) * (0.65 + 0.55 * forca)
  }

  // Inicializa matrizes das gotas zeradas
  _s.set(0, 0, 0)
  _m.compose(_p, _q, _s)
  for (let i = 0; i < N_GOTAS; i++) malhaGotas.setMatrixAt(i, _m)
  malhaGotas.instanceMatrix.needsUpdate = true

  function atualizar(dt = 0, estado = undefined) {
    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 0
    tempo += d
    matSulco.uniforms.uTempo.value = tempo

    const ativo = Boolean(estado?.ativo)
    const x = Number.isFinite(estado?.x) ? estado.x : 0
    const z = Number.isFinite(estado?.z) ? estado.z : 0
    const rumo = Number.isFinite(estado?.rumo) ? estado.rumo : 0
    const alt = Number.isFinite(estado?.altura) ? estado.altura : 0.6
    const vel = Number.isFinite(estado?.velocidade) ? max(0, estado.velocidade) : 0

    // Intensidade sobe muito quanto mais baixo sobre a água (0,2 a 1,4 m) e com velocidade
    const prox = 1 - suave(0.2, 1.4, max(0, alt))
    const rapidez = suave(0.6, 12.0, vel)
    const forca = ativo ? lim(prox * (0.32 + 0.68 * rapidez)) : 0

    // Vetor frente = (sin(rumo), cos(rumo)), direita = (cos(rumo), -sin(rumo))
    const fDirX = sin(rumo)
    const fDirZ = cos(rumo)
    const rDirX = cos(rumo)
    const rDirZ = -sin(rumo)

    // Envelhece todas as fatias do sulco
    let temSulco = false
    for (let i = 0; i < N_FATIAS; i++) {
      if (fIdade[i] < VIDA_SULCO) {
        fIdade[i] += d
        if (fIdade[i] < VIDA_SULCO && fForca[i] > 0.01) temSulco = true
      }
    }

    // Amostragem contínua da cabeça do sulco
    if (forca > 0.02) {
      const dist = hypot(x - ultX, z - ultZ)
      if (!tinhaAtivo || dist > 5.0) {
        // Novo rasante ou salto de posição: inicia fatia zerada para não esticar o rasto velho!
        empurrarFatia(x, z, rDirX, rDirZ, 0, vel)
        empurrarFatia(x, z, rDirX, rDirZ, forca, vel)
        ultX = x
        ultZ = z
        acumAmostra = 0
      } else {
        acumAmostra += d
        if (acumAmostra >= PASSO_TEMPO || dist >= PASSO_DIST) {
          empurrarFatia(x, z, rDirX, rDirZ, forca, vel)
          ultX = x
          ultZ = z
          acumAmostra = 0
        } else {
          // Mantém a ponta 0 colada à posição atual sem atraso
          fx[0] = x
          fz[0] = z
          frx[0] = rDirX
          frz[0] = rDirZ
          fIdade[0] = 0
          fForca[0] = forca
          fVel[0] = vel
        }
      }
      tinhaAtivo = true
      temSulco = true
    } else if (tinhaAtivo) {
      // Encerra a cauda suavemente sem ligar ao próximo voo
      empurrarFatia(ultX, ultZ, rDirX, rDirZ, 0, 0)
      tinhaAtivo = false
    }

    // Atualiza vértices do sulco em V no único buffer reaproveitado
    malhaSulco.visible = temSulco
    if (temSulco) {
      let vp = 0
      let vm = 0
      for (let i = 0; i < N_FATIAS; i++) {
        const uIdade = lim(fIdade[i] / VIDA_SULCO)
        const fc = fIdade[i] < VIDA_SULCO ? fForca[i] : 0
        const abertura = 0.24 + uIdade * (1.70 + min(22, fVel[i]) * 0.13)
        const ext = abertura + 0.36 + uIdade * 0.55
        const hCrista = NIVEL_AGUA + (1 - uIdade) * fc * 0.14
        const cx = fx[i], cz = fz[i], rx = frx[i], rz = frz[i]

        for (let j = 0; j < LARG_VERTS; j++) {
          const t = PERFIL_U[j]
          const crista = PERFIL_CRISTA[j]
          const sgn = t < 0 ? -1 : (t > 0 ? 1 : 0)
          const at = t < 0 ? -t : t
          let distLat = 0
          let y = NIVEL_AGUA
          if (at <= 0.74) {
            distLat = sgn * (at / 0.74) * abertura
            y = NIVEL_AGUA + (hCrista - NIVEL_AGUA) * crista
          } else {
            const k = (at - 0.74) / 0.26
            distLat = sgn * (abertura + (ext - abertura) * k)
            y = NIVEL_AGUA + (hCrista - NIVEL_AGUA) * (1 - k) * 0.65 - k * 0.008
          }
          posArr[vp++] = cx + rx * distLat
          posArr[vp++] = y
          posArr[vp++] = cz + rz * distLat

          metaArr[vm++] = uIdade
          metaArr[vm++] = t
          metaArr[vm++] = fc
          metaArr[vm++] = crista
        }
      }
      atrPos.needsUpdate = true
      atrMeta.needsUpdate = true
    }

    // === GOTAS (ocultas quando prefers-reduced-motion está ativo!) ===
    const reduzido = prefereReduzido()
    if (reduzido) {
      malhaGotas.visible = false
      return
    }

    if (forca > 0.06 && d > 0) {
      const taxa = (28 + min(20, vel) * 4.2) * forca
      acumGota += d * taxa
      let nEmit = min(8, Math.floor(acumGota))
      acumGota -= nEmit
      for (let e = 0; e < nEmit; e++) {
        soltarGota(x, z, fDirX, fDirZ, rDirX, rDirZ, forca, vel, (proxGota % 2 === 0) ? 1 : -1)
      }
    }

    let temGotas = false
    for (let i = 0; i < N_GOTAS; i++) {
      if (gIdade[i] < gVida[i]) {
        gIdade[i] += d
        const u = gIdade[i] / gVida[i]
        if (u < 1) {
          gvy[i] -= 9.4 * d
          gx[i] += gvx[i] * d
          gy[i] += gvy[i] * d
          gz[i] += gvz[i] * d
          if (gy[i] < NIVEL_AGUA - 0.05) {
            gIdade[i] = gVida[i] + 1
            _s.set(0, 0, 0)
          } else {
            const esc = gEsc[i] * sin(u * PI)
            const estica = 1 + min(1.4, hypot(gvx[i], gvy[i], gvz[i]) * 0.14)
            _p.set(gx[i], gy[i], gz[i])
            _s.set(esc, esc * estica, esc)
            temGotas = true
          }
        } else {
          _s.set(0, 0, 0)
        }
      } else {
        _s.set(0, 0, 0)
      }
      _m.compose(_p, _q, _s)
      malhaGotas.setMatrixAt(i, _m)
    }

    malhaGotas.visible = temGotas
    if (temGotas) malhaGotas.instanceMatrix.needsUpdate = true
  }

  function desligar() {
    if (grupo.parent) grupo.parent.remove(grupo)
    geoSulco.dispose()
    matSulco.dispose()
    geoGota.dispose()
    matGota.dispose()
  }

  return { atualizar, desligar }
}

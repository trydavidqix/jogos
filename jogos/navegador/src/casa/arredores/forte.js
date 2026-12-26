// Arredores da ilha Forte da Ressaca (20 a 160 m):
// Muralha antiga curvada com 4 torres ameias e janelas quentes à noite, ponte de pedra partida
// sobre o mar, rochedos costeiros com colares de espuma animada, boias balançando e gaivotas.
// Orçamento: ~9 chamadas, ~30 mil triângulos.
import {
  CX, CZ, BancoArredor, criarRng, hexLin, mistCor, pontoAnel,
  criarMatPintado, criarMatAceso, adicionarMalha, criarRecursos,
  criarParticulasGPU, geoPassaro, lim,
} from './base.js'

const { sin, cos, max, min, PI } = Math

const COR_PEDRA_ES = hexLin(0x56595c)
const COR_PEDRA_CL = hexLin(0x9a8f7c)
const COR_PEDRA_SOL = hexLin(0xb8a688)
const COR_MUSGO = hexLin(0x526b3e)
const COR_TELHA = hexLin(0x9a4b36)
const COR_TELHA_CL = hexLin(0xc06848)
const COR_ROCHA_B = hexLin(0x3a4046)
const COR_ROCHA_T = hexLin(0x726d62)
const COR_MAD = hexLin(0x6e4a2e)
const COR_BOIA_V = hexLin(0xb84638)
const COR_BOIA_C = hexLin(0xe8d9bc)
const COR_GAIV_B = hexLin(0xeae4d6)
const COR_GAIV_C = hexLin(0x7d8a94)

/** Constrói os arredores do Forte da Ressaca. */
export function criarArredoresForte(T) {
  const grupo = new T.Group()
  grupo.name = 'arredores-forte'
  const rec = criarRecursos()
  const rng = criarRng(501)
  const uNoite = { value: 0 }
  const uTempo = { value: 0 }

  const bPedra = new BancoArredor()
  const bRocha = new BancoArredor()
  const bTelha = new BancoArredor()
  const bJanela = new BancoArredor()
  const bEspuma = new BancoArredor()

  // === 1. MURALHA ANTIGA CURVADA COM 4 TORRES (arco de trás e laterais: 34 a 64 m, deixando frente livre!) ===
  const angTorres = [0.22, 0.92, 1.72, 2.52]
  const distTorres = [46, 52, 54, 48]
  const ptsTorres = angTorres.map((a, i) => pontoAnel(a, distTorres[i]))

  // Panos de muralha grossa com ameias entre as torres
  for (let i = 0; i < ptsTorres.length - 1; i++) {
    const [x0, z0] = ptsTorres[i]
    const [x1, z1] = ptsTorres[i + 1]
    const segs = 5
    for (let s = 0; s < segs; s++) {
      const f0 = s / segs, f1 = (s + 1) / segs
      const fm = (f0 + f1) * 0.5
      const mx = x0 + (x1 - x0) * fm
      const mz = z0 + (z1 - z0) * fm
      const dx = x1 - x0, dz = z1 - z0
      const comp = Math.hypot(dx, dz) / segs + 1.2
      const rot = Math.atan2(dx, dz) + PI * 0.5
      // Brecha desgastada no segundo pano para silhueta de fortaleza antiga
      const hMur = (i === 1 && s === 2) ? 6.5 : 10.5 + (s % 2) * 0.8
      bPedra.addBlocoOrg(mx, -2.5, mz, comp, hMur + 2.5, 4.2, rot, COR_PEDRA_ES, COR_PEDRA_CL, i * 11 + s, { segX: 3, segY: 2, rug: 0.14 })
      // Ameias no topo da muralha
      if (!(i === 1 && s === 2)) {
        for (const aOff of [-comp * 0.28, comp * 0.28]) {
          const ax = mx + cos(rot) * aOff
          const az = mz - sin(rot) * aOff
          bPedra.addBlocoOrg(ax, hMur - 0.1, az, 1.8, 1.9, 1.4, rot, COR_PEDRA_CL, COR_PEDRA_SOL, s * 7 + aOff, { segX: 1, segY: 1, rug: 0.12 })
        }
      }
    }
  }

  // 4 Torres robustas com rochedos na base, ameias, telhados gastos e frestas acesas à noite
  for (let i = 0; i < ptsTorres.length; i++) {
    const [tx, tz] = ptsTorres[i]
    const hT = 17 + (i % 2) * 5.5
    const rT = 4.6 + (i === 1 ? 1.1 : 0)
    // Base de rochedo
    bRocha.addRocha(tx, -1.5, tz, rT * 2.0, 5.2, rT * 1.9, COR_ROCHA_B, COR_ROCHA_T, 10 + i * 3, 10, 6, 0.28)
    // Corpo cilíndrico irregular da torre
    bPedra.addTuboOrg(
      [[tx, -1.0, tz], [tx + 0.2, hT * 0.5, tz - 0.1], [tx, hT, tz]],
      [rT * 1.08, rT * 0.96, rT * 1.02],
      10,
      (t) => mistCor(COR_PEDRA_ES, COR_PEDRA_SOL, t * 0.9),
      { rug: 0.08, seed: 20 + i },
    )
    // Coroa de ameias
    for (let k = 0; k < 6; k++) {
      const ka = (k / 6) * PI * 2 + i * 0.4
      bPedra.addBlocoOrg(tx + cos(ka) * (rT * 0.88), hT - 0.2, tz + sin(ka) * (rT * 0.88),
        1.7, 2.0, 1.4, -ka, COR_PEDRA_CL, COR_PEDRA_SOL, 40 + k, { segX: 1, segY: 1, rug: 0.1 })
    }
    // Telhado gasto nas torres pares
    if (i % 2 === 0) {
      bTelha.addTelhadoTorre(tx, hT + 0.6, tz, rT * 1.15, 6.2, COR_TELHA, COR_TELHA_CL, 5 + i, 9)
    }
    // Frestas / janelas viradas para o centro da casa (acendem à noite!)
    const angCentro = Math.atan2(CZ - tz, CX - tx)
    const jx = tx + cos(angCentro) * (rT * 0.98)
    const jz = tz + sin(angCentro) * (rT * 0.98)
    bJanela.addBlocoOrg(jx, hT * 0.62, jz, 1.1, 2.1, 0.45, -angCentro + PI * 0.5,
      hexLin(0xf8cf78), hexLin(0xffebb0), 7 + i, { segX: 1, segY: 1, rug: 0.02 })
  }

  // === 2. PONTE DE PEDRA PARTIDA (a oeste, 26 a 82 m, dois lados arqueados e vão quebrado!) ===
  const aPonte = 3.22
  const dxP = cos(aPonte), dzP = sin(aPonte)
  const rotP = Math.atan2(dxP, dzP) + PI * 0.5
  for (const [dIni, dFim] of [[27, 46], [58, 82]]) {
    const passos = 4
    for (let s = 0; s < passos; s++) {
      const dA = dIni + (dFim - dIni) * ((s + 0.5) / passos)
      const [px, pz] = pontoAnel(aPonte, dA)
      // Pilar submerso
      bPedra.addBlocoOrg(px, -3.5, pz, 3.6, 10.2, 4.4, rotP, COR_PEDRA_ES, COR_PEDRA_CL, 80 + s + dIni, { segX: 2, segY: 2, rug: 0.14 })
      // Tabuleiro arqueado
      const arcoY = 6.2 + sin(((s + 0.5) / passos) * PI) * 1.8
      bPedra.addBlocoOrg(px, arcoY, pz, (dFim - dIni) / passos + 1.1, 1.9, 5.0, rotP, COR_PEDRA_CL, COR_PEDRA_SOL, 90 + s, { segX: 2, segY: 1, rug: 0.12 })
    }
  }
  // Pedras tombadas no vão partido da ponte
  for (let k = 0; k < 5; k++) {
    const [bx, bz] = pontoAnel(aPonte + (k - 2) * 0.04, 51 + (k % 3) * 2.2)
    bPedra.addRocha(bx, -0.3 + (k % 2) * 0.8, bz, 2.2, 1.6, 2.0, COR_PEDRA_ES, COR_MUSGO, 120 + k, 7, 5, 0.25)
  }

  // === 3. ROCHEDOS COSTEIROS COM COLARES DE ESPUMA (26 a 150 m, todo o horizonte marinho!) ===
  const rochedos = [
    [-0.55, 34, 7.5, 9.0], [-1.05, 58, 12.0, 16.5], [-1.62, 92, 18.0, 24.0], [-2.20, 68, 13.0, 15.0],
    [-2.75, 40, 8.2, 10.5], [0.55, 95, 22.0, 28.0], [1.35, 118, 25.0, 34.0], [2.15, 112, 21.0, 26.0],
    [2.88, 96, 17.0, 21.0], [-0.15, 84, 15.0, 18.0], [-0.82, 134, 26.0, 32.0], [-2.45, 136, 24.0, 30.0],
    [3.65, 62, 11.0, 14.0], [3.95, 125, 22.0, 27.0],
  ]
  for (let i = 0; i < rochedos.length; i++) {
    const [ang, dist, raio, alt] = rochedos[i]
    const [rx, rz] = pontoAnel(ang, dist)
    bRocha.addRocha(rx, -1.8, rz, raio, alt, raio * (0.82 + rng() * 0.34),
      COR_ROCHA_B, i % 3 === 0 ? COR_MUSGO : COR_ROCHA_T, 200 + i * 7, 10, 7, 0.30, { crista: 0.45 })
    // Anel orgânico de espuma branca/turquesa ao redor da linha d'água (y = 0,48)
    const segE = 14
    const ptsE = []
    for (let k = 0; k <= segE; k++) {
      const a = (k / segE) * PI * 2
      const rE = raio * (1.08 + 0.16 * sin(a * 3 + i))
      ptsE.push([rx + cos(a) * rE, 0.48, rz + sin(a) * rE])
    }
    bEspuma.addFita(ptsE, raio * 0.34, (_t, lado) => (lado === 0 ? hexLin(0xffffff) : hexLin(0x9ad8dc)), 'horizontal')
  }

  // Materiais pintados e shader de espuma viva
  const matPedra = criarMatPintado(T, uNoite, { escala: 0.08, manchas: 0.28, roughness: 0.90, chave: 'arr-forte-pedra' })
  const matRocha = criarMatPintado(T, uNoite, { escala: 0.06, manchas: 0.32, roughness: 0.92, chave: 'arr-forte-rocha' })
  const matTelha = criarMatPintado(T, uNoite, { escala: 0.14, manchas: 0.22, roughness: 0.86, chave: 'arr-forte-telha' })
  const matJanela = criarMatAceso(T, 0x3b3830, 0xffbe55, { diaForca: 0.05, vertexColors: true })

  const matEspuma = new T.ShaderMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { uTempo, uNoite },
    vertexShader: `
      uniform float uTempo;
      varying vec2 vUv;
      varying vec3 vCorV;
      void main() {
        vUv = uv;
        vCorV = color.rgb;
        vec3 p = position;
        float ond = sin(uTempo * 1.4 + p.x * 0.25 + p.z * 0.25) * 0.14;
        p.y += ond;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTempo;
      uniform float uNoite;
      varying vec2 vUv;
      varying vec3 vCorV;
      void main() {
        float borda = sin(vUv.x * 3.14159);
        float pulso = 0.72 + 0.28 * sin(uTempo * 1.6 + vUv.y * 18.84);
        vec3 cor = vCorV * mix(vec3(1.0), vec3(0.45, 0.56, 0.72), clamp(uNoite, 0.0, 1.0));
        float alfa = borda * pulso * 0.68;
        if (alfa < 0.02) discard;
        gl_FragColor = vec4(cor, alfa);
      }
    `,
  })

  adicionarMalha(T, grupo, bPedra.construirGeo(T), matPedra, 'forte-muralha', rec)
  adicionarMalha(T, grupo, bRocha.construirGeo(T), matRocha, 'forte-rochedos', rec)
  adicionarMalha(T, grupo, bTelha.construirGeo(T), matTelha, 'forte-telhados', rec)
  adicionarMalha(T, grupo, bJanela.construirGeo(T), matJanela, 'forte-janelas', rec)
  adicionarMalha(T, grupo, bEspuma.construirGeo(T), matEspuma, 'forte-espuma', rec)

  // === 4. BOIAS LISTRADAS BALANÇANDO NA ÁGUA (10 instâncias em shader) ===
  const bBoia = new BancoArredor()
  bBoia.addRocha(0, 0.35, 0, 0.72, 0.68, 0.72, COR_BOIA_V, COR_BOIA_C, 3.1, 8, 5, 0.08)
  bBoia.addTuboOrg([[0, 0.7, 0], [0, 2.05, 0]], [0.14, 0.09], 6, () => COR_MAD)
  bBoia.addRocha(0, 2.15, 0, 0.24, 0.24, 0.24, hexLin(0xffcf6e), hexLin(0xfff0b8), 4.1, 6, 4, 0.04)
  const geoBoia = bBoia.construirGeo(T)
  const boiaFases = new Float32Array(10)
  const boiaPos = new Float32Array(10 * 3)
  for (let i = 0; i < 10; i++) {
    const a = -2.85 + (i / 10) * 5.2
    const d = 24 + (i % 3) * 9.5 + rng() * 5
    const [bx, bz] = pontoAnel(a, d)
    boiaPos[i * 3] = bx; boiaPos[i * 3 + 1] = 0.28; boiaPos[i * 3 + 2] = bz
    boiaFases[i] = rng() * 6.283
  }
  geoBoia.setAttribute('aCentro', new T.InstancedBufferAttribute(boiaPos, 3))
  geoBoia.setAttribute('aFase', new T.InstancedBufferAttribute(boiaFases, 1))
  const matBoia = new T.ShaderMaterial({
    vertexColors: true,
    uniforms: { uTempo, uNoite },
    vertexShader: `
      attribute vec3 aCentro;
      attribute float aFase;
      uniform float uTempo;
      varying vec3 vCorV;
      varying float vY;
      void main() {
        float bal = sin(uTempo * 1.7 + aFase) * 0.16;
        float cb = cos(bal), sb = sin(bal);
        vec3 p = vec3(position.x * cb - position.y * sb, position.x * sb + position.y * cb, position.z);
        p.y += sin(uTempo * 1.4 + aFase * 1.3) * 0.18;
        vCorV = color.rgb;
        vY = position.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(aCentro + p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uNoite;
      varying vec3 vCorV;
      varying float vY;
      void main() {
        float farol = smoothstep(1.85, 2.05, vY);
        vec3 dia = vCorV;
        vec3 noi = mix(vCorV * vec3(0.32, 0.40, 0.56), vec3(1.15, 0.88, 0.42), farol);
        gl_FragColor = vec4(mix(dia, noi, clamp(uNoite, 0.0, 1.0)), 1.0);
      }
    `,
  })
  const imBoias = new T.InstancedMesh(geoBoia, matBoia, 10)
  imBoias.name = 'forte-boias'
  imBoias.frustumCulled = false
  const idM = new T.Matrix4()
  for (let i = 0; i < 10; i++) imBoias.setMatrixAt(i, idM)
  imBoias.instanceMatrix.needsUpdate = true
  grupo.add(imBoias)
  rec.geos.add(geoBoia)
  rec.mats.add(matBoia)

  // === 5. GAIVOTAS CIRCULANDO NO CÉU (18 instâncias, metade e lentas em calmo) ===
  const gaivotas = criarParticulasGPU(T, grupo, geoPassaro(T, COR_GAIV_B, COR_GAIV_C), 18, {
    nome: 'forte-gaivotas',
    seed: 511,
    modo: 'circula',
    rMin: 20,
    rMax: 78,
    yMin: 11,
    yMax: 29,
    escMin: 0.85,
    escMax: 1.35,
    velCiclo: 0.14,
    ampY: 1.6,
    corDia: [1.0, 0.98, 0.94],
    corNoite: [0.46, 0.54, 0.72],
    alfaDia: 0.98,
    alfaNoite: 0.85,
    depthWrite: true,
  }, rec)

  let tempoSuave = 0
  function atualizar(_t = 0, dt = 0, estado = undefined) {
    const d = Number.isFinite(dt) && dt > 0 ? min(dt, 0.1) : 0
    const noite = lim(Number.isFinite(estado?.noite) ? estado.noite : 0)
    const calmo = Boolean(estado?.calmo)
    tempoSuave += d * (calmo ? 0.42 : 1.0)
    uTempo.value = tempoSuave
    uNoite.value = noite
    matJanela.emissiveIntensity = 0.06 + noite * 1.45
    gaivotas.atualizar(d, noite, calmo)
  }

  atualizar(0, 0, undefined)
  return { grupo, atualizar, liberar: () => rec.liberar() }
}

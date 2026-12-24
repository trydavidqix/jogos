// Praça do Porto das Velas: toco gigante PALCO com anéis de crescimento, casca grossa,
// raízes espalhadas, três degraus a sul e a norte, e passadeira de tábuas até à trilha.
import { PALCO, BARRACA, CABANAS } from '../plano.js'
import {
  criarRng, chao, inclinarNoChao, distTrilha,
  criarQuadro, quadroEm,
  addTabua, addTubo, addCilindroOrg, addTufo,
} from './base.js'

const { sin, cos, atan2, hypot, abs, max, min, PI } = Math

/** Constrói o palco (toco gigante), degraus sul/norte e passadeiras de tábuas. */
export function construirPraca(ctx) {
  const rng = criarRng(4201)
  construirPalco(ctx, rng)
  construirPassadeiras(ctx, rng)
}

/** Toco gigante PALCO em (0, 35) com casca grossa, anéis 3D, raízes e degraus sul/norte. */
function construirPalco(ctx, rng) {
  const { banco, colisores } = ctx
  const yBase = chao(PALCO.x, PALCO.z)
  const h = PALCO.h
  const r = PALCO.r
  const q = criarQuadro(PALCO.x, yBase, PALCO.z, 0, 0, 0)

  // Raio orgânico da borda da casca em função do ângulo (0 = +x, PI/2 = -z)
  const raioCasca = (a, tAltura) => {
    const baseAlarga = (1 - tAltura) * (1 - tAltura) * 0.42
    const lobos = 0.13 * sin(a * 9 + 0.5) + 0.06 * cos(a * 17 - 1.1) + 0.03 * sin(a * 29 + 0.8)
    // Achatamento leve na direção +x (leste) onde a trilha passa mais perto
    const leste = max(0, cos(a)) * 0.12
    return r + baseAlarga + lobos * (1.25 - 0.55 * tAltura) - leste
  }

  // 1. Casca grossa externa do toco (enterrada -0.55 m até y = h)
  {
    const lados = 48
    const aneis = 7
    const pos = [], uv = [], idx = []
    const passo = lados + 1
    const perim = 2 * PI * r

    for (let j = 0; j <= aneis; j++) {
      const t = j / aneis
      const y = -0.55 + (h + 0.55) * t
      for (let i = 0; i <= lados; i++) {
        const a = (i / lados) * PI * 2
        const rr = raioCasca(a, t)
        const vx = cos(a) * rr
        const vz = -sin(a) * rr
        const pw = q(vx, y, vz)
        pos.push(pw[0], pw[1], pw[2])
        uv.push((i / lados) * perim, y + 0.55)
      }
    }
    for (let j = 0; j < aneis; j++) {
      const r0 = j * passo, r1 = (j + 1) * passo
      for (let i = 0; i < lados; i++) {
        idx.push(r0 + i, r0 + i + 1, r1 + i + 1, r0 + i, r1 + i + 1, r1 + i)
      }
    }
    banco.anexar('casca', pos, uv, idx)
  }

  // 2. Placas verticais salientes de casca grossa ao redor do toco (silhueta quebrada de perto)
  const nLascas = 18
  for (let k = 0; k < nLascas; k++) {
    const a = (k / nLascas) * PI * 2 + rng.faixa(-0.08, 0.08)
    // Evita a zona exata onde os degraus encostam (+z => a ≈ 3PI/2, -z => a ≈ PI/2)
    if (abs(cos(a)) < 0.32) continue
    const rr = raioCasca(a, 0.55) - 0.02
    const lx = cos(a) * rr
    const lz = -sin(a) * rr
    const rotY = atan2(lx, lz)
    const altLasca = rng.faixa(0.55, h + 0.06)
    addTabua(banco, 'casca', quadroEm(q, lx, altLasca * 0.45, lz, rotY, rng.faixa(-0.08, 0.08), 0), rng.faixa(0.24, 0.44), altLasca, rng.faixa(0.08, 0.14), {
      segX: 2,
      rug: 0.022,
      seed: k * 3.1,
    })
  }

  // 3. Topo cortado em y = h com anéis de crescimento concêntricos em relevo sutil
  // Anéis alternando 'madeira' e 'tabua' + coroa de casca na borda externa
  const nAneis = 9
  const ladosTopo = 40
  for (let an = 0; an < nAneis; an++) {
    const f0 = an / nAneis
    const f1 = (an + 1) / nAneis
    const chave = an === nAneis - 1 ? 'casca' : (an % 2 === 0 ? 'madeira' : 'tabua')
    const dyAnel = an === nAneis - 1 ? 0.012 : (an % 2 === 0 ? 0.0 : 0.008)
    const pos = [], uv = [], idx = []
    const passo = ladosTopo + 1

    for (let ring = 0; ring <= 1; ring++) {
      const f = ring === 0 ? f0 : f1
      for (let i = 0; i <= ladosTopo; i++) {
        const a = (i / ladosTopo) * PI * 2
        const rBorda = raioCasca(a, 1.0)
        // Ondulação orgânica dos anéis de crescimento (nunca círculos de compasso)
        const ond = f > 0 ? 1 + 0.045 * sin(a * 5 + an * 0.7) * (1 - f * 0.4) : 1
        const rr = rBorda * f * ond
        const vx = cos(a) * rr
        const vz = -sin(a) * rr
        const vy = h + dyAnel + sin(a * 3 + f * 6) * 0.004
        const pw = q(vx, vy, vz)
        pos.push(pw[0], pw[1], pw[2])
        // UV em metros diretamente em (vx, vz)
        uv.push(vx * 0.65, vz * 0.65)
      }
    }
    // Winding para cima (+y): r0 -> r1 vai para fora (+r), i -> i+1 vai anti-horário (-sin, -cos)
    // (+r) x (-sin, -cos) = (cos, 0, -sin) x (-sin, 0, -cos) = (0, +1, 0) = +y!
    // Portanto (r0+i, r1+i, r1+i+1) e (r0+i, r1+i+1, r0+i+1)
    for (let i = 0; i < ladosTopo; i++) {
      idx.push(i, passo + i, passo + i + 1)
      if (an > 0) idx.push(i, passo + i + 1, i + 1)
    }
    banco.anexar(chave, pos, uv, idx)
  }

  // 4. Rachaduras radiais naturais no topo do toco (tiras finas escuras)
  const rachaduras = [0.42, 1.85, 3.12, 4.35, 5.55]
  for (let k = 0; k < rachaduras.length; k++) {
    const a = rachaduras[k]
    const comp = r * rng.faixa(0.45, 0.82)
    const rIni = r * rng.faixa(0.05, 0.22)
    const mid = rIni + comp * 0.5
    const qR = quadroEm(q, cos(a) * mid, h + 0.013, -sin(a) * mid, a, 0, 0)
    addTabua(banco, 'escuro', qR, comp, 0.008, rng.faixa(0.025, 0.052), { segX: 3, torta: rng.faixa(-0.08, 0.08), rug: 0.004 })
  }

  // 5. Raízes grossas saindo do toco para o chão (10 raízes, evitando degraus e mantendo folga da trilha!)
  const angRaizes = [0.22, 0.72, 1.15, 2.02, 2.52, 2.95, 3.42, 3.98, 5.18, 5.78]
  for (let k = 0; k < angRaizes.length; k++) {
    const a0 = angRaizes[k] + rng.faixa(-0.07, 0.07)
    // Verifica quanto pode estender sem chegar perto da trilha
    const maxExt = 2.15 + rng.faixa(-0.25, 0.55)
    let ext = maxExt
    for (let s = 1; s <= 6; s++) {
      const rr = r + (s / 6) * maxExt
      const wx = PALCO.x + cos(a0) * rr
      const wz = PALCO.z - sin(a0) * rr
      if (distTrilha(wx, wz) < 2.25) {
        ext = max(0.55, ((s - 1) / 6) * maxExt)
        break
      }
    }
    const pts = []
    const raios = []
    const curva = rng.faixa(-0.22, 0.22)
    const passos = 7
    const rIni = rng.faixa(0.24, 0.34)
    for (let s = 0; s <= passos; s++) {
      const t = s / passos
      const a = a0 + curva * t * t
      const rr = (r - 0.18) + (ext + 0.22) * t
      const wx = PALCO.x + cos(a) * rr
      const wz = PALCO.z - sin(a) * rr
      const ySoloLocal = chao(wx, wz) - yBase
      // Sai alta da lateral do toco, desce em arco forte e afunda na terra no fim
      const y = ySoloLocal + (h * 0.68) * Math.pow(1 - t, 1.85) + sin(t * PI) * 0.12 - (t > 0.75 ? (t - 0.75) * 0.85 : 0)
      pts.push([cos(a) * rr, y, -sin(a) * rr])
      raios.push(rIni * (1 - 0.72 * t))
    }
    addTubo(banco, 'casca', q, pts, raios, 7, { rug: 0.16, seed: k * 2.4 + 0.7, achatarY: 1.18 })

    // Tufo de musgo encaixado no vão da raiz junto ao tronco
    const aM = a0 + 0.18
    const rM = r + 0.22
    const wxM = PALCO.x + cos(aM) * rM
    const wzM = PALCO.z - sin(aM) * rM
    if (distTrilha(wxM, wzM) > 2.2) {
      addTufo(banco, 'musgo', quadroEm(q, cos(aM) * rM, chao(wxM, wzM) - yBase + 0.10, -sin(aM) * rM, aM), rng.faixa(0.35, 0.58), rng.faixa(0.14, 0.24), rng.faixa(0.30, 0.52), k * 1.7 + 0.3, 7, 4)
    }
  }

  // 6. Três degraus de tábua a sul (+z) e três degraus a norte (-z)
  // Obs.: NÃO adicionamos o colisor principal do PALCO (o Codex já o junta), só os degraus pisáveis!
  for (const dirZ of [1, -1]) {
    construirEscadaPalco(ctx, q, yBase, r, h, dirZ, rng)
  }
}

/** Três degraus rústicos de tábua com esteios de madeira e amarrações de corda (+1 sul, -1 norte). */
function construirEscadaPalco(ctx, q, yBase, r, h, dirZ, rng) {
  const { banco, colisores } = ctx
  // 3 degraus de fora (k=0, mais baixo) para dentro (k=2, mais alto junto à borda do toco)
  const niveis = [
    { dist: r + 0.96, yTopo: h * 0.26, larg: 2.18, prof: 0.44 },
    { dist: r + 0.54, yTopo: h * 0.53, larg: 2.00, prof: 0.44 },
    { dist: r + 0.14, yTopo: h * 0.78, larg: 1.84, prof: 0.42 },
  ]

  for (let k = 0; k < niveis.length; k++) {
    const d = niveis[k]
    const cz = dirZ * d.dist
    const wx = PALCO.x
    const wz = PALCO.z + cz
    const ySoloLocal = chao(wx, wz) - yBase

    // 3 esteios/tocos verticais de suporte cravados no chão
    for (const fx of [-0.42, 0, 0.42]) {
      const sx = fx * d.larg
      addCilindroOrg(banco, 'casca', quadroEm(q, sx, ySoloLocal - 0.18, cz + dirZ * 0.05), {
        rBase: 0.10,
        rTopo: 0.085,
        y0: 0,
        y1: max(0.18, d.yTopo - ySoloLocal + 0.16),
        lados: 7,
        aneis: 2,
        rug: 0.10,
        seed: k * 4.1 + fx * 3,
      })
    }

    // Duas tábuas espessas por degrau (com pequena fresta entre elas e leve irregularidade)
    for (let t = 0; t < 2; t++) {
      const offZ = (t === 0 ? -0.105 : 0.105) * dirZ
      const esp = 0.068
      const rotY = rng.faixa(-0.025, 0.025)
      addTabua(banco, 'tabua', quadroEm(q, rng.faixa(-0.02, 0.02), d.yTopo - esp * 0.5, cz + offZ, rotY), d.larg + rng.faixa(-0.06, 0.06), esp, 0.195, {
        segX: 4,
        arqueia: rng.faixa(-0.006, 0.008),
        rug: 0.008,
        seed: k * 5.3 + t * 2.1 + dirZ,
      })
    }

    // Amarração de corda nos cantos externos do degrau
    for (const ladoX of [-1, 1]) {
      const cx = ladoX * (d.larg * 0.42)
      addCilindroOrg(banco, 'corda', quadroEm(q, cx, d.yTopo - 0.07, cz + dirZ * 0.05), {
        rBase: 0.11, rTopo: 0.11, y0: -0.04, y1: 0.04, lados: 7, aneis: 1,
      })
    }

    // Colisor pisável do degrau (caixa alinhada aos eixos, rot = 0)
    colisores.push({
      x: wx,
      z: wz,
      hx: d.larg * 0.5,
      hz: d.prof * 0.52,
      rot: 0,
      y0: yBase - 0.5,
      y1: yBase + d.yTopo,
    })
  }

  // Dois pequenos postes-baliza tortos com musgo ladeando a entrada da escada
  for (const ladoX of [-1, 1]) {
    const px = ladoX * 1.24
    const pz = dirZ * (r + 1.18)
    const wx = PALCO.x + px, wz = PALCO.z + pz
    const yS = chao(wx, wz) - yBase
    addCilindroOrg(banco, 'galho', quadroEm(q, px, yS - 0.15, pz, 0, dirZ * 0.05, ladoX * -0.06), {
      rBase: 0.095, rTopo: 0.075, y0: 0, y1: 0.72, lados: 7, aneis: 2, rug: 0.12, seed: ladoX * 2 + dirZ,
    })
    addTufo(banco, 'musgo', quadroEm(q, px, yS + 0.06, pz), 0.24, 0.10, 0.22, ladoX + dirZ * 3, 6, 4)
  }
}

/** Passadeiras de tábuas rústicas assentadas no chão ligando palco, barraca, cabanas e trilha. */
function construirPassadeiras(ctx, rng) {
  const { banco } = ctx

  // Coloca uma sequência de tábuas rente ao solo seguindo uma polilinha (sem bloquear a trilha)
  const lancarPassadeira = (pontos, largTabua = 1.22, passo = 0.34) => {
    for (let s = 0; s < pontos.length - 1; s++) {
      const [ax, az] = pontos[s]
      const [bx, bz] = pontos[s + 1]
      const dx = bx - ax, dz = bz - az
      const comp = hypot(dx, dz)
      if (comp < 0.2) continue
      const ang = atan2(dx, dz)
      const n = max(1, Math.floor(comp / passo))
      for (let i = 0; i <= n; i++) {
        const u = i / n
        const x = ax + dx * u + rng.faixa(-0.04, 0.04)
        const z = az + dz * u + rng.faixa(-0.04, 0.04)
        // Para logo antes de invadir o miolo da trilha (deixa um encaixe suave na borda)
        if (distTrilha(x, z) < 0.95) continue
        const y = chao(x, z)
        const nSolo = inclinarNoChao(x, z)
        // Tábuas baixinhas (3.8 cm) seguindo o relevo do chão: visual rico, totalmente pisáveis
        const rotY = ang + rng.faixa(-0.09, 0.09)
        const pitch = -nSolo.nz * 0.35
        const roll = nSolo.nx * 0.35
        const qT = criarQuadro(x, y + 0.018, z, rotY, pitch, roll)
        addTabua(banco, 'tabua', qT, largTabua + rng.faixa(-0.14, 0.14), 0.042, rng.faixa(0.21, 0.27), {
          segX: 3,
          arqueia: rng.faixa(-0.005, 0.007),
          rug: 0.007,
          seed: i * 1.9 + s * 7.1,
        })
      }
    }
  }

  // 1. Passadeira sul: dos degraus sul do palco até a borda da trilha sul
  lancarPassadeira([[0, 39.5], [1.2, 42.0], [2.6, 44.0], [3.6, 45.2]], 1.28, 0.36)

  // 2. Passadeira da praça até a frente da barraca de peixe e fruta
  lancarPassadeira([[-0.8, 39.8], [-2.8, 42.6], [-4.8, 45.4]], 1.18, 0.36)

  // 3. Passadeira norte: dos degraus norte do palco até a borda da trilha norte
  lancarPassadeira([[0, 30.5], [0.9, 28.4], [1.8, 26.6]], 1.24, 0.36)

  // 4. Passadeira oeste da praça (do palco até o bote virado / cabanas oeste)
  lancarPassadeira([[-3.6, 35.0], [-6.2, 35.4], [-8.8, 33.4]], 1.10, 0.38)

  // 5. Pequenas soleiras de tábuas saindo de cada cabana em direção à praça
  for (let i = 0; i < CABANAS.length; i++) {
    const c = CABANAS[i]
    const dirX = sin(c.rumo), dirZ = cos(c.rumo)
    const iniX = c.x + dirX * (c.r + 0.95)
    const iniZ = c.z + dirZ * (c.r + 0.95)
    const fimX = c.x + dirX * (c.r + 2.95)
    const fimZ = c.z + dirZ * (c.r + 2.95)
    lancarPassadeira([[iniX, iniZ], [fimX, fimZ]], 1.08, 0.38)
  }

  // 6. Pequeno tapete de tábuas na frente da barraca (olhando para BARRACA.rumo)
  {
    const dx = sin(BARRACA.rumo), dz = cos(BARRACA.rumo)
    lancarPassadeira([
      [BARRACA.x + dx * 1.35, BARRACA.z + dz * 1.35],
      [BARRACA.x + dx * 3.1, BARRACA.z + dz * 3.1],
    ], 1.32, 0.36)
  }
}

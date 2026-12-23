// Arena marítima da vitrine para o Barco 1: mar ondulado ao vivo, cais de madeira, rampas flutuantes,
// boias-alvo para o canhão d'água, anéis de travessia e ilha farol no horizonte do Mar de Âmbar.
import * as T from 'three'

const { sin, cos, abs, min, max, hypot, atan2, PI } = Math
const suave = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// Rampa: [cx, cz, comprimento, largura, altura, angulo]
const RAMPAS_MAR = [
  [0, 26, 13, 6.5, 2.7, 0],
  [30, -2, 12, 6.5, 2.5, -PI / 2],
  [-28, -22, 13, 6.5, 3.0, PI / 4],
]

export function ondaMar(x, z, t = 0) {
  const calma = suave(5, 16, hypot(x, z))
  const h = .22 * sin(x * .14 + t * 1.35)
    + .16 * cos(z * .11 - t * 1.05)
    + .08 * sin((x - z) * .22 + t * 1.8)
  return h * (.25 + .75 * calma)
}

export function rampaMar(x, z) {
  let maior = -Infinity
  for (const [cx, cz, len, larg, alto, ang] of RAMPAS_MAR) {
    const ca = cos(ang), sa = sin(ang)
    const dx = x - cx, dz = z - cz
    const u = dx * sa + dz * ca
    const v = -dx * ca + dz * sa
    const w = abs(v) / (larg * .5)
    if (u > 0 && u < len + 1.1 && w < 1.05) {
      const h = -.1 + alto * (u / len) * (1 - suave(.82, 1.05, w)) * (1 - suave(len, len + 1.1, u))
      if (h > maior) maior = h
    }
  }
  return maior
}

const POS_BOIAS = [
  [-11, 14], [12, 18], [22, 34], [36, 16],
  [18, -22], [-18, -14], [-34, 12], [-14, 42],
]

const POS_ANEIS = [
  [0, 46, 0], [26, 22, -PI / 3], [28, -24, PI * .7],
  [-24, -6, PI / 5], [-22, 32, PI * .85],
]

export function criarCenarioMar(cena) {
  const grupo = new T.Group()
  cena.add(grupo)

  const disposables = []
  const regGeo = g => (disposables.push(g), g)
  const regMat = m => (disposables.push(m), m)

  // ---------- 1. Superfície animada do mar com degradê turquesa/âmbar
  const LADO = 240, SEG = 88
  const marGeo = regGeo(new T.PlaneGeometry(LADO, LADO, SEG, SEG))
  marGeo.rotateX(-PI / 2)
  const posMar = marGeo.attributes.position
  const cores = new Float32Array(posMar.count * 3)
  marGeo.setAttribute('color', new T.BufferAttribute(cores, 3))
  const marMat = regMat(new T.MeshStandardMaterial({
    vertexColors: true, roughness: .24, metalness: .04,
  }))
  const mar = new T.Mesh(marGeo, marMat)
  mar.receiveShadow = true
  grupo.add(mar)

  function atualizarOndas(t) {
    for (let i = 0; i < posMar.count; i++) {
      const x = posMar.getX(i), z = posMar.getZ(i)
      const y = ondaMar(x, z, t)
      posMar.setY(i, y)
      const crista = min(1, max(0, (y + .42) / .84))
      const fundo = min(1, hypot(x + 42, z - 36) / 48)
      const k = i * 3
      cores[k] = (.012 + .070 * (1 - fundo)) + .075 * crista
      cores[k + 1] = (.11 + .17 * (1 - fundo)) + .24 * crista
      cores[k + 2] = (.22 + .08 * (1 - fundo)) + .22 * crista
    }
    posMar.needsUpdate = true
    marGeo.attributes.color.needsUpdate = true
    marGeo.computeVertexNormals()
  }
  atualizarOndas(0)

  // ---------- 2. Cais de madeira perto da largada (x: 0, z: -20 .. -14)
  const madCais = regMat(new T.MeshStandardMaterial({ color: 0xa66b38, roughness: .85 }))
  const madEsc = regMat(new T.MeshStandardMaterial({ color: 0x5c361a, roughness: .9 }))
  const coralM = regMat(new T.MeshStandardMaterial({ color: 0xe64532, roughness: .4 }))
  const cais = new T.Group()
  const deck = new T.Mesh(regGeo(new T.BoxGeometry(5.2, .28, 7.6)), madCais)
  deck.position.set(0, .55, -19.5)
  deck.castShadow = deck.receiveShadow = true
  cais.add(deck)
  for (const [px, pz] of [[-2.2, -16.2], [2.2, -16.2], [-2.2, -19.5], [2.2, -19.5], [-2.2, -22.8], [2.2, -22.8]]) {
    const poste = new T.Mesh(regGeo(new T.CylinderGeometry(.16, .18, 2.2, 8)), madEsc)
    poste.position.set(px, .45, pz)
    poste.castShadow = true
    const chapeu = new T.Mesh(regGeo(new T.ConeGeometry(.20, .25, 8)), coralM)
    chapeu.position.set(px, 1.65, pz)
    cais.add(poste, chapeu)
  }
  grupo.add(cais)

  // ---------- 3. Rampas flutuantes de salto
  const amareloM = regMat(new T.MeshStandardMaterial({ color: 0xf6c324, roughness: .45 }))
  for (const [cx, cz, len, larg, alto, ang] of RAMPAS_MAR) {
    const rg = new T.Group()
    rg.position.set(cx, 0, cz)
    rg.rotation.y = ang
    const incl = atan2(alto, len)
    const comp = hypot(len, alto)
    const prancha = new T.Mesh(regGeo(new T.BoxGeometry(larg, .26, comp)), madCais)
    prancha.position.set(0, alto * .48, len * .5)
    prancha.rotation.x = -incl
    prancha.castShadow = prancha.receiveShadow = true
    rg.add(prancha)
    const bordaL = new T.Mesh(regGeo(new T.BoxGeometry(.35, .12, comp)), amareloM)
    bordaL.position.set(-larg * .46, alto * .52, len * .5); bordaL.rotation.x = -incl
    const bordaR = bordaL.clone()
    bordaR.position.x = larg * .46
    rg.add(bordaL, bordaR)
    for (const frac of [.35, .86]) {
      const pz = len * frac
      const altP = alto * frac
      const flutuador = new T.Mesh(regGeo(new T.CylinderGeometry(.42, .42, larg + .6, 12)), coralM)
      flutuador.rotation.z = PI / 2
      flutuador.position.set(0, .02, pz)
      rg.add(flutuador)
      if (altP > .25) {
        for (const px of [-larg * .38, larg * .38]) {
          const suporte = new T.Mesh(regGeo(new T.BoxGeometry(.28, altP, .28)), madEsc)
          suporte.position.set(px, altP * .48, pz)
          suporte.castShadow = true
          rg.add(suporte)
        }
      }
    }
    grupo.add(rg)
  }

  // ---------- 4. Ilha arenosa e farol do Mar de Âmbar ao fundo (-42, 36)
  const areiaM = regMat(new T.MeshStandardMaterial({ color: 0xf0d592, roughness: .92 }))
  const folhaM = regMat(new T.MeshStandardMaterial({ color: 0x388e4c, roughness: .85 }))
  const brancoM = regMat(new T.MeshStandardMaterial({ color: 0xf8f5eb, roughness: .55 }))
  const ilha = new T.Group()
  ilha.position.set(-42, 0, 36)
  const monte = new T.Mesh(regGeo(new T.ConeGeometry(16, 4.8, 24)), areiaM)
  monte.position.y = 1.4
  monte.receiveShadow = true
  ilha.add(monte)
  const torre = new T.Mesh(regGeo(new T.CylinderGeometry(1.15, 1.55, 10.5, 16)), brancoM)
  torre.position.set(0, 8.2, 0); torre.castShadow = true
  const faixaFarol = new T.Mesh(regGeo(new T.CylinderGeometry(1.26, 1.42, 3.0, 16)), coralM)
  faixaFarol.position.set(0, 7.6, 0)
  const lanterna = new T.Mesh(regGeo(new T.SphereGeometry(.9, 12, 10)), regMat(new T.MeshStandardMaterial({
    color: 0xffe484, emissive: 0xffb830, emissiveIntensity: 1.5, roughness: .15,
  })))
  lanterna.position.set(0, 13.8, 0)
  const topoFarol = new T.Mesh(regGeo(new T.ConeGeometry(1.35, 1.6, 16)), coralM)
  topoFarol.position.set(0, 14.9, 0)
  ilha.add(torre, faixaFarol, lanterna, topoFarol)
  for (const [ax, az, sc] of [[-5, 3, 1.1], [5, -4, .9], [4, 5, 1.2], [-6, -5, .85]]) {
    const t = new T.Mesh(regGeo(new T.CylinderGeometry(.22, .35, 3.6 * sc, 7)), madEsc)
    t.position.set(ax, 3.0, az)
    const c = new T.Mesh(regGeo(new T.ConeGeometry(1.8 * sc, 2.8 * sc, 9)), folhaM)
    c.position.set(ax, 3.0 + 2.4 * sc, az)
    t.castShadow = c.castShadow = true
    ilha.add(t, c)
  }
  grupo.add(ilha)

  // ---------- 5. Boias-alvo para o canhão d'água (com quique, brilho e respawn automático)
  const boiaBaseG = regGeo(new T.CylinderGeometry(.58, .72, .85, 14))
  const boiaListraG = regGeo(new T.CylinderGeometry(.64, .64, .32, 14))
  const boiaTopoG = regGeo(new T.SphereGeometry(.42, 12, 10))
  const alvos = POS_BOIAS.map(([x, z], idx) => {
    const g = new T.Group()
    const mCorpo = regMat(new T.MeshStandardMaterial({ color: 0xe64532, roughness: .35 }))
    const mFaixa = regMat(new T.MeshStandardMaterial({ color: 0xfbf7ec, roughness: .4 }))
    const corpo = new T.Mesh(boiaBaseG, mCorpo)
    corpo.position.y = .35
    const faixa = new T.Mesh(boiaListraG, mFaixa)
    faixa.position.y = .45
    const topo = new T.Mesh(boiaTopoG, amareloM)
    topo.position.y = .95
    corpo.castShadow = true
    g.add(corpo, faixa, topo)
    g.position.set(x, 0, z)
    grupo.add(g)
    return { g, x, z, fase: idx * .9, acerto: false, respawna: 0, pulo: 0, mCorpo }
  })
  let totalAcertos = 0

  // ---------- 6. Anéis dourados de travessia pelo mar
  const anelGeo = regGeo(new T.TorusGeometry(2.8, .22, 12, 28))
  const anelMat = regMat(new T.MeshStandardMaterial({
    color: 0xffc832, emissive: 0xd47a10, emissiveIntensity: .35, roughness: .22, metalness: .45,
  }))
  const aneis = POS_ANEIS.map(([x, z, ang], i) => {
    const m = new T.Mesh(anelGeo, anelMat)
    m.position.set(x, 2.4, z)
    m.rotation.y = ang
    grupo.add(m)
    return { m, x, z, ang, fase: i * 1.1, brilho: 0 }
  })

  // ---------- 7. Riscas suaves de vento no ar (mostram direção da vela)
  const riscoG = regGeo(new T.CylinderGeometry(.035, .035, 3.6, 5))
  riscoG.rotateX(PI / 2)
  const riscoM = regMat(new T.MeshStandardMaterial({
    color: 0xffffff, transparent: true, opacity: .34, roughness: .6,
  }))
  const riscas = Array.from({ length: 18 }, (_, i) => {
    const m = new T.Mesh(riscoG, riscoM)
    const a = (i / 18) * PI * 2, r = 12 + (i % 4) * 14
    const p = { m, s: (i * 31) % 100 }
    m.position.set(cos(a) * r, 2.4 + (i % 3) * 1.1, sin(a) * r)
    grupo.add(m)
    return p
  })

  let camT = 0
  let tempoOndas = 0

  function atualizar(dt, barco) {
    camT += dt
    tempoOndas += dt
    atualizarOndas(barco.tempo)

    const vx = sin(barco.ventoAngulo), vz = cos(barco.ventoAngulo)
    for (const r of riscas) {
      r.m.rotation.y = barco.ventoAngulo
      const vel = (9 + 6 * barco.ventoForca) * dt
      r.m.position.x += vx * vel
      r.m.position.z += vz * vel
      const dx = r.m.position.x - barco.x, dz = r.m.position.z - barco.z
      if (hypot(dx, dz) > 42) {
        const lado = ((r.s % 19) - 9) * 3.8
        r.m.position.set(barco.x - vx * 28 - vz * lado, 2.2 + (r.s % 3) * 1.1, barco.z - vz * 28 + vx * lado)
      }
    }

    for (const b of alvos) {
      const h = ondaMar(b.x, b.z, barco.tempo)
      if (b.acerto) {
        b.respawna -= dt
        b.pulo = max(0, b.pulo - 6 * dt)
        if (b.respawna <= 0) {
          b.acerto = false
          b.mCorpo.color.setHex(0xe64532)
          b.mCorpo.emissive.setHex(0x000000)
          b.g.scale.setScalar(1)
        }
      }
      b.g.position.y = h + b.pulo + .06 * sin(camT * 2.5 + b.fase)
      b.g.rotation.z = .10 * sin(camT * 2.1 + b.fase)
      b.g.rotation.y += (b.acerto ? 7.5 : .4) * dt
    }

    let passouAnel = false
    for (const an of aneis) {
      const h = ondaMar(an.x, an.z, barco.tempo)
      an.m.position.y = h + 2.3 + .25 * sin(camT * 2 + an.fase)
      an.m.rotation.y = an.ang + .18 * sin(camT + an.fase)
      if (an.brilho > 0) {
        an.brilho -= dt
        an.m.scale.setScalar(1 + .22 * sin(an.brilho * 12))
      } else {
        an.m.scale.setScalar(1)
      }
      if (an.brilho <= 0 && hypot(barco.x - an.x, barco.z - an.z) < 2.9 && abs(barco.y - an.m.position.y) < 3.4) {
        an.brilho = 2.4
        passouAnel = true
      }
    }
    return { passouAnel }
  }

  function testarTiro(tr) {
    for (const b of alvos) {
      const d = hypot(tr.x - b.x, tr.z - b.z)
      if (d < 1.65 && tr.y < b.g.position.y + 2.1 && tr.y > -0.6) {
        if (!b.acerto) totalAcertos += 1
        b.acerto = true
        b.respawna = 10
        b.pulo = 1.6
        b.mCorpo.color.setHex(0x28d6b2)
        b.mCorpo.emissive.setHex(0x138068)
        b.g.scale.setScalar(1.22)
        return { acertou: true, totalAcertos, boias: alvos.length }
      }
    }
    return false
  }

  function obterPlacar() {
    return { totalAcertos, ativas: alvos.filter(b => b.acerto).length, total: alvos.length }
  }

  function reiniciaPlacar() {
    totalAcertos = 0
    for (const b of alvos) {
      b.acerto = false; b.respawna = 0; b.pulo = 0
      b.mCorpo.color.setHex(0xe64532)
      b.mCorpo.emissive.setHex(0x000000)
      b.g.scale.setScalar(1)
    }
  }

  function desmontar() {
    cena.remove(grupo)
    for (const d of disposables) d.dispose()
  }

  return { atualizar, testarTiro, obterPlacar, reiniciaPlacar, desmontar }
}

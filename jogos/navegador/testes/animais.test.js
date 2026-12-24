import { readFileSync } from 'node:fs'
import { describe, test, expect } from 'vitest'
import { FORMAS, LISTA_FORMAS, TEMPO_TROCA, podeMudarForma } from '../src/animais/formas.js'
import { Dupla } from '../src/animais/dupla.js'
import { FaseAnimais, SALAS, CHAVE_PROGRESSO } from '../src/animais/fase.js'

function criarStorage(inicial = {}) {
  const mapa = new Map(Object.entries(inicial))
  return {
    getItem: k => (mapa.has(k) ? mapa.get(k) : null),
    setItem: (k, v) => { mapa.set(k, String(v)) },
    removeItem: k => { mapa.delete(k) },
  }
}

const VAZIO = { x: 0, z: 0, saltar: false, segurarSalto: false, trocar: false, poder: false }

function avancar(fase, segundos, e1 = VAZIO, e2 = VAZIO, dt = 1 / 60) {
  const passos = Math.max(1, Math.round(segundos / dt))
  const todosEventos = []
  for (let i = 0; i < passos; i++) {
    const evs = fase.passo(dt, i === 0 ? e1 : { ...e1, saltar: false, trocar: false, poder: false },
      i === 0 ? e2 : { ...e2, saltar: false, trocar: false, poder: false })
    if (evs.length) todosEventos.push(...evs)
  }
  return todosEventos
}

// Guia um boneco SOMENTE por entradas (nunca altera x/y/z à mão).
function andarAte(fase, indiceBoneco, alvoX, alvoZ, {
  tol = 0.35,
  maxSeg = 12,
  saltar = false,
  segurarSalto = false,
  dt = 1 / 60,
} = {}) {
  if (fase.dupla.jogadores === 1 && fase.dupla.ativo !== indiceBoneco) {
    fase.dupla.trocarAtivo()
  }
  const b = fase.dupla.bonecos[indiceBoneco]
  const maxPassos = Math.round(maxSeg / dt)
  for (let i = 0; i < maxPassos; i++) {
    const dx = alvoX - b.x
    const dz = alvoZ - b.z
    const d = Math.hypot(dx, dz)
    if (d <= tol) return true
    const ent = {
      x: Math.abs(dx) > 0.08 ? dx / d : 0,
      z: Math.abs(dz) > 0.08 ? dz / d : 0,
      saltar: saltar && i === 0,
      segurarSalto,
      trocar: false,
      poder: false,
    }
    if (fase.dupla.jogadores === 1) fase.passo(dt, ent, VAZIO)
    else if (indiceBoneco === 0) fase.passo(dt, ent, VAZIO)
    else fase.passo(dt, VAZIO, ent)
  }
  return Math.hypot(alvoX - b.x, alvoZ - b.z) <= tol
}

function clicar(fase, indiceBoneco, acao, esperarSeg = 0.05) {
  if (fase.dupla.jogadores === 1 && fase.dupla.ativo !== indiceBoneco) {
    fase.dupla.trocarAtivo()
  }
  const ent = { ...VAZIO, [acao]: true }
  if (fase.dupla.jogadores === 1) fase.passo(1 / 60, ent, VAZIO)
  else if (indiceBoneco === 0) fase.passo(1 / 60, ent, VAZIO)
  else fase.passo(1 / 60, VAZIO, ent)
  if (esperarSeg > 0) avancar(fase, esperarSeg)
}

function pularParaDireita(fase, indiceBoneco, seg = 0.55, segurarSalto = true) {
  if (fase.dupla.jogadores === 1 && fase.dupla.ativo !== indiceBoneco) {
    fase.dupla.trocarAtivo()
  }
  const ent = { x: 1, z: 0, saltar: true, segurarSalto, trocar: false, poder: false }
  if (fase.dupla.jogadores === 1) avancar(fase, seg, ent, VAZIO)
  else if (indiceBoneco === 0) avancar(fase, seg, ent, VAZIO)
  else avancar(fase, seg, VAZIO, ent)
}

function atravessarTodasAsSalas(fase) {
  // === SALA 1: TOCA ===
  expect(andarAte(fase, 1, 6.4, 2.7)).toBe(true)
  expect(andarAte(fase, 1, 11.8, 2.7)).toBe(true)
  clicar(fase, 1, 'poder', 0.15)
  expect(fase.mecanismos.portaS1).toBe(true)

  expect(andarAte(fase, 0, 6.4, -0.8)).toBe(true)
  expect(andarAte(fase, 0, 18.0, 0)).toBe(true)
  expect(andarAte(fase, 1, 12.0, -0.5)).toBe(true)
  expect(andarAte(fase, 1, 18.0, 1.5)).toBe(true)

  // === SALA 2: PEDRA ===
  expect(andarAte(fase, 0, 19.4, 0)).toBe(true)
  clicar(fase, 0, 'trocar', 0.45) // menino -> urso
  expect(fase.dupla.menino.forma).toBe('urso')
  // Urso empurra a pedra até o degrau
  for (let i = 0; i < 6 && !fase.mecanismos.pedraS2.travada; i++) {
    andarAte(fase, 0, fase.mecanismos.pedraS2.x - 1.3, 0, { maxSeg: 3 })
    clicar(fase, 0, 'poder', 0.12)
  }
  expect(fase.mecanismos.pedraS2.travada).toBe(true)

  expect(andarAte(fase, 0, 23.0, 0)).toBe(true)
  clicar(fase, 0, 'trocar', 0.45) // urso -> menino
  expect(fase.dupla.menino.forma).toBe('menino')

  // Menino sobe na pedra e depois no platô alto
  expect(andarAte(fase, 0, 23.4, 0)).toBe(true)
  pularParaDireita(fase, 0, 0.65)
  expect(fase.dupla.menino.y).toBeGreaterThanOrEqual(0.9)
  pularParaDireita(fase, 0, 0.70)
  expect(fase.dupla.menino.y).toBeGreaterThanOrEqual(1.8)
  expect(andarAte(fase, 0, 33.8, 0)).toBe(true)

  // Raposa também sobe na pedra e cruza para a Sala 3
  expect(andarAte(fase, 1, 23.4, 0)).toBe(true)
  pularParaDireita(fase, 1, 0.65)
  pularParaDireita(fase, 1, 0.70)
  expect(andarAte(fase, 1, 33.8, -2.3)).toBe(true)

  // === SALA 3: CANAL ===
  expect(andarAte(fase, 0, 37.2, 2.6)).toBe(true)
  expect(fase.dupla.menino.naAgua).toBe(true)
  clicar(fase, 0, 'trocar', 0.45) // menino -> golfinho
  expect(fase.dupla.menino.forma).toBe('golfinho')
  expect(andarAte(fase, 0, 42.4, 2.6)).toBe(true)
  clicar(fase, 0, 'poder', 0.15) // abre gradeS3
  expect(fase.mecanismos.gradeS3).toBe(true)
  // Golfinho sobe a margem e volta automaticamente a menino
  expect(andarAte(fase, 0, 46.0, 2.6)).toBe(true)
  expect(fase.dupla.menino.forma).toBe('menino')
  expect(andarAte(fase, 0, 49.8, 0)).toBe(true)

  // Raposa passa pela grade aberta até a Sala 4
  expect(andarAte(fase, 1, 49.8, -2.0)).toBe(true)

  // === SALA 4: PENHASCO ===
  expect(andarAte(fase, 1, 52.2, 0)).toBe(true)
  clicar(fase, 1, 'trocar', 0.45) // raposa -> falcão
  expect(fase.dupla.raposa.forma).toBe('falcao')
  expect(andarAte(fase, 1, 60.8, 0, { saltar: true, segurarSalto: true, tol: 0.5, maxSeg: 5 })).toBe(true)
  avancar(fase, 0.6)
  clicar(fase, 1, 'poder', 0.15) // sopra vela e baixa ponteS4
  expect(fase.mecanismos.ponteS4).toBe(true)

  // Menino atravessa a ponte e vai para a Sala 5
  expect(andarAte(fase, 0, 52.5, 0)).toBe(true)
  expect(andarAte(fase, 0, 65.8, -1.4, { maxSeg: 14 })).toBe(true)
  // Falcão desce para a Sala 5 e volta a raposa
  expect(andarAte(fase, 1, 65.8, 1.5, { maxSeg: 10 })).toBe(true)
  clicar(fase, 1, 'trocar', 0.45)
  expect(fase.dupla.raposa.forma).toBe('raposa')

  // === SALA 5: JUNTOS ===
  expect(andarAte(fase, 0, 70.2, -1.4)).toBe(true)
  clicar(fase, 0, 'trocar', 0.45) // menino -> urso
  expect(fase.dupla.menino.forma).toBe('urso')
  clicar(fase, 0, 'poder', 0.55) // segura portão pesado
  expect(fase.dupla.menino.segurando).toBe('portaoS5')
  expect(fase.mecanismos.portaoS5Aberto).toBeGreaterThan(0.7)

  // Raposa passa enquanto o urso segura e tranca aberto do outro lado
  expect(andarAte(fase, 1, 70.5, 0.6)).toBe(true)
  expect(andarAte(fase, 1, 74.8, 1.5)).toBe(true)
  clicar(fase, 1, 'poder', 0.15)
  expect(fase.mecanismos.portaoS5Travado).toBe(true)

  // Os dois entram na Sala 6
  expect(andarAte(fase, 0, 70.5, 0)).toBe(true)
  expect(andarAte(fase, 0, 82.8, -1.8, { maxSeg: 12 })).toBe(true)
  expect(andarAte(fase, 1, 82.0, -3.4, { maxSeg: 10 })).toBe(true)

  // === SALA 6: TUDO (AS 5 FORMAS + 2 MOMENTOS CO-OP) ===
  // 1. Urso quebra o muro rachado
  clicar(fase, 0, 'poder', 0.2)
  expect(fase.mecanismos.muroS6Quebrado).toBe(true)

  // 2. Menino segura a manivela da corrente de ar (co-op #1)
  clicar(fase, 0, 'trocar', 0.45) // urso -> menino
  expect(fase.dupla.menino.forma).toBe('menino')
  expect(andarAte(fase, 0, 86.2, -2.0)).toBe(true)
  clicar(fase, 0, 'poder', 0.2)
  expect(fase.mecanismos.correnteS6Ativa).toBe(true)

  // 3. Falcão sobe pela corrente de ar ligada pelo menino e sopra a vela da comporta
  expect(andarAte(fase, 1, 83.0, -1.8)).toBe(true)
  expect(andarAte(fase, 1, 85.8, -1.8)).toBe(true)
  expect(andarAte(fase, 1, 87.5, -3.4)).toBe(true)
  clicar(fase, 1, 'trocar', 0.45) // raposa -> falcão
  expect(fase.dupla.raposa.forma).toBe('falcao')
  expect(andarAte(fase, 1, 94.4, -3.4, { saltar: true, segurarSalto: true, tol: 0.5, maxSeg: 5 })).toBe(true)
  avancar(fase, 0.6)
  clicar(fase, 1, 'poder', 0.15)
  expect(fase.mecanismos.comportaS6Aberta).toBe(true)

  // 4. Golfinho atravessa o canal submerso, baixa a passarela e sai na margem
  expect(andarAte(fase, 0, 87.3, 2.8)).toBe(true)
  expect(fase.dupla.menino.naAgua).toBe(true)
  clicar(fase, 0, 'trocar', 0.45) // menino -> golfinho
  expect(fase.dupla.menino.forma).toBe('golfinho')
  expect(andarAte(fase, 0, 93.4, 2.8)).toBe(true)
  clicar(fase, 0, 'poder', 0.15)
  expect(fase.mecanismos.ponteS6).toBe(true)
  expect(andarAte(fase, 0, 96.2, 2.8)).toBe(true)
  expect(fase.dupla.menino.forma).toBe('menino')

  // 5. Urso segura o portão final (co-op #2) enquanto raposa passa na toca e destrava
  expect(andarAte(fase, 0, 96.2, 0.8)).toBe(true)
  clicar(fase, 0, 'trocar', 0.45) // menino -> urso
  expect(fase.dupla.menino.forma).toBe('urso')
  clicar(fase, 0, 'poder', 0.55)
  expect(fase.dupla.menino.segurando).toBe('portaoS6')
  expect(fase.mecanismos.portaoS6Aberto).toBeGreaterThan(0.7)

  // Falcão desce do balcão para frente da toca, vira raposa, atravessa e cava a tranca
  expect(andarAte(fase, 1, 96.4, -2.3, { maxSeg: 6 })).toBe(true)
  avancar(fase, 0.7)
  clicar(fase, 1, 'trocar', 0.45) // falcão -> raposa
  expect(fase.dupla.raposa.forma).toBe('raposa')
  expect(andarAte(fase, 1, 99.6, -2.3)).toBe(true)
  clicar(fase, 1, 'poder', 0.15)
  expect(fase.mecanismos.portaoS6Travado).toBe(true)

  // 6. Os dois se encontram na estrela final -> festa!
  expect(andarAte(fase, 1, 101.6, 0)).toBe(true)
  expect(andarAte(fase, 0, 101.6, 0, { maxSeg: 10 })).toBe(true)
  expect(fase.concluida).toBe(true)
  expect(fase.salasFeitas.size).toBe(SALAS.length)
}

describe('animais • módulos puros e página', () => {
  test('formas.js, dupla.js e fase.js não usam Three.js nem DOM', () => {
    for (const arq of ['../src/animais/formas.js', '../src/animais/dupla.js', '../src/animais/fase.js']) {
      const fonte = readFileSync(new URL(arq, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '')
      expect(fonte).not.toMatch(/from\s+['"]three/)
      expect(fonte).not.toMatch(/\b(document|window)\b/)
    }
    const html = readFileSync(new URL('../animais.html', import.meta.url), 'utf8')
    const pagina = readFileSync(new URL('../src/animais/pagina.js', import.meta.url), 'utf8')
    expect(html).toContain('prefers-reduced-motion')
    expect(pagina).toContain('window.jogo')
    expect(pagina).toContain('Tab')
    expect(pagina).toContain('Backspace')
  })
})

describe('animais • só a forma certa passa em cada obstáculo (nem com salto, voo ou poder)', () => {
  function testarFormaEm(formaId, { x, y = 0, z, alvoX, alvoZ = z, usarSalto = true, usarPoder = true, poderUnico = false, preparar = null }) {
    const fase = new FaseAnimais({ armazenamento: criarStorage() })
    if (preparar) preparar(fase)
    const idx = FORMAS[formaId].dono === 'menino' ? 0 : 1
    const b = fase.dupla.bonecos[idx]
    b.forma = formaId
    b.raio = FORMAS[formaId].raio
    b.altura = FORMAS[formaId].altura
    b.x = x; b.y = y; b.z = z
    b.ultimoSeguro = { x, y: Math.max(0, y), z }
    b.noChao = formaId !== 'golfinho'
    b.naAgua = Boolean(fase.zonaAgua(x, z))
    if (fase.dupla.ativo !== idx) fase.dupla.trocarAtivo()

    // Tenta passar andando, saltando/voando e usando poder
    for (let i = 0; i < 150; i++) {
      const dx = alvoX - b.x
      const dz = alvoZ - b.z
      const d = Math.hypot(dx, dz)
      fase.passo(1 / 60, {
        x: d > 0.05 ? dx / d : 0,
        z: d > 0.05 ? dz / d : 0,
        saltar: usarSalto && (i % 25 === 0),
        segurarSalto: usarSalto,
        poder: usarPoder && (poderUnico ? i === 0 : i % 15 === 0),
        trocar: false,
      }, VAZIO)
    }
    return { b, fase }
  }

  test('Sala 1 (Toca): só raposa passa por baixo e abre a porta; as outras 4 não passam', () => {
    for (const f of LISTA_FORMAS) {
      if (f === 'golfinho') {
        expect(podeMudarForma({ dono: 'menino', formaAtual: 'menino', destino: 'golfinho', naAgua: false }).ok).toBe(false)
        continue
      }
      const { b } = testarFormaEm(f, { x: 6.4, z: 2.7, alvoX: 11.8, alvoZ: 2.7 })
      if (f === 'raposa') expect(b.x).toBeGreaterThan(10.0)
      else expect(b.x).toBeLessThan(7.6)
    }
  })

  test('Sala 2 (Pedra + degrau 1,85 m): só urso empurra a pedra e nenhuma forma sobe direto sem a pedra', () => {
    for (const f of LISTA_FORMAS) {
      if (f === 'golfinho') continue
      // Tentativa de empurrar pedra
      const { fase } = testarFormaEm(f, { x: 19.6, z: 0, alvoX: 25.0, alvoZ: 0, usarSalto: false })
      if (f === 'urso') expect(fase.mecanismos.pedraS2.x).toBeGreaterThan(22.5)
      else expect(fase.mecanismos.pedraS2.x).toBe(21.0)

      // Tentativa de subir o degrau alto (x>=26, y=1.85) direto sem a pedra encostada
      const { b: bSalto } = testarFormaEm(f, { x: 24.4, z: 3.2, alvoX: 28.0, alvoZ: 3.2, usarSalto: true })
      expect(bSalto.x).toBeLessThan(26.1)
    }
  })

  test('Sala 3 (Canal submerso): só golfinho atravessa o túnel submerso e abre a grade', () => {
    for (const f of LISTA_FORMAS) {
      const y0 = f === 'golfinho' ? -1.4 : 0
      const { b, fase } = testarFormaEm(f, { x: 37.2, y: y0, z: 2.6, alvoX: 42.4, alvoZ: 2.6 })
      if (f === 'golfinho') {
        expect(b.x).toBeGreaterThan(41.8)
        expect(fase.mecanismos.gradeS3).toBe(true)
      } else {
        expect(b.x).toBeLessThan(39.0)
        expect(fase.mecanismos.gradeS3).toBe(false)
      }
    }
  })

  test('Sala 4 (Penhasco + corrente de ar): só falcão alcança o outro lado e baixa a ponte', () => {
    for (const f of LISTA_FORMAS) {
      if (f === 'golfinho') continue
      const { b, fase } = testarFormaEm(f, { x: 52.0, z: 0, alvoX: 60.8, alvoZ: 0 })
      if (f === 'falcao') {
        expect(b.x).toBeGreaterThan(59.5)
        expect(fase.mecanismos.ponteS4).toBe(true)
      } else {
        expect(b.x).toBeLessThan(59.0)
        expect(fase.mecanismos.ponteS4).toBe(false)
      }
    }
  })

  test('Sala 5 (Portão pesado): só urso segura o portão e só raposa cava a tranca', () => {
    for (const f of LISTA_FORMAS) {
      if (f === 'golfinho') continue
      const { b, fase } = testarFormaEm(f, { x: 70.2, z: -1.4, alvoX: 70.2, alvoZ: -1.4, usarSalto: false, poderUnico: true })
      if (f === 'urso') {
        expect(b.segurando === 'portaoS5' || fase.mecanismos.portaoS5Aberto > 0).toBe(true)
      } else {
        expect(b.segurando).toBeNull()
        expect(fase.mecanismos.portaoS5Aberto).toBe(0)
      }

      // Tranca do lado de lá: só raposa abre
      const { fase: fTranca } = testarFormaEm(f, { x: 74.8, z: 1.5, alvoX: 74.8, alvoZ: 1.5, usarSalto: false })
      if (f === 'raposa') expect(fTranca.mecanismos.portaoS5Travado).toBe(true)
      else expect(fTranca.mecanismos.portaoS5Travado).toBe(false)
    }
  })

  test('Sala 6 (Muro rachado e manivela): só urso quebra o muro e só menino gira a manivela', () => {
    for (const f of LISTA_FORMAS) {
      if (f === 'golfinho') continue
      const { fase: fMuro } = testarFormaEm(f, { x: 83.2, z: -1.8, alvoX: 83.2, alvoZ: -1.8, usarSalto: false })
      if (f === 'urso') expect(fMuro.mecanismos.muroS6Quebrado).toBe(true)
      else expect(fMuro.mecanismos.muroS6Quebrado).toBe(false)

      const { fase: fValv } = testarFormaEm(f, {
        x: 86.2, z: -2.0, alvoX: 86.2, alvoZ: -2.0, usarSalto: false, poderUnico: true,
        preparar: fs => { fs.mecanismos.muroS6Quebrado = true },
      })
      if (f === 'menino') expect(fValv.dupla.menino.segurando === 'valvulaS6' || fValv.mecanismos.correnteS6Ativa).toBe(true)
      else expect(fValv.mecanismos.correnteS6Ativa).toBe(false)
    }
  })
})

describe('animais • seis salas vencidas por guião de teclas (1 jogador e 2 jogadores)', () => {
  test('guia completo a 1 jogador vence as 6 salas do início ao fim sem mover posições à mão', () => {
    const store = criarStorage()
    const fase = new FaseAnimais({ armazenamento: store, dupla: new Dupla({ jogadores: 1 }) })
    atravessarTodasAsSalas(fase)
    expect(JSON.parse(store.getItem(CHAVE_PROGRESSO)).concluida).toBe(true)
  })

  test('guia completo a 2 jogadores vence as 6 salas do início ao fim sem mover posições à mão', () => {
    const store = criarStorage()
    const fase = new FaseAnimais({ armazenamento: store, dupla: new Dupla({ jogadores: 2 }) })
    atravessarTodasAsSalas(fase)
    expect(fase.concluida).toBe(true)
  })
})

describe('animais • sem becos, regras de transformação, dupla, queda, R, save e 30 vs 144 fps', () => {
  test('sem becos: pedra mal posta, soltar portão cedo ou sair da sala ainda permitem chegar ao fim', () => {
    const fase = new FaseAnimais({ armazenamento: criarStorage() })
    // Completa Sala 1
    fase.mecanismos.portaS1 = true
    fase.salasFeitas.add(0)
    fase.salaAtual = 1
    // Pedra empurrada para o meio e R chamado -> volta à origem sem apagar Sala 1
    fase.mecanismos.pedraS2.x = 23.2
    fase.reiniciarSala()
    expect(fase.salasFeitas.has(0)).toBe(true)
    expect(fase.mecanismos.portaS1).toBe(true)
    expect(fase.mecanismos.pedraS2.x).toBe(21.0)

    // Sala 5: urso solta o portão depois de a raposa atravessar -> raposa ainda tranca aberto do lado de lá
    fase.dupla.menino.x = 70.2; fase.dupla.menino.z = -1.4; fase.dupla.menino.forma = 'urso'; fase.dupla.menino.segurando = null
    fase.dupla.raposa.x = 74.8; fase.dupla.raposa.z = 1.5; fase.dupla.raposa.forma = 'raposa'
    clicar(fase, 1, 'poder', 0.1)
    expect(fase.mecanismos.portaoS5Travado).toBe(true)
    expect(fase.mecanismos.portaoS5Aberto).toBe(1)
  })

  test('R e recarregar nunca saltam uma sala por fazer, mesmo com a raposa adiantada', () => {
    const store = criarStorage()
    const fase = new FaseAnimais({ armazenamento: store })
    expect(andarAte(fase, 1, 6.4, 2.7)).toBe(true)
    expect(andarAte(fase, 1, 18.0, 2.7)).toBe(true) // passa pela terra fofa sem cavar
    expect(fase.salaAtual).toBe(1)
    expect(new FaseAnimais({ armazenamento: store }).salaAtual).toBe(0)
    fase.reiniciarSala()
    expect(fase.salaAtual).toBe(0)
    expect(fase.dupla.menino.x).toBeLessThan(16)
    expect(fase.salasFeitas.size).toBe(0)
  })

  test('da pedra ainda longe, nem o falcão chega ao degrau da sala 2', () => {
    for (const f of ['menino', 'raposa', 'falcao']) for (const segurarSalto of [true, false]) for (let atraso = 0; atraso < 24; atraso += 3) {
      const fase = new FaseAnimais({ armazenamento: criarStorage() })
      const i = FORMAS[f].dono === 'menino' ? 0 : 1, b = fase.dupla.bonecos[i]
      fase.dupla.ativo = i
      Object.assign(b, { forma: f, x: 20.4, y: 0.95, z: 0, noChao: true })
      avancar(fase, atraso / 60 + 1e-9, { ...VAZIO, x: 1 })
      avancar(fase, 2.5, { ...VAZIO, x: 1, saltar: true, segurarSalto })
      expect(b.x, f).toBeLessThan(26)
    }
  })

  test('mudar de forma sem espaço, dentro de água, no ar, tecla repetida, margem do golfinho e energia do falcão', () => {
    const fase = new FaseAnimais({ armazenamento: criarStorage() })
    const b0 = fase.dupla.menino
    const b1 = fase.dupla.raposa

    // 1. Sem espaço: urso colado à parede norte não muda e abana
    b0.x = 2.0; b0.y = 0; b0.z = -5.0
    const semEspaco = fase.tentarTrocarForma(b0, 'urso')
    expect(semEspaco.ok).toBe(false)
    expect(semEspaco.motivo).toBe('sem_espaco')
    expect(b0.forma).toBe('menino')
    expect(b0.abano).toBeGreaterThan(0)

    // Falcão dentro da toca baixa não abre as asas
    b1.x = 8.5; b1.y = 0; b1.z = 2.7; b1.forma = 'raposa'
    const semAsas = fase.tentarTrocarForma(b1, 'falcao')
    expect(semAsas.ok).toBe(false)
    expect(semAsas.motivo).toBe('sem_espaco')
    expect(b1.forma).toBe('raposa')

    // 2. No ar: urso bloqueado no ar; falcão pode alternar no ar aberto
    b0.x = 3.0; b0.z = 0; b0.noChao = false; b0.y = 0.8
    expect(fase.tentarTrocarForma(b0, 'urso').ok).toBe(false)
    b1.x = 4.0; b1.z = 0; b1.noChao = false; b1.y = 0.8; b1.forma = 'raposa'
    expect(fase.tentarTrocarForma(b1, 'falcao').ok).toBe(true)

    // 3. Tecla repetida durante os 0,33 s de troca é ignorada
    expect(b1.trocando).toBeCloseTo(TEMPO_TROCA, 4)
    const repetida = fase.tentarTrocarForma(b1, 'raposa')
    expect(repetida.ok).toBe(false)
    expect(repetida.motivo).toBe('em_troca')
    expect(b1.forma).toBe('falcao')

    // 4. Dentro de água: golfinho permitido, urso negado; ao chegar à margem volta a menino
    b0.x = 37.2; b0.y = -0.36; b0.z = 2.6; b0.noChao = true; b0.naAgua = true; b0.trocando = 0
    expect(fase.tentarTrocarForma(b0, 'urso').ok).toBe(false)
    expect(fase.tentarTrocarForma(b0, 'golfinho').ok).toBe(true)
    avancar(fase, 0.4)
    expect(andarAte(fase, 0, 34.5, 2.6)).toBe(true)
    expect(b0.forma).toBe('menino')

    // 5. Energia do falcão esgota no voo contínuo fora de corrente e recarrega ao pousar
    b1.x = 4.0; b1.y = 0; b1.z = 0; b1.noChao = true; b1.trocando = 0; b1.forma = 'falcao'; b1.energia = 1
    if (fase.dupla.ativo !== 1) fase.dupla.trocarAtivo()
    avancar(fase, 1.85, { ...VAZIO, saltar: true, segurarSalto: true })
    expect(b1.energia).toBe(0)
    expect(b1.y).toBeLessThan(FORMAS.falcao.alturaSemCorrente + 0.1)
    // Solta espaço, pousa no chão e recarrega até 1
    avancar(fase, 1.5, VAZIO)
    expect(b1.noChao).toBe(true)
    expect(b1.energia).toBe(1)
  })

  test('trocar de boneco com urso segurando portão, chamar sem caminho e passar de 1P para 2P a meio', () => {
    const fase = new FaseAnimais({ armazenamento: criarStorage() })
    const b0 = fase.dupla.menino
    const b1 = fase.dupla.raposa

    // Urso segura portão da Sala 5 e jogador troca com Tab -> urso continua segurando!
    b0.x = 70.2; b0.z = -1.4; b0.forma = 'urso'
    b1.x = 68.0; b1.z = 1.0; b1.forma = 'raposa'
    clicar(fase, 0, 'poder', 0.4)
    expect(b0.segurando).toBe('portaoS5')

    fase.dupla.trocarAtivo() // agora controla raposa
    avancar(fase, 0.6, VAZIO)
    expect(b0.segurando).toBe('portaoS5')
    expect(fase.mecanismos.portaoS5Aberto).toBeGreaterThan(0.8)

    // Chamar outro sem caminho (Sala 1 porta fechada) não manda atravessar parede
    const fase1 = new FaseAnimais({ armazenamento: criarStorage() })
    fase1.dupla.raposa.x = 11.0; fase1.dupla.raposa.z = 2.7
    fase1.dupla.ativo = 1
    expect(fase1.dupla.chamarOutro((o, d) => fase1.temCaminho(o, d))).toBe(false)
    expect(fase1.dupla.chamando).toBe(false)

    // Passar de 1P para 2P a meio funciona e cada entrada move seu próprio boneco
    fase1.dupla.definirJogadores(2)
    const x0Antes = fase1.dupla.menino.x
    const x1Antes = fase1.dupla.raposa.x
    avancar(fase1, 0.3, { ...VAZIO, x: 1 }, { ...VAZIO, x: 1 })
    expect(fase1.dupla.menino.x).toBeGreaterThan(x0Antes + 0.5)
    expect(fase1.dupla.raposa.x).toBeGreaterThan(x1Antes + 0.5)
  })

  test('queda no abismo devolve ao último seguro; recarregar preserva progresso; armazenamento bloqueado não trava', () => {
    const store = criarStorage()
    const fase = new FaseAnimais({ armazenamento: store })
    fase.dupla.menino.x = 51.5; fase.dupla.menino.y = 0; fase.dupla.menino.z = 0
    fase.dupla.menino.ultimoSeguro = { x: 51.5, y: 0, z: 0 }
    // Caminha para dentro do abismo da Sala 4 -> volta ao último lugar seguro
    const evs = avancar(fase, 2.0, { ...VAZIO, x: 1 })
    expect(evs.some(e => e.tipo === 'queda')).toBe(true)
    expect(fase.dupla.menino.x).toBeLessThan(53.0)
    expect(fase.dupla.menino.y).toBe(0)

    // Salva progresso da Sala 1 e 2 e recarrega em nova instância
    fase.mecanismos.portaS1 = true
    fase.mecanismos.pedraS2.travada = true
    fase.passo(1 / 60)
    const recarregada = new FaseAnimais({ armazenamento: store })
    expect(recarregada.salasFeitas.has(0)).toBe(true)
    expect(recarregada.salasFeitas.has(1)).toBe(true)
    expect(recarregada.mecanismos.portaS1).toBe(true)
    expect(recarregada.mecanismos.pedraS2.travada).toBe(true)

    // Armazenamento bloqueado continua jogável sem erro
    const bloqueado = {
      getItem() { throw new Error('SecurityError') },
      setItem() { throw new Error('SecurityError') },
      removeItem() { throw new Error('SecurityError') },
    }
    const faseBloq = new FaseAnimais({ armazenamento: bloqueado })
    expect(() => avancar(faseBloq, 0.5, { ...VAZIO, x: 1 })).not.toThrow()
    expect(faseBloq.salvar()).toBe(false)
  })

  test('paridade 30 fps vs 144 fps (passo fixo 1/120 s produz o mesmo resultado)', () => {
    const simular = fps => {
      const f = new FaseAnimais({ armazenamento: criarStorage() })
      const dt = 1 / fps
      const total = Math.round(2.0 * fps)
      for (let i = 0; i < total; i++) {
        f.passo(dt, {
          x: 1,
          z: 0.25,
          saltar: i === 0,
          segurarSalto: i < Math.round(0.4 * fps),
          trocar: false,
          poder: false,
        }, VAZIO)
      }
      return { x: f.dupla.menino.x, y: f.dupla.menino.y, z: f.dupla.menino.z }
    }

    const r30 = simular(30)
    const r144 = simular(144)
    expect(r30.x).toBeCloseTo(r144.x, 3)
    expect(r30.y).toBeCloseTo(r144.y, 3)
    expect(r30.z).toBeCloseTo(r144.z, 3)
  })
})

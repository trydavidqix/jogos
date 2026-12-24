import { readFileSync } from 'node:fs'
import { describe, test, expect } from 'vitest'
import {
  lendas,
  frasesIdade,
  falasRoupas,
  falaPescaPrecisao,
  falaKart,
  falaRecomeco,
  falaTerceiroGolpe,
  catalogoDesvios,
  reciboDeMira,
  temMelhoriaArma,
  MEIO_VAO_ENSEADA,
  observarGancho,
  observarKart,
  observarBarco,
  observarNave,
  observarNaufragio,
  Desvios,
} from '../src/mapa/desvios.js'
import { mira } from '../src/campanha/falas.js'
import { Fase } from '../src/campanha/fase.js'
import { InventarioArmas } from '../src/armas/inventario.js'
import { argolas, moinho, naufragio, recife, arcoBosque } from '../src/mapa/lugares.js'
import { desenhos } from '../src/mapa/desenhos.js'

const historiaTexto = () => readFileSync(new URL('../HISTORIA.md', import.meta.url), 'utf8')
const faseMemoria = () => new Fase({ getItem: () => null, setItem() {} })

describe('desvios.js • pureza, catálogo, sigilo pré-R8 e fidelidade ao HISTORIA.md', () => {
  test('sem DOM, sem Three.js e sem localStorage; reaproveita mira de falas.js', () => {
    const fonte = readFileSync(new URL('../src/mapa/desvios.js', import.meta.url), 'utf8')
    const codigo = fonte.replace(/\/\/.*$/gm, '')
    expect(codigo).not.toMatch(/from\s+['"]three/)
    expect(codigo).not.toMatch(/\b(document|window|localStorage)\b/)
    expect(codigo).toMatch(/from\s+['"]\.\.\/campanha\/falas\.js['"]/)
  })

  test('todas as falas de desvios, lendas, idades, roupas e recomeço batem com HISTORIA.md e <= 90 chars', () => {
    const historia = historiaTexto()
    expect(catalogoDesvios).toHaveLength(12)
    expect(lendas).toHaveLength(8)
    expect(Object.keys(frasesIdade)).toEqual(['1', '2', '3', '4'])
    expect(Object.keys(falasRoupas)).toEqual(['circo', 'explorador', 'treinador', 'palhaco', 'original'])

    const cartoes = [
      falaPescaPrecisao,
      falaKart,
      falaRecomeco,
      falaTerceiroGolpe,
      ...lendas.map(l => l.cartao),
      ...Object.values(frasesIdade),
      ...Object.values(falasRoupas),
    ]
    for (const c of cartoes) {
      expect(['papel', 'menino']).toContain(c.tipo)
      expect(c.texto.length).toBeLessThanOrEqual(90)
      expect(c.segundos).toBeGreaterThanOrEqual(3)
      expect(c.segundos).toBeLessThanOrEqual(6)
      expect(historia).toContain(c.texto)
      if (c.desenho) {
        expect(Object.prototype.hasOwnProperty.call(desenhos, c.desenho)).toBe(true)
      }
    }
    for (const l of lendas) {
      expect(l.frente.length).toBeLessThanOrEqual(90)
      expect(l.verso.length).toBeLessThanOrEqual(90)
      expect(historia).toContain(l.frente)
      expect(historia).toContain(l.verso)
    }
  })

  test('recibo de Mira nunca vaza posR8 antes de R8 vencida', () => {
    expect(reciboDeMira({ mercador: false, r8: true })).toBeNull()
    const antes = reciboDeMira({ mercador: true, vitorias: 7 })
    expect(antes.linhas).toBe(mira.recibo)
    expect(antes.posR8).toBeNull()

    const depois = reciboDeMira({ mercador: true, vitorias: 8 })
    expect(depois.linhas).toBe(mira.recibo)
    expect(depois.posR8).toBe(mira.posR8)
  })
})

describe('observadores puros da tabela 9.3', () => {
  test('S6 • observarGancho conta Gancho e Arpão e descarta cancelamentos e trocas de área', () => {
    const a0 = argolas[0]
    // Pouso válido com Gancho
    let r = observarGancho(null, { salto: { g: a0 }, armaTipo: 'gancho', pos: { x: 0, z: 0 }, noChao: false })
    expect(r.pouso).toBeNull()
    r = observarGancho(r.estado, { salto: null, pos: a0.destino, noChao: false })
    expect(r.pouso).toBeNull()
    r = observarGancho(r.estado, { salto: null, pos: a0.destino, noChao: true })
    expect(r.pouso).toBe(0)

    // Pouso válido com Arpão na argola 3 (Moinho)
    const a3 = argolas[3]
    r = observarGancho(null, { salto: { g: a3 }, armaTipo: 'arpao', pos: { x: 0, z: -30 }, noChao: false })
    r = observarGancho(r.estado, { salto: null, pos: a3.destino, noChao: true })
    expect(r.pouso).toBe(3)

    // Cancelado ao entrar na galeria/campanha ou cair longe do destino
    r = observarGancho(null, { salto: { g: argolas[1] }, armaTipo: 'gancho', pos: { x: -20, z: -9 } })
    r = observarGancho(r.estado, { salto: null, pos: argolas[1].destino, noChao: true, galeria: true })
    expect(r.pouso).toBeNull()
    expect(r.estado).toBeNull()

    r = observarGancho(null, { salto: { g: argolas[2] }, armaTipo: 'gancho', pos: { x: 20, z: -13 } })
    r = observarGancho(r.estado, { salto: null, pos: { x: 0, z: 0 }, noChao: true })
    expect(r.pouso).toBeNull()
  })

  test('S7 • observarKart exige 5 m no chão e saída válida; R, troca de veículo e trecho curto não contam', () => {
    // Trecho completo (6 m) + saída no chão
    let s = observarKart(null, { veiculoId: 'kart', pos: { x: 0, z: 0 }, noChao: true })
    s = observarKart(s.estado, { veiculoId: 'kart', pos: { x: 3, z: 0 }, noChao: true })
    s = observarKart(s.estado, { veiculoId: 'kart', pos: { x: 6, z: 0 }, noChao: true })
    s = observarKart(s.estado, { veiculoId: null, pos: { x: 6, z: 0 }, noChao: true })
    expect(s.concluiu).toBe(true)

    // Trecho curto (4 m) não conta
    s = observarKart(null, { veiculoId: 'kart', pos: { x: 0, z: 0 }, noChao: true })
    s = observarKart(s.estado, { veiculoId: 'kart', pos: { x: 4, z: 0 }, noChao: true })
    s = observarKart(s.estado, { veiculoId: null, pos: { x: 4, z: 0 }, noChao: true })
    expect(s.concluiu).toBe(false)

    // Usar R descarta a distância acumulada
    s = observarKart(null, { veiculoId: 'kart', pos: { x: 0, z: 0 }, noChao: true })
    s = observarKart(s.estado, { veiculoId: 'kart', pos: { x: 8, z: 0 }, noChao: true })
    s = observarKart(s.estado, { veiculoId: 'kart', pos: { x: -3, z: -5 }, noChao: true, reposicao: true })
    s = observarKart(s.estado, { veiculoId: null, pos: { x: -3, z: -5 }, noChao: true })
    expect(s.concluiu).toBe(false)

    // Trocar de veículo sem sair descarta
    s = observarKart(null, { veiculoId: 'kart', pos: { x: 0, z: 0 }, noChao: true })
    s = observarKart(s.estado, { veiculoId: 'kart', pos: { x: 8, z: 0 }, noChao: true })
    s = observarKart(s.estado, { veiculoId: 'barco', pos: { x: 8, z: 0 }, noChao: false })
    expect(s.concluiu).toBe(false)
    expect(s.estado).toBeNull()
  })

  test('S8 • observarBarco exige desembarque em terra a até 9 m do Recife; fora do raio ou R não conta', () => {
    let s = observarBarco(null, { veiculoId: 'barco', pos: { x: 1.5, z: 10.6 } })
    s = observarBarco(s.estado, { veiculoId: null, pos: { x: recife.x + 5, z: recife.z }, noChao: true, nadando: false })
    expect(s.concluiu).toBe(true)

    // Fora de 9 m do Recife (praia do Porto) não conta
    s = observarBarco(null, { veiculoId: 'barco', pos: { x: 1.5, z: 10.6 } })
    s = observarBarco(s.estado, { veiculoId: null, pos: { x: 0, z: 9 }, noChao: true, nadando: false })
    expect(s.concluiu).toBe(false)

    // Desembarque na água não conta
    s = observarBarco(null, { veiculoId: 'barco', pos: { x: 1.5, z: 10.6 } })
    s = observarBarco(s.estado, { veiculoId: null, pos: { x: recife.x, z: recife.z }, noChao: false, nadando: true })
    expect(s.concluiu).toBe(false)

    // Repor com R descarta
    s = observarBarco(null, { veiculoId: 'barco', pos: { x: recife.x, z: recife.z } })
    s = observarBarco(s.estado, { veiculoId: 'barco', pos: { x: 1.5, z: 10.6 }, reposicao: true })
    s = observarBarco(s.estado, { veiculoId: null, pos: { x: recife.x, z: recife.z }, noChao: true })
    expect(s.concluiu).toBe(false)
  })

  test('S9 • observarNave exige cruzar o meio do vão em voo e pousar ANTES de sair; sair baixo no ar não conta', () => {
    // Voo completo cruzando o vão, pousando e saindo (inclusive retornando ao Moinho)
    let s = observarNave(null, { veiculoId: 'nave', pos: { x: 0, z: -32.5 }, pousada: true })
    s = observarNave(s.estado, { veiculoId: 'nave', pos: { x: 0, z: -38 }, pousada: false })
    s = observarNave(s.estado, { veiculoId: 'nave', pos: { x: 0, z: MEIO_VAO_ENSEADA - 1 }, pousada: false })
    s = observarNave(s.estado, { veiculoId: 'nave', pos: { x: 0, z: -32.5 }, pousada: true })
    s = observarNave(s.estado, { veiculoId: null, pos: { x: 0, z: -32.5 }, noChao: true, nadando: false })
    expect(s.concluiu).toBe(true)

    // Saída baixa sem pousar antes (pousada era false antes de F) NÃO conta
    s = observarNave(null, { veiculoId: 'nave', pos: { x: 0, z: -32.5 }, pousada: true })
    s = observarNave(s.estado, { veiculoId: 'nave', pos: { x: 0, z: MEIO_VAO_ENSEADA - 2 }, pousada: false })
    s = observarNave(s.estado, { veiculoId: null, pos: { x: 0, z: -54 }, noChao: true, nadando: false })
    expect(s.concluiu).toBe(false)

    // Sem cruzar o meio do vão NÃO conta
    s = observarNave(null, { veiculoId: 'nave', pos: { x: 0, z: -32.5 }, pousada: true })
    s = observarNave(s.estado, { veiculoId: 'nave', pos: { x: 0, z: -36 }, pousada: false })
    s = observarNave(s.estado, { veiculoId: 'nave', pos: { x: 0, z: -32.5 }, pousada: true })
    s = observarNave(s.estado, { veiculoId: null, pos: { x: 0, z: -32.5 }, noChao: true, nadando: false })
    expect(s.concluiu).toBe(false)

    // R no meio do voo descarta
    s = observarNave(null, { veiculoId: 'nave', pos: { x: 0, z: MEIO_VAO_ENSEADA - 1 }, pousada: false })
    s = observarNave(s.estado, { veiculoId: 'nave', pos: { x: 0, z: -32.5 }, pousada: true, reposicao: true })
    s = observarNave(s.estado, { veiculoId: null, pos: { x: 0, z: -32.5 }, noChao: true })
    expect(s.concluiu).toBe(false)
  })

  test('S10 • observarNaufragio exige <= 6 m horizontais e submerso >= 4 m', () => {
    expect(observarNaufragio({ pos: { x: naufragio.x + 5, y: -5, z: naufragio.z }, submerso: true, imersao: 5 })).toBe(true)
    expect(observarNaufragio({ pos: { x: naufragio.x, y: -2, z: naufragio.z }, submerso: true, imersao: 2 })).toBe(false)
    expect(observarNaufragio({ pos: { x: naufragio.x, y: -5, z: naufragio.z }, submerso: false, imersao: 5 })).toBe(false)
    expect(observarNaufragio({ pos: { x: naufragio.x + 7, y: -5, z: naufragio.z }, submerso: true, imersao: 5 })).toBe(false)
    expect(observarNaufragio({ pos: { x: naufragio.x, y: -5, z: naufragio.z }, submerso: true, imersao: 5, campanha: true })).toBe(false)
  })
})

describe('Desvios • S1–S12, oito lendas, idades, roupas, recomeço e pausas', () => {
  test('S1–S5 vindos de Fase.feitos contam uma só vez e progresso prévio não repete fala', () => {
    const fase = faseMemoria()
    fase.marcar('prova1') // já estava feita ao abrir
    const d = new Desvios()
    expect(d.passo(0.5, { fase })).toBeNull()
    expect(d.tem('s2')).toBe(true)

    fase.marcar('prova0')
    expect(d.passo(0.5, { fase })).toBe(falaPescaPrecisao)
    expect(d.passo(4, { fase })).toBeNull()
    // Repetir não dispara de novo
    expect(d.passo(0.5, { fase })).toBeNull()

    fase.marcar('prova2')
    fase.marcar('prova3')
    fase.marcar('prova4')
    d.passo(0.5, { fase })
    expect(['s1', 's2', 's3', 's4', 's5'].every(id => d.tem(id))).toBe(true)
  })

  test('S6 • primeiro pouso abre Garrafa das meias; seis argolas distintas concluem S6 (repetida não soma)', () => {
    const d = new Desvios()
    for (const idx of [0, 0, 1, 2, 3, 4, 5]) {
      const a = argolas[idx]
      d.passo(0.2, { salto: { g: a }, armaTipo: idx % 2 ? 'arpao' : 'gancho', pos: { x: a.x, z: a.z } })
      const c = d.passo(0.2, { salto: null, pos: a.destino, noChao: true })
      if (idx === 0 && d.pousos.size === 1 && c) {
        expect(c.titulo).toBe('Garrafa das meias')
      }
      if (idx < 5) expect(d.tem('s6')).toBe(false)
    }
    expect(d.pousos.size).toBe(6)
    expect(d.temLenda('meias')).toBe(true)
    expect(d.tem('s6')).toBe(true)
  })

  test('S7, S8, S9, S10, S11 e S12 com regras reais (sem pedir novo gasto em S12)', () => {
    const fase = faseMemoria()
    const inv = new InventarioArmas({ storage: null })
    expect(temMelhoriaArma(inv)).toBe(false)

    // Melhoria anterior (antes mesmo de abrir Desvios) já reconhece S12 sem exigir novo gasto
    inv.definirNivel('cana', 2)
    expect(temMelhoriaArma(inv)).toBe(true)

    const d = new Desvios()
    d.passo(0.2, { fase, inventario: inv, mercador: true })
    expect(d.tem('s12')).toBe(true)
    expect(d.tem('s11')).toBe(true)

    // S7 Kart -> fala só ao sair após >= 5 m
    d.passo(0.2, { fase, veiculoId: 'kart', pos: { x: 0, z: 0 }, noChao: true })
    d.passo(0.2, { fase, veiculoId: 'kart', pos: { x: 6, z: 0 }, noChao: true })
    expect(d.passo(0.2, { fase, veiculoId: null, pos: { x: 6, z: 0 }, noChao: true })).toBe(falaKart)
    expect(d.tem('s7')).toBe(true)
    expect(d.passo(6, { fase })).toBeNull()

    // S8 Barco -> abre Garrafa do Recife
    d.passo(0.2, { fase, veiculoId: 'barco', pos: { x: 1.5, z: 10.6 } })
    const garrafa = d.passo(0.2, { fase, veiculoId: null, pos: { x: recife.x, z: recife.z }, noChao: true })
    expect(garrafa.titulo).toBe('Garrafa do Recife')
    expect(d.tem('s8')).toBe(true)
    expect(d.temLenda('recife')).toBe(true)
    expect(d.passo(6, { fase })).toBeNull()

    // S9 Nave
    d.passo(0.2, { fase, veiculoId: 'nave', pos: { x: 0, z: -32.5 }, navePousada: true })
    d.passo(0.2, { fase, veiculoId: 'nave', pos: { x: 0, z: MEIO_VAO_ENSEADA - 2 }, navePousada: false })
    d.passo(0.2, { fase, veiculoId: 'nave', pos: { x: 0, z: -55 }, navePousada: true })
    d.passo(0.2, { fase, veiculoId: null, pos: { x: 0, z: -55 }, noChao: true })
    expect(d.tem('s9')).toBe(true)

    // S10 Escuna + perola2 (em ordem inversa: primeiro perola2, depois casco)
    fase.marcar('perola2')
    const lendaCripta = d.passo(0.2, { fase })
    expect(lendaCripta.titulo).toBe('Pérola da Cripta das Estrelas')
    expect(d.tem('s10')).toBe(false)

    const aindaLendo = d.passo(0.2, { fase, pos: { x: naufragio.x, y: -6, z: naufragio.z }, submerso: true, imersao: 6 })
    expect(aindaLendo).toBe(lendaCripta)
    expect(d.passo(10, { fase, perigo: true })).toBeNull()
    const lendaEscuna = d.passo(6, { fase })
    expect(lendaEscuna.titulo).toBe('Risco na escuna')
    expect(d.tem('s10')).toBe(true)
  })

  test('lendas Moinho, Cachoeira, Ronda noturna (sem ataque) e Torre (P8), cada uma só uma vez', () => {
    const fase = faseMemoria()
    const d = new Desvios()

    expect(d.passo(0.2, { fase, pos: { x: moinho.x, z: moinho.z }, noChao: true }).titulo).toBe('Inscrição do Moinho')
    expect(d.passo(5, { fase, pos: { x: moinho.x, z: moinho.z }, noChao: true })).toBeNull()

    expect(d.passo(0.2, { fase, pos: arcoBosque, noChao: true }).titulo).toBe('Tábua atrás da cachoeira')
    expect(d.passo(6, { fase, pos: arcoBosque, noChao: true })).toBeNull()

    // Ronda noturna: sob ataque NÃO grava nem mostra
    const loboAtaque = [{ base: { x: 19, z: -14.5 }, vida: 3, fase: 'ataque' }]
    expect(d.passo(0.2, { fase, noite: true, pos: { x: 19, z: -14.5 }, noturnos: loboAtaque })).toBeNull()
    expect(d.temLenda('ronda')).toBe(false)

    // Sem ataque, grava e mostra a frente
    const loboRonda = [{ base: { x: 19, z: -14.5 }, vida: 3, fase: 'ronda' }]
    expect(d.passo(0.2, { fase, noite: true, pos: { x: 19, z: -14.5 }, noturnos: loboRonda }).titulo).toBe('Marca de ronda')
    expect(d.temLenda('ronda')).toBe(true)

    // Torre (P8)
    fase.marcar('farol')
    expect(d.passo(0.2, { fase }).titulo).toBe('Marca de ronda')
    expect(d.passo(6, { fase }).titulo).toBe('Amassado na torre')
    expect(d.lendasDescobertas().map(l => l.id)).toEqual(['moinho', 'cachoeira', 'ronda', 'torre'])
  })

  test('frases de idade (1–4), falas das roupas (só aos 7 na 1ª parada no Porto) e fala de recomeço única', () => {
    const d = new Desvios()
    // Idade 1
    expect(d.passo(0.2, { idade: 1 })).toBe(frasesIdade[1])
    expect(d.passo(6, { idade: 1 })).toBeNull()
    // Aos 3 anos, parar no Porto não dispara fala de roupa
    expect(d.passo(0.2, { idade: 1, roupa: 'circo', pos: { x: 0, z: 0 }, noChao: true, andando: false })).toBeNull()

    // Idade 2 (7 anos) + primeira parada no Porto com roupa 'original' (Blusa azul)
    expect(d.passo(0.2, { idade: 2, roupa: 'original', pos: { x: 0, z: 0 }, noChao: true, andando: true })).toBe(frasesIdade[2])
    expect(d.passo(6, { idade: 2, roupa: 'original', pos: { x: 0, z: 0 }, noChao: true, andando: true })).toBeNull()
    expect(d.passo(0.2, { idade: 2, roupa: 'original', pos: { x: 0, z: 0 }, noChao: true, andando: false })).toBe(falasRoupas.original)
    expect(d.passo(4, { idade: 2, roupa: 'original', pos: { x: 0, z: 0 }, noChao: true, andando: false })).toBeNull()
    // Não repete brincadeira da roupa mesmo trocando de roupa depois
    expect(d.passo(0.2, { idade: 2, roupa: 'palhaco', pos: { x: 0, z: 0 }, noChao: true, andando: false })).toBeNull()

    // Fala de recomeço da seção 8 (uma única vez, pausada durante perigo e retomada depois)
    expect(d.passo(5, { idade: 2, falhou: true, perigo: true })).toBeNull()
    expect(d.passo(0.2, { idade: 2, falhou: false, perigo: false })).toBe(falaRecomeco)
    expect(d.passo(4, { idade: 2 })).toBeNull()
    expect(d.passo(0.2, { idade: 2, falhou: true })).toBeNull()

    // Terceiro golpe na clareira (uma única vez)
    expect(d.passo(0.2, { idade: 2, terceiroGolpeNoite: true })).toBe(falaTerceiroGolpe)
    expect(d.passo(4, { idade: 2 })).toBeNull()
    expect(d.passo(0.2, { idade: 2, terceiroGolpeNoite: true })).toBeNull()

    // Persistência: restaurar o estado não repete nada
    const d2 = new Desvios(d.estado())
    expect(d2.passo(0.2, { idade: 1, falhou: true, terceiroGolpeNoite: true })).toBeNull()
    expect(d2.passo(0.2, { idade: 2, roupa: 'circo', pos: { x: 0, z: 0 }, noChao: true, andando: false })).toBeNull()
    expect(d2.passo(0.2, { idade: 3 })).toBe(frasesIdade[3])
    expect(d2.passo(0.2, { idade: 4 })).toBe(frasesIdade[3])
    expect(d2.passo(6, { idade: 4 })).toBe(frasesIdade[4])
  })

  test('cartão fica escondido durante pesca, menus e avisos/ataques sem perder texto', () => {
    const d = new Desvios()
    expect(d.passo(1, { idade: 4 })).toBe(frasesIdade[4]) // 3 s
    expect(d.passo(10, { idade: 4, pescando: true })).toBeNull()
    expect(d.passo(10, { idade: 4, menu: true })).toBeNull()
    expect(d.passo(10, { idade: 4, oculto: true })).toBeNull()
    expect(d.passo(10, { idade: 4, inimigos: [{ vida: 2, fase: 'aviso' }] })).toBeNull()
    // Continua pelos 2 s restantes
    expect(d.passo(1.5, { idade: 4 })).toBe(frasesIdade[4])
    expect(d.passo(0.6, { idade: 4 })).toBeNull()
  })
})

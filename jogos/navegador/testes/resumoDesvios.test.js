import { readFileSync } from 'node:fs'
import { describe, test, expect } from 'vitest'
import { ResumoDesvios } from '../src/mapa/resumoDesvios.js'
import {
  Desvios,
  falaKart,
  falaRecomeco,
  falaTerceiroGolpe,
  MEIO_VAO_ENSEADA,
} from '../src/mapa/desvios.js'
import { Fase } from '../src/campanha/fase.js'
import { Confronto, Jornada } from '../src/campanha/confronto.js'
import { Travessia } from '../src/sistemas/travessia.js'
import { Frota, ORIGENS } from '../src/veiculos/frota.js'
import { Conducao } from '../src/sistemas/conduzir.js'
import { InventarioArmas } from '../src/armas/inventario.js'
import { Evolucao } from '../src/heroi/evolucao.js'
import { Pesca } from '../src/sistemas/pesca.js'
import { recife, lanternas } from '../src/mapa/lugares.js'

const memoria = (inicial = null) => {
  let salvo = inicial ? JSON.stringify(inicial) : null
  return {
    getItem: () => salvo,
    setItem: (_, v) => { salvo = v },
  }
}

const canaFalsa = () => ({ fase: 'recolhida', soltar() { this.fase = 'solta' }, largar() { this.fase = 'pousada' }, recolher() { this.fase = 'recolhida' } })

describe('ResumoDesvios • pureza e integração com as classes reais do jogo', () => {
  test('sem DOM, sem Three.js e sem localStorage', () => {
    const fonte = readFileSync(new URL('../src/mapa/resumoDesvios.js', import.meta.url), 'utf8')
    const codigo = fonte.replace(/\/\/.*$/gm, '')
    expect(codigo).not.toMatch(/from\s+['"]three/)
    expect(codigo).not.toMatch(/\b(document|window|localStorage)\b/)
  })

  test('S7 Kart real (Frota + Conducao + Travessia): 5 m + saída conclui; R com repor descarta', () => {
    const plano = () => 1
    const frota = new Frota({ piso: plano })
    const conduz = new Conducao(frota)
    const mov = new Travessia(() => false, plano)
    const resumo = new ResumoDesvios()
    const desvios = new Desvios()

    // Coloca herói junto ao Kart e entra
    mov.seguro = { x: ORIGENS.kart.x, z: ORIGENS.kart.z }
    mov.voltar()
    expect(conduz.entrar(mov)).toBe(true)
    expect(conduz.id).toBe('kart')

    // Conduz por ~2 s (> 5 m) e para para sair
    for (let i = 0; i < 120; i++) {
      conduz.passo(1 / 60, mov, { x: 0, z: 1 })
      desvios.passo(1 / 60, resumo.ler({ mov, conduz }))
    }
    for (let i = 0; i < 90 && Math.abs(frota.ativo.velocidade) > 3; i++) {
      conduz.passo(1 / 60, mov, { x: 0, z: 0, saltar: true })
      desvios.passo(1 / 60, resumo.ler({ mov, conduz }))
    }
    expect(conduz.sair(mov)).toBe(true)
    const cartao = desvios.passo(1 / 60, resumo.ler({ mov, conduz }))
    expect(desvios.tem('s7')).toBe(true)
    expect(cartao).toBe(falaKart)

    // Segundo teste: R (frota.repor) sem marcarReposicao() detecta o salto à origem e descarta
    const desviosR = new Desvios()
    const resumoR = new ResumoDesvios()
    frota.repor('kart')
    mov.seguro = { x: ORIGENS.kart.x, z: ORIGENS.kart.z }
    mov.voltar()
    expect(conduz.entrar(mov)).toBe(true)
    for (let i = 0; i < 100; i++) {
      conduz.passo(1 / 60, mov, { x: 0, z: 1 })
      desviosR.passo(1 / 60, resumoR.ler({ mov, conduz }))
    }
    frota.repor('kart')
    conduz.levar(mov)
    const rPos = resumoR.ler({ mov, conduz })
    expect(rPos.reposicao).toBe(true)
    desviosR.passo(1 / 60, rPos)
    expect(conduz.sair(mov)).toBe(true)
    desviosR.passo(1 / 60, resumoR.ler({ mov, conduz }))
    expect(desviosR.tem('s7')).toBe(false)

    // E marcarReposicao() garante o sinal mesmo junto à origem
    resumoR.marcarReposicao()
    expect(resumoR.ler({ mov, conduz }).reposicao).toBe(true)
  })

  test('S9 Nave real (Frota + Conducao + Travessia): sair baixo sem pousar falha; pousar antes de F conclui', () => {
    const plano = () => 1

    // Caso 1: saída baixa ainda no ar (pousada === false antes de F) NÃO conta
    {
      const frota = new Frota({ piso: plano })
      const conduz = new Conducao(frota)
      const mov = new Travessia(() => false, plano)
      const resumo = new ResumoDesvios()
      const desvios = new Desvios()

      mov.seguro = { x: ORIGENS.nave.x, z: ORIGENS.nave.z }
      mov.voltar()
      expect(conduz.entrar(mov)).toBe(true)

      // Decola e cruza o meio do vão (-44.5) sem pousar
      for (let i = 0; i < 150; i++) {
        conduz.passo(1 / 60, mov, { x: 0, z: 1, correr: true })
        desvios.passo(1 / 60, resumo.ler({ mov, conduz }))
      }
      expect(frota.ativo.z).toBeLessThan(MEIO_VAO_ENSEADA)
      // Desce até pairar baixo (<= 1.4 m do chão) SEM concluir o pouso (pousada ainda false)
      for (let i = 0; i < 180; i++) {
        conduz.passo(1 / 60, mov, { x: 0, z: 0, correr: true })
        desvios.passo(1 / 60, resumo.ler({ mov, conduz }))
        if (frota.ativo.y - 1 <= 1.4 && Math.abs(frota.ativo.velocidade) < 3) break
      }
      expect(frota.ativo.pousada).toBe(false)
      expect(conduz.sair(mov)).toBe(true)
      desvios.passo(1 / 60, resumo.ler({ mov, conduz }))
      expect(desvios.tem('s9')).toBe(false)
    }

    // Caso 2: cruza o meio do vão, pousa de verdade (pousada === true) e só então sai com F
    {
      const frota = new Frota({ piso: plano })
      const conduz = new Conducao(frota)
      const mov = new Travessia(() => false, plano)
      const resumo = new ResumoDesvios()
      const desvios = new Desvios()

      mov.seguro = { x: ORIGENS.nave.x, z: ORIGENS.nave.z }
      mov.voltar()
      expect(conduz.entrar(mov)).toBe(true)

      for (let i = 0; i < 150; i++) {
        conduz.passo(1 / 60, mov, { x: 0, z: 1, correr: true })
        desvios.passo(1 / 60, resumo.ler({ mov, conduz }))
      }
      expect(frota.ativo.z).toBeLessThan(MEIO_VAO_ENSEADA)

      // Pousa com Shift parado (correr: true, z: 0)
      for (let i = 0; i < 240 && !frota.ativo.pousada; i++) {
        conduz.passo(1 / 60, mov, { x: 0, z: 0, correr: true })
        desvios.passo(1 / 60, resumo.ler({ mov, conduz }))
      }
      expect(frota.ativo.pousada).toBe(true)
      // Lê o quadro pousado antes de F (como acontece no jogo real)
      desvios.passo(1 / 60, resumo.ler({ mov, conduz }))
      expect(conduz.sair(mov)).toBe(true)
      desvios.passo(1 / 60, resumo.ler({ mov, conduz }))
      expect(desvios.tem('s9')).toBe(true)
    }
  })

  test('S8 Barco real (Frota + Conducao + Travessia): navegar até o Recife e desembarcar em terra', () => {
    const pisoRecife = (x, z) => (Math.hypot(x - recife.x, z - recife.z) < 6 ? 0.5 : null)
    const frota = new Frota({ piso: pisoRecife })
    const conduz = new Conducao(frota)
    const mov = new Travessia(() => false, pisoRecife)
    const resumo = new ResumoDesvios()
    const desvios = new Desvios()

    // Entra no Barco na origem
    mov.pos.x = ORIGENS.barco.x
    mov.pos.z = ORIGENS.barco.z
    mov.pos.y = 0
    expect(conduz.entrar(mov)).toBe(true)

    // Navega rumo ao Recife (22, 20) até encostar na praia
    for (let i = 0; i < 420; i++) {
      const v = frota.ativo
      const d = Math.hypot(recife.x - v.x, recife.z - v.z)
      if (d < 7.6) break
      const alvo = Math.atan2(recife.x - v.x, recife.z - v.z)
      const erro = Math.atan2(Math.sin(alvo - v.angulo), Math.cos(alvo - v.angulo))
      const x = erro > 0.06 ? -1 : erro < -0.06 ? 1 : 0
      conduz.passo(1 / 60, mov, { x, z: 1, correr: true })
      desvios.passo(1 / 60, resumo.ler({ mov, conduz }))
    }
    // Desacelera até parar de lado e desembarca em terra
    let saiu = false
    for (let i = 0; i < 240; i++) {
      conduz.passo(1 / 60, mov, { x: 0, z: 0, saltar: true })
      desvios.passo(1 / 60, resumo.ler({ mov, conduz }))
      if (Math.abs(frota.ativo.velocidade) < 2 && conduz.sair(mov)) {
        saiu = true
        break
      }
    }
    expect(saiu).toBe(true)
    const garrafa = desvios.passo(1 / 60, resumo.ler({ mov, conduz }))
    expect(desvios.tem('s8')).toBe(true)
    expect(desvios.temLenda('recife')).toBe(true)
    expect(garrafa.titulo).toBe('Garrafa do Recife')
  })

  test('terceiroGolpeNoite e falhou vindos das classes reais (Confronto, Travessia, Fase, Pesca)', () => {
    // 1. Terceiro golpe noturno (imunidade 1.5 em 1º/2º golpes; 3 só no 3º)
    {
      const resumo = new ResumoDesvios()
      const desvios = new Desvios()
      const noturnos = { todos: [], imunidade: 0 }
      desvios.passo(0.1, resumo.ler({ noturnos, noite: true }))
      noturnos.imunidade = 1.5 // 1º golpe
      expect(resumo.ler({ noturnos, noite: true }).terceiroGolpeNoite).toBe(false)
      noturnos.imunidade = 0
      resumo.ler({ noturnos, noite: true })
      noturnos.imunidade = 3 // 3º golpe seguido (Noturnos.impacto)
      const r3 = resumo.ler({ noturnos, noite: true })
      expect(r3.terceiroGolpeNoite).toBe(true)
      expect(desvios.passo(0.1, r3)).toBe(falaTerceiroGolpe)
    }

    // 2. Derrota em rota real (Confronto.dano -> 6 golpes -> vida volta a 6 e imunidade = 2)
    {
      const jornada = new Jornada(memoria({ vitorias: 1, tesouros: 0, check: 0 }))
      const jogo = new Confronto(jornada, 1)
      const mov = new Travessia()
      const resumo = new ResumoDesvios()
      const desvios = new Desvios()

      resumo.ler({ mov, jogo })
      for (let k = 0; k < 5; k++) {
        jogo.imunidade = 0
        jogo.dano(mov)
        expect(resumo.ler({ mov, jogo }).falhou).toBe(false)
      }
      jogo.imunidade = 0
      jogo.dano(mov) // 6º golpe: derrota e volta
      const rDerrota = resumo.ler({ mov, jogo })
      expect(rDerrota.falhou).toBe(true)
      expect(desvios.passo(0.1, rDerrota)).toBe(falaRecomeco)
    }

    // 3. Prova fora do tempo em Fase real (lanterna expira após 18 s sem prova1)
    {
      const fase = new Fase(memoria())
      const mov = new Travessia()
      const resumo = new ResumoDesvios()

      mov.pos.x = lanternas[0][0]
      mov.pos.z = lanternas[0][1]
      mov.noChao = true
      mov.tempo = 10
      fase.passo(mov, false)
      expect(fase.lanterna).toBe(1)
      expect(resumo.ler({ mov, fase }).falhou).toBe(false)

      mov.tempo = 30 // passou dos 18 s, já longe da primeira lanterna
      mov.pos.x += 60
      fase.passo(mov, false)
      expect(fase.lanterna).toBe(0)
      expect(resumo.ler({ mov, fase }).falhou).toBe(true)
    }

    // 4. Fisgada perdida em Pesca real (puxar na espera devolve 'fuga')
    {
      const pesca = new Pesca()
      const cana = canaFalsa()
      const resumo = new ResumoDesvios()

      pesca.lancar(cana)
      pesca.passo(1.5, cana, 0, 2) // entra em 'esperar'
      expect(pesca.fase).toBe('esperar')
      const ev = pesca.puxar(cana)
      expect(ev).toBe('fuga')
      if (ev === 'fuga') resumo.marcarFalha()
      expect(resumo.ler({ pesca }).falhou).toBe(true)
      // Quadro seguinte já consumiu o sinal
      expect(resumo.ler({ pesca }).falhou).toBe(false)
    }
  })

  test('S11 (Mira em Confronto real), S12 (InventarioArmas real) e Evolucao real', () => {
    const jornada = new Jornada(memoria({ vitorias: 1, tesouros: 0, check: 0 }))
    const jogo = new Confronto(jornada, 1)
    const inv = new InventarioArmas({ storage: null })
    const evo = new Evolucao({ guardar: null })
    const mov = new Travessia()
    const resumo = new ResumoDesvios()
    const desvios = new Desvios()

    // Falar com Mira em R2 real
    mov.pos.x = jogo.r.vendedor.x
    mov.pos.z = jogo.r.vendedor.z
    mov.noChao = true
    jogo.passo(mov, 0.016, { pescar: true })
    expect(jogo.mercador).toBe(true)

    // Melhoria real da cana no InventarioArmas
    inv.definirNivel('cana', 2)

    const r = resumo.ler({ mov, jogo, inventario: inv, evo })
    expect(r.mercador).toBe(true)
    expect(r.idade).toBe(2) // Menino, 7 anos
    desvios.passo(0.2, r)
    expect(desvios.tem('s11')).toBe(true)
    expect(desvios.tem('s12')).toBe(true)
    expect(desvios.estado().idades).toContain(2)
  })
})

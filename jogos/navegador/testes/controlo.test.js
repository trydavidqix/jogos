import { beforeEach, describe, expect, it } from 'vitest'
import { A_PE, ligarEntradas, Movimento } from '../src/heroi/controlo.js'

const neutra = { x: 0, z: 0, correr: false, deslizar: false, saltar: false, segurarSalto: false, acenar: false, pescar: false }

describe('ligarEntradas', () => {
  let alvo, entradas, controle

  beforeEach(() => {
    controle = { axes: [0, 0], buttons: [] }
    alvo = new EventTarget()
    alvo.document = new EventTarget()
    alvo.navigator = { getGamepads: () => [null, controle] }
    entradas = ligarEntradas(alvo)
  })

  function tecla(code, tipo = 'keydown', repeat = false) {
    const evento = new Event(tipo, { cancelable: true })
    Object.assign(evento, { code, repeat })
    alvo.dispatchEvent(evento)
    return evento
  }

  it('combina setas, WASD e Shift sem acelerar na diagonal', () => {
    tecla('KeyW')
    tecla('ArrowUp')
    tecla('ArrowRight')
    tecla('ShiftRight')
    const { x, z, correr } = entradas.ler()
    expect(x).toBeCloseTo(Math.SQRT1_2)
    expect(z).toBeCloseTo(Math.SQRT1_2)
    expect(correr).toBe(true)
    tecla('KeyA')
    tecla('ArrowDown')
    tecla('ShiftRight', 'keyup')
    expect(entradas.ler()).toEqual(neutra)
    tecla('ArrowDown', 'keyup')
    tecla('KeyW', 'keyup')
    expect(entradas.ler().z).toBe(1)
  })

  it('preserva toques rápidos e não repete o impulso enquanto a tecla está pressionada', () => {
    tecla('Space')
    tecla('Space', 'keyup')
    tecla('KeyE')
    expect(entradas.ler()).toEqual({ ...neutra, saltar: true, acenar: true })
    tecla('KeyE', 'keydown', true)
    tecla('KeyE')
    expect(entradas.ler()).toEqual(neutra)
    tecla('KeyE', 'keyup')
    tecla('KeyE')
    expect(entradas.ler().acenar).toBe(true)
  })

  it('pesca uma vez por toque em F ou Y, mesmo com as duas entradas simultâneas', () => {
    tecla('KeyF')
    tecla('KeyF', 'keyup')
    expect(entradas.ler()).toEqual({ ...neutra, pescar: true })
    expect(entradas.ler()).toEqual(neutra)
    tecla('KeyF')
    controle.buttons[3] = { pressed: true }
    expect(entradas.ler()).toEqual({ ...neutra, pescar: true })
    tecla('KeyF', 'keydown', true)
    tecla('KeyF')
    expect(entradas.ler()).toEqual(neutra)
    controle.buttons[3] = { pressed: false }
    expect(entradas.ler()).toEqual(neutra)
    controle.buttons[3] = { value: 1 }
    expect(entradas.ler()).toEqual({ ...neutra, pescar: true })
    expect(entradas.ler()).toEqual(neutra)
  })

  it.each(['input', 'select', 'button'])('reserva letras e espaço para %s em foco', tag => {
    alvo.document.activeElement = { matches: seletor => seletor.split(', ').includes(tag) }
    tecla('KeyD')
    tecla('KeyE')
    tecla('KeyF')
    expect(tecla('Space').defaultPrevented).toBe(false)
    tecla('ArrowLeft')
    tecla('ShiftLeft')
    expect(entradas.ler()).toEqual({ ...neutra, x: -1, correr: true })
  })

  it('limpa teclas e impulsos ao perder foco, trocar de aba ou desligar', () => {
    tecla('KeyS')
    tecla('Space')
    tecla('KeyF')
    alvo.dispatchEvent(new Event('blur'))
    expect(entradas.ler()).toEqual(neutra)
    alvo.dispatchEvent(new Event('focus'))
    tecla('ShiftLeft')
    tecla('KeyE')
    tecla('KeyF')
    alvo.document.dispatchEvent(new Event('visibilitychange'))
    expect(entradas.ler()).toEqual(neutra)
    tecla('ArrowRight')
    tecla('KeyF')
    entradas.desligar()
    tecla('KeyA')
    controle.buttons[0] = { pressed: true }
    expect(entradas.ler()).toEqual(neutra)
  })

  it('aplica zona morta radial de 0,18 e limita a soma com o teclado', () => {
    controle.axes = [0.18, 0]
    expect(entradas.ler()).toEqual(neutra)
    controle.axes = [0.14, -0.14]
    const diagonal = entradas.ler()
    expect(diagonal.x).toBeGreaterThan(0)
    expect(diagonal.z).toBe(diagonal.x)
    controle.axes = [0, -0.59]
    expect(entradas.ler().z).toBeCloseTo(0.5)
    controle.axes = [1, 1]
    tecla('KeyD')
    const { x, z } = entradas.ler()
    expect(z).toBeLessThan(0)
    expect(Math.hypot(x, z)).toBeCloseTo(1)
  })

  it('mantém o salto com Espaço ou A e separa o toque do botão mantido', () => {
    tecla('Space')
    expect(entradas.ler()).toEqual({ ...neutra, saltar: true, segurarSalto: true })
    expect(entradas.ler()).toEqual({ ...neutra, segurarSalto: true })
    controle.buttons[0] = { value: 1 }
    entradas.ler()
    tecla('Space', 'keyup')
    expect(entradas.ler()).toEqual({ ...neutra, segurarSalto: true })
    controle.buttons = []
    expect(entradas.ler()).toEqual(neutra)
  })

  it('A e X geram impulsos e RT mantém a corrida e B desliza', () => {
    controle.buttons = [{ pressed: true }, { pressed: true }, { pressed: true }]
    expect(entradas.ler()).toEqual({ ...neutra, saltar: true, segurarSalto: true, acenar: true, deslizar: true })
    expect(entradas.ler()).toEqual({ ...neutra, segurarSalto: true, deslizar: true })
    controle.buttons = []
    expect(entradas.ler()).toEqual(neutra)
    controle.buttons[7] = { value: 0.9 }
    controle.buttons[0] = { pressed: true }
    expect(entradas.ler()).toEqual({ ...neutra, correr: true, saltar: true, segurarSalto: true })
  })

  it('não repete o impulso de um botão que já vinha premido ao recuperar o foco', () => {
    controle.buttons = [{ pressed: true }]
    expect(entradas.ler().saltar).toBe(true)
    alvo.dispatchEvent(new Event('blur'))
    alvo.dispatchEvent(new Event('focus'))
    expect(entradas.ler()).toEqual({ ...neutra, segurarSalto: true })
    controle.buttons = []
    entradas.ler()
    controle.buttons = [{ pressed: true }]
    expect(entradas.ler().saltar).toBe(true)
  })

  it('mantém o teclado funcional quando o navegador bloqueia controles', () => {
    alvo.navigator.getGamepads = () => { throw new Error('Bloqueado') }
    tecla('KeyS')
    expect(entradas.ler().z).toBe(-1)
  })
})

describe('Movimento', () => {
  let mov

  beforeEach(() => {
    mov = new Movimento()
  })

  function avancar(passos, entrada = {}, camera = 0) {
    for (let i = 0; i < passos; i++) mov.passo(0.01, entrada, camera)
  }

  it('acelera, atinge as velocidades a pé e desacelera até parar', () => {
    expect(mov.estado).toBe('parado')
    avancar(1, { z: 1 })
    expect(mov.velocidade).toBeGreaterThan(0)
    expect(mov.velocidade).toBeLessThan(A_PE.andar)
    avancar(30, { z: 1 })
    expect(mov.velocidade).toBeCloseTo(A_PE.andar)
    expect(mov.estado).toBe('andar')
    expect(mov.pos.z).toBeLessThan(0)
    expect(Math.abs(mov.angulo)).toBeCloseTo(Math.PI)
    avancar(30, { x: 1, z: 1, correr: true })
    expect(mov.velocidade).toBeCloseTo(A_PE.correr)
    expect(mov.estado).toBe('correr')
    avancar(1)
    expect(mov.velocidade).toBeGreaterThan(0)
    avancar(30)
    expect(mov.velocidade).toBe(0)
    expect(mov.estado).toBe('parado')
  })

  it('gira o avanço e a direita com a câmera, preservando a intensidade analógica', () => {
    avancar(30, { z: 0.5 }, Math.PI / 2)
    expect(mov.pos.x).toBeLessThan(0)
    expect(mov.pos.z).toBeCloseTo(0)
    expect(mov.velocidade).toBeCloseTo(mov.andar / 2)
    avancar(30, { x: 1 }, Math.PI / 2)
    expect(mov.pos.z).toBeLessThan(0)
  })

  it('cruza o limite entre π e −π pelo caminho curto', () => {
    mov.angulo = Math.PI - 0.1
    avancar(1, { x: -0.1, z: 1 })
    expect(mov.angulo).toBeGreaterThan(Math.PI - 0.1)
    expect(mov.angulo).toBeLessThan(Math.PI + 0.11)
  })

  it('limita o passo a 50 ms e a posição ao círculo configurado', () => {
    mov = new Movimento({ raio: 0.8 })
    const entrada = { x: -1, z: -1, correr: true }
    mov.passo(1, entrada)
    const referencia = new Movimento()
    referencia.passo(0.05, entrada)
    expect(mov.pos).toEqual(referencia.pos)
    avancar(300, entrada)
    expect(Math.hypot(mov.pos.x, mov.pos.z)).toBeCloseTo(0.8)
  })

  const corrida = { x: 1, correr: true }
  const dt = 1 / 240

  it('repete a trajetória e os estados a 30, 60 e 144 Hz', () => {
    function simular(hz) {
      const m = new Movimento({ raio: 20 })
      const amostras = []
      for (let i = 0; i < hz * 2; i++) {
        const t = i / hz
        const e = t < 0.5 ? corrida : t < 1 ? { z: 1, correr: true } : t < 1.5 ? { x: -1 } : {}
        m.passo(1 / hz, { ...e, saltar: i === hz / 3, segurarSalto: t < 0.5 })
        if ((i + 1) % (hz / 6) === 0) {
          amostras.push([{ ...m.pos }, m.vx, m.vy, m.vz, m.angulo, m.estado, m.fracaoSalto, m.acelera])
        }
      }
      expect(m.saltos).toBe(1)
      return amostras
    }
    const referencia = simular(60)
    expect(simular(30)).toEqual(referencia)
    expect(simular(144)).toEqual(referencia)
  })

  it('avança sem tremer a 144 Hz e respeita a correção de colisão feita pelo mundo', () => {
    avancar(30, corrida)
    for (let i = 0; i < 20; i++) {
      const x = mov.pos.x
      mov.passo(1 / 144, corrida)
      expect(mov.pos.x - x).toBeCloseTo(mov.correr / 144, 10)
    }
    mov.pos.x = -1
    mov.passo(1 / 60, corrida)
    expect(mov.pos.x).toBeCloseTo(-1 + mov.correr / 60, 10)
  })

  it('preserva toques mais curtos que o passo fixo', () => {
    mov.passo(0.001, { acenar: true })
    mov.passo(dt, {})
    expect(mov.estado).toBe('acenar')
    mov.passo(0.001, { saltar: true, segurarSalto: false })
    avancar(16)
    expect(mov.saltos).toBe(1)
    expect(mov.pos.y).toBeCloseTo(0.25, 2)
  })

  it.each([[1.3, 3.2], [0.78, 1.95]])('escala a arrancada e a frenagem com andar %f e correr %f', (andar, correr) => {
    Object.assign(mov, { andar, correr })
    avancar(5, corrida)
    const inicio = mov.velocidade
    expect(mov.acelera).toBeGreaterThan(0)
    avancar(5, corrida)
    expect(mov.velocidade - inicio).toBeLessThan(inicio)
    avancar(20, corrida)
    expect(mov.velocidade).toBeCloseTo(correr)
    const x = mov.pos.x
    avancar(5)
    expect(mov.derrapa).toBe(true)
    expect(mov.acelera).toBeLessThan(0)
    avancar(15)
    expect((mov.pos.x - x) / correr).toBeCloseTo(0.055, 2)
    expect(mov.derrapa).toBe(false)
    expect(mov.velocidade).toBe(0)
    const parado = { ...mov.pos }
    avancar(50)
    expect(mov.pos).toEqual(parado)
    avancar(20, { z: 1 })
    expect(mov.velocidade).toBeCloseTo(andar)
    avancar(1)
    expect(mov.derrapa).toBe(false)
  })

  it('derrapa ao inverter em alta velocidade e depois retoma no sentido oposto', () => {
    avancar(30, corrida)
    const volta = { x: -1, correr: true }
    avancar(5, volta)
    expect(mov.derrapa).toBe(true)
    expect(mov.vx).toBeGreaterThan(0)
    expect(mov.vx).toBeLessThan(mov.correr)
    avancar(10, volta)
    expect(mov.derrapa).toBe(false)
    expect(mov.vx).toBeLessThan(0)
  })

  it('faz curvas de 90 graus em corrida mais devagar que a pé, sem derrapar', () => {
    function curva(correr) {
      const m = new Movimento()
      for (let i = 0; i < 8; i++) m.passo(0.05, { z: -1, correr })
      m.passo(0.05, { x: 1, correr })
      expect(m.derrapa).toBe(false)
      expect(m.vx).toBeGreaterThan(0)
      return m.angulo
    }
    expect(curva(true)).toBeLessThan(curva(false))
  })

  it('evita alternar andar e correr com pequenas oscilações do analógico', () => {
    avancar(30, corrida)
    for (let i = 0; i < 30; i++) {
      const velocidade = mov.andar * (i % 2 ? 1.04 : 1.10)
      avancar(1, { x: velocidade / mov.correr, correr: true })
      expect(mov.estado).toBe('correr')
    }
    avancar(10, { x: 1 })
    expect(mov.estado).toBe('andar')
  })

  function medirSalto(segurarPor = Infinity) {
    let pico = 0
    for (let i = 0; i < 240; i++) {
      mov.passo(dt, { saltar: i === 0, segurarSalto: i * dt < segurarPor })
      pico = Math.max(pico, mov.pos.y)
      if (mov.noChao) return { pico, duracao: (i + 1) * dt }
    }
    throw new Error('O salto não terminou em um segundo')
  }

  it('atinge 55 cm parado e 65 cm com embalo, com altura ajustável por idade', () => {
    const parado = medirSalto()
    expect(parado.pico).toBeCloseTo(0.55, 2)
    expect(parado.duracao).toBeCloseTo(0.56, 2)
    avancar(30, corrida)
    const correndo = medirSalto()
    expect(correndo.pico).toBeCloseTo(0.65, 2)
    expect(correndo.duracao).toBeGreaterThan(parado.duracao)
    avancar(30)
    Object.assign(mov, { altura: 0.38, andar: 0.78, correr: 1.95 })
    expect(medirSalto().pico).toBeCloseTo(0.38, 2)
    avancar(30, corrida)
    expect(medirSalto().pico).toBeCloseTo(0.38 * 0.65 / 0.55, 2)
  })

  it('corta o salto conforme o tempo que o botão ficou pressionado', () => {
    const toque = medirSalto(0)
    const curto = medirSalto(1 / 30)
    const medio = medirSalto(0.1)
    const inteiro = medirSalto()
    expect(toque.pico).toBeCloseTo(0.25, 2)
    expect(curto.pico).toBeCloseTo(toque.pico, 3)
    expect(medio.pico).toBeGreaterThan(curto.pico)
    expect(medio.pico).toBeLessThan(inteiro.pico)
    expect(curto.duracao).toBeLessThan(medio.duracao)
  })

  it.each([0, 0.1, 0.18, 1])('avança a fração sem pulos ao soltar em %f s e sinaliza o impacto uma vez', tempo => {
    let anterior = 0
    let viuTopo = false
    for (let i = 0; i < 240; i++) {
      const vy = mov.vy
      mov.passo(dt, { saltar: i === 0, segurarSalto: i * dt < tempo })
      expect(mov.fracaoSalto).toBeGreaterThanOrEqual(anterior)
      expect(mov.fracaoSalto - anterior).toBeLessThan(0.02)
      anterior = mov.fracaoSalto
      if (vy > 0 && mov.vy <= 0) {
        expect(mov.fracaoSalto).toBeCloseTo(0.5, 2)
        viuTopo = true
      }
      if (mov.noChao) break
      expect(mov.impacto).toBe(0)
    }
    expect(viuTopo).toBe(true)
    expect(mov.fracaoSalto).toBe(1)
    expect(mov.impacto).toBeGreaterThan(3)
    mov.passo(dt, {})
    expect(mov.impacto).toBe(0)
  })

  it('mantém o embalo no ar e limita a correção de direção', () => {
    avancar(30, corrida)
    avancar(1, { saltar: true })
    avancar(10)
    expect(mov.vx).toBeCloseTo(mov.correr)
    expect(mov.derrapa).toBe(false)
    avancar(10, { x: -1, correr: true })
    expect(mov.vx).toBeLessThan(mov.correr)
    expect(mov.vx).toBeGreaterThan(mov.correr / 2)
  })

  it('reduz a gravidade no topo e pesa mais na queda do que na subida', () => {
    function gravidade() {
      const antes = mov.vy
      mov.passo(dt, {})
      return (antes - mov.vy) / dt
    }
    avancar(1, { saltar: true })
    const subida = gravidade()
    avancar(28)
    const topo = gravidade()
    avancar(13)
    const queda = gravidade()
    expect(topo).toBeGreaterThan(0)
    expect(topo).toBeLessThan(subida)
    expect(queda).toBeGreaterThan(subida)
  })

  it('limita a velocidade em quedas longas, mesmo começando em queda livre', () => {
    mov.noChao = false
    mov.pos.y = 20
    mov.vy = -2
    mov.passo(dt, {})
    expect(mov.fracaoSalto).toBeGreaterThanOrEqual(0.5)
    avancar(100)
    expect(mov.vy).toBe(-9)
    const fracao = mov.fracaoSalto
    avancar(50)
    expect(mov.vy).toBe(-9)
    expect(mov.fracaoSalto).toBeGreaterThan(fracao)
    expect(mov.fracaoSalto).toBeLessThan(1)
  })

  it('faz o salto inteiro sem segurarSalto definido e não permite salto duplo', () => {
    avancar(1, { saltar: true })
    expect(mov.estado).toBe('saltar')
    expect(mov.noChao).toBe(false)
    avancar(9)
    avancar(1, { saltar: true })
    avancar(19)
    expect(mov.pos.y).toBeCloseTo(0.55, 2)
    expect(mov.saltos).toBe(1)
    avancar(25)
    expect(mov.noChao).toBe(false)
    avancar(1)
    expect(mov.pos.y).toBe(0)
    expect(mov.noChao).toBe(true)
    expect(mov.estado).toBe('parado')
  })

  it.each([[11, true], [13, false]])('testa a tolerância após sair do chão em %i centésimos', (tempo, aceita) => {
    mov.passo(0.05, neutra)
    mov.noChao = false
    mov.pos.y = 1
    avancar(tempo)
    const antes = mov.pos.y
    avancar(1, { saltar: true })
    expect(mov.pos.y > antes).toBe(aceita)
  })

  it('consome a tolerância da borda no primeiro salto e não permite outro no ar', () => {
    mov.noChao = false
    mov.pos.y = 1
    avancar(5)
    expect(mov.vy).toBeLessThan(0)
    avancar(1, { saltar: true })
    const impulso = mov.vy
    expect(impulso).toBeGreaterThan(0)
    avancar(3)
    avancar(1, { saltar: true })
    expect(mov.vy).toBeLessThan(impulso)
    expect(mov.saltos).toBe(1)
  })

  it.each([[45, true], [43, false]])('testa memória de salto aos %i centésimos de voo', (tempo, aceita) => {
    avancar(1, { saltar: true })
    avancar(tempo - 1)
    avancar(1, { saltar: true })
    avancar(56 - tempo)
    expect(mov.saltos).toBe(aceita ? 2 : 1)
    expect(mov.pos.y > 0).toBe(aceita)
    avancar(70)
    expect(mov.noChao).toBe(true)
  })

  it('conta cada salto, mesmo quando o segundo começa no quadro do pouso', () => {
    for (let i = 0; i < 12; i++) mov.passo(0.05, { saltar: i === 0 || i === 10 })
    expect(mov.saltos).toBe(2)
    expect(mov.impacto).toBeGreaterThan(0)
    expect(mov.noChao).toBe(false)
    avancar(1)
    expect(mov.impacto).toBe(0)
  })

  it.each([[0.119, true], [0.1205, false]])('considera o instante do pouso em %f s no passo em que a memória expira', (tempo, aceita) => {
    mov.noChao = false
    mov.coyote = 0
    mov.vy = -1
    mov.pos.y = tempo + 24 * tempo ** 2 / 2
    for (let i = 0; i < 3; i++) mov.passo(0.05, { saltar: i === 0 })
    expect(mov.saltos).toBe(aceita ? 1 : 0)
    expect(mov.noChao).toBe(!aceita)
    expect(mov.impacto).toBeCloseTo(1 + 24 * tempo)
  })

  it('acena por dois segundos ou até receber movimento', () => {
    for (let i = 0; i < 119; i++) mov.passo(1 / 60, { acenar: i === 0 })
    expect(mov.estado).toBe('acenar')
    mov.passo(1 / 60, neutra)
    expect(mov.estado).toBe('parado')
    avancar(1, { acenar: true })
    avancar(1, { x: 1 })
    expect(mov.estado).toBe('andar')
    avancar(20)
    expect(mov.estado).toBe('parado')
  })
})

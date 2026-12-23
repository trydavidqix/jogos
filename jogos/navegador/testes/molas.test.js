import { describe, expect, it } from 'vitest'
import { Bone, MathUtils, Object3D, Quaternion, Vector3 } from 'three'
import { criarMolas } from '../src/heroi/molas.js'

const passo = 1 / 120
const neutro = { inclinaX: 0, inclinaZ: 0, achata: 0 }

function ossoEm(pai, nome = 'mola_cabelo_L') {
  const osso = new Bone()
  osso.name = nome
  pai.add(osso)
  return osso
}

function montar(nome) {
  const modelo = new Object3D()
  const pai = ossoEm(modelo, 'cabeca')
  const osso = ossoEm(pai, nome)
  return { modelo, pai, osso, ...criarMolas(modelo) }
}

describe('pêndulos do herói', () => {
  it('mantém a pose em repouso e volta a ela depois de um deslocamento', () => {
    const { modelo, osso, atualizar } = montar()
    const repouso = osso.quaternion.clone()
    for (let i = 0; i < 600; i++) atualizar(1 / 60)
    expect(osso.quaternion.equals(repouso)).toBe(true)
    modelo.position.x += 0.012
    atualizar(passo)
    expect(osso.rotation.z).toBeGreaterThan(0.05)
    for (let i = 0; i < 240; i++) atualizar(1 / 60)
    expect(osso.quaternion.angleTo(repouso)).toBeLessThan(1e-6)
  })

  it('a gravidade age para baixo no mundo e estabiliza mesmo com o pai girado', () => {
    const { pai, osso, atualizar } = montar()
    pai.rotation.z = Math.PI / 2
    for (let i = 0; i < 360; i++) atualizar(1 / 60)
    const eixo = new Vector3(0, 1, 0).applyQuaternion(osso.getWorldQuaternion(new Quaternion()))
    expect(eixo.y).toBeLessThan(-0.001)
    expect(eixo.y).toBeGreaterThan(-0.05)
    const estavel = osso.quaternion.clone()
    for (let i = 0; i < 120; i++) atualizar(passo)
    expect(osso.quaternion.angleTo(estavel)).toBeLessThan(1e-6)
  })

  it.each([
    ['mola_cabelo_frente', 26], ['mola_aba2', 7], ['mola_colete.L', 12],
    ['mola_barra', 12], ['mola_extra', 12],
  ])('limita %s a %i graus em relação ao repouso local', (nome, graus) => {
    const modelo = new Object3D()
    const osso = ossoEm(modelo, nome)
    osso.rotation.set(0.3, -0.5, 0.9)
    const repouso = osso.quaternion.clone()
    const { atualizar } = criarMolas(modelo)
    let pico = 0
    for (let i = 0; i < 180; i++) {
      modelo.position.set(0.12 * Math.sin(i), 0.08 * Math.cos(i), 0.1 * Math.cos(i))
      modelo.rotation.y = 0.5 * i
      atualizar(passo)
      pico = Math.max(pico, MathUtils.radToDeg(osso.quaternion.angleTo(repouso)))
      expect(osso.quaternion.length()).toBeCloseTo(1, 10)
    }
    expect(pico).toBeGreaterThan(0.9 * graus)
    expect(pico).toBeLessThanOrEqual(graus)
  })

  it('o vento da corrida leva só o cabelo para trás, mais depressa mais longe, e ele volta ao parar', () => {
    const media = (nome, v) => {
      const { modelo, osso, atualizar } = montar(nome)
      let soma = 0
      for (let i = 0; i < 480; i++) { modelo.position.z += v / 60; atualizar(1 / 60); if (i >= 240) soma += osso.rotation.x / 240 }
      for (let i = 0; i < 240; i++) atualizar(1 / 60)
      expect(Math.abs(osso.rotation.x)).toBeLessThan(0.005)
      return soma
    }
    const andar = media('mola_cabeloF', 1), correr = media('mola_cabeloF', 3.2)
    expect(andar).toBeLessThan(-0.02)
    expect(correr).toBeLessThan(andar * 1.8)
    expect(Math.abs(media('mola_barraE', 3.2))).toBeLessThan(0.02)
  })

  it('prioriza comprimento explícito, depois a posição do filho e por fim 8 cm', () => {
    const modelo = new Object3D()
    const [a, b, c] = [0, 1, 2].map(() => ossoEm(modelo, 'mola_barraE')) // sem vento: so inercia
    a.userData.comprimento = 0.32
    ossoEm(a, 'ponta').position.y = 0.03
    ossoEm(b, 'ponta').position.y = 0.16
    const { atualizar } = criarMolas(modelo)
    modelo.position.x = 0.004
    atualizar(passo)
    expect(a.rotation.z).toBeGreaterThan(0)
    expect(b.rotation.z / a.rotation.z).toBeCloseTo(2, 2)
    expect(c.rotation.z / b.rotation.z).toBeCloseTo(2, 2)
  })

  it('não transforma crescimento em impulso e usa o novo tamanho físico', () => {
    const { modelo, pai, osso, atualizar, repor } = montar('mola_barraE')
    pai.position.set(0.3, 0.9, 0.1)
    modelo.scale.setScalar(0.55)
    repor()
    for (let i = 1; i <= 45; i++) {
      modelo.scale.setScalar(0.55 + i * 0.01)
      atualizar(1 / 60)
      expect(osso.rotation.z).toBeCloseTo(0, 8)
    }
    modelo.position.x += 0.004
    atualizar(passo)
    const grande = osso.rotation.z
    repor()
    modelo.scale.setScalar(0.55)
    modelo.position.x += 0.004
    atualizar(passo)
    expect(osso.rotation.z / grande).toBeCloseTo(1 / 0.55, 2)
  })

  it('descarta a inércia ao teletransportar a raiz ou só o pai do osso', () => {
    const { modelo, pai, osso, atualizar } = montar()
    const cena = new Object3D()
    cena.add(modelo)
    for (const alvo of [cena, pai]) {
      alvo.position.z += 0.02
      atualizar(passo)
      expect(Math.abs(osso.rotation.x)).toBeGreaterThan(0.05)
      alvo.position.z += 0.501
      atualizar(passo)
      expect(osso.quaternion.w).toBe(1)
      for (let i = 0; i < 30; i++) atualizar(1 / 60)
      expect(osso.quaternion.w).toBe(1)
    }
  })

  it('ignora escritas intermitentes do mixer, sem acumular, e restaura ao desligar', () => {
    const modelo = new Object3D()
    const a = ossoEm(modelo), b = ossoEm(modelo)
    a.rotation.set(0.1, 0.5, -0.4)
    const repouso = b.quaternion.copy(a.quaternion).clone()
    const { atualizar, repor, desligar } = criarMolas(modelo)
    for (let i = 0; i < 240; i++) {
      if (i % 3 === 0) a.rotation.set(1, 2, 3)
      modelo.position.z = 0.08 * Math.sin(i / 10)
      atualizar(i % 5 === 0 ? 0 : passo)
      expect(a.quaternion.equals(b.quaternion)).toBe(true)
    }
    const corpo = atualizar(passo, { velocidade: 3, giro: 1, aterrou: 4 })
    expect(a.quaternion.angleTo(repouso)).toBeGreaterThan(0.001)
    repor()
    expect(corpo).toEqual(neutro)
    expect(a.quaternion.equals(repouso)).toBe(true)
    modelo.position.x += 0.01
    atualizar(passo)
    desligar()
    expect(b.quaternion.equals(repouso)).toBe(true)
    a.rotation.x = 1
    expect(atualizar(passo, { velocidade: 1 })).toEqual(neutro)
    expect(a.rotation.x).toBe(1)
  })
})

describe('corpo e passo fixo', () => {
  it('funciona sem molas, reutiliza o retorno e respeita +Z como frente', () => {
    const modelo = new Object3D()
    const comum = ossoEm(modelo, 'cabelo')
    modelo.name = 'mola_aba'
    const { atualizar } = criarMolas(modelo)
    comum.rotation.y = 0.8
    modelo.rotation.z = 0.6
    const corpo = atualizar(passo, { giro: 3 })
    expect(corpo).toEqual(neutro)
    expect(atualizar(passo, { velocidade: 3, giro: 2 })).toBe(corpo)
    expect(corpo.inclinaX).toBeGreaterThan(0)
    expect(corpo.inclinaZ).toBeLessThan(0)
    for (let i = 0; i < 120; i++) atualizar(1 / 60, { velocidade: 3, giro: -2 })
    expect(corpo.inclinaZ).toBeGreaterThan(0)
    expect(corpo.inclinaX).toBeCloseTo(0, 8)
    atualizar(passo)
    expect(corpo.inclinaX).toBeLessThan(0)
    for (let i = 0; i < 120; i++) atualizar(1 / 60)
    expect(corpo.inclinaX).toBeCloseTo(0, 8)
    expect(corpo.inclinaZ).toBeCloseTo(0, 8)
    expect(comum.rotation.y).toBe(0.8)
    expect(modelo.rotation.z).toBe(0.6)
  })

  it('estica no salto e consome o impacto uma vez, mesmo entre passos, com ressalto', () => {
    const { atualizar } = montar()
    const corpo = atualizar(0.05, { noChao: false, vy: 3.6 })
    expect(corpo.achata).toBeGreaterThan(0.01)
    atualizar(passo / 2, { aterrou: 3.6 })
    atualizar(passo / 2)
    expect(corpo.achata).toBeLessThan(0)
    let vale = 0, ressalto = 0
    for (let i = 0; i < 300; i++) {
      atualizar(passo)
      vale = Math.min(vale, corpo.achata)
      ressalto = Math.max(ressalto, corpo.achata)
    }
    expect(vale).toBeLessThan(-0.05)
    expect(ressalto).toBeGreaterThan(0.01)
    expect(corpo.achata).toBeCloseTo(0, 7)
  })

  it('limita corpo e ossos mesmo com intensidade alta e permite zerar o efeito', () => {
    for (const intensidade of [0, 5]) {
      const modelo = new Object3D()
      const osso = ossoEm(modelo, 'mola_aba')
      const { atualizar } = criarMolas(modelo, { intensidade })
      for (let i = 0; i < 240; i++) {
        modelo.position.z = 0.04 * Math.sin(i)
        const c = atualizar(passo, {
          velocidade: i % 2 ? 80 : 0, giro: -100, noChao: i >= 60,
          vy: 100, aterrou: i === 60 ? 100 : 0,
        })
        expect(Math.abs(c.inclinaX)).toBeLessThanOrEqual(0.12)
        expect(Math.abs(c.inclinaZ)).toBeLessThanOrEqual(0.16)
        expect(c.achata).toBeGreaterThanOrEqual(-0.10)
        expect(c.achata).toBeLessThanOrEqual(0.08)
        expect(Math.abs(osso.rotation.x)).toBeLessThanOrEqual(MathUtils.degToRad(7) + 1e-8)
        if (!intensidade) {
          expect(c).toEqual(neutro)
          expect(osso.quaternion.w).toBe(1)
        }
      }
    }
  })

  it('ignora dt inválido, acumula frações de passo e limita pausas a 100 ms', () => {
    const a = montar(), b = montar()
    const entrada = { velocidade: 3, giro: -1 }
    for (const dt of [0, -1, NaN, Infinity, -Infinity, Number.MIN_VALUE]) {
      expect(a.atualizar(dt, entrada)).toEqual(neutro)
      expect(a.osso.quaternion.w).toBe(1)
    }
    a.modelo.position.z = b.modelo.position.z = 0.03
    expect(a.atualizar(Number.MAX_VALUE, entrada)).toEqual(b.atualizar(0.1, entrada))
    expect(a.osso.quaternion.angleTo(b.osso.quaternion)).toBeLessThan(1e-7)
    a.atualizar(passo / 3)
    expect(a.atualizar(2 * passo / 3)).toEqual(b.atualizar(passo))
    expect(a.osso.quaternion.angleTo(b.osso.quaternion)).toBeLessThan(1e-7)
  })

  it('reproduz os mesmos passos com deslocamento e giro uniformes a 30, 120 e 144 FPS', () => {
    function amostrar(fps) {
      const { modelo, pai, osso, atualizar } = montar()
      const amostras = []
      for (let i = 1; i <= fps; i++) {
        const t = i / fps
        modelo.position.z = 0.6 * t
        pai.rotation.x = 1.2 * t
        const corpo = atualizar(1 / fps, { velocidade: 0.6, giro: 1.2, aterrou: i === 1 ? 3 : 0 })
        if (i % (fps / 6) === 0) amostras.push({ q: osso.quaternion.clone(), corpo: { ...corpo } })
      }
      return amostras
    }
    const referencia = amostrar(120)
    for (const fps of [30, 144]) {
      const amostras = amostrar(fps)
      for (let i = 0; i < referencia.length; i++) {
        // Para ângulos pequenos, o slerp do Three.js aproxima por interpolação linear normalizada.
        expect(amostras[i].q.angleTo(referencia[i].q)).toBeLessThan(1e-6)
        expect(amostras[i].corpo).toEqual(referencia[i].corpo)
      }
    }
  })

  it('compara toda a trajetória a 30 e 120 FPS, incluindo giro, salto e pouso', () => {
    const lento = montar(), rapido = montar()
    function quadro(rig, i, fps) {
      const t = i / fps
      rig.modelo.position.x = 0.1 * Math.sin(t * 7)
      rig.pai.rotation.z = 0.16 * Math.sin(t * 5)
      return rig.atualizar(1 / fps, {
        velocidade: 3 * Math.sin(t * 1.5), giro: 2 * Math.cos(t * 3),
        noChao: t <= 0.4 || t > 1, vy: 3.6 - 12 * (t - 0.4), aterrou: i === fps + 1 ? 3.6 : 0,
      })
    }
    for (let i = 1; i <= 60; i++) {
      const a = quadro(lento, i, 30)
      let b
      for (let j = 3; j >= 0; j--) b = quadro(rapido, 4 * i - j, 120)
      expect(lento.osso.quaternion.angleTo(rapido.osso.quaternion)).toBeLessThan(0.012)
      expect(Math.abs(a.inclinaX - b.inclinaX)).toBeLessThan(0.006)
      expect(Math.abs(a.inclinaZ - b.inclinaZ)).toBeLessThan(0.006)
      expect(Math.abs(a.achata - b.achata)).toBeLessThan(0.005)
    }
  })
})

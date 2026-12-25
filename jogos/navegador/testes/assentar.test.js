import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { andamento, criarAssentar, dobrar, DURACAO } from '../src/heroi/assentar.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)

// Boneco mínimo com as pernas do herói.
function boneco() {
  const modelo = new THREE.Group()
  for (const [l, x] of [['E', 0.07], ['D', -0.07]]) {
    const coxa = new THREE.Bone(), perna = new THREE.Bone(), pe = new THREE.Bone()
    coxa.name = `coxa${l}`; perna.name = `perna${l}`; pe.name = `pe${l}`
    coxa.position.set(x, 0.44, 0); perna.position.y = -0.2; pe.position.y = -0.2
    coxa.rotation.x = -0.2; perna.rotation.x = 0.4; pe.rotation.x = -0.2
    modelo.add(coxa); coxa.add(perna); perna.add(pe)
  }
  modelo.updateMatrixWorld(true)
  const osso = (n) => modelo.getObjectByName(n), quieto = ['E', 'D'].flatMap((l) => ['coxa', 'perna', 'pe'].map((n) => [osso(n + l), osso(n + l).quaternion.clone()]))
  return { modelo, osso, onde: (n) => osso(n).getWorldPosition(V()), quieto() { for (const [o, q] of quieto) o.quaternion.copy(q) } }
}
function passada(b) { b.osso('coxaE').rotation.x = -0.65; b.osso('coxaD').rotation.x = 0.35; b.osso('pernaD').rotation.x = 0.7 }

describe('dobrar', () => {
  it('mantém o tamanho dos ossos e dobra para a frente mesmo com a perna esticada', () => {
    const anca = V(0, 0.4, 0), sai = V()
    for (const fim of [V(0, 0, 0), V(0, 0.05, 0.2), V(0.05, 0.1, -0.2)]) {
      dobrar(anca, anca.clone().lerp(fim, 0.5), fim, 0.21, 0.21, sai, V(0, 0, 1))
      expect(sai.distanceTo(anca)).toBeCloseTo(0.21, 5); expect(sai.distanceTo(fim)).toBeCloseTo(0.21, 5)
      expect(sai.z).toBeGreaterThan(anca.clone().lerp(fim, 0.5).z)
    }
  })
  it('não estica a perna quando o pé está longe demais', () => {
    const fim = V(0, -1, 0); dobrar(V(0, 0.4, 0), V(0, 0.2, 0.02), fim, 0.2, 0.2, V(), V(0, 0, 1))
    expect(fim.distanceTo(V(0, 0.4, 0))).toBeLessThan(0.4001)
  })
})

describe('último passo', () => {
  it('mexe um pé de cada vez, e os dois acabam', () => {
    expect(andamento(0, 1)).toBe(0); expect(andamento(0.1, 0)).toBeGreaterThan(0); expect(andamento(0.1, 1)).toBe(0)
    expect(andamento(DURACAO, 0)).toBe(1); expect(andamento(DURACAO, 1)).toBeCloseTo(1)
  })
  it('começa onde os pés estavam, segura o de apoio e acaba na pose de quieto', () => {
    const b = boneco(), a = criarAssentar(b.modelo); a.atualizar(0.01, true, true)
    const casa = b.onde('peE'); passada(b); b.modelo.updateMatrixWorld(true)
    const antes = { E: b.onde('peE'), D: b.onde('peD') }, apoio = antes.E.y > antes.D.y ? 'D' : 'E'
    a.comecar(); expect(a.ativo).toBe(true)
    b.quieto(); a.atualizar(1 / 120, true, false)
    expect(b.onde(`pe${apoio}`).distanceTo(antes[apoio])).toBeLessThan(0.03)
    for (let i = 0; i < 90; i++) { a.repor(); b.quieto(); a.atualizar(1 / 120, true, false) }
    expect(a.ativo).toBe(false); expect(b.onde('peE').distanceTo(casa)).toBeLessThan(1e-4)
  })
  it('larga as pernas depressa se ele volta a andar', () => {
    const b = boneco(), a = criarAssentar(b.modelo); a.atualizar(0.01, true, true); passada(b); a.comecar()
    for (let i = 0; i < 14; i++) { a.repor(); a.atualizar(1 / 120, false, false) }
    expect(a.ativo).toBe(false)
  })
  it('não faz nada antes de conhecer a pose de quieto', () => {
    const b = boneco(), a = criarAssentar(b.modelo); a.comecar(); expect(a.ativo).toBe(false)
  })
})

it('a ponta no chão fica no mesmo ponto ao avançar e se solta no salto', () => {
  const b = boneco()
  for (const l of ['E','D']) {
    const ponta = new THREE.Bone()
    ponta.name = 'ponta'+l
    b.osso('pe'+l).add(ponta)
  }
  const a = criarAssentar(b.modelo), inicio = b.onde('pontaE')
  a.apoiar(1/60,true,1)
  b.modelo.position.z += .035
  a.apoiar(1/60,true,1)
  expect(b.onde('pontaE').distanceTo(inicio)).toBeLessThan(.01)
  a.repor()
  a.apoiar(1/60,false,1)
  expect(b.onde('pontaE').z-inicio.z).toBeCloseTo(.035)
})

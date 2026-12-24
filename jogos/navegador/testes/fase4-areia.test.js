import * as T from 'three'
import { expect, it } from 'vitest'
import { criarAreia } from '../src/fase4/areia.js'
import { JogoFase4 } from '../src/fase4/jogo.js'
import { AREAL, NASCENTE } from '../src/fase4/plano.js'

it('malha do areal respeita o piso, a água, a neblina e o orçamento', () => {
  const j = new JogoFase4(), a = criarAreia(T,{}), {n,x0,z0,cel} = AREAL
  const atualizar = () => a.atualizar(j.tempo,1/60,j)
  a.atualizar(0,0)
  atualizar()
  const objetos = a.grupo.children
  const total = objetos.reduce((s,o) => s+(o.geometry.index?.count ?? 0)/3,0)
  expect(total).toBeLessThanOrEqual(120000)
  expect(objetos.length).toBeLessThanOrEqual(8)
  for (const o of objetos) {
    expect(o.material.fog).toBe(true)
    if (o.material.transparent && o.material.side===T.DoubleSide) expect(o.material.forceSinglePass).toBe(true)
    for (const atrib of Object.values(o.geometry.attributes)) expect(atrib.array.every(Number.isFinite)).toBe(true)
  }
  const solo = a.grupo.getObjectByName('Areal'), canal = a.grupo.getObjectByName('Canais')
  const shader = { ...T.ShaderLib.standard, uniforms:{} }
  solo.material.onBeforeCompile(shader)
  expect(shader.fragmentShader).toContain('totalEmissiveRadiance+=')
  expect(shader.vertexShader).toContain('vPraia=leito')
  const p = solo.geometry.attributes.position, q = canal.geometry.attributes.position
  const k = (1+Math.floor((NASCENTE.z-z0)/cel))*(n+2)+1+Math.floor((NASCENTE.x-x0)/cel)
  expect(q.getY(k)).toBeCloseTo(j.canais.nivel(p.getX(k),p.getZ(k)),4)
  const l = k+12, x = p.getX(l), z = p.getZ(l), antes = p.getY(l)
  j.canais.cavar(x,z,1,1)
  atualizar()
  expect(p.getY(l)).toBeCloseTo(j.canais.fundo(x,z),4)
  expect(p.getY(l)).toBeLessThan(antes-.5)
  const versao = p.version
  atualizar()
  expect(p.version).toBe(versao)
  j.reiniciar()
  atualizar()
  expect(p.getY(l)).toBeCloseTo(antes,5)
})

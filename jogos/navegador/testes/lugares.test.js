import {test,expect} from 'vitest'
import {partidas,construcoes,ilhas,comCristal,nomeDoLugar,dicaDoLugar,eixo,gruta,paredeGruta} from '../src/mapa/lugares.js'
import {piso} from '../src/mapa/relevo.js'
import {Pesca} from '../src/sistemas/pesca.js'

test('cada partida nasce em chão firme e cada construção assenta em terreno plano',()=>{
  for(const [nome,{x,z}] of partidas) expect(piso(x,z),nome).not.toBeNull()
  for(const {x,y,z} of construcoes) expect(Math.abs(piso(x,z)-y)).toBeLessThan(.1)
  for(const i of comCristal) expect(ilhas[i]).toBeDefined()
})
test('nomes e dicas seguem o lugar, com o interior da gruta livre de paredes',()=>{
  const z=-25,x=eixo(-1,z)
  expect(gruta(x,z)).toBe(true)
  expect(paredeGruta(x,z)).toBe(false)
  expect(paredeGruta(x+2.5,z)).toBe(true)
  expect(nomeDoLugar(x,z)).toBe('Gruta das Correntes')
  expect(nomeDoLugar(0,0)).toBe('Porto das Velas')
  expect(dicaDoLugar(0,0)).toBe('')
})
test('pescar: puxar na hora dá mais XP, puxar cedo perde o peixe',()=>{
  const cana={fase:'solta',soltar(){},largar(){this.fase='pousada'},recolher(){this.fase='solta'}}
  const ate=(p,fase)=>{let xp=0;for(let i=0;i<600&&p.fase!==fase;i++)xp+=p.passo(1/60,cana,0,1).xp;return xp}
  const p=new Pesca()
  p.lancar(cana);ate(p,'puxar');expect(ate(p,null)).toBe(20)
  p.lancar(cana);ate(p,'puxar');p.puxar(cana);expect(ate(p,null)).toBe(60)
  p.lancar(cana);ate(p,'esperar');p.puxar(cana);expect(p.fase).toBeNull()
})

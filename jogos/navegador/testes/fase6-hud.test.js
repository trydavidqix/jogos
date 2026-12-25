// @vitest-environment jsdom
import {criarHud} from '../src/fase6/hud.js'
import {it,expect} from 'vitest'
import {JogoFase6} from '../src/fase6/jogo.js'

it('a chamada da feira só aparece antes de ganhar o sino',()=>{
  const j=new JogoFase6()
  for(const venceu of [false,true]){
    if(venceu)j.feitos.add('sino')
    const el=document.createElement('main')
    criarHud(el).atualizar(j,1/60)
    expect(el.querySelector('.f1-papel').hidden).toBe(venceu)
  }
})

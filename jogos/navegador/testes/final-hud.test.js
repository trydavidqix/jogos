// @vitest-environment jsdom
import {criarHud} from '../src/final/hud.js'
import {it,expect} from 'vitest'
import {JogoFinal} from '../src/final/jogo.js'
import {Viagem} from '../src/final/viagem.js'
import {RAPOSA} from '../src/final/plano.js'
import {padrao} from '../src/conforto/regras.js'
const dt=1/60

it('a abertura da praça só aparece com todas as lanternas apagadas',()=>{
  const j=new JogoFinal()
  for(let n=0;n<=8;n++){
    if(n)j.luzes[n-1]=true
    const el=document.createElement('main')
    criarHud(el).atualizar(j,dt)
    expect(el.querySelector('.f1-papel').hidden).toBe(n>0)
  }
})

it('ao sentar e chegar perto, só o menino diz que é sua vez',()=>{
  const j=new JogoFinal(), v=new Viagem(j,{...padrao(),iniciado:true})
  const el=document.createElement('main'), hud=criarHud(el)
  v.tela=''
  j.mudar('volta')
  j.mov.colocar(RAPOSA)
  for(let i=0;i<135;i++){
    j.eventos.length=0
    v.passo(dt,{})
    hud.atualizar(j,dt)
    expect(v.mensagem).not.toContain('minha vez')
  }
  expect(el.querySelector('.f1-papel:not([hidden]) p')?.textContent).toContain('minha vez')
})

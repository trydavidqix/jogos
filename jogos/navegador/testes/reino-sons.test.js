import { readdirSync, statSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { RECURSOS, Reino } from '../src/reino/regras.js'
import { acoes, preparar, criarSonsReino } from '../src/reino/sons.js'

function bancada() {
  const j=new Reino({semente:12})
  const mix={tocar:vi.fn(),ajustar:vi.fn()}
  const som=criarSonsReino(mix)
  const passo=(dt=1/60)=>som.atualizar(j,dt)
  return {j,som,mix,passo}
}

it('usa arquivos do mix e limita o peso das gravações do Reino',()=>{
  const base=new URL('../public/mapa/',import.meta.url)
  for(const nome of preparar) {
    const pasta=acoes.includes(nome)?'acoes':'sons'
    expect(statSync(new URL(pasta+'/'+nome+'.mp3',base)).size).toBeGreaterThan(0)
  }
  const novos=readdirSync(new URL('sons/',base)).filter(f=>/^reino-.*\.mp3$/.test(f))
  let bytes=0
  for(const f of novos) {
    expect(preparar).toContain(f.slice(0,-4))
    bytes+=statSync(new URL('sons/'+f,base)).size
  }
  expect(novos).toHaveLength(4)
  expect(bytes).toBeLessThanOrEqual(400000)
})

it('sete recursos distintos e um toque por gesto, sem consumir a fila',()=>{
  const {j,som,mix,passo}=bancada()
  const lista=[...RECURSOS.map(recurso=>({tipo:'apanhou',recurso,quem:null,n:1})),
    ...['por','guardou','mudou','tirou','nao','cheio','acordou','adormeceu','errada','abriu',
      'melhorou','etapa','festa','chegou'].map(tipo=>({tipo}))]
  for(const e of lista) {
    j.eventos.push(e)
    passo(1)
    passo()
  }
  expect(j.eventos).toEqual(lista)
  expect(mix.tocar).toHaveBeenCalledTimes(lista.length)
  expect(new Set(mix.tocar.mock.calls.slice(0,7).map(a=>a[0])).size).toBe(7)
  for(const [nome,volume,taxa] of mix.tocar.mock.calls) {
    expect(preparar).toContain(nome)
    expect(volume).toBeGreaterThan(0)
    expect(volume).toBeLessThanOrEqual(.35)
    expect(taxa).toBeGreaterThan(.6)
    expect(taxa).toBeLessThan(1.2)
  }
  expect(mix.ajustar.mock.lastCall[0].porto).toBeGreaterThan(0)
  som.desligar()
  expect(mix.ajustar).toHaveBeenLastCalledWith({})
})

it('ajudantes discretos mesmo com muitas entregas, festa em primeiro plano',()=>{
  const {j,mix,passo}=bancada()
  for(let i=0;i<60;i++) {
    j.limpar()
    for(let quem=1;quem<=8;quem++) j.eventos.push({tipo:'guardou',quem,x:12,recurso:'pedra',n:1})
    passo()
  }
  expect(mix.tocar).toHaveBeenCalledTimes(2)
  expect(mix.tocar.mock.calls[0][1]).toBeLessThan(.1)
  j.eventos.push({tipo:'etapa'},{tipo:'festa'},{tipo:'chegou'})
  passo()
  expect(mix.tocar).toHaveBeenCalledTimes(3)
  expect(mix.tocar.mock.lastCall[0]).toBe('expedition-complete')
})

it('uma recusa suave por sequência de cliques e a coleta manual em primeiro plano',()=>{
  const {j,mix,passo}=bancada()
  for(let i=0;i<12;i++) {
    j.limpar()
    j.fazer({tipo:'por',qual:'poco',c:189})
    passo()
  }
  expect(mix.tocar).toHaveBeenCalledTimes(1)
  j.limpar()
  j.fazer({tipo:'apanhar',c:147})
  j.eventos.push({tipo:'guardou',quem:4})
  passo(.4)
  expect(mix.tocar.mock.lastCall[0]).toBe('madeira')
})


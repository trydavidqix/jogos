// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'
import { criarHud, criarSonsFase5, sintetizar } from '../src/fase5/hud.js'
import { JogoFase5 } from '../src/fase5/jogo.js'

test('fuga avisa sobre Shift e só desliza depois de soltar e apertar de novo',()=>{
  const j=new JogoFase5(), raiz=document.createElement('main'), hud=criarHud(raiz)
  j.marcar('molinete')
  const passo=deslizar=>j.passo(1/60,{saltar:j.modo==='cena',deslizar})
  passo(true);passo(true)
  hud.atualizar(j,1/60)
  expect(raiz.querySelector('.f1-teclas').textContent).toContain('Shift')
  expect(j.corrida.escorrega).toBe(0)
  passo(false);passo(true)
  expect(j.corrida.escorrega).toBeGreaterThan(0)
  hud.desligar()
})

test('bússola, dica, aviso fora de quadro, fim e reinício',()=>{
  const j=new JogoFase5(), raiz=document.createElement('main')
  const hud=criarHud(raiz), achar=s=>raiz.querySelector(s)
  const camera={position:{x:0,y:2,z:5},fov:60,aspect:1.75,
    matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,2,5,1]}}
  const quadro=()=>hud.atualizar(j,1/60,0,camera)
  quadro()
  expect(achar('strong').textContent).toContain('molinete')
  expect(achar('.f1-papel').textContent).toContain('Pinças, firmes')
  j.marcar('molinete')
  quadro()
  expect(achar('.f1-teclas').textContent).toContain('Pular a cena')
  j.passo(1/60,{saltar:true})
  for(const [s,nome] of [[12,'Desvie'],[28,'Pule'],[55,'Deslize'],[91,'de novo']]) {
    j.corrida.s=s
    quadro()
    expect(achar('.f1-teclas').textContent).toContain(nome)
  }
  expect(achar('.f5-curso').hidden).toBe(false)
  const a={fase:'aviso',x:0,y:2,z:0,lado:1,t:.5}
  j.tentaculos.push(a)
  quadro()
  expect(achar('.f5-aviso').hidden).toBe(true)
  a.x=-20
  quadro()
  expect(achar('.f5-aviso').hidden).toBe(false)
  expect(parseFloat(achar('.f5-aviso').style.left)).toBeLessThan(12)
  j.tentaculos.length=0
  j.marcar('torre')
  j.terminada=true
  quadro()
  expect(achar('.f1-fim').hidden).toBe(false)
  achar('button').click()
  quadro()
  expect(j.modo).toBe('pe')
  expect(achar('.f1-fim').hidden).toBe(true)
  hud.desligar()
  expect(j.ouvintes.size).toBe(0)
  expect(raiz.children).toHaveLength(0)
})

test('som de convés, ataque e corrente sem repetir o aviso',()=>{
  const mistura={ajustar:vi.fn(),tocar:vi.fn()},fx={tocar:vi.fn()}
  const j=new JogoFase5(),som=criarSonsFase5(mistura,fx)
  som.atualizar(j,.1)
  j.marcar('molinete')
  j.passo(1/60,{saltar:true})
  j.corrida.trecho={id:'escuna'}
  j.mov.velocidade=6
  j.tentaculos.push({id:3,fase:'aviso'})
  for(let i=0;i<30;i++) som.atualizar(j,1/60)
  j.emitir('golpe',{indice:3})
  j.emitir('solta')
  expect(mistura.tocar.mock.calls.map(a=>a[0])).toEqual(expect.arrayContaining(['madeira','roda-corrente']))
  const chamadas=fx.tocar.mock.calls.map(a=>a[0])
  expect(chamadas.filter(n=>n==='tambor')).toHaveLength(1)
  expect(chamadas).toEqual(expect.arrayContaining(['rugido','tentaculo','no']))
  som.desligar()
  expect(j.ouvintes.size).toBe(0)
})

test('a síntese gera sinais finitos, com ataques e caudas sem estalo',()=>{
  const sinais=[]
  sintetizar({sampleRate:44100,createBuffer(_,n) {
    const a=new Float32Array(n)
    sinais.push(a)
    return {getChannelData:()=>a}
  }})
  expect(sinais.length).toBeGreaterThanOrEqual(7)
  for(const a of sinais) {
    expect(a.every(v=>Number.isFinite(v) && abs(v)<=1)).toBe(true)
    expect(a.some(v=>abs(v)>.05)).toBe(true)
    expect(abs(a[0])+abs(a.at(-1))).toBeLessThan(.005)
  }
})
const {abs}=Math

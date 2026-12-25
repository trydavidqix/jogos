// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { criarComando, lerControle, vibrar } from '../src/sistemas/comando.js'
import { ligarEntradas } from '../src/heroi/controlo.js'

let c,entrada,pad,ler,j,guia,teclas
const ouvir=e=>teclas.push(e.code)
function iniciar(nome){
  c=criarComando(nome)
  entrada=ligarEntradas(window)
}
function passo(b=[],x=0,y=0,u=0,v=0){
  pad.axes=[x,y,u,v]
  pad.buttons.forEach((botao,i)=>{botao.pressed=b.includes(i)})
  return c.quadro(1/60,j,guia)
}
function toque(...b){passo(b);passo()}
beforeEach(()=>{
  j={modo:'galeria',eventos:[]}
  guia={tela:'',p:{tremor:70}}
  teclas=[]
  pad={mapping:'standard',connected:true,buttons:Array.from({length:18},()=>({})),axes:[],
    vibrationActuator:{playEffect:vi.fn()}}
  ler=vi.fn(()=>[null,pad])
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:ler})
  window.addEventListener('keydown',ouvir)
  vi.spyOn(HTMLElement.prototype,'getClientRects').mockReturnValue([{}])
  vi.spyOn(HTMLElement.prototype,'getBoundingClientRect').mockImplementation(function(){
    return {left:Number(this.dataset.x||0),top:Number(this.dataset.y||0),width:50,height:25}
  })
  document.body.innerHTML='<canvas tabindex="0"></canvas>'
})
afterEach(()=>{
  c?.desligar()
  entrada?.desligar()
  delete navigator.getGamepads
  delete document.elementFromPoint
  window.removeEventListener('keydown',ouvir)
  document.documentElement.classList.remove('ps-ativo')
  vi.restoreAllMocks()
})
it('um retrato por quadro, sem duplicar os botões nativos',()=>{
  iniciar('fase1')
  passo([0,1,2,3,7,11],0,-1,.85,0)
  expect(entrada.ler()).toMatchObject({saltar:true,acenar:true,pescar:true,deslizar:true,correr:true,centralizar:true,z:1})
  expect(entrada.ler().saltar).toBe(false)
  expect(entrada.ler().olharX).toBeGreaterThan(.5)
  expect(ler).toHaveBeenCalledTimes(1)
  expect(teclas).toEqual([])
})
it('um golpe por toque, tolerância para os dois ombros, atalhos e mochila',()=>{
  iniciar('fase12')
  passo([4]);passo([4,5]);passo([5]);passo()
  for(let n=0;n<21;n++)passo([5])
  passo()
  for(const k of [4,6,12,14,15,13,9,8,17])toque(k)
  expect(teclas).toEqual(['KeyI','KeyJ','KeyK','KeyL','KeyF','KeyR','KeyQ','KeyG','KeyO','KeyB','KeyB'])
})
it('setas e analógico percorrem o cartão, confirmam e bloqueiam o salto residual',()=>{
  iniciar('fase8')
  document.body.insertAdjacentHTML('beforeend','<section role="dialog"><button>A</button><button data-x="90">B</button></section>')
  const box=document.querySelector('section'),[a,b]=box.children
  b.onclick=()=>box.remove()
  passo([],1);expect(document.activeElement).toBe(b)
  toque(14);expect(document.activeElement).toBe(a)
  toque(15);passo([0]);passo([0])
  expect(box.isConnected).toBe(false)
  expect(entrada.ler().saltar).toBe(false)
  passo();entrada.ler();passo([0]);expect(entrada.ler().saltar).toBe(true)
})
it('repete só a navegação, ajusta a faixa e volta com círculo',()=>{
  iniciar('fase1');guia.tela='menu'
  document.body.innerHTML='<input type="range" value="10">'
  for(let n=0;n<37;n++)passo([15])
  expect(+document.querySelector('input').value).toBeGreaterThan(11)
  toque(1)
  expect(teclas).toEqual(['Escape'])
})
it.each(['ilha','reino','fase7'])('ponteiro segura, arrasta e larga em %s',nome=>{
  iniciar(nome);j.modo='cima'
  if(nome==='fase7')guia.tela='mesa'
  const alvo=document.querySelector('canvas'),ev=[]
  document.elementFromPoint=()=>alvo
  for(const tipo of ['pointerdown','pointermove','pointerup'])alvo.addEventListener(tipo,e=>ev.push([tipo,e.clientX]))
  passo([7],0,0,.7);passo([7],0,0,1);passo()
  expect(ev.map(a=>a[0])).toEqual(['pointerdown','pointermove','pointermove','pointerup'])
  expect(ev.at(-1)[1]).toBeGreaterThan(ev[0][1])
})
it('pausa quando desconecta, solta o golpe e ignora botões presos ao reconectar',()=>{
  iniciar('fase12')
  passo([6]);pad.connected=false
  expect(passo()).toBe(true);expect(lerControle(navigator)).toBeNull()
  pad.connected=true;expect(passo([0])).toBe(false)
  expect(entrada.ler().saltar).toBe(false)
  expect(document.querySelector('.ps-pausa')).toBeNull()
})
it('a câmera gira, o movimento acompanha e R3 centra',()=>{
  iniciar('fase12')
  for(let i=0;i<30;i++)passo([],0,-1,1,.6)
  expect(c.az).toBeCloseTo(-1.3/Math.hypot(1,.6),5)
  expect(c.inc).toBeGreaterThan(0)
  expect(Math.abs(entrada.ler().x)).toBeGreaterThan(.8)
  passo([11]);expect(c.az).toBe(0)
})
it('pulso só no impacto, respeita o tremor e o modo calmo',()=>{
  iniciar('fase7')
  j.batalha={abertos:0};passo([5]);j.batalha.abertos++;passo();passo()
  const fn=pad.vibrationActuator.playEffect
  expect(fn).toHaveBeenCalledTimes(1)
  vibrar(pad,{tremor:0});vibrar(pad,{tremor:100,calmo:true})
  expect(fn).toHaveBeenCalledTimes(1)
  vibrar(pad,{tremor:100},true)
  expect(fn.mock.lastCall[1].duration).toBeLessThan(100)
  expect(()=>vibrar({},{tremor:60})).not.toThrow()
})
it('dicas preservam o texto do HUD e não trocam o artigo da fala',()=>{
  iniciar('fase7')
  document.body.innerHTML='<div class="f1-teclas">Espaço · Pular</div><div class="conforto"><div class="fala"><span>O céu!</span></div></div>'
  passo([0])
  expect(document.querySelector('.ps-icone').shadowRoot.querySelector('svg')).toBeTruthy()
  expect(document.querySelector('.f1-teclas').textContent).toBe('Espaço · Pular')
  expect(document.querySelectorAll('.ps-icone')).toHaveLength(1)
})
it('sem controle não monta interface nem bloqueia o quadro',()=>{
  iniciar('mundo');ler.mockReturnValue([])
  expect(passo()).toBe(false)
  expect(entrada.ler().x).toBe(0)
  expect(ler).toHaveBeenCalledTimes(1)
  expect(document.querySelector('style')).toBeNull()
})


it('ao fechar a mochila, a seta que estava pressionada não vaza como F',()=>{
  iniciar('fase12')
  guia.tela='mochila'
  passo([12]);guia.tela=''
  passo([12]);passo([12]);passo()
  expect(teclas).toEqual([])
  toque(12)
  expect(teclas).toEqual(['KeyF'])
})
it('o jato usa a mira da câmera e não dispara o salto junto',()=>{
  iniciar('fase3')
  j.pega=true
  passo([0],0,0,.7,-.7)
  const e=entrada.ler()
  expect(e.saltar).toBe(false)
  expect(e.olharX).toBeGreaterThan(0)
  expect(e.olharY).toBeLessThan(0)
  passo();toque(7)
  expect(teclas).toEqual(['KeyF','KeyF'])
})
it('na luta o analógico move, R1 ataca e L1 defende',()=>{
  iniciar('luta')
  passo([5],1);passo([5],1);passo();toque(4)
  expect(teclas).toEqual(['KeyD','KeyJ','KeyK'])
})
it('mapa separa ataque, arma, álbum de rotas e forma',()=>{
  iniciar('mundo')
  for(const k of [5,6,8,17,9])toque(k)
  toque(6,13)
  expect(teclas).toEqual(['KeyJ','KeyX','KeyB','Tab','KeyM','KeyZ'])
})
it('em Olhos de bicho o sentido e a câmera funcionam com o analógico',()=>{
  iniciar('olhos')
  passo([2],0,-1,.85,.75)
  expect(teclas).toEqual(['KeyW','KeyV'])
  expect(c.olharX).toBeGreaterThan(0)
  expect(c.olharY).toBeGreaterThan(0)
})
it('o controle não deixa um botão repetir ao desligar a interface',()=>{
  iniciar('fase3')
  const original='Segure o botão do rato ou F  Lavar     ·     Mire com o rato'
  document.body.innerHTML='<div class="f1-teclas">'+original+'</div>'
  passo([5]);expect(document.querySelector('.ps-tecla').shadowRoot.querySelectorAll('.ps-icone')).toHaveLength(3)
  c.desligar()
  expect(document.body.innerHTML).toBe('<div class="f1-teclas">'+original+'</div>')
})

it.each(['mundo','fase1','fase4'])('em %s a seta para baixo não abre a asa, e segurar ✕ não repete',nome=>{
  iniciar(nome)
  toque(13)
  expect(teclas).not.toContain('KeyG')
  passo([0]);expect(entrada.ler().saltar).toBe(true)
  passo([0]);expect(entrada.ler().saltar).toBe(false)
  passo();entrada.ler()
  passo([0]);expect(entrada.ler().saltar).toBe(true)
})

it('L2 + R3 amplia o minimapa uma vez sem trocar arma nem centralizar',()=>{
  document.body.innerHTML='<button class="pi-btn-mapa">+</button>'
  const clique=vi.fn()
  document.querySelector('button').onclick=clique
  iniciar('mundo')
  passo([6]);passo([6,11]);passo([6,11])
  expect(entrada.ler().centralizar).toBeFalsy()
  passo([11])
  expect(entrada.ler().centralizar).toBeFalsy()
  passo()
  expect(clique).toHaveBeenCalledTimes(1)
  expect(teclas).toEqual([])
})

it('na banca, quadrado usa a venda e E continua acenando',()=>{
  let naBanca=true
  c=criarComando('mundo')
  entrada=ligarEntradas(window,()=>naBanca)
  passo();entrada.ler()
  passo([2])
  expect(entrada.ler()).toMatchObject({pescar:true,acenar:false})
  passo([2])
  expect(entrada.ler().pescar).toBe(false)
  passo();entrada.ler()
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))
  expect(entrada.ler()).toMatchObject({pescar:false,acenar:true})
  naBanca=false
  passo([2])
  expect(entrada.ler()).toMatchObject({pescar:false,acenar:true})
})

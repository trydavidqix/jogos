// @vitest-environment jsdom
import {test,expect,vi} from 'vitest'
import {Travessia} from '../src/sistemas/travessia.js'
import {criarPassagem} from '../src/mapa/templo.js'
import {animar} from '../src/sistemas/ritmo.js'
import {arcoBosque,eixo,portas} from '../src/mapa/lugares.js'

test('diagnóstico mostra um quadro longo na transição e limita o passo da física',()=>{
  const visibilidade=vi.spyOn(document,'hidden','get').mockReturnValue(false)
  const anterior=document.title
  let quadro
  const renderer={
    getPixelRatio:()=>1,info:{render:{calls:82,triangles:600000}},
    setAnimationLoop:fn=>{quadro=fn}
  }
  const simular=vi.fn()
  try{
    animar(renderer,simular,true,()=>true)
    const inicio=performance.now()
    quadro(inicio)
    quadro(inicio+1200)
    expect(document.title).toContain('pico 1200 ms')
    expect(simular).toHaveBeenLastCalledWith(.05)
  }finally{visibilidade.mockRestore();document.title=anterior}
})
function preparar(importar,atravessou){
  const mov=new Travessia()
  mov.mudarArea(null,{x:eixo(-1,arcoBosque.z),z:arcoBosque.z},Math.PI)
  const passagem=criarPassagem({mov,mapas:{},cena:{},seguimento:{chegar:vi.fn()},preparar:vi.fn(),importar,atravessou})
  const esperar=segundos=>{
    for(let i=0;i<segundos*60;i++)passagem.passo(1/60,{},false)
  }
  const usar=()=>passagem.passo(1/60,{pescar:true},false)
  return {mov,passagem,esperar,usar,nevoa:document.body.lastElementChild}
}
test('a névoa espera a galeria, a volta preserva a ponte e não recarrega a sala',async()=>{
  const modulo=Promise.withResolvers()
  const importar=vi.fn(()=>modulo.promise)
  const {mov,passagem,usar,esperar,nevoa}=preparar(importar)
  esperar(.2)
  expect(passagem.ocupada).toBe(false)
  usar();esperar(2)
  expect(nevoa.style.opacity).toBe('1')
  expect(mov.galeria).toBeFalsy()
  modulo.resolve({criarGaleria:()=>({cena:{}})})
  await new Promise(resolve=>setTimeout(resolve,0))
  esperar(1)
  expect(nevoa.hidden).toBe(true)
  expect(mov.galeria).toBeTruthy()
  mov.galeria.acionar(0,-3);esperar(3)
  mov.pos.z=1.6
  usar();esperar(2)
  expect(mov.galeria).toBeNull()
  expect(mov.pos.z).toBe(arcoBosque.z)
  usar();esperar(2)
  expect(mov.galeria.aberta).toBe(true)
  expect(importar).toHaveBeenCalledTimes(1)
})
test('o mirante só concede o selo ao mergulhar pela ponte aberta',async()=>{
  const selo=vi.fn()
  const {mov,usar,esperar}=preparar(async()=>({criarGaleria:()=>({cena:{}})}),selo)
  usar()
  await new Promise(resolve=>setTimeout(resolve,0))
  esperar(2)
  mov.pos.z=-14.4
  usar();esperar(2)
  expect(selo).not.toHaveBeenCalled()
  mov.galeria.acionar(0,-3);esperar(3)
  usar();esperar(2)
  expect(selo).toHaveBeenCalledTimes(1)
  expect(mov.galeria).toBeNull()
  expect(mov.nadando).toBe(true)
  expect(mov.pos).toMatchObject({x:portas[0].x,z:portas[0].z})
})
test('uma espera excessiva devolve o controle na gruta',()=>{
  const {mov,passagem,usar,esperar,nevoa}=preparar(()=>new Promise(()=>{}))
  const inicio={...mov.pos}
  usar();esperar(9)
  expect(passagem.ocupada).toBe(false)
  expect(nevoa.hidden).toBe(true)
  expect(mov.pos).toEqual(inicio)
  expect(passagem.dica()).toContain('tentar novamente')
})
test('falha na carga mantém a origem jogável e permite repetir',async()=>{
  const aviso=vi.spyOn(console,'warn').mockImplementation(()=>{})
  const {mov,passagem,usar,esperar}=preparar(vi.fn()
    .mockRejectedValueOnce(new Error('sem rede'))
    .mockResolvedValue({criarGaleria:()=>({cena:{}})}))
  try{
    usar()
    await new Promise(resolve=>setTimeout(resolve,0))
    esperar(2)
    expect(mov.galeria).toBeFalsy()
    expect(passagem.ocupada).toBe(false)
    expect(aviso).toHaveBeenCalledTimes(1)
    usar()
    await new Promise(resolve=>setTimeout(resolve,0))
    esperar(2)
    expect(mov.galeria).toBeTruthy()
  }finally{aviso.mockRestore()}
})

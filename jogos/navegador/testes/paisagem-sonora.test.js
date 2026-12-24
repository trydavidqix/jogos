import {describe, expect, test, vi} from 'vitest'
import {existsSync} from 'node:fs'
import {chefes, fundos, paisagem, pisoSonoro, animaisProximos} from '../src/sistemas/paisagem-sonora.js'
import {criarMistura} from '../src/sistemas/mistura.js'
import {regioes, naufragio} from '../src/mapa/lugares.js'

const ambiente={calendario:{indice:1,chove:true},relogio:{t:340}}
const ponto=(x,y,z)=>({pos:{x,y,z}})
const existe=nome=>existsSync(new URL('../public/mapa/sons/'+nome+'.mp3',import.meta.url))

describe('Sons dos lugares',()=>{
  test.each(regioes)('$nome tem seu ambiente e seu guardião, sem a chuva nem os grilos das ilhas',r=>{
    const m={pos:r.inicio,galeria:{expedicao:true,r}}
    expect(Object.keys(paisagem(m,ambiente))).toEqual([fundos[r.i]])
    expect(existe(fundos[r.i]) && existe(chefes[r.i])).toBe(true)
  })
  test('as quatro quedas soam perto da água e desaparecem longe dela',()=>{
    for (const x of [-26,26,-4.85,4.85]) {
      const z=Math.abs(x)>10?-19.94:-23.95
      expect(paisagem(ponto(x,1,z),ambiente).cachoeira).toBeGreaterThan(.6)
    }
    expect(paisagem(ponto(0,1,0),ambiente).cachoeira).toBe(0)
  })
  test('chuva, neve e noite respeitam o abrigo, a estação e a imersão',()=>{
    const m=ponto(0,1,0)
    const a=paisagem(m,ambiente)
    expect(a.noite*a.chuva).toBeGreaterThan(0)
    const inverno=paisagem(m,{...ambiente,calendario:{indice:3,chove:true}})
    expect(inverno.neve).toBeGreaterThan(0)
    expect(inverno.chuva).toBe(0)
    expect(paisagem(ponto(26,2,-21),ambiente).chuva).toBe(0)
    const raso=paisagem({...m,nadando:true,imersao:.4},ambiente)
    expect(raso.chuva).toBeLessThan(a.chuva)
    expect(raso.chuva*raso.mergulho).toBeGreaterThan(0)
    const mar=paisagem({pos:naufragio,nadando:true,imersao:8},ambiente)
    expect(Object.keys(mar)).toEqual(['mergulho','madeiraVelha'])
    expect(mar.madeiraVelha).toBeGreaterThan(.5)
    expect(paisagem({...m,galeria:{}},ambiente).templo).toBeGreaterThan(0)
  })
  test('piso distingue pontes, areia, grama, cascalho, pedra, água e neve',()=>{
    const piso=(x,y,z)=>pisoSonoro(ponto(x,y,z),ambiente.calendario)
    expect(piso(0,3,-14)).toBe('madeira')
    expect(piso(3,1.25,2)).toBe('grama')
    expect(piso(0,1.25,-2)).toBe('cascalho')
    expect(piso(8,.3,0)).toBe('areia')
    expect(piso(8,.13,0)).toBe('poca')
    expect(piso(0,4,0)).toBe('pedra')
    expect(pisoSonoro(ponto(3,1.25,2),{indice:3})).toBe('nevePasso')
  })
  test('a fauna usa a posição animada mais próxima e ignora instâncias inativas',()=>{
    const obj={visible:true,count:2,instanceMatrix:{array:new Float32Array(48)}}
    obj.instanceMatrix.array[12]=4
    obj.instanceMatrix.array[28]=-2
    const lista=[{obj,nome:'raia',raio:5}]
    const p={x:0,y:0,z:0}
    expect(animaisProximos(lista,p,true).get('raia').x).toBe(-2)
    expect(animaisProximos(lista,p,false).size).toBe(0)
    obj.visible=false
    expect(animaisProximos(lista,p,true).size).toBe(0)
  })
})

function banco(){
  const fontes=[], ganhos=[]
  const conectar=destino=>destino
  const ctx={currentTime:0,state:'running',decodeAudioData:b=>b,
    createGain(){
      const no={gain:{value:1,setTargetAtTime:vi.fn()},connect:conectar,disconnect:vi.fn()}
      ganhos.push(no)
      return no
    },
    createBufferSource(){
      const no={start:vi.fn(),stop:vi.fn(),connect:conectar,playbackRate:{}}
      fontes.push(no)
      return no
    }}
  const buscar=vi.fn(async nome=>({ok:true,arrayBuffer:async()=>nome}))
  return {ctx,ganhos,fontes,buscar,som:criarMistura(ctx,buscar)}
}
test('a transição reaproveita o som na volta e libera só a fonte que já ficou muda',async()=>{
  const {ctx,ganhos,fontes,buscar,som}=banco()
  som.ajustar({porto:.5})
  await som.carregar('porto')
  som.ajustar({porto:.5})
  expect(ganhos[2].gain.setTargetAtTime).toHaveBeenCalledWith(.5,0,.36)
  som.ajustar({mergulho:.6},true)
  await som.carregar('mergulho')
  expect(ganhos[2].gain.setTargetAtTime).toHaveBeenLastCalledWith(0,0,.085)
  ctx.currentTime=.45
  som.ajustar({mergulho:.5})
  som.ajustar({porto:.5},true)
  ctx.currentTime=2
  som.ajustar({porto:.5})
  expect(buscar).toHaveBeenCalledTimes(2)
  expect(fontes[0].stop).not.toHaveBeenCalled()
  expect(fontes[1].stop).toHaveBeenCalledOnce()
  expect(fontes[0].loop).toBe(true)
})
test('troca durante o carregamento não deixa o som anterior entrar na fase nova',async()=>{
  const {som,fontes}=banco()
  som.ajustar({vulcao:.5})
  som.ajustar({bosque:.5})
  await Promise.all([som.carregar('vulcao'),som.carregar('bosque')])
  expect(fontes).toHaveLength(1)
  expect(fontes[0].buffer).toContain('bosque')
})
test('o aviso tem prioridade sobre fauna e o menu cancela efeitos atrasados',async()=>{
  const {som,fontes,ganhos}=banco()
  som.prioridade(false,true)
  expect(ganhos[0].gain.setTargetAtTime).toHaveBeenCalledWith(.33,0,.05)
  som.tocar('cervo',.4,1,0,true)
  som.tocar('pulo',.4)
  som.prioridade(true,false)
  som.prioridade(false,false)
  await som.carregar('pulo')
  expect(fontes).toHaveLength(0)
})
test('o disco começa no mesmo quadro mesmo que desenhar a ponte demore',async()=>{
  const {som,fontes,ctx}=banco()
  await som.carregar('disco')
  som.tocar('disco',.5)
  expect(fontes[0].start).toHaveBeenCalledOnce()
  ctx.currentTime+=.6
  await Promise.resolve()
  expect(fontes).toHaveLength(1)
})

import {expect, test, vi} from 'vitest'
import {existsSync} from 'node:fs'
import {criarSonsMapa} from '../src/sistemas/sons-mapa.js'

function banco(){
  const sons = {}
  const efeitos = criarSonsMapa(url => {
    expect(existsSync(new URL('../public' + url, import.meta.url))).toBe(true)
    const nome = url.split('/').pop().split('.')[0]
    return sons[nome] = {
      paused:true,
      play:vi.fn(function(){ this.paused = false }),
      pause:vi.fn(function(){ this.paused = true })
    }
  })
  return {efeitos,...sons}
}

test('papel ao abrir M e silêncio do papel ao fechar',()=>{
  const {efeitos,mapa} = banco()
  efeitos.mapa(true)
  efeitos.mapa(false)
  expect(mapa.play).toHaveBeenCalledOnce()
  expect(mapa.paused).toBe(true)
})

test('metal só no início de cada puxão válido, sem disparar no erro ou no pouso',()=>{
  const {efeitos,gancho} = banco()
  const arco = {t:0}
  efeitos.argola(null,null)
  expect(gancho.play).not.toHaveBeenCalled()
  efeitos.argola(null,arco)
  arco.t = .5
  efeitos.argola(arco,arco)
  efeitos.argola(arco,null)
  expect(gancho.play).toHaveBeenCalledOnce()
  efeitos.argola(null,{t:0})
  expect(gancho.play).toHaveBeenCalledTimes(2)
})

test('chamado perto do menino, sem repetir em cada quadro nem em paradas seguidas',()=>{
  const {efeitos,raposa} = banco()
  const mov = {pos:{x:1,z:0},noChao:true,tempo:3}
  const guia = {estado:'sentar',pos:{x:0,z:0},visivel:true,presenca:1}
  efeitos.companheira(guia,mov,false)
  for(let i=0;i<60;i++)efeitos.companheira(guia,mov,false)
  efeitos.companheira(guia,mov,true)
  expect(raposa.paused).toBe(true)
  efeitos.companheira({...guia,estado:'andar'},mov,false)
  efeitos.companheira(guia,mov,false)
  expect(raposa.play).toHaveBeenCalledOnce()
  mov.tempo = 20
  efeitos.companheira({...guia,estado:'andar'},mov,false)
  efeitos.companheira(guia,mov,false)
  expect(raposa.play).toHaveBeenCalledTimes(2)
})

test('sem som atrasado depois de perigo, distância, mergulho ou raposa oculta',()=>{
  const {efeitos,raposa} = banco()
  const mov = {pos:{x:0,z:0},noChao:true,tempo:10}
  const guia = {estado:'sentar',pos:{x:0,z:1},visivel:true,presenca:1}
  for(const [g,m,ocupado] of [[guia,mov,true],[{...guia,visivel:false},mov,false],
    [guia,{...mov,nadando:true},false],[{...guia,pos:{x:7,z:5}},mov,false]]){
    efeitos.companheira(null,mov,false)
    efeitos.companheira(g,m,ocupado)
    efeitos.companheira(guia,mov,false)
  }
  expect(raposa.play).not.toHaveBeenCalled()
})

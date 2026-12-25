import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { SONS, criarSonsFormas } from '../src/formas/sons.js'

function bancada(){
  const sons=new Map()
  const criar=url=>{
    const a={play:vi.fn(),pause:vi.fn()}
    sons.set(url.split('/').pop().slice(6,-4),a)
    return a
  }
  return {mix:criarSonsFormas(criar),sons}
}

it('dez MP3 próprios, 44,1 kHz, até 60 KB, prontos para o catálogo',()=>{
  expect(new Set(SONS.map(s=>s.id)).size).toBe(10)
  for(const s of SONS){
    expect(s.arquivo).toBe('forma-'+s.id)
    expect(s.nome && s.quando && s.volume>0 && s.volume<=1).toBe(true)
    const b=readFileSync(new URL('../public/mapa/sons/'+s.arquivo+'.mp3',import.meta.url))
    expect(b.length).toBeLessThanOrEqual(60000)
    const offset=b.toString('ascii',0,3)==='ID3'?10+b.subarray(6,10).reduce((a,v)=>a*128+v,0):0
    expect(b.readUInt16BE(offset)&0xfffe).toBe(0xfffa)
    expect((b[offset+2]>>2)&3).toBe(0)
  }
})

it('gestos e conquistas respeitam volume e pausa, sem sobrepor marca à festa',()=>{
  const {mix,sons}=bancada()
  for(const [tipo,id] of Object.entries({virou:'virar',voltou:'voltar',patada:'patada',partiu:'partir',
    cavou:'cavar',arco:'arco',marca:'marca',festa:'festa'})) {
    mix.eventos([{tipo}],.4)
    const a=sons.get(id)
    expect(a.play).toHaveBeenCalledOnce()
    expect(a.volume).toBeCloseTo(SONS.find(s=>s.id===id).volume*.4)
  }
  mix.eventos([{tipo:'marca'},{tipo:'dourada'},{tipo:'festa'}],1)
  expect(sons.get('marca').play).toHaveBeenCalledOnce()
  expect(sons.get('festa').play).toHaveBeenCalledTimes(2)
  mix.definirPausa(true)
  mix.eventos([{tipo:'arco'}],1)
  expect(sons.get('arco').pause).toHaveBeenCalledOnce()
  mix.definirPausa(false)
  mix.eventos([{tipo:'arco'}],0)
  expect(sons.get('arco').play).toHaveBeenCalledOnce()
})

it('oito penas sobem de tom, rasante entra e sai sem reiniciar por quadro',()=>{
  const {mix,sons}=bancada()
  let tom=0
  for(let n=1;n<=8;n++){
    mix.eventos([{tipo:'pena',n}],.8)
    const pena=sons.get('pena')
    expect(pena.preservesPitch).toBe(false)
    expect(pena.playbackRate).toBeGreaterThan(tom)
    tom=pena.playbackRate
  }
  const voo={forma:'falcao',velocidade:16,rasante:true}
  mix.passo(.01,voo)
  const a=sons.get('rasante'), baixo=a.volume
  expect(a.loop).toBe(true)
  for(let i=0;i<60;i++) mix.passo(1/60,voo)
  expect(a.play).toHaveBeenCalledOnce()
  expect(a.volume).toBeGreaterThan(baixo)
  mix.passo(1,{forma:'menino'})
  expect(a.pause).toHaveBeenCalledOnce()
  mix.definirPausa(true)
  mix.passo(.1,voo)
  expect(a.play).toHaveBeenCalledOnce()
  mix.definirPausa(false)
  mix.passo(.1,voo)
  expect(a.play).toHaveBeenCalledTimes(2)
})

it('a sessão continua se o navegador recusar o som',async()=>{
  const mix=criarSonsFormas(()=>({play:()=>Promise.reject(Error('bloqueado')),pause(){}}))
  mix.eventos([{tipo:'virou'}],1)
  await Promise.resolve()
  mix.definirPausa(true)
})


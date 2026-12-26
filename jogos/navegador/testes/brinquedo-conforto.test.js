// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest'
import { Vector3 } from 'three'
import { criarGuia } from '../src/brinquedo/hud.js'
import { padrao } from '../src/conforto/regras.js'
import { criarCamera } from '../src/brinquedo/camera.js'
import { JogoBrinquedo } from '../src/brinquedo/jogo.js'
import { SAVE, APOIOS } from '../src/brinquedo/plano.js'

const pref=()=>({...padrao(),iniciado:true})
afterEach(()=>{ vi.restoreAllMocks(); localStorage.clear() })

it('a gravação aceita só o apoio correspondente aos enigmas feitos',()=>{
  const jogo=new JogoBrinquedo(), guia=criarGuia(jogo,pref())
  for(let i=0;i<4;i++) {
    jogo.repor(i)
    expect(guia.salvar()).toBe(true)
    const b=new JogoBrinquedo()
    criarGuia(b,pref())
    expect(b.apoio).toBe(i)
    expect(b.mov.pos).toMatchObject(APOIOS[i])
    expect(b.feitos).toEqual(jogo.feitos)
    expect(b.passadico).toBe(i>=2?3:0)
  }
  const d=JSON.parse(localStorage.getItem(SAVE))
  for (const lixo of [false,'erro',[],{...d,apoio:100},{...d,apoio:1},{...d,feitos:['fim']},{...d,pos:{...d.pos,z:21}}]){
    const b=new JogoBrinquedo()
    criarGuia(b,pref(),lixo)
    expect(b.apoio).toBe(0)
    expect(b.mov.pos).toMatchObject(APOIOS[0])
  }
  guia.recomecar()
  expect(jogo.apoio).toBe(0)
  expect(JSON.parse(localStorage.getItem(SAVE)).apoio).toBe(0)
})
it('gravação estragada ou bloqueada não impede jogar',()=>{
  localStorage.setItem(SAVE,'{')
  const j=new JogoBrinquedo(), a=criarGuia(j,pref())
  expect(j.apoio).toBe(0)
  vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw Error()})
  expect(a.salvar()).toBe(false)
  j.passo(.05,{z:1})
  expect(j.mov.pos.z).toBeLessThan(4)
})
it('a raposa só aponta depois de esperar, ou oferece ajuda depois de dois erros',()=>{
  const j=new JogoBrinquedo(), v=criarGuia(j,pref())
  for(let k=0;k<601;k++){
    v.tempo(.05);j.passo(.05);v.observar(.05)
    if(k<580)expect(v.sinal).toBe(false)
  }
  expect(v.sinal).toBe(true)
  j.eventos=['tentou']
  v.observar(.04);v.tempo(2);v.observar(.04);v.tempo(1)
  expect(v.tela).toBe('ajuda')
  v.ajuda()
  expect(v.mensagem).toContain('?')
  expect(j.apoio).toBe(0)
})
it.each([30,60,144])('câmera a %i Hz mantém o menino no quadro, também com esbatimento',fps=>{
  for(const calmo of [true,false]){
    const j=new JogoBrinquedo(), v=criarCamera(), modos=new Set()
    let incl=0, preto=0
    for(let i=0;i<=fps*34;i++) {
      const t=i/fps
      j.mov.pos.z=4-t*3
      j.mov.pos.x=3*Math.sin(t)
      v.atualizar(1/fps,j,calmo)
      modos.add(j.modo)
      const atual=-v.cam.rotation.x*180/Math.PI
      if(i && Math.abs(incl-atual)>2)expect(v.escurece).toBe(1)
      if(calmo && Math.min(Math.abs(atual-21),Math.abs(atual-60))>.001)throw Error('Câmera em movimento')
      incl=atual;preto=Math.max(preto,v.escurece)
      const tela=new Vector3().copy(j.mov.pos).project(v.cam)
      if(Math.abs(tela.x)>.91 || Math.abs(tela.y)>.94 || tela.z>=1)throw Error('Fora do quadro')
    }
    expect([...modos]).toEqual(['chegada','sobe','mapa','desce','floresta'])
    expect(preto).toBe(calmo?1:0)
  }
})

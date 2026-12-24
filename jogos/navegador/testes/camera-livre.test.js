import {describe,it,expect} from 'vitest'
import {VistaAPe,Rumo} from '../src/sistemas/camera.js'
import {ligarEntradas} from '../src/heroi/controlo.js'

const grau=Math.PI/180
const passo=(v,x,z,segundos,reduzir=false)=>{
  for(let i=0;i<60*segundos;i++){
    const m={noChao:true,velocidade:3.2,angulo:Math.atan2(x,-z)+v.az}
    v.ler({x,z},m,1/60,true,reduzir)
  }
}
describe('direção escolhida a pé',()=>{
  it('não roda em marcha à ré, em repouso, ao mudar de direção ou com movimento reduzido',()=>{
    const v=new VistaAPe()
    for(const [x,z] of [[1,0],[0,-1],[-1,0],[0,1]])passo(v,x,z,.5)
    passo(v,0,-1,5)
    passo(v,0,0,5)
    passo(v,-1,0,5,true)
    expect(v.az).toBe(0)
  })
  it('ajuda depois de 1,6 s e limita a curva, mesmo segurando A por um minuto',()=>{
    const v=new VistaAPe()
    passo(v,-1,0,1.5)
    expect(v.az).toBe(0)
    passo(v,-1,0,3.5)
    expect(v.az/grau).toBeCloseTo(10.2,1)
    passo(v,-1,0,55)
    expect(v.az/grau).toBeCloseTo(12,4)
    v.girar(.5,0)
    const ajustado=v.az
    passo(v,1,0,4)
    expect(v.az).toBe(ajustado)
  })
  it('permite girar andando e usa a referência fixa somente fora das ilhas a pé',()=>{
    const r=new Rumo()
    for(let i=0;i<30;i++)expect(r.ler({x:1},i*.1)).toBe(i*.1)
    expect(r.ler({x:1},2,false)).toBe(2)
    expect(r.ler({x:1},1,false)).toBe(2)
    expect(r.ler({x:1},1)).toBe(1)
  })
  it('lê o analógico direito com zona morta e centraliza só na borda do clique',()=>{
    const alvo=new EventTarget(),controle={axes:[0,0,.1,.1],buttons:[]}
    alvo.navigator={getGamepads:()=>[controle]}
    const entrada=ligarEntradas(alvo),v=new VistaAPe(),m={angulo:0}
    expect(entrada.ler().olharX).toBeUndefined()
    controle.axes=[0,0,1,0]
    v.ler(entrada.ler(),m,.1,true,false)
    expect(v.az).toBeCloseTo(-.235)
    controle.axes=[];controle.buttons[11]={pressed:true}
    v.ler(entrada.ler(),m,.1,true,false)
    expect(v.az).toBeCloseTo(Math.PI)
    m.angulo=1
    v.ler(entrada.ler(),m,.1,true,false)
    expect(v.az).toBeCloseTo(Math.PI)
    v.girar(0,5)
    expect(v.inclinacao/grau).toBeCloseTo(62)
    v.girar(0,-5)
    expect(v.inclinacao/grau).toBeCloseTo(10)
  })
})

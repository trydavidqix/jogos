import { expect, it } from 'vitest'
import { Scene } from 'three'
import { MARCAS, TOTENS } from '../src/formas/lugares.js'
import { criarMundo } from '../src/mapa/arquipelago.js'
import { Travessia } from '../src/sistemas/travessia.js'
import { ORIGENS, DIST_ENTRAR } from '../src/veiculos/frota.js'
import { terreno, piso, trilha, caminhos, ponteEm, bloqueioMar } from '../src/mapa/relevo.js'
import { mar, lancamento, vigilia, lanternas, saltos, argolas, aros, partidas, construcoes,
  gruta, paredeGruta, tetoRochas, arcoBosque, entradaCripta, leitoCachoeira } from '../src/mapa/lugares.js'

const mundo=criarMundo(new Scene())
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const reservas=[...argolas,...argolas.map(a=>a.destino),...saltos.flat(),...aros,lancamento,vigilia,
  arcoBosque,entradaCripta,...lanternas.map(([x,z])=>({x,z})),...mundo.luzes,...mundo.segredos]
const terra=MARCAS.filter(m=>m.forma==='urso'||m.forma==='raposa')
const arcos=MARCAS.filter(m=>m.forma==='golfinho')

it('três marcas por forma, pistas progressivas sem revelar o lugar',()=>{
  expect(new Set(TOTENS.map(t=>t.forma)).size).toBe(4)
  expect(new Set(MARCAS.map(m=>m.id)).size).toBe(12)
  for(const t of TOTENS) expect(MARCAS.filter(m=>m.forma===t.forma)).toHaveLength(3)
  for(const m of MARCAS) {
    expect(m.adivinha.length).toBeLessThanOrEqual(110)
    expect(m.adivinha).not.toMatch(/urso|raposa|golfinho|falcão|porto|jardim|enseada|bosque|recife|cripta|fenda|santuário/i)
    expect(new Set(m.dicas).size).toBe(3)
    expect(m.dicas.join(' ')).not.toMatch(/\d/)
  }
})

it('dez pontos em terra firmes, fora das trilhas, casas, provas, pesca e veículos',()=>{
  const todos=[...TOTENS,...terra]
  for(const p of todos){
    const {x,z}=p,y=piso(x,z)
    if(p.id) expect(p.y).toBe(y)
    expect(trilha(x,z).dist).toBeGreaterThan(1.8)
    expect(terreno(x,z,caminhos)).toBeGreaterThan(1.8)
    expect(construcoes.every(c=>dist(c,p)>c.teto[0])).toBe(true)
    expect(Object.values(ORIGENS).every(v=>dist(v,p)>DIST_ENTRAR+1.6)).toBe(true)
    expect(reservas.every(q=>dist(p,q)>2)).toBe(true)
    expect(todos.every(q=>p===q || dist(p,q)>3.2)).toBe(true)
    for(let i=-7;i<=7;i++)for(let k=-7;k<=7;k++){
      if(i*i+k*k>49) continue
      const a=x+i/10,b=z+k/10,h=piso(a,b)
      if(h<.85 || Math.abs(h-y)>.23 || mundo.solo(a,b)!==h || mundo.obstaculo(a,b)
        || ponteEm(a,b)||gruta(a,b)||paredeGruta(a,b)||leitoCachoeira(a,b))
        throw Error('Piso ocupado ou inclinado em '+[x,z,a,b,h,y])
    }
  }
})

it('chega a pé desde a praça ou o ponto de partida da ilha, sem salto',()=>{
  for(const p of [...TOTENS,...terra]){
    const inicio=partidas.get(p.z< -40?'enseada':p.x< -12?'bosque':p.x>12?'jardim':'prado')
    const m=new Travessia(mundo.obstaculo,mundo.solo,mundo.rocha)
    m.mudarArea(null,inicio,Math.PI)
    for(let k=0;k<400 && dist(m.pos,p)>.24;k++){
      const d=dist(m.pos,p)
      m.passo(1/60,{x:(p.x-m.pos.x)/d,z:(m.pos.z-p.z)/d},0)
      if(m.nadando || !m.noChao) throw Error('Perdeu o chão em '+[m.pos.x,m.pos.z])
    }
    expect(dist(m.pos,p)).toBeLessThan(.25)
  }
})

function livre(x,z,minimo) {
  if(terreno(x,z)>mar.superficie-minimo || ponteEm(x,z) || tetoRochas(x,z)
    || mundo.obstaculo(x,z) || mundo.rocha(x,z,-minimo,3) || bloqueioMar(x,-minimo,z))
    throw Error('Sem folga em '+[x,z])
}

it('arcos têm profundidade de aproximação e saída em todas as direções',()=>{
  expect(arcos).toHaveLength(3)
  for(const m of arcos){
    expect(m.y-mar.superficie).toBeGreaterThanOrEqual(.7)
    expect(m.y-mar.superficie).toBeLessThanOrEqual(1.2)
    for(let u=-31;u<=31;u++)for(let v=-31;v<=31;v++)if(u*u+v*v<=31**2)
      livre(m.x+u/10,m.z+v/10,1.5)
  }
})

it('corredores inteiros de voo e suas pontas têm três metros de folga',()=>{
  for(const {penas} of MARCAS.filter(m=>m.forma==='falcao')){
    expect(penas).toHaveLength(8)
    const a=penas[0], b=penas[7], d=dist(a,b), u=(b.x-a.x)/d,v=(b.z-a.z)/d
    for(const [k,p] of penas.entries()){
      expect(p.y).toBe(mar.superficie+.75)
      expect(dist(a,p)).toBeCloseTo(d*k/7,8)
      if(k) {
        expect(dist(p,penas[k-1])).toBeGreaterThanOrEqual(4)
        expect(dist(p,penas[k-1])).toBeLessThanOrEqual(6)
      }
    }
    for(let s=-3.2;s<d+3.2;s+=.2)for(let w=-3.2;w<3.21;w+=.2){
      if(Math.hypot(w,Math.max(0,-s,s-d))>3.2)continue
      const x=a.x+u*s-v*w,z=a.z+v*s+u*w
      if(Math.hypot(x,(z+27)*.94)>=50 || reservas.some(p=>dist(p,{x,z})<1.6)) throw Error('Limite em '+[x,z])
      livre(x,z,.1)
    }
  }
})


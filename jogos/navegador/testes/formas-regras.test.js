import { expect, it } from 'vitest'
import { FORMAS, Formas, MARCAS, TOTENS, TEXTOS } from '../src/formas/regras.js'

const terra={x:0,y:1,z:0,noChao:true}
const ar={...terra,noChao:false}
const agua={...ar,nadando:true,y:-.45}
const tipos=lista=>lista.map(e=>e.tipo)
const marcas=f=>MARCAS.filter(m=>m.forma===f)
function virar(j,f,e) {
  j.soltar()
  expect(j.trocar(e).ok).toBe(true)
  j.passo(.33,e)
  if (f==='raposa') { j.trocar(e); j.passo(.33,e) }
  expect(j.forma).toBe(f)
}

it('trocas de chão, salto e asa respeitam 0,33 s e o pouso',()=>{
  const j=new Formas(null)
  expect(Object.keys(FORMAS)).toEqual(['urso','raposa','golfinho','falcao'])
  for (const f of ['urso','raposa','menino']) {
    expect(j.trocar(terra)).toMatchObject({ok:true,forma:f})
    expect(tipos(j.passo(.32,terra))).toEqual([f==='menino'?'voltou':'virou'])
    expect(j.trocar(terra).ok).toBe(false)
    expect(j.passo(.01,terra)).toEqual([])
    expect(j.troca).toBe(1)
  }
  for(const voando of [false,true]) {
    virar(j,'falcao',{...ar,voando})
    expect(j.trocar(ar).forma).toBe('menino')
    expect(tipos(j.passo(.33,ar))).toEqual(['voltou'])
    virar(j,'falcao',{...ar,voando})
    expect(tipos(j.passo(.01,terra))).toEqual(['voltou'])
    expect(j.forma).toBe('menino')
  }
  for(const forma of ['urso','raposa']) {
    virar(j,forma,terra)
    j.passo(.1,ar)
    expect(j.forma).toBe(forma)
    expect(tipos(j.passo(.1,agua))).toEqual(['voltou'])
  }
  virar(j,'golfinho',agua)
  expect(j.trocar(agua).forma).toBe('menino')
  virar(j,'golfinho',agua)
  j.passo(.1,ar)
  expect(j.forma).toBe('golfinho')
  expect(tipos(j.passo(.1,terra))).toEqual(['voltou'])
})

it('recusas com motivo, sem comer o F do mapa',()=>{
  const j=new Formas(null)
  for(const k of ['fase','veiculo','pesca','mira','golpe','galeria','gruta']){
    const e=k==='gruta'?{...ar,gruta:true}:k==='galeria'?{...terra,galeria:{}}:{...terra,ocupado:k}
    expect(j.trocar(e)).toEqual({ok:false,forma:'menino',motivo:k})
    expect(j.passo(.1,e)[0]).toMatchObject({tipo:'recusa',texto:TEXTOS[k]})
    expect(j.agir(e)).toEqual({usou:false,eventos:[]})
  }
  virar(j,'urso',{...terra,gruta:true})
  expect(j.agir({...terra,...marcas('urso')[0],ocupado:true}).usou).toBe(false)
  j.soltar()
  expect(j).toMatchObject({forma:'menino',penas:null,perto:null,troca:1,faro:0})
})

it('cada totem começa pela adivinha e avança para a próxima marca',()=>{
  const j=new Formas(null)
  for(const t of TOTENS){
    const m=marcas(t.forma)[0], e={...terra,...t}
    j.passo(.1,e)
    expect(j.perto).toMatchObject({tipo:'totem',id:m.id,forma:t.forma})
    for(const texto of [m.adivinha,...m.dicas]) {
      expect(j.agir(e).eventos[0]).toMatchObject({tipo:'adivinha',texto})
    }
  }
  const [m,outra]=marcas('urso'), e={...terra,...m}
  expect(tipos(j.agir(e).eventos)).toEqual(['recusa'])
  expect(j.golpes(m.id)).toBe(0)
  virar(j,'urso',e)
  expect(j.agir({...e,z:e.z+1.61}).usou).toBe(false)
  for(let n=1;n<=3;n++){
    const r=j.agir(e)
    expect(j.golpes(m.id)).toBe(n)
    expect(tipos(r.eventos)).toEqual(n<3?['patada']:['patada','partiu','marca'])
  }
  expect(j.agir(e).usou).toBe(false)
  expect(j.agir({...terra,...TOTENS[0]}).eventos[0].texto).toBe(outra.adivinha)
})

it('faro mede só as marcas escondidas e compara tentativas',()=>{
  const j=new Formas(null), m=marcas('raposa')[0]
  const perto=d=>({...terra,...m,x:m.x+d})
  virar(j,'raposa',perto(14))
  expect(j.faro).toBe(0)
  j.passo(.1,perto(7))
  expect(j.faro).toBeCloseTo(.5)
  for(const [d,tipo] of [[6,'quente'],[4,'quente'],[6,'frio'],[1.11,'quente'],[1.09,'achou']]){
    expect(tipos(j.agir(perto(d)).eventos).slice(0,2)).toEqual(['cavou',tipo])
  }
  expect(j.faro).toBe(0)
  expect(j.feitas.size).toBe(1)
})

function lado(m,d,y=m.y) {
  return {...ar,x:m.x+d*Math.sin(m.giro),y,z:m.z+d*Math.cos(m.giro)}
}
it('arco exige cruzar o disco no ar, mesmo entre dois quadros',()=>{
  for(const m of marcas('golfinho')){
    const j=new Formas(null)
    virar(j,'golfinho',{...lado(m,-2,-.45),nadando:true})
    for(const e of [lado(m,2,-.25),lado(m,2,2),lado(m,-2,2),lado(m,-1)]) {
      expect(j.passo(.05,e)).toEqual([])
    }
    expect(tipos(j.passo(.05,lado(m,1)))).toEqual(['arco','marca'])
    expect(j.passo(.05,lado(m,-1))).toEqual([])
  }
})

it('oito penas na mesma passada, volta após falha, aceita o sentido inverso',()=>{
  const j=new Formas(null), m=marcas('falcao')[0], p=m.penas.map(a=>({...ar,...a}))
  virar(j,'falcao',ar)
  expect(tipos(j.passo(.05,p[0]))).toEqual(['pena'])
  expect(j.penas.apanhadas.has(0)).toBe(true)
  expect(tipos(j.passo(.05,{...p[0],y:3.01}))).toEqual(['falhou'])
  j.passo(1.49,p[0])
  expect(j.penas).not.toBeNull()
  j.passo(.01,{...p[0],y:4})
  expect(j.penas).toBeNull()
  j.passo(.05,p[0])
  expect(tipos(j.passo(.05,{...p[2],z:p[2].z+5}))).toEqual(['falhou'])
  j.passo(1.5,{...p[7],y:5})
  const eventos=p.reverse().flatMap(e=>j.passo(.1,e))
  expect(eventos.filter(e=>e.tipo==='pena').map(e=>e.n)).toEqual([1,2,3,4,5,6,7,8])
  expect(tipos(eventos).slice(-2)).toEqual(['passada','marca'])
  expect(j.penas).toBeNull()
})

function completar(j) {
  const eventos=[]
  for(const m of MARCAS){
    if(j.feitas.has(m.id))continue
    const e={...terra,...m}
    if(m.forma==='golfinho') {
      virar(j,m.forma,{...lado(m,-3,-.4),nadando:true})
      eventos.push(...j.passo(.1,lado(m,-1)),...j.passo(.1,lado(m,1)))
    } else if(m.forma==='falcao') {
      virar(j,m.forma,{...ar,...m.penas[0],y:4})
      for(const p of m.penas) eventos.push(...j.passo(.1,{...ar,...p}))
    } else {
      virar(j,m.forma,e)
      for(let i=0;i<(m.forma==='urso'?3:1);i++) eventos.push(...j.agir(e).eventos)
    }
  }
  return eventos
}
it('doze marcas, quatro pelagens e uma festa por gravação',()=>{
  const dados=new Map(), salvar={getItem:k=>dados.get(k),setItem:(k,v)=>dados.set(k,v)}
  const j=new Formas(salvar)
  const eventos=completar(j)
  expect(eventos.filter(e=>e.tipo==='marca').map(e=>e.id)).toEqual(MARCAS.map(m=>m.id))
  expect(tipos(eventos).filter(t=>t==='dourada')).toHaveLength(4)
  expect(tipos(eventos).filter(t=>t==='festa')).toHaveLength(1)
  expect([...dados.keys()]).toEqual(['formas-mapa-v1'])
  const outro=new Formas(salvar)
  expect(outro.feitas).toEqual(j.feitas)
  expect(Object.keys(FORMAS).every(f=>outro.dourada(f))).toBe(true)
  expect(outro.golpes(marcas('urso')[0].id)).toBe(3)
  expect(completar(outro)).toEqual([])
  expect(outro.passo(.1,terra)).toEqual([])
})

it('dados estragados, leitura e gravação bloqueadas mantêm o mapa jogável',()=>{
  const falha=()=>{throw Error('bloqueado')}
  for(const valor of ['','{','42','null','[false,"estranho"]', '{}']) {
    const j=new Formas({getItem:()=>valor,setItem:falha})
    expect(j.feitas.size).toBe(0)
    expect(completar(j).at(-1).tipo).toBe('festa')
  }
  expect(completar(new Formas({getItem:falha,setItem:falha})).at(-1).tipo).toBe('festa')
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  try {
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get:falha})
    expect(new Formas().feitas.size).toBe(0)
  } finally {
    if(original) Object.defineProperty(globalThis,'localStorage',original)
    else delete globalThis.localStorage
  }
})


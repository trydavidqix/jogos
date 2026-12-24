import { describe, test, expect } from 'vitest'
import { JogoFase5, apoio } from '../src/fase5/jogo.js'
import { ARCO, CONCHINHAS, FIM, GOLPES, LANTERNA, MEIA, MOLINETE, OBSTACULOS,
  TESOUROS, TORRE, TRECHOS, VAOS, VOLTAS, altura, pertoFuga } from '../src/fase5/plano.js'

const { abs, hypot, sin, cos, atan2, PI }=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)

const riscos=[
 ...OBSTACULOS,...GOLPES.map(a=>({...a,tipo:'golpe'})),
 ...VAOS.map(([s,fim])=>({tipo:'vao',s,fim}))
].sort((a,b)=>a.s-b.s)

function piloto(j) {
  const c=j.corrida,s=c.s,v=c.velocidade
  const proximo=riscos.find(a=>(a.fim??a.s)>s)
  const lado=riscos.find(a=>(a.fim??a.s)>s && (a.tipo==='desviar'||a.tipo==='golpe'||a.tipo==='vao'))
  const alvo=!lado||lado.tipo==='vao'?0:-Math.sign(lado.lado)*1.13
  const d=alvo-c.lado-c.lateral*.06
  const e={x:abs(d)<.12?0:Math.sign(d)*(c.trecho.camera==='frente'?-1:1)}
  if(!proximo || !v) return e
  const {tipo,s:onde}=proximo
  const falta=(onde-s)/v
  if (tipo==='deslizar' && falta<.35) e.deslizar=true
  if (tipo==='saltar' && falta<.38 && j.mov.noChao) e.saltar=true
  if (tipo==='vao') {
    if (falta>0 && falta<.19 && j.mov.noChao) e.saltar=true
    if ((proximo.fim-onde>3 || j.ajuda) && !j.mov.noChao && c.duplo && j.mov.vy< -2.05) e.saltar=true
  }
  return e
}

function partida(hz=60) {
  const j=new JogoFase5(),m=j.mov,p=m.pos
  const passo=(entrada={})=>j.passo(1/hz,entrada,0)
  const esperar=(tempo,e)=>{ for(let i=0;i<Math.round(tempo*hz);i++) passo(e) }
  const total=id=>j.eventos.filter(e=>e.tipo===id).length
  function ate(cond,entrada=()=>({}),limite=10) {
    for(let i=0;i<limite*hz;i++) {
      if(cond()) return
      passo(entrada())
    }
    throw Error(`Parou em ${j.modo} s=${j.corrida.s} x=${p.x} z=${p.z} (${j.pisadas} pisadas)`)
  }
  function ir(a,r=.25) {
    ate(()=>dist(a,p)<r,()=>{
      const rumo=Math.round(atan2(a.x-p.x,p.z-a.z)*4/PI)*PI/4
      return {x:Math.round(sin(rumo)),z:Math.round(cos(rumo))}
    },40)
    esperar(.2)
  }
  function vila(explorar=false) {
    if(explorar) for(const c of CONCHINHAS) ir(c)
    ir(MOLINETE,2)
    passo({agir:true})
    if(!explorar) passo({saltar:true})
    ate(()=>j.modo==='fuga')
  }
  function torre() {
    ir(TORRE)
    ir(LANTERNA,1.7)
    passo({agir:true})
    ir(TORRE)
    for(let n=0;n<3;n++) {
      ate(()=>j.pinca.fase==='aviso')
      ir(j.pinca,.78)
      ate(()=>j.pinca.fase==='presa')
      passo({saltar:true})
      ate(()=>j.pisadas===n+1)
      esperar(.75)
    }
    ate(()=>j.juntoArco || j.arco===1)
    ir(ARCO,1.9)
    passo({agir:true})
  }
  return {j,p,m,passo,esperar,total,ate,ir,vila,torre}
}

function errar(j,falhas) {
  const e=piloto(j),c=j.corrida
  const proximo=riscos.find(a=>(a.fim??a.s)>c.s)
  if (!proximo || falhas.has(proximo.s)) return e
  if (proximo.tipo==='vao'||proximo.tipo==='saltar') e.saltar=false
  if (proximo.tipo==='deslizar') e.deslizar=false
  if (proximo.tipo==='golpe'||proximo.tipo==='desviar') {
    const d=proximo.lado-c.lado-c.lateral*.06
    e.x=abs(d)<.12?0:Math.sign(d)*(c.trecho.camera==='frente'?-1:1)
  }
  return e
}
function errosDaFuga(j) {
  const falhas=new Set()
  j.ouvir(e=>{
    if (e.tipo==='agarra' || e.tipo==='tropeca') {
      const atingido=riscos.filter(a=>a.s<=j.corrida.s).at(-1)
      if(atingido) falhas.add(atingido.s)
    }
  })
  return falhas
}

describe.each([30,240])('Forte a %i Hz',hz=>{
  test('do cais a Valdora só com oito direções e teclas, sem errar',()=>{
    const {j,ate,vila,torre,total}=partida(hz)
    vila(true)
    const inicio=j.tempo, avisos=new Map(),tempos=[]
    let perto=Infinity,longe=0,amostra=-1
    j.ouvir(e=>{
      if(e.tipo==='golpe') tempos.push(j.tempo-avisos.get(e.indice))
    })
    ate(()=>j.modo==='pe',()=>{
      for(const a of j.tentaculos) if(!avisos.has(a.id)) avisos.set(a.id,j.tempo)
      if(j.corrida.s-amostra>=1) {
        const {x,z}=j.polvo,d=pertoFuga(x,z).d
        if(altura(x,z)>0) throw Error('Polvo em terra')
        perto=Math.min(perto,d);longe=Math.max(longe,d)
        amostra=j.corrida.s
      }
      return piloto(j)
    },110)
    const duracao=j.tempo-inicio
    expect(j.corrida.s).toBe(FIM)
    expect(perto).toBeGreaterThanOrEqual(14)
    expect(longe).toBeLessThanOrEqual(24)
    expect(tempos).toHaveLength(GOLPES.length)
    for(const t of tempos) expect(abs(t-1.1)).toBeLessThan(.055)
    expect(j.eventos.filter(e=>e.tipo==='trecho').map(e=>e.id)).toEqual(TRECHOS.map(t=>t.id))
    expect(total('tropeca')+total('agarra')).toBe(0)
    expect(total('desliza')).toBe(OBSTACULOS.filter(a=>a.tipo==='deslizar').length)
    expect(j.conchinhas.size).toBe(CONCHINHAS.length)
    expect(j.tesouros.size).toBe(TESOUROS.length)
    torre()
    expect(total('pisada')).toBe(3)
    expect(j.terminada).toBe(true)
    expect(j.sol).toBe(1)
    expect(j.polvo.humor).toBe('calmo')
    for(const tipo of ['molinete','acorda','corre','torre','lanterna','solta','arco','fim']) expect(total(tipo)).toBe(1)
    console.log(`Sem erros, ${hz} Hz, percurso ${j.tempo.toFixed(2)} s, fuga ${duracao.toFixed(2)} s`)
  })

  test('erra de propósito cada obstáculo, golpe e vão, recomeça e chega ao arco',()=>{
    const {j,ate,vila,torre,total}=partida(hz)
    vila(true)
    const inicio=j.tempo, falhas=errosDaFuga(j)
    let queda,maior=0,ajudou=false
    j.ouvir(e=>{
      if(e.tipo==='agarra') queda=j.tempo
      if(e.tipo==='volta') {
        maior=Math.max(maior,j.tempo-queda)
        expect(j.corrida.s).toBe(VOLTAS[e.indice])
        expect(apoio(j.corrida.s)).not.toBeNull()
      }
    })
    ate(()=>j.modo==='pe',()=>{
      if(j.ajuda && j.corrida.velocidade>4 && j.corrida.velocidade<5) ajudou=true
      return errar(j,falhas)
    },600)
    const duracao=j.tempo-inicio
    expect(falhas).toEqual(new Set(riscos.map(a=>a.s)))
    expect(total('tropeca')).toBe(OBSTACULOS.length)
    expect(total('agarra')).toBeGreaterThan(VAOS.length+GOLPES.length)
    expect(total('volta')).toBe(total('agarra'))
    expect(maior).toBeLessThan(2.5)
    expect(ajudou).toBe(true)
    torre()
    expect(j.terminada).toBe(true)
    console.log(`Com erros, ${hz} Hz, percurso ${j.tempo.toFixed(2)} s, fuga ${duracao.toFixed(2)} s`)
  })
})

test('salta duas vezes a pé sem abrir a asa, respeita a borda e pode reiniciar',()=>{
  const {j,passo,esperar,total,m,p}=partida()
  passo({saltar:true})
  esperar(.25);passo({saltar:true})
  esperar(.13);passo({saltar:true})
  expect(total('salto')).toBe(2)
  expect(m.asa).toBe(false)
  esperar(6,{z:-1,correr:true})
  expect(p.y).toBeGreaterThan(.4)
  expect(m.bloqueado(p.x,p.z,p.y)).toBe(false)
  j.reiniciar()
  expect(j.mov).toBe(m)
  expect(j.modo).toBe('pe')
  expect(j.tempo).toBe(0)
})

test('pula a cena, inverte A/D de frente e aceita o salto depois da borda',()=>{
  const {j,vila,esperar,passo,ate}=partida()
  vila()
  expect(j.modo).toBe('fuga')
  esperar(.5,{x:-1})
  expect(j.corrida.lado).toBe(MEIA)
  ate(()=>j.corrida.s>97.55,()=>j.corrida.s>94?{}:piloto(j),22)
  expect(j.mov.noChao).toBe(false)
  passo({saltar:true})
  expect(j.mov.vy).toBeGreaterThan(0)
  expect(j.corrida.duplo).toBe(true)
  esperar(.25)
  passo({saltar:true})
  expect(j.corrida.duplo).toBe(false)
  ate(()=>j.mov.noChao,undefined,2)
  expect(j.corrida.s).toBeGreaterThan(99.7)
})

test('não vence a torre por contato lateral nem segurando F',()=>{
  const {j,ate,vila,ir,esperar}=partida()
  vila()
  ate(()=>j.modo==='pe',()=>piloto(j),110)
  ir(LANTERNA,1.8)
  esperar(1.2,{agir:true})
  ir(j.pinca,.75)
  esperar(8,{agir:true})
  expect(j.pisadas).toBe(0)
  expect(j.arco).toBe(0)
  expect(j.terminada).toBe(false)
})
test('Espaço pouco antes de pousar fica guardado mesmo depois do salto duplo',()=>{
  const {j,m,vila,passo,ate,esperar,total}=partida(30)
  vila()
  passo({saltar:true})
  esperar(.3)
  passo({saltar:true})
  ate(()=>m.vy<0 && j.corrida.altura<.65)
  expect(m.noChao).toBe(false)
  expect(j.corrida.duplo).toBe(false)
  passo({saltar:true})
  ate(()=>total('salto')===3,undefined,.15)
  expect(m.vy).toBeGreaterThan(0)
  expect(j.corrida.duplo).toBe(true)
})

test('R no passadiço traz o polvo junto, preserva tesouros e deixa o primeiro golpe jogável',()=>{
  const {j,vila,passo,ate,total}=partida()
  vila()
  ate(()=>j.corrida.s>78,()=>piloto(j),25)
  const ganhos=j.tesouros.size
  passo({repor:true})
  expect(j.corrida.s).toBe(VOLTAS[1])
  expect(j.tentaculos).toHaveLength(0)
  const p={...j.polvo}
  passo()
  expect(dist(p,j.polvo)).toBeLessThan(.1)
  ate(()=>j.corrida.s>82,()=>piloto(j))
  expect(total('agarra')).toBe(0)
  expect(j.tesouros.size).toBe(ganhos)
  expect(total('voltar')).toBe(1)
})

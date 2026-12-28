import { expect, test } from 'vitest'
import { A_PE } from '../src/heroi/controlo.js'
import * as T from 'three'
import { JogoFase1 } from '../src/fase1/jogo.js'
import { criarSonsFase1 } from '../src/fase1/hud.js'
import { existsSync } from 'node:fs'
import { criarAgua } from '../src/fase1/agua.js'
import { altura, TRILHA, MIRANTE, CRISTAL, PEDRAS, ARGOLAS, INICIO, PALCO, VENTO } from '../src/fase1/plano.js'

function partida(opcoes, ritmo=1) {
  const j=new JogoFase1(opcoes),m=j.mov,p=m.pos
  const toques=[], niveis={}
  const sons=criarSonsFase1({
    ajustar(volumes) {
      for(const [nome,v] of Object.entries(volumes)) niveis[nome]=Math.max(niveis[nome]??0,v)
    },
    tocar(nome) { toques.push({nome,modo:j.modo}) }
  })
  sons.atualizar(j,0)
  function passo(e={}) {
    j.passo(1/60,{segurarSalto:!!e.saltar,...e},0)
    sons.atualizar(j,1/60)
  }
  function esperar(t,e) { for(let i=0;i<60*t;i++) passo(e) }
  function ir(x,z,saltar=false) {
    for(let i=0;i<720;i++) {
      const dx=x-p.x,dz=p.z-z,d=Math.hypot(dx,dz)
      if (d<.17) { esperar(.25);return }
      passo({x:ritmo*dx/d,z:ritmo*dz/d,saltar:i===0 && saltar})
    }
    throw Error(`Travou em ${p.x}, ${p.z} a caminho de ${x}, ${z}`)
  }
  return {j,m,p,passo,esperar,ir,sons,toques,niveis}
}

// Guarda a referência cronometrada de 3 m/s pelo analógico e testa também o trote pleno.
test.each([[true,3],[true,null],[false,null]])('do início ao fim só por entradas, praça primeiro = %s, referência = %s',(praca,vel)=>{
  const {j,m,p,passo,esperar,ir,toques,niveis}=partida(undefined,vel?vel/A_PE.andar:1)
  expect(j.objetivo.id).toBe('raposa')
  if (praca) {
    // Desvio para olhar o mar.
    for(const a of [[-12,52],[-25,51],[-36,50],[-25,51],[-12,52],[0,54]]) ir(...a)
  }
  for(const a of TRILHA.slice(1,5)) {
    ir(...a)
    if (praca && a[1]===34) esperar(3.2)
  }
  expect(j.feitos.has('raposa')).toBe(praca)
  for(const [i,a] of PEDRAS.entries()) {
    ir(a.x,a.z,i>0)
    esperar(.36)
    expect(Math.hypot(p.x-a.x,p.z-a.z)).toBeLessThan(a.r)
    expect(p.y).toBeCloseTo(Math.max(a.y,altura(p.x,p.z)))
  }
  ir(-6,-.6,true)
  expect(j.feitos.has('pedras')).toBe(true)
  for(const a of TRILHA.slice(6,14)) {
    ir(...a)
    if (praca && a[1]===-35.2) {
      // Visita à cascata antes de escalar.
      for(const b of [[16,-34.5],[23,-34],[27,-34],[20,-34],[10,-35.2]]) ir(...b)
    }
  }
  expect(j.feitos.has('raizes')).toBe(true)
  ir(CRISTAL.x,CRISTAL.z)
  expect(j.feitos.has('cristal')).toBe(true)
  ir(MIRANTE.x,MIRANTE.z)
  passo({saltar:true,z:-1})
  for(let i=0;i<48&&!m.podePlanar;i++) passo({z:-1,segurarSalto:true})
  expect(m.vy).toBeLessThan(0)
  passo({saltar:true,z:-1})
  expect(m.vy).toBeLessThanOrEqual(0)
  expect(j.modo).toBe('planar')
  const correntes=new Set()
  for(let i=0;i<1200&&!m.noChao;i++) {
    passo()
    for(const v of VENTO) if(Math.hypot(p.x-v.x,p.z-v.z)<v.r && m.vy>0) correntes.add(v)
    expect(m.bloqueado(p.x,p.z,p.y)).toBe(false)
  }
  expect(correntes.size).toBe(VENTO.length)
  expect(j.argolas.size).toBe(ARGOLAS.length)
  expect(j.terminada).toBe(praca)
  if (vel) expect(j.tempo).toBeGreaterThan(110)
  else if(praca) expect(j.tempo).toBeLessThan(110)
  esperar(4)
  expect(j.terminada).toBe(true)
  expect(j.eventos.filter(e=>e.tipo==='fim')).toHaveLength(1)
  expect(j.eventos.some(e=>e.tipo==='voltar')).toBe(false)
  const total=nome=>toques.filter(t=>t.nome===nome).length
  for(const nome of ['cristal','raposa','asa','expedition-complete']) expect(total(nome),nome).toBe(1)
  expect(total('aro')).toBe(ARGOLAS.length)
  expect(total('raizes')).toBe(7)
  expect(total('pedra')).toBeGreaterThan(0)
  expect(toques.every(t=>t.modo!=='planar'||['asa','aro'].includes(t.nome))).toBe(true)
  if(praca) {
    for(const nome of ['bosque','cachoeira','riacho','porto','ceu']) expect(niveis[nome],nome).toBeGreaterThan(.28)
  }
  j.reiniciar()
  expect(j.mov).toBe(m)
  expect(m.pos).toMatchObject({x:INICIO.x,z:INICIO.z})
  expect([j.feitos.size,j.argolas.size,j.tempo,m.saltos]).toEqual([0,0,0,0])
  expect(j.terminada).toBe(false)
  expect(j.eventos).toEqual([{tipo:'inicio'}])
})

test('cilindro e caixa fina girada bloqueiam inclusive correndo e pulando',()=>{
  for(const volume of [{r:.75},{hx:7,hz:.025,rot:.4}]) {
    const {p,passo}=partida({colisores:[{x:0,z:53,y0:0,y1:8,...volume}]})
    for(let i=0;i<100;i++) {
      passo({z:1,correr:true,saltar:i===16})
      const d=volume.r ? Math.hypot(p.x,p.z-53)-volume.r :
        p.x*Math.sin(.4)+(p.z-53)*Math.cos(.4)-volume.hz
      expect(d).toBeGreaterThan(.209)
    }
  }
})

test('sobe no palco com salto, sem atravessar a lateral',()=>{
  const {m,p,esperar}=partida()
  m.colocar({x:0,z:40})
  esperar(3.4/m.andar,{z:1})
  expect(Math.hypot(p.x,p.z-PALCO.z)).toBeGreaterThan(PALCO.r+.209)
  esperar(1/60,{saltar:true,z:1})
  esperar(.64,{z:1})
  esperar(.36)
  expect(p.z).toBeLessThan(PALCO.z+PALCO.r)
  expect(p.y).toBeCloseTo(altura(0,PALCO.z)+PALCO.h)
})

test('o paredão fora das raízes bloqueia e a asa fecha no ar',()=>{
  const {m,p,passo,esperar,j}=partida()
  m.colocar({x:5,z:-35})
  esperar(2,{z:1,correr:true})
  expect(p.z).toBeGreaterThan(-38)
  expect(j.feitos.size).toBe(0)
  passo({saltar:true})
  esperar(.16)
  passo({saltar:true})
  expect(m.asa).toBe(false)
  m.colocar(MIRANTE)
  passo({saltar:true,z:-1})
  esperar(.46,{z:-1,segurarSalto:true})
  passo({planar:true})
  expect(m.asa).toBe(true)
  passo({saltar:true})
  expect(m.asa).toBe(false)
})

test('riacho reduz o passo e o mar devolve à margem seca',()=>{
  const {m,p,j,esperar}=partida()
  m.colocar({x:-17,z:7.5})
  esperar(.7,{x:1})
  expect(j.modo).toBe('agua')
  expect(m.velocidade).toBeLessThan(1.1)
  m.colocar({x:-33,z:15})
  esperar(.4)
  for(let i=0;i<480&&!j.eventos.some(e=>e.tipo==='voltar');i++) j.passo(1/60,{x:-1,correr:true})
  expect(j.eventos.at(-1).tipo).toBe('voltar')
  expect(p.y).toBeGreaterThan(.45)
  expect(p.x).toBeLessThan(-33)
  expect(j.modo).toBe('pe')
  esperar(.6,{x:1})
  j.passo(1/60,{voltar:true})
  expect(p).toMatchObject({x:j.seguro.x,z:j.seguro.z})
})

test('96 pontos com semente fixa têm saída a pé',()=>{
  const {m,p,esperar}=partida()
  let s=142
  const sorte=()=> (s=Math.imul(s,1664525)+1013904223>>>0)/4294967296
  for(let n=0;n<96;) {
    const x=98*sorte()-39,z=120*sorte()-60,y=altura(x,z)
    if(m.bloqueado(x,z,y)||y<.45) continue
    n++
    let saiu=false
    for(let i=0;i<12 && !saiu;i++) {
      m.colocar({x,y,z})
      const a=i*Math.PI/6
      esperar(.55,{x:Math.cos(a),z:Math.sin(a)})
      saiu=Math.hypot(p.x-x,p.z-z)>.35
    }
    expect(saiu,`preso em ${x}, ${z}`).toBe(true)
  }
})

test('água respeita o orçamento incluindo as instâncias do leito',()=>{
  const a=criarAgua(T)
  a.atualizar(1,new T.PerspectiveCamera())
  let chamadas=0,triangulos=0
  a.grupo.traverse(o=>{
    if(!o.geometry) return
    chamadas++
    if(o.isMesh) triangulos+=(o.geometry.index??o.geometry.attributes.position).count*(o.count??1)/3
  })
  expect(chamadas).toBeLessThanOrEqual(12)
  expect(triangulos).toBeLessThanOrEqual(150000)
})

test('terra, folhas, água rasa e madeira mudam com o chão e param junto com o menino',()=>{
  const {m,j,toques,esperar,sons}=partida()
  for (const [x,z,nome] of [[0,55,'terra'],[30,30,'folhas'],[-17,7.5,'poca'],[0,35,'madeira']]) {
    m.colocar({x,z,y:m.piso(x,z)})
    toques.length=0
    esperar(2.7/m.andar,{x:1}) // mesma faixa de piso, antes de entrar nas folhas
    expect(toques.at(-1)?.nome).toBe(nome)
    esperar(.5)
    toques.length=0
    esperar(2)
    expect(toques).toEqual([])
  }
  j.voltar()
  expect(toques.at(-1).nome).toBe('fall-return')
  sons.desligar()
  j.reiniciar()
  expect(toques).toHaveLength(1)
})

test('os novos efeitos de som estão no pacote local',()=>{
  for (const nome of ['terra','folhas','raizes','asa','riacho']) {
    expect(existsSync(new URL('../public/mapa/sons/'+nome+'.mp3',import.meta.url))).toBe(true)
  }
})

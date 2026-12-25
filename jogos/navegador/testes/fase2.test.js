import { expect, test } from 'vitest'
import * as P from '../src/fase2/plano.js'
import { criarSonsFase2 } from '../src/fase2/hud.js'
import { existsSync } from 'node:fs'
import * as T from 'three'
import { criarAgua } from '../src/fase2/agua.js'
import { JogoFase2 } from '../src/fase2/jogo.js'

test('o fio contorna a proteção antes de apontar para a varanda',()=>{
  const j=new JogoFase2()
  j.feitos.add('lagoa').add('cristal')
  j.lanternas=new Set(P.LANTERNAS.keys())
  j.roda=j.ponte=1
  Object.assign(j.mov.pos,{x:-29.4,z:-61.9})
  expect(j.objetivo).toMatchObject({x:-27,z:-59})
  Object.assign(j.mov.pos,{x:-27,z:-59})
  expect(j.objetivo).toMatchObject({x:P.MIRANTE.x,z:P.MIRANTE.z})
})

// O percurso só enxerga o estado publicado e só envia teclas. A câmera não gira.
function partida(opcoes,hz=60) {
  const j=new JogoFase2(opcoes),m=j.mov,p=m.pos
  const sons=[],roda=[],audio=criarSonsFase2({
    ajustar(niveis){roda.push(niveis['roda-corrente']>0)},
    tocar(nome){ sons.push(nome) }
  })
  audio.atualizar(j,0)
  function tick(e={}) {
    j.passo(1/hz,e,0)
    audio.atualizar(j,1/hz)
    if (m.bloqueado(p.x,p.z,p.y)) throw Error('Atravessou obstáculo em '+JSON.stringify(p))
  }
  function esperar(t,e){for(let i=0;i<Math.round(hz*t);i++)tick(e)}
  function ir(x,z,lim=.18) {
    for(let i=0;i<28*hz;i++) {
      const dx=x-p.x,dz=p.z-z
      if(Math.hypot(dx,dz)<lim){esperar(.18);return}
      const a=Math.round(Math.atan2(dx,dz)*4/Math.PI)*Math.PI/4
      tick({x:Math.round(Math.sin(a)),z:Math.round(Math.cos(a))})
    }
    throw Error(`Parou em ${p.x},${p.z} indo para ${x},${z}`)
  }
  function salto(x,z,lado) {
    tick({x,z,saltar:true,segurarSalto:true})
    for(let i=0;i<hz*6&&!m.noChao;i++)tick(lado?.())
    esperar(.18)
  }
  function acender(x,z) {
    ir(x,z,1.3)
    esperar(.3,{agir:true})
    tick()
  }
  const total=id=>j.eventos.filter(e=>e.tipo===id).length
  return {j,m,p,tick,esperar,ir,salto,acender,total,sons,roda}
}

test.each([true,false])('oito direções do início à varanda, com resinas = %s',todas=>{
  const {j,m,p,tick,esperar,ir,salto,acender,total,sons,roda}=partida()
  j.ouvir(()=>{ expect(j.objetivo.texto).toBeTruthy() })
  if(todas) {
    ir(-8,44);ir(8,33);acender(14,24)
    ir(19,17);acender(-3,13.5)
    ir(-20,22);acender(-15,29)
  } else {
    ir(0,39);ir(-15,31);tick({agir:true})
    acender(14,24);acender(-3,13.5)
  }
  expect(j.lanternas.size).toBe(3)
  expect(total('lanterna')).toBe(3)
  expect(j.objetivo.id).toBe('lagoa')
  ir(-2.5,8.5)
  function atravessar() {
    for(const [i,x] of [0,1,-1,1,-1,0,0].entries()) {
      salto(x,1,()=>!todas && (i===1 || i===3)?{x:-1,z:1}:{})
      expect(m.folha).toBe(i===6?-1:i)
    }
  }
  if(todas) {
    salto(0,1)
    salto(1,1)
    esperar(1)
    expect(j.nenufares[1].y).toBeLessThan(P.LAGOA.nivel)
    esperar(1.7)
    expect(total('voltar')).toBe(1)
    expect(p.z).toBeGreaterThan(7)
    ir(-2.5,8.5)
    atravessar()
    ir(-4.2,-13.7)
    for(const x of [0,0,1,-1,1,-1,0]) salto(x,-1)
    expect(p.z).toBeGreaterThan(7)
    ir(-2.5,8.5)
  }
  atravessar()
  expect(total('lagoa')).toBe(1)
  ir(-4.6,-18.5)
  salto(0,1,()=>!todas && (m.destino===P.COGUMELOS[1] || m.destino===P.COGUMELOS[2])?{x:1,z:1}:{})
  expect(total('cogumelo')).toBe(3)
  expect(p.y).toBeCloseTo(P.TOCO.y)
  ir(-14.5,-29.4)
  expect(total('cristal')).toBe(1)
  ir(-4,-31)
  if(todas){ir(5,-32);ir(18,-30)}
  ir(6,-34);ir(9.2,-36.6)
  for(const x of [1,1,0])salto(x,1)
  expect(total('cascata')).toBe(1)
  ir(12,-52)
  if(todas) ir(7,-57)
  else ir(10,-56)
  ir(6,-60)
  if(todas) ir(1,-66)
  else ir(-4,-64)
  ir(-5.5,-67.2,.9)
  esperar(1.3,{agir:true})
  expect(j.modo).toBe('agir')
  expect(roda.at(-1)).toBe(true)
  const parcial=j.roda
  ir(-7,-64)
  expect(j.roda).toBe(parcial)
  expect(roda.at(-1)).toBe(false)
  expect(j.modo).toBe('pe')
  if(todas) {
    // Tentativa de atravessar correndo antes de baixar a ponte.
    esperar(.5,{x:-1,correr:true})
    tick({saltar:true,x:-1,correr:true})
    esperar(1.6)
    expect(total('voltar')).toBe(2)
    expect(p.x).toBeGreaterThan(P.FENDA.x1)
    ir(6,-60);ir(12,-52);ir(12,-44)
    ir(12,-52);ir(6,-60);ir(-4,-64)
  }
  ir(-5.5,-67.2,.9)
  esperar(1.7,{agir:true})
  expect(j.roda).toBe(1)
  esperar(.7)
  expect(j.ponte).toBeCloseTo(.5)
  expect(m.piso(P.PONTE.x,P.PONTE.z)).toBeLessThan(P.FENDA.agua)
  esperar(.75)
  expect(m.piso(P.PONTE.x,P.PONTE.z)).toBe(P.PONTE.y)
  ir(-7,-64);ir(-20,-64)
  if(todas) { ir(-25,-62.6);ir(-9,-64);ir(-20,-64) }
  else ir(-26,-64)
  ir(-31,-60)
  expect(j.resinas.size).toBe(todas?P.RESINAS.length:0)
  expect(total('resina')).toBe(j.resinas.size)
  expect(j.terminada).toBe(true)
  for(const id of ['fim','roda','ponte','lanternas','cristal','cascata','lagoa']) expect(total(id)).toBe(1)
  expect(total('voltar')).toBe(todas?2:0)
  for (const [nome,n] of Object.entries({pavio:3,nenufar:total('nenufar'),trampolim:3,
    'ponte-baixar':1,cristal:1,resina:j.resinas.size,'expedition-complete':1})) {
    expect(sons.filter(s=>s===nome).length,nome).toBe(n)
  }
  expect(sons).toContain('passo-gruta')
  for(const nome of ['pavio','nenufar','trampolim','passo-gruta','roda-corrente','ponte-baixar','resina']) {
    expect(existsSync(new URL('../public/mapa/sons/'+nome+'.mp3',import.meta.url))).toBe(true)
  }
  j.reiniciar()
  expect(j.mov).toBe(m)
  expect([j.ponte,j.roda,j.feitos.size,j.lanternas.size,j.resinas.size,j.tempo]).toEqual([0,0,0,0,0,0])
  expect(j.terminada).toBe(false)
  expect(j.eventos).toEqual([{tipo:'inicio'}])
})

test.each([30,60,144])('erro na primeira folha, recuperação e novo salto a %i Hz',hz=>{
  const {m,p,ir,salto,esperar,total}=partida({},hz)
  ir(-2.5,8.5)
  salto(0,1)
  expect(m.folha).toBe(0)
  esperar(.6,{x:-1,correr:true})
  esperar(1)
  expect(total('voltar')).toBe(1)
  expect(p.z).toBeGreaterThan(7)
  ir(-2.5,8.5)
  salto(0,1)
  expect(m.folha).toBe(0)
})

test('limite, cilindro, caixa inclinada e teto',()=>{
  const {p,m,esperar,tick}=partida({colisores:[
    {x:0,z:53,r:.75,y0:1,y1:8},{x:7,z:49,hx:5,hz:.05,rot:.4,y0:0,y1:10}
  ]})
  esperar(1,{z:1,correr:true})
  expect(Math.hypot(p.x,p.z-53)).toBeGreaterThan(.959)
  m.colocar({x:7,z:51})
  esperar(.7,{z:1,correr:true})
  expect((p.x-7)*Math.sin(.4)+(p.z-49)*Math.cos(.4)).toBeGreaterThan(.259)
  m.colocar({x:12,z:-49})
  for(let i=0;i<80;i++) {
    tick({saltar:i===0})
    expect(p.y+1.25).toBeLessThan(P.GRUTA.teto)
  }
  m.colocar({x:0,z:61})
  esperar(1,{z:-1,correr:true})
  expect(p.z).toBeLessThanOrEqual(P.LIMITES.z1)
})

test('há saída a pé em 100 pontos de terra com semente fixa',()=>{
  const {m,p,esperar}=partida()
  let s=132
  const sorte=()=> (s=Math.imul(s,1664525)+1013904223>>>0)/4294967296
  for(let n=0;n<100;) {
    const x=80*sorte()-41,z=128*sorte()-67,y=P.altura(x,z)
    if(m.bloqueado(x,z,y)||y<.45||y>5||P.funda(x,z)) continue
    n++
    let saiu=false
    for(let i=0;i<8 && !saiu;i++) {
      m.colocar({x,y,z})
      const a=i*Math.PI/4
      esperar(.55,{x:Math.round(Math.cos(a)),z:Math.round(Math.sin(a))})
      saiu=Math.hypot(p.x-x,p.z-z)>.35
    }
    expect(saiu,`preso em ${x}, ${z}`).toBe(true)
  }
})

test('lagoa, poço, gruta e mar respeitam juntos o limite da água',()=>{
  const a=criarAgua(T)
  a.atualizar(2.5,new T.PerspectiveCamera())
  let chamadas=0,triangulos=0
  a.grupo.traverse(o=>{
    if(!o.geometry) return
    chamadas++
    if(o.isMesh) triangulos+=(o.geometry.index??o.geometry.attributes.position).count*(o.count??1)/3
  })
  expect(chamadas).toBeGreaterThan(0)
  expect(chamadas).toBeLessThanOrEqual(14)
  expect(triangulos).toBeLessThanOrEqual(150000)
})

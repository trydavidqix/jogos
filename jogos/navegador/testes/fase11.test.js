import { it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { mesa, colocar, completa, rodadas } from '../src/fase11/enigmas.js'
import { areas, CACA, LONGE, LEVA, RODADAS, TEMPO, distancia, altura, VAOS, PONTE, noVao } from '../src/fase11/plano.js'
import { mudarCalmo, padrao } from '../src/conforto/regras.js'
import { Viagem, estado, retomar } from '../src/fase11/viagem.js'
import { JogoFase11 } from '../src/fase11/jogo.js'
import { catalogo } from '../src/fase11/sons.js'

const dt=1/60
const ritmos=['passeio','aventura','desafio']
function partida(ritmo='aventura'){
  const p=padrao()
  p.iniciado=true;p.combate=p.pensamento=ritmo
  if(ritmo==='passeio')mudarCalmo(p,true)
  return new Viagem(new JogoFase11(),p,462010)
}
function recarregar(v) {
  const d=JSON.parse(JSON.stringify(estado(v)))
  const w=new Viagem(new JogoFase11(),v.p,0)
  expect(retomar(w,d)).toBe(true)
  expect(w.j.modo).toBe(d.modo)
  expect(w.j.travas).toBe(d.travas)
  expect(w.j.caca.marcas).toEqual(d.marcas)
  return w
}
const chave=f=>f.flat().join('')
function resolver(id,m,c) {
  const reflexo=id&&chave(c.figura.map(l=>[...l].reverse()))
  return c.opcoes.flatMap((o,i)=>(id ? chave(o)===reflexo :
    (o+m.qtd+c.passos)%(2*m.qtd)===c.alvo)?[i]:[])
}
function assimetrica(f) {
  const vistas=new Set()
  for(let i=0;i<4;i++){
    vistas.add(chave(f));vistas.add(chave([...f].reverse()))
    f=f.map((_,k)=>f.map(l=>l[k]).reverse())
  }
  return vistas.size===8
}

it.each([0,1])('mesa %i tem resposta única e sem repetição consecutiva',id=>{
  for(let n=1;n<=5;n++)for(let seed=0;seed<80;seed++)for(let r=0;r<rodadas(n);r++){
    const m=mesa(id,n,seed,r)
    if(m.alvo[0]===mesa(id,n,seed+1,r).alvo[0]||m.alvo[0]===mesa(id,n,seed,r+1).alvo[0])throw Error('repetição')
    for(const [k,c] of m.cartas.entries()){
      const valores=id?c.opcoes.map(chave):c.opcoes
      if(new Set(valores).size!==m.qtd)throw Error('opção repetida')
      if(id&&![c.figura,...c.opcoes].every(assimetrica))throw Error('simetria')
      const a=resolver(id,m,c)
      if(a.length!==1||a[0]!==m.alvo[k])throw Error('resposta ambígua')
      if(colocar(m,(a[0]+1)%m.qtd)!=='erro'||m.feitas.length!==k||!m.pista)throw Error('pista')
      colocar(m,a[0])
    }
    if(!completa(m))throw Error('sem saída')
  }
})

// O piloto enxerga só a direção e a distância atuais. Usa as mesmas teclas em todos os ritmos.
function dirigir(c,limite=15){
  const t=c.tornado,d=distancia(c,t),a=Math.atan2(t.x-c.x,t.z-c.z)-c.ang
  const erro=Math.atan2(Math.sin(a),Math.cos(a))
  return {x:Math.abs(erro)>.11?-Math.sign(erro):0,z:1,correr:d>31,agir:d<limite&&c.fase==='corre'}
}
it.each(ritmos)('percurso completo e retomada em cada modo jogável em %s',ritmo=>{
  let v=partida(ritmo)
  const modos=new Set(),eventos=[],batidas=[]
  const passo=(e={})=>{
    v.tempo(dt);v.passo(dt,e)
    eventos.push(...v.j.eventos)
    if(v.j.eventos.includes('passo'))batidas.push(v.j.tempo)
  }
  const rec=()=>{modos.add(v.j.modo);v=recarregar(v)}
  const ir=z=>{for(let i=0;i<800&&v.j.mov.pos.z>z;i++)passo({z:1,correr:true})}
  const enigma=id=>{
    passo({agir:true})
    expect(v.tela).toBe('mesa')
    for(let i=0;i<80&&v.tela==='mesa';i++){
      v.tempo(.46)
      const m=v.mesa
      v.jogar(resolver(id,m,m.cartas[m.feitas.length])[0])
      if(i===0){rec();expect(v.mesa.feitas).toHaveLength(1)}
    }
    expect(v.tela).toBe('feito')
    rec();v.seguir()
  }
  ir(6);rec();ir(-5);passo({agir:true})
  expect(v.j.modo).toBe('caca')
  expect(v.tela).toBe('capitulo');v.tela=''
  let reiniciou=false,levado=false
  for(let i=0;i<7000&&v.j.modo==='caca';i++){
    const c=v.j.caca
    if(!reiniciou&&c.rodada===2&&c.relogio+v.j.etapa>1&&c.fase==='corre'){
      rec();reiniciou=true
      expect(v.j.caca.rodada).toBe(2)
      expect(v.j.caca.fase).toBe('espera')
      expect(v.j.caca.relogio).toBe(0)
    }
    if(c.rivais[1].fase==='levado')levado=true
    passo(dirigir(v.j.caca))
  }
  expect(levado).toBe(true)
  expect(v.j.caca.marcas.filter(m=>m.lugar===1)).toHaveLength(2)
  expect(v.j.medalha).toBe(1)
  expect(v.j.modo).toBe('relogio')
  expect(v.j.mov.pos.z).toBe(-361)
  expect(v.tela).toBe('capitulo');v.tela=''
  ir(-371);enigma(0)
  for(let i=0;i<800&&v.j.modo==='ponte';i++){
    if(i===119)rec()
    passo({z:1,saltar:noVao(v.j.mov.pos.z-.85)&&!v.j.vao.y})
  }
  expect(v.j.modo).toBe('espelho')
  expect(v.j.mov.pos.z).toBe(-414)
  ir(-423);enigma(1)
  if(v.p.calmo)expect(v.j.batalha.bichos.length).toBeLessThanOrEqual(60)
  for(let i=0;i<1900&&v.j.modo==='batalha';i++){
    if(i===50)rec()
    const b=v.j.batalha
    passo({golpe:b.carga===80?3:b.proximo})
  }
  expect(v.j.modo).toBe('vigia')
  expect(v.j.batalha.padroes.size).toBe(3)
  rec()
  for(let i=0;i<2600&&v.j.modo!=='arco';i++){
    if(v.j.modo==='mandibula'&&v.j.travas===1&&!modos.has('mandibula'))rec()
    passo({agir:v.j.guardiao.fase==='aberto'})
  }
  expect(batidas).toHaveLength(6)
  expect(new Set([0,2,4].map(i=>(batidas[i+1]-batidas[i]).toFixed(2))).size).toBe(3)
  expect(v.j.travas).toBe(3);rec()
  ir(-473);passo({agir:true})
  expect(v.j.terminada).toBe(true)
  expect([...modos]).toEqual(areas.slice(0,-1))
  expect(retomar(partida(),estado(v))).toBe(false)
  expect(eventos).toEqual(expect.arrayContaining(['partida','aviso-vento','sonda','rodada','medalha','eco','vigia','mandibula','solta','fim']))
})

it('avisa 2,5 s antes de virar, salta, derrapa e volta à bacia mesmo com Shift',()=>{
  const j=partida('passeio').j
  j.mudar('caca')
  let aviso,curva=false,saltou=false,derrapou=false,pousou=false,voltou=false
  const t=j.caca.tornado
  for(let i=0;i<60*56;i++){
    const c=j.caca
    j.passo(dt,{z:1,correr:true,x:i<420?0:.15})
    if(j.eventos.includes('aviso-vento')&&!aviso)aviso={t:j.tempo,rumo:t.rumo,novo:t.novo}
    if(aviso&&!curva&&Math.abs(t.rumo-aviso.rumo)>1e-6){
      expect(j.tempo-aviso.t).toBeCloseTo(2.5,1)
      expect(t.novo).toBe(aviso.novo);curva=true
    }
    if(j.eventos.includes('salto-duna'))saltou=true
    if(j.eventos.includes('derrapa'))derrapou=true
    if(j.eventos.includes('pousou')){
      expect(distancia(c,t)).toBeCloseTo(45,4)
      expect(c.ar).toBe(0)
      pousou=true
    }
    if(distancia(c,CACA)>120)voltou=true
    if(distancia(c,CACA)>CACA.raio+.001||!(c.y>=altura(c.x,c.z)-.001))throw Error('saiu da bacia')
  }
  expect([curva,saltou,derrapou,pousou,voltou]).toEqual([true,true,true,true,true])
  expect(j.caca.relogio).toBe(0)
  expect(j.caca.rodada).toBe(1)
})
it('o funil tira só a tentativa e F não substitui a sonda',()=>{
  const j=partida().j
  j.mudar('caca')
  j.passo(dt,{agir:true})
  expect(j.eventos).toContain('longe')
  for(let i=0;i<650&&j.caca.fase!=='levado';i++)j.passo(dt,dirigir(j.caca,0))
  const c=j.caca,t=c.tornado
  expect(c.fase).toBe('levado')
  const inicio=j.tempo
  while(c.fase==='levado'&&j.tempo<inicio+4)j.passo(dt,{agir:true})
  expect(j.tempo-inicio).toBeCloseTo(2.6,1)
  expect(c.planta).toBeNull()
  expect(c.marcas).toEqual([])
  expect(distancia(c,t)).toBeCloseTo(45)
  const d=distancia(c,t)
  j.passo(dt,{agir:true})
  expect(c.planta).toBe(d)
  expect(j.eventos).toContain('sonda')
  for(let i=0;i<20;i++)j.passo(dt,{agir:true})
  expect(c.planta).toBe(d)
  expect(c.marcas.length).toBeLessThanOrEqual(1)
})
it('tempo esgotado nas três rodadas não impede chegar ao relógio',()=>{
  const v=partida(),j=v.j
  j.mudar('caca')
  for(let i=0;i<RODADAS;i++){
    j.passo(dt,{z:1})
    for(let k=0;k<60*(TEMPO+1)&&j.caca.fase!=='placar';k++)j.passo(dt)
    expect(j.caca.planta).toBe(LONGE)
    expect(j.caca.marcas[i].lugar).toBe(3)
    if(i===2){
      const w=recarregar(v)
      for(let k=0;k<190;k++)w.passo(dt)
      expect(w.j.medalha).toBe(3)
    }
    for(let k=0;k<190;k++)j.passo(dt)
  }
  expect(j.medalha).toBe(3)
  expect(j.modo).toBe('relogio')
})
it('eco antes de cada borda, queda e R usam o último apoio',()=>{
  const j=partida().j
  j.mudar('ponte')
  const ecos=[]
  let queda=false
  for(let i=0;i<800&&j.modo==='ponte';i++){
    j.passo(dt,{z:1,saltar:(j.vao.s<10||queda)&&noVao(j.mov.pos.z-.85)&&!j.vao.y})
    if(j.eventos.includes('eco')){
      const z=VAOS.find(a=>a<j.mov.pos.z)
      expect(Math.abs((j.mov.pos.z-z-1.1)/5.25-.9)).toBeLessThan(.02)
      ecos.push(z)
    }
    if(j.eventos.includes('caiu')){
      expect(j.vao.s).toBe(j.vao.base)
      expect(j.vao.base).toBeGreaterThan(7)
      j.passo(dt,{repor:true});expect(j.eventos).toContain('voltar')
      queda=true
    }
  }
  expect(queda).toBe(true)
  expect([...new Set(ecos)]).toEqual(VAOS)
  expect(j.modo).toBe('espelho')
})
it('ajuda progressiva, pausa segura e retomada sem aceitar dados corrompidos',()=>{
  const v=partida()
  v.tempo(1080);expect(v.mensagem).toContain('2 minutos')
  v.j.mov.noChao=false;v.tempo(120)
  expect(v.tela).toBe('')
  v.j.mov.noChao=true;v.tempo(.01)
  expect(v.tela).toBe('pausa')
  v.escolher(0);v.ajuda();v.ajuda()
  expect(v.mesa.feitas).toEqual([])
  v.ajuda()
  expect(v.mesa.feitas.length).toBe(1)
  expect(recarregar(v).mesa.feitas).toEqual(v.mesa.feitas)
  for(const troca of [{marcas:[null]},{vao:{s:Infinity}},{guardiao:null},{travas:-1},{mesas:{0:null}},{id:4},{modo:'nada'}])
    expect(retomar(partida(),{...estado(v),...troca})).toBe(false)
})
it('todas as gravações do catálogo estão no acervo do jogo',()=>{
  for(const som of catalogo)expect(['acoes','sons'].some(p=>existsSync('public/mapa/'+p+'/'+som+'.mp3')),som).toBe(true)
})

function perfil(nome,s=84){
  const p=padrao();p.iniciado=true
  let v=new Viagem(new JogoFase11(),p,462010)
  let t=0,pico=0,voltou=false
  for(const id of [0,1]){
    v.escolher(id)
    for(let i=0;i<2000&&!v.pronta(id);i++){
      if(nome==='retoma'&&i===5&&id===1){
        const d=JSON.parse(JSON.stringify(estado(v)))
        v=new Viagem(new JogoFase11(),p)
        if(!retomar(v,d))throw Error('retomar')
        voltou=true
      }
      const dt={acerta:1.65,ajuda:5.3,acaso:.86,retoma:4.2}[nome]
      t+=dt
      for(let k=0;k<Math.round(100*dt);k++)v.tempo(.01)
      if(v.tela==='ajuda'){
        if(nome==='ajuda'){v.ajuda();t+=4}
        else v.tela=v.antes
        continue
      }
      const m=v.mesa,a=v.atual.a,alvo=m.alvo[m.feitas.length]
      s=(Math.imul(s,1664525)+1013904223)>>>0
      v.jogar(nome==='acaso'?Math.floor(s/4294967296*m.qtd):nome==='ajuda'&&a.falhas<2?(alvo+1)%m.qtd:alvo)
      pico=Math.max(pico,a.pico)
    }
    if(!v.pronta(id))throw Error('sem saída')
  }
  return {nome,pico,segundos:Math.round(t),degrau:p.pistas.pensamento.degrau,voltou}
}

it('os quatro perfis chegam ao fim e aceitar a ajuda supera as cem séries ao acaso',()=>{
  const [a,b,c,d]=['acerta','ajuda','acaso','retoma'].map(n=>perfil(n))
  expect(a.degrau).toBe(4)
  expect(b.pico).toBe(2)
  expect(c.segundos).toBeGreaterThan(b.segundos)
  expect(d.voltou).toBe(true)
  for(let i=1;i<=100;i++){
    const r=perfil('acaso',i)
    expect(r.pico).toBeLessThanOrEqual(6)
    expect(r.segundos).toBeGreaterThan(Math.max(b.segundos,a.segundos))
  }
})


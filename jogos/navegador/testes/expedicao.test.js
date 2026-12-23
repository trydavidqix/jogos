import {test,expect} from 'vitest'
import {Confronto,Jornada} from '../src/campanha/confronto.js'
import {regioes} from '../src/mapa/lugares.js'
import {Travessia} from '../src/sistemas/travessia.js'
import {PerspectiveCamera,Texture,Vector3,Vector4} from 'three'
import {criarTerras} from '../src/campanha/terras.js'

function memoria(){
  let valor
  return {getItem:()=>valor,setItem:(k,v)=>{valor=v}}
}
const parado={x:0,z:0}
test('as oito cenas montam com obstáculos, modelo do chefe e caminho livre',()=>{
  const mapas={pes:{value:new Vector3()},clima:{value:new Vector4()}}
  for(const id of ['casca','fenda','relva','trilha','lenho','rocha']){
    for(let i=0;i<3;i++)mapas[id+i]={value:new Texture()}
  }
  for(const r of regioes){
    const [zona,m]=partida(r.i)
    const mundo=criarTerras(zona,mapas,null)
    mundo.pintar(m,new PerspectiveCamera())
    const luzes=()=>{
      const lista=[]
      mundo.cena.traverseVisible(o=>{if(o.isPointLight)lista.push(o.intensity)})
      return lista
    }
    expect(luzes()).toEqual([6,0,6])
    zona.jornada.tesouros|=1<<r.i
    zona.estado=2
    mundo.pintar(m,new PerspectiveCamera())
    expect(luzes()).toEqual([0,0,0])
    for(const alvo of [...r.trilha,r.desvio]){
      expect(zona.bloqueado(alvo.x,alvo.z),r.nome).toBe(false)
    }
    mundo.liberar()
  }
},20000)
function partida(i=0,progresso=new Jornada(memoria())){
  progresso.vitorias=i
  const zona=new Confronto(progresso)
  const m=new Travessia()
  m.mudarArea(zona,zona.partida,Math.PI)
  return [zona,m]
}
test('a feira oferece apenas uma proteção por partida, saltar apaga as brasas',()=>{
  const [j,m]=partida(1)
  m.mudarArea(j,j.r.vendedor,0)
  j.passo(m,1/60,{pescar:true})
  expect(j.pulso).toBe(1)
  j.dano(m)
  expect(j.pulso).toBe(0)
  expect(j.vida).toBe(6)
  j.passo(m,1/60,{pescar:true})
  expect(j.pulso).toBe(0)
  j.queimadura=.8
  m.passo(1/60,{saltar:true})
  j.passo(m,1/60,{})
  expect(j.queimadura).toBe(0)
})
test('a lança atinge a marca sem sobrepor o corpo do cavaleiro ao herói',()=>{
  const [j,m]=partida(1)
  j.avancar(m);j.avancar(m)
  const b=j.boss
  m.mudarArea(j,{x:b.x,z:b.z+7},Math.PI)
  for(let n=0;n<100;n++)j.passo(m,1/60,{atacar:true})
  expect(b.vida).toBe(b.max)
  expect(b.fase).toBe('ronda')
  m.mudarArea(j,{x:b.x,z:b.z+5},Math.PI)
  for(let n=0;n<110;n++)j.passo(m,1/60,{})
  expect(b.golpe).toBe('carga')
  expect(j.vida).toBe(5)
  expect(Math.hypot(m.pos.x-b.x,m.pos.z-b.z)).toBeCloseTo(2.45)
})
test('a relíquia permanece após recarregar e o primeiro mecanismo salva em terra firme',()=>{
  const dados=memoria(),[j,m]=partida(5,new Jornada(dados))
  m.mudarArea(j,j.r.desvio,0)
  j.passo(m,.016,{})
  j.avancar(m)
  const recarga=new Confronto(new Jornada(dados))
  expect(recarga.r.i).toBe(5)
  expect(recarga.reliquia).toBe(true)
  expect(recarga.estado).toBe(1)
  expect(recarga.partida.z).toBeGreaterThan(-15)
  expect(recarga.guardas.map(o=>o.vida)).toEqual([0,0,3])
})
test('o progresso inválido não abre um portal e o jogo tolera armazenamento indisponível',()=>{
  const j=new Jornada({getItem:()=>JSON.stringify({check:3,vitorias:1}),setItem(){throw Error()}})
  expect(j.check).toBe(0)
  const [a,m]=partida(1,j)
  a.avancar(m)
  expect(j.dados).toBeNull()
  expect(a.estado).toBe(1)
})
test('o save não pula regiões, concluir e rejogar preserva a próxima etapa',()=>{
  const dados=memoria()
  const j=new Jornada(dados)
  expect(()=>new Confronto(j,1)).toThrow()
  const [a,m]=partida(0,j)
  a.passo(m,.016,{pescar:true})
  expect(a.estado).toBe(0)
  a.avancar(m);a.avancar(m)
  expect(new Jornada(dados).check).toBe(2)
  a.avancar(m)
  const b=new Confronto(j)
  b.avancar(m)
  const c=new Confronto(j,0)
  for(let i=0;i<3;i++)c.avancar(m)
  expect(new Jornada(dados).check).toBe(1)
  expect(new Jornada(dados).vitorias).toBe(1)
})
test('defesa perfeita atordoa e evita dano, derrota mantém a passagem liberada',()=>{
  const [j,m]=partida()
  j.avancar(m);j.avancar(m)
  const b=j.boss
  m.mudarArea(j,{x:b.x,z:b.z+3},Math.PI)
  m.seguro=j.r.alta
  j.passo(m,.01,{})
  expect(b.fase).toBe('aviso')
  j.passo(m,.84,{})
  j.passo(m,.27,{defender:true})
  for(let n=0;n<28;n++)j.passo(m,1/60,{})
  expect(b.fase).toBe('atordoado')
  expect(j.vida).toBe(6)
  j.passo(m,.01,{atacar:true})
  expect(b.vida).toBe(b.max)
  j.escudo=0
  for(let i=0;i<6;i++){j.imunidade=0;j.dano(m)}
  expect(j.vida).toBe(6)
  expect(b.vida).toBe(b.max)
  expect(m.pos).toMatchObject(j.r.alta)
  expect(j.estado).toBe(2)
})
test('cair no abismo devolve ao lado correto, sem entrar em nado',()=>{
  const [j,m]=partida(3)
  j.avancar(m)
  m.mudarArea(j,{x:j.r.colo,z:-14},Math.PI)
  for(let n=0;n<160&&!m.quedas;n++)m.passo(1/60,{x:0,z:1,correr:true})
  expect(m.quedas).toBe(1)
  expect(m.nadando).toBe(false)
  expect(m.pos.z).toBeGreaterThan(-15)
})
for(const vel of [1.95,3.2]){
  for(const r of regioes.slice(1))test(r.nome+' do início ao portal a '+vel+' m/s',()=>{
    const [j,m]=partida(r.i)
    m.correr=vel
    const dt=1/60
    function passo(e){
      m.passo(dt,e)
      return j.passo(m,dt,{...e,atacar:true,defender:!!j.todos.find(o=>o.fase==='aviso'&&o.relogio<.15)})
    }
    function andar(v){
      for(let n=0;n<1000;n++){
        const dx=v.x-m.pos.x,dz=m.pos.z-v.z,d=Math.hypot(dx,dz)
        if(d<.3)break
        const bordas=[-15,...j.pontes.map(b=>b.z-b.comprimento/2)]
        const saltar=r.vao&&m.noChao&&v.z<=-25&&bordas.some(b=>m.pos.z>=b-.05&&m.pos.z<b+(vel>2?.54:.27))
        passo({x:dx/d,z:dz/d,correr:true,saltar,segurarSalto:true})
      }
      expect(Math.hypot(v.x-m.pos.x,v.z-m.pos.z)).toBeLessThan(.36)
      for(let n=0;n<22;n++)passo(parado)
    }
    andar(r.desvio)
    expect(j.reliquia).toBe(true)
    if(j.guardas[0].vida)andar(r.guardas[0])
    andar(r.baixa)
    for(let n=0;n<200;n++)passo(parado)
    passo({...parado,pescar:true})
    expect(j.estado).toBe(1)
    andar({x:r.colo,z:-13.65});andar(r.posto)
    andar(r.alta)
    for(let n=0;n<200;n++)passo(parado)
    passo({...parado,pescar:true})
    expect(j.estado).toBe(2)
    andar({x:r.arena.x,z:r.arena.z+5})
    for(let n=0;n<1500&&j.estado<3;n++)passo(parado)
    expect(j.estado).toBe(3)
    andar({x:r.marco.x,z:Math.max(-51,r.marco.z+.98)})
    expect(passo({...parado,pescar:true})).toBe(r.i===7?'final':'seguir')
    expect(m.quedas).toBe(0)
  })
}
for(const vel of [1.95,3.2]){
  test('Forte da Ressaca só com pisadas a '+vel+' m/s',()=>{
    const r=regioes[0]
    const [j,m]=partida(r.i)
    m.correr=vel
    const dt=1/60
    function passo(e){
      m.passo(dt,e)
      return j.passo(m,dt,e)
    }
    function andar(v){
      const inimigo=j.todos.includes(v)
      for(let n=0;n<1200;n++){
        const dx=v.x-m.pos.x,dz=m.pos.z-v.z,d=Math.hypot(dx,dz)
        if(inimigo?!v.vida:d<.31&&m.noChao)break
        const saltar=m.noChao&&inimigo&&d<(v.chefe?2.45:1.55)
        const escala=Math.max(inimigo?.85:.41,d)
        passo({x:dx/escala,z:dz/escala,correr:true,saltar,segurarSalto:saltar||!m.noChao&&m.vy>0})
      }
      if(inimigo)expect(v.vida,v.tipo).toBe(0)
      else expect(Math.hypot(v.x-m.pos.x,v.z-m.pos.z)).toBeLessThan(.36)
      for(let n=0;n<12;n++)passo({...parado,segurarSalto:false})
    }
    andar(j.guardas[0]);andar(j.guardas[1])
    andar(r.desvio)
    expect(j.reliquia).toBe(true)
    passo({defender:true})
    expect(j.recarga).toBe(1.25)
    andar(r.baixa)
    passo({...parado,pescar:true})
    expect(j.estado).toBe(1)
    andar({x:r.colo,z:-13.65});andar(r.posto)
    andar(j.guardas[2])
    andar(r.alta)
    passo({...parado,pescar:true})
    expect(j.estado).toBe(2)
    andar(j.boss)
    expect(j.estado).toBe(3)
    andar({x:r.marco.x,z:Math.max(-51,r.marco.z+.98)})
    expect(passo({...parado,pescar:true})).toBe('seguir')
    expect(m.quedas).toBe(0)
  })
}

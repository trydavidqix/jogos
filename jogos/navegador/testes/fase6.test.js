import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { JogoFase6, caixa, encaixe, resolver } from '../src/fase6/jogo.js'
import { CAIXAS, CENOURAS, ROTA, destinos, casa, livre, INICIO, LARGADA } from '../src/fase6/plano.js'

function jogador(){
  const j=new JogoFase6(), eventos=[]
  function rodar(n=1,e={},ate=()=>false){
    for(let i=0;i<n&&!ate();i++){
      j.passo(1/60,e)
      eventos.push(...j.eventos)
    }
  }
  const tocar=e=>rodar(1,e)
  const ir=z=>{rodar(660,{z:1,correr:true},()=>j.mov.pos.z<=z);rodar(20)}
  const andar=(de,para,w)=>{
    const dx=para%w-de%w,dz=Math.floor(para/w)-Math.floor(de/w)
    rodar(Math.abs(dx),{dx:Math.sign(dx)})
    rodar(Math.abs(dz),{dz:Math.sign(dz)})
  }
  const saltar=i=>{andar(j.cursor,i,5);tocar({confirmar:true});rodar(42)}
  function feira(){
    ir(9);tocar({agir:true})
    expect(j.modo).toBe('mesa')
    for(const i of [15,6,13,22,19])saltar(i)
    rodar(95)
    expect(j.feitos.has('sino')).toBe(true)
    ir(-8.2);tocar({agir:true})
    expect(j.modo).toBe('gatos')
  }
  function gatos(){
    // Três soluções independentes da dica. Cada linha contém a primeira casa de cada gato.
    for(const linha of [[0,3],[0,8,4,3],[0,4,5,10,12,15,18]]){
      const c=j.caixa
      linha.forEach((p,i)=>{
        if((linha.length===4&&i===3)||(linha.length===7&&i===1))tocar({girar:true})
        andar(c.cursor,p,c.forma.colunas)
        tocar({confirmar:true})
      })
      expect(j.modo).toBe('cheia')
      tocar({carinho:true})
      expect(j.festa).toBeGreaterThan(0)
      tocar({agir:true})
    }
    rodar(90);ir(-20)
    expect(j.modo).toBe('luta')
  }
  function pisar(){
    rodar(600,{},()=>j.chefe.fase==='ajoelhado')
    expect(j.chefe.fase).toBe('ajoelhado')
    rodar(35)
    const dir=()=>Math.sign(j.chefe.x-j.mov.pos.x)
    rodar(55,{x:dir()},()=>Math.abs(j.chefe.x-j.mov.pos.x)<1.02)
    rodar(12)
    tocar({saltar:true,x:dir()})
    rodar(15,{x:dir()})
    rodar(65)
  }
  return {j,eventos,ir,rodar,tocar,saltar,feira,gatos,pisar}
}
describe('Valdora',()=>{
  it('mantém o título em todas as páginas, inclusive nas seis aberturas',()=>{
    const pasta=new URL('../',import.meta.url)
    const nome='Ravi Gael: O Segredo das Oito Ilhas'
    const paginas=readdirSync(pasta).filter(n=>n.endsWith('.html'))
    for(const n of paginas){
      const html=readFileSync(new URL(n,pasta),'utf8')
      expect(html.match(/<title>(.*?)<\/title>/)?.[1],n).toContain(nome)
      if(/^fase[1-6]\.html$/.test(n))expect(html.split('</head>')[1],n).toContain(nome)
    }
    expect(paginas).toContain('fase6.html')
  })
  it.each([true,false])('chega da rua ao arco só por comandos, com Mira = %s',mira=>{
    const {j,ir,tocar,rodar,feira,gatos,pisar,eventos}=jogador()
    if(mira){ir(16.6);tocar({agir:true});tocar({agir:true})}
    feira();gatos()
    for(let i=1;i<=3;i++){
      pisar()
      expect(j.pisadas).toBe(i)
    }
    rodar(180)
    rodar(160,{x:-Math.sign(j.mov.pos.x),correr:true},()=>Math.abs(j.mov.pos.x)<.45)
    rodar(24);ir(-29.5);tocar({agir:true})
    expect(j.terminada).toBe(true)
    expect(eventos.filter(e=>e==='escudo')).toHaveLength(mira?1:0)
    expect(eventos.filter(e=>e==='mira')).toHaveLength(mira?1:0)
    expect(eventos.filter(e=>e==='cenoura')).toHaveLength(3)
    expect(eventos.filter(e=>e==='pisada')).toHaveLength(3)
    expect(eventos.slice(-3)).toEqual(['livre','arco','fim'])
    const tempo=j.tempo
    rodar(150,{agir:true,repor:true})
    expect(eventos.filter(e=>e==='fim')).toHaveLength(1)
    expect(tempo).toBeLessThan(90)
  })
  it('as casas e o rival só saltam em L, inclusive ao virar a rodada',()=>{
    for(let i=0;i<25;i++){
      const a=casa(i)
      for(const k of destinos(i)){
        const b=casa(k)
        expect(destinos(k)).toContain(i)
        expect(Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))).toBeCloseTo(4.48)
        expect(Math.min(Math.abs(a.x-b.x),Math.abs(a.z-b.z))).toBeCloseTo(2.24)
      }
    }
    ROTA.forEach((i,k)=>expect(destinos(i)).toContain(ROTA[(k+1)%ROTA.length]))
  })
  it('mesmo depois de errar, sempre há uma sequência de saltos até vencer',()=>{
    // Grafo de todos os estados alcançáveis e busca inversa desde a vitória.
    const vistos=new Map(),antes=new Map(),fila=[new JogoFase6()]
    const chave=j=>[j.indice,j.turno%ROTA.length,...CENOURAS.map(k=>+j.cenouras.has(k))].join(':')
    for(const j of fila){
      const de=chave(j)
      if(vistos.has(de))continue
      vistos.set(de,true)
      for(const i of destinos(j.indice)){
        const n=new JogoFase6()
        n.modo='mesa';n.turno=j.turno;n.indice=j.indice;n.cenouras=new Set(j.cenouras)
        n.passo(.05,{casa:i})
        for(let k=0;k<12;k++)n.passo(.05)
        const para=n.saida?'fim':chave(n)
        if(!antes.has(para))antes.set(para,new Set())
        antes.get(para).add(de)
        if(!n.saida&&!vistos.has(para))fila.push(n)
      }
    }
    const bons=new Set(['fim'])
    for(const id of bons)for(const de of antes.get(id)??[])bons.add(de)
    expect(vistos.size).toBeGreaterThan(25)
    expect(bons.size).toBe(vistos.size+1)
  })
  it('a colisão na feira devolve à largada sem perder as cenouras',()=>{
    const {j,ir,tocar,saltar}=jogador()
    ir(5);tocar({agir:true});tocar({casa:0})
    expect(j.eventos).toContain('invalida')
    saltar(15);saltar(12)
    expect(j.indice).toBe(LARGADA)
    expect(j.cenouras.size).toBe(1)
    tocar({repor:true});saltar(15)
    expect(j.cenouras.size).toBe(1)
  })
  it.each(CAIXAS.map((_,i)=>[i]))('a caixa %i admite solução exata sem sobreposição',i=>{
    const c=caixa(i),sol=resolver(c),{colunas:w,linhas:h}=c.forma
    expect(sol.flatMap(g=>g.celulas).sort((a,b)=>a-b)).toEqual(Array.from({length:w*h},(_,i)=>i))
    expect(encaixe(c,0,w-1,false)).toBeNull()
    expect(encaixe(c,0,w*h-1,true)).toBeNull()
    expect(c.gatos.every(g=>!g)).toBe(true)
  })
  it('a dica só propõe encaixes possíveis e permite desmontar um impasse',()=>{
    const {j,feira,tocar}=jogador()
    feira();tocar({casa:0});tocar({casa:0})
    expect(j.caixa.gatos[0]).toBeNull()
    for(let k=0;k<2;k++){tocar({dica:true});tocar({confirmar:true})}
    tocar({agir:true});tocar({gato:3});tocar({casa:5});tocar({dica:true})
    expect(j.eventos).toContain('desfazer')
    tocar({repor:true})
    expect(j.caixa.indice).toBe(1)
    expect(resolver(j.caixa)).toBeTruthy()
  })
  it('bloqueia a saída sem vitória, dá tempo de errar e volta no duelo sem apagar pisadas',()=>{
    const {j,feira,gatos,rodar,tocar,pisar,ir}=jogador()
    feira();gatos()
    rodar(650);expect(j.pisadas).toBe(0)
    tocar({repor:true});ir(-20);pisar()
    tocar({repor:true})
    expect(j.mov.pos.z).toBe(-18)
    expect(j.pisadas).toBe(1)
    ir(-31);tocar({agir:true})
    expect(j.terminada).toBe(false)
    expect(j.mov.pos.z).toBeGreaterThanOrEqual(-28)
  })
  it('não deriva de lado ao segurar para frente contra a borda',()=>{
    const {j,ir,tocar}=jogador()
    ir(-31)
    expect(j.mov.pos.x).toBeCloseTo(0)
    expect(j.mov.pos.z).toBeGreaterThanOrEqual(7)
    expect(livre(j.mov.pos.x,j.mov.pos.z,j.feitos)).toBe(true)
    tocar({repor:true})
    expect(j.mov.pos.z).toBe(INICIO.z)
  })
})

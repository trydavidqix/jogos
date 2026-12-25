import {it,expect} from 'vitest'
import {JogoFinal} from '../src/final/jogo.js'
import {mesa,colocar,completa,seguir,rodadas} from '../src/final/enigmas.js'
import {Viagem,estado,retomar} from '../src/final/viagem.js'
import {areas,LANTERNAS,OBSTACULOS,TOCO,CAIS,ESTACAS,MESA,NO,PESCA,RAPOSA,distancia,piso} from '../src/final/plano.js'
import {padrao,mudarCalmo} from '../src/conforto/regras.js'

const dt=1/60, ritmos=['passeio','aventura','desafio']
function partida(ritmo='aventura',seed=555){
  const p=padrao()
  p.iniciado=true;p.combate=p.pensamento=ritmo
  if(ritmo==='passeio')mudarCalmo(p,true)
  return new Viagem(new JogoFinal(),p,seed)
}
function recarregar(v){
  const d=JSON.parse(JSON.stringify(estado(v)))
  const w=new Viagem(new JogoFinal(),v.p,8)
  expect(retomar(w,d)).toBe(true)
  expect(w.j.modo).toBe(d.modo)
  expect(w.j.ordem).toEqual(d.ordem)
  expect(w.j.luzes).toEqual(d.luzes)
  expect(w.j.mao).toBe(d.mao)
  expect(w.j.rede.feitos).toEqual(d.feitos)
  expect(w.j.escolha).toBe(d.escolha)
  return w
}

// Soluções calculadas independentemente do gerador.
function resolver(id,c){
  if(id){
    const linhas=Array.from({length:c.n},(_,i)=>i),caminho=[c.de]
    c.trocas.forEach(([col,k],i)=>{
      if(col!==i||k===c.trocas[i-1]?.[1]||k<0||k>=c.n-1)throw Error('cruzamento')
      ;[linhas[k],linhas[k+1]]=[linhas[k+1],linhas[k]]
      caminho.push(linhas.indexOf(c.de))
    })
    if(caminho.at(-1)===c.de||caminho.join()!==seguir(c,c.de).join())throw Error('destino')
    return c.opcoes.flatMap((o,i)=>o===caminho.at(-1)?[i]:[])
  }
  let b=c.b
  for(let k=0;k<c.gira;k+=90)b=b.map((_,x)=>b.map(l=>l[x]).reverse())
  const luz=c.a.map((l,y)=>l.map((v,x)=>v*b[y][x])).flat().join('')
  if(!luz.includes('1'))throw Error('vazia')
  return c.opcoes.flatMap((o,i)=>o.flat().join('')===luz?[i]:[])
}
it.each([0,1])('mesa %i: três cartas e uma só solução em cada nível',id=>{
  for(let n=1;n<=5;n++)for(let seed=0;seed<256;seed++)for(let r=0;r<rodadas(n);r++){
    const m=mesa(id,n,seed,r)
    if(m.cartas.length!==3||m.alvo[0]===mesa(id,n,seed,r+1).alvo[0])throw Error('repetição')
    for(const [k,c] of m.cartas.entries()){
      if(c.n<3||c.n>5||new Set(c.opcoes.map(o=>JSON.stringify(o))).size!==m.qtd)throw Error('opção repetida')
      if(id&&(c.trocas.length<4||c.trocas.length>11))throw Error('linhas')
      const a=resolver(id,c)
      if(a.length!==1||a[0]!==m.alvo[k])throw Error('resposta')
      if(colocar(m,(a[0]+1)%m.qtd)!=='erro'||m.feitas.length!==k||!m.pista)throw Error('pista')
      colocar(m,a[0])
    }
    if(!completa(m))throw Error('sem saída')
  }
  expect([1,2,3,4,5].map(rodadas)).toEqual([2,2,3,3,4])
})

for(const gesto of ['pesca','aceno'])it.each(ritmos)('do início ao fim com '+gesto+' em %s',ritmo=>{
  let v=partida(ritmo,gesto==='aceno'?2:46)
  const modos=new Set(),ev=[]
  function passo(e={}){
    v.tempo(dt);v.passo(dt,e)
    ev.push(...v.j.eventos)
  }
  function rec(){modos.add(v.j.modo);v=recarregar(v)}
  function capitulo(n){
    expect(v.tela).toBe('capitulo');expect(v.capitulo).toBe(n)
    v.tela=''
  }
  function esperar(n){for(let i=0;i<n;i++)passo()}
  function ir(a){
    for(let i=0;i<800;i++){
      const p=v.j.mov.pos
      if(distancia(p,a)<(LANTERNAS.includes(a) ? .92 : .52))break
      const x=a.x-p.x,z=p.z-a.z
      passo({x:Math.abs(x)>.25?Math.sign(x):0,z:Math.abs(z)>.25?Math.sign(z):0,correr:true})
    }
    esperar(14)
    expect(distancia(v.j.mov.pos,a),JSON.stringify([v.j.modo,v.j.mov.pos,a])).toBeLessThan(1)
    expect(v.j.mov.pos.y).toBeCloseTo(piso(v.j.mov.pos.x,v.j.mov.pos.z))
  }
  function resolverMesa(id){
    passo({agir:true})
    expect(v.tela).toBe('mesa')
    for(let i=0;i<15&&v.tela==='mesa';i++){
      v.tempo(.44)
      const m=v.mesa
      v.jogar(resolver(id,m.cartas[m.feitas.length])[0])
      if(!i){rec();expect(v.mesa.feitas).toHaveLength(1)}
    }
    expect(v.tela).toBe('feito')
    rec();v.seguir()
  }
  capitulo(1)
  ir({x:0,z:10})
  // Andar pelo anel entre o toco e as lanternas, sem cortar pelo centro.
  function contornar(alvo){
    const p=v.j.mov.pos,inicio=Math.atan2(p.z,p.x)
    const delta=Math.atan2(alvo.z,alvo.x)-inicio
    const arco=Math.atan2(Math.sin(delta),Math.cos(delta))
    const passos=Math.ceil(Math.abs(arco)/.7)
    for(let i=1;i<=passos;i++){
      const a=inicio+arco*i/passos
      ir({x:8*Math.cos(a),z:8*Math.sin(a)})
    }
    ir(alvo)
  }
  for(const [k,i] of v.j.ordem.entries()){
    if(k===3)rec()
    contornar(LANTERNAS[i]);passo({agir:true})
    expect(v.j.ultima).toBe(i)
  }
  expect(ev.filter(n=>n==='acende')).toHaveLength(8)
  expect(ev).toContain('todas')
  contornar({x:0,z:-12})
  for(let i=0;i<200&&v.j.modo==='praca';i++)passo({z:1,correr:true})
  expect(v.j.modo).toBe('cais')
  for(let i=0;i<1100&&v.j.modo==='cais';i++){
    if(i===213)rec()
    const {mov,ondas}=v.j
    passo({z:1,correr:true,saltar:mov.noChao&&ondas.some(o=>mov.pos.z-o.z<1.98&&mov.pos.z>o.z)})
  }
  expect(ev).not.toContain('molhou')
  capitulo(2)
  ir(MESA);resolverMesa(0)
  expect(v.j.acendeu).toBe(true)
  esperar(110);rec()
  expect(v.j.no).toBe(false)
  esperar(133)
  expect(v.j.no).toBe(true)
  ir(NO);resolverMesa(1)
  expect(v.j.modo).toBe('rede')
  for(const a of ESTACAS){
    ir(a)
    if(a.i===3){passo({segura:true});rec();expect(v.j.rede.fase).toBe('livre')}
    for(let i=0;i<800&&v.j.rede.i===a.i;i++)passo({segura:ritmo==='passeio'||!v.j.rede.janela})
    expect(v.j.rede.i).toBe(a.i+1)
    esperar(25)
  }
  for(const n of [1,2,3])expect(ev.filter(e=>e==='puxao'+n)).toHaveLength(8)
  expect(ev.filter(e=>e==='eco')).toHaveLength(3)
  expect(ev.filter(e=>e==='falso')).toHaveLength(1)
  expect(ev).toContain('linha')
  for(let i=0;i<120&&v.j.modo==='rede';i++)passo({z:-1,correr:true})
  capitulo(3)
  esperar(65);rec();esperar(75)
  expect(v.j.sentada).toBe(true)
  ir(RAPOSA)
  expect(v.j.modo).toBe('gesto')
  if(gesto==='aceno')passo({acenar:true})
  else{
    ir(PESCA);passo({agir:true})
    esperar(40);rec()
    for(let i=0;i<200&&v.j.pesca.fase!=='morde';i++)passo()
    expect(v.j.pesca.fase).toBe('morde')
    passo({agir:true})
  }
  expect(v.j.escolha).toBe(gesto)
  rec()
  ir({x:-10,z:-13})
  expect(v.j.veio).toBe(true)
  esperar(190)
  expect(v.j.modo).toBe('fim')
  esperar(600);rec()
  expect(v.j.terminada).toBe(false)
  esperar(970)
  expect(v.j.terminada).toBe(true)
  expect([...modos]).toEqual(areas)
  expect(ev.filter(n=>n==='final')).toHaveLength(1)
})

it('respeita o toco e as lanternas, com a mesma margem no cais e na volta',()=>{
  const j=new JogoFinal()
  for(const o of OBSTACULOS){
    j.mov.colocar(o)
    j.passo(dt)
    expect(distancia(j.mov.pos,o)).toBeCloseTo(o.r+.35)
  }
  // Hoje os círculos da planta estão todos na praça.
  for(const [modo,o] of [['praca',TOCO],['cais',{x:0,z:-35,r:.5}],['volta',{x:-9,z:-17,r:.5}]]){
    const j=new JogoFinal()
    if(o!==TOCO)OBSTACULOS.push(o)
    try{
      j.mudar(modo)
      j.mov.colocar({x:o.x,z:o.z+o.r+2})
      for(let k=0;k<60;k++)j.passo(dt,{z:1,correr:true})
      expect(j.mov.pos.z).toBeCloseTo(o.z+o.r+.35)
      for(let k=0;k<30;k++)j.passo(dt,{x:1,correr:true})
      expect(distancia(j.mov.pos,o)).toBeGreaterThan(o.r+.35)
    }finally{if(o!==TOCO)OBSTACULOS.pop()}
  }
})

it('a ordem muda, errar não consome nada e o cais fechado só avisa a cada 3 s',()=>{
  const j=new JogoFinal(152),a=j.mao,errada=LANTERNAS[(a+2)%8]
  expect(new JogoFinal(152).ordem).toEqual(j.ordem)
  expect(new JogoFinal(644).ordem).not.toEqual(j.ordem)
  j.mov.colocar(errada);j.passo(dt,{agir:true})
  expect(j.errada.i).toBe(errada.i)
  expect(j.mao).toBe(a)
  expect(j.eventos).toContain('pisca')
  j.mov.colocar(LANTERNAS[a]);j.passo(dt,{agir:true});j.passo(dt,{agir:true})
  expect(j.eventos).toEqual([])
  expect(j.luzes.filter(Boolean)).toHaveLength(1)
  j.dica=3
  expect(j.aponta).toBe(j.mao)
  const avisos=[]
  for(let i=0;i<800;i++){
    j.passo(dt,{z:1,correr:true})
    if(j.eventos.includes('fechado'))avisos.push(j.tempo)
  }
  expect(j.mov.pos.z).toBe(-18)
  expect(avisos.length).toBeGreaterThan(1)
  avisos.slice(1).forEach((t,i)=>expect(t-avisos[i]).toBeGreaterThanOrEqual(3))
})

it('as ondas avisam, dão passagem a quem salta e não exigem velocidade',()=>{
  const quantidades=new Set()
  for(let seed=0;seed<90;seed++){
    const j=new JogoFinal(seed)
    j.mudar('cais')
    quantidades.add(j.ondas.length)
    const avisos=new Map(),todos=j.ondas.slice()
    for(let i=0;i<500&&j.modo==='cais';i++){
      const z=j.mov.pos.z
      j.passo(1/30,{z:1,correr:true,saltar:j.mov.noChao&&j.ondas.some(o=>z-o.z<1.98&&z>o.z)})
      if(j.eventos.includes('molhou'))throw Error('onda impossível '+seed)
      for(const o of j.ondas){
        if(o.fase==='aviso'&&o.t>0&&!avisos.has(o))avisos.set(o,j.tempo)
        if(o.fase==='passa'&&j.tempo-avisos.get(o)<1.1)throw Error('sem aviso')
      }
    }
    expect(j.modo).toBe('farol')
    expect(avisos.size).toBe(todos.length)
  }
  expect([...quantidades].sort()).toEqual([5,6,7])
})
it('o distraído escorrega 3 m, consegue continuar e a onda para com dica ou modo calmo',()=>{
  for(const modo of ['comum','calmo','dica']){
    const j=new JogoFinal(5023)
    j.ritmo.calmo=modo==='calmo'
    j.dica=modo==='dica'?3:0
    j.mudar('cais')
    let quedas=0
    for(let i=0;i<2000&&j.modo==='cais';i++){
      j.passo(dt,{z:1,correr:true})
      if(j.eventos.includes('molhou')){
        quedas++
        const z=j.mov.pos.z
        for(let k=0;k<24;k++)j.passo(dt)
        expect(j.mov.pos.z-z).toBeCloseTo(3)
      }
    }
    expect(j.modo).toBe('farol')
    expect(quedas>0).toBe(modo==='comum')
  }
})

it('oito cadências diferentes, pulso antes de cada puxão e janela maior na última',()=>{
  const j=new JogoFinal()
  j.mudar('rede')
  const tempos=[],janelas=[]
  for(const a of ESTACAS){
    j.mov.colocar(a)
    const batidas=[]
    janelas.push(j.janela)
    for(let k=0;k<500&&!j.rede.janela;k++){
      const antes=j.rede.pulso
      j.passo(dt,{segura:true})
      if(j.eventos.some(n=>n.startsWith('puxao'))){
        expect(antes).toBeGreaterThan(.9)
        batidas.push(k)
      }
      if(j.eventos.includes('falso')){
        expect(j.rede.puxao).toBe(2);expect(j.rede.janela).toBe(false)
      }
    }
    expect(batidas).toHaveLength(3)
    tempos.push(batidas.join())
    j.passo(dt)
    expect(j.eventos).toContain('solta')
    for(let k=0;k<30;k++)j.passo(dt)
  }
  expect(new Set(tempos).size).toBe(8)
  expect(janelas[7]).toBeGreaterThan(janelas[0])
})
it('parado na estaca, cedo e tarde não soltam nada, repetir preserva as anteriores',()=>{
  const j=new JogoFinal()
  j.mudar('rede')
  for(let k=0;k<420;k++)j.passo(dt,{z:-1})
  expect(j.mov.pos.z).toBe(ESTACAS[0].z)
  for(let k=0;k<85;k++)j.passo(dt,{segura:true})
  j.passo(dt)
  expect(j.eventos).toContain('cedo')
  let tarde=false
  for(let k=0;k<400;k++){
    j.passo(dt,{segura:true})
    if(j.eventos.includes('tarde'))tarde=true
  }
  expect(tarde).toBe(true)
  expect(j.rede.i).toBe(0)
  j.passo(dt)
  for(let k=0;k<400&&!j.rede.janela;k++)j.passo(dt,{segura:true})
  j.passo(dt)
  expect(j.rede.i).toBe(1)
  j.passo(dt,{repor:true})
  expect(j.rede.feitos[0]).toBe(true)
  expect(j.mov.pos.z).toBeLessThan(ESTACAS[1].z)
})
it('parar, voltar a andar e perder o peixe ainda permite acenar sem avançar sozinho',()=>{
  const j=new JogoFinal()
  j.mudar('volta')
  for(let i=0;i<80;i++)j.passo(dt)
  const q=j.quieto
  for(let i=0;i<40;i++)j.passo(dt,{x:-1})
  expect(j.quieto).toBeGreaterThan(0)
  expect(j.quieto).toBeLessThan(q)
  for(let i=0;i<300;i++)j.passo(dt)
  expect(j.sentada).toBe(true)
  j.mov.colocar(RAPOSA);j.passo(dt)
  expect(j.modo).toBe('gesto')
  j.mov.colocar(PESCA);j.passo(dt,{agir:true})
  expect(j.pesca.t).toBeGreaterThanOrEqual(1.5)
  expect(j.pesca.t).toBeLessThanOrEqual(3)
  let fugiu=false
  for(let i=0;i<500;i++){j.passo(dt);if(j.eventos.includes('escapou'))fugiu=true}
  expect(fugiu).toBe(true)
  expect(j.escolha).toBeNull()
  j.passo(dt,{acenar:true})
  for(let i=0;i<2400;i++)j.passo(dt)
  expect(j.escolha).toBe('aceno')
  expect(j.modo).toBe('gesto')
  expect(j.veio).toBe(false)
})
it('ajuda, pausa e dados inválidos',()=>{
  const v=partida()
  v.tela=''
  v.tempo(1080);expect(v.mensagem).toContain('2 minutos')
  v.j.mov.noChao=false;v.tempo(120)
  expect(v.tela).toBe('')
  v.j.mov.noChao=true;v.tempo(.01)
  expect(v.tela).toBe('pausa')
  v.escolher(0);v.ajuda();v.ajuda()
  expect(v.mesa.feitas).toEqual([])
  v.ajuda()
  expect(v.mesa.feitas).toHaveLength(1)
  for(const erro of [{ordem:[0,0]},{mao:9},{feitos:[true]},{mesas:{0:null}},{pos:null},{ondas:[null]},{modo:'nada'}])
    expect(retomar(partida(),{...estado(v),...erro})).toBe(false)
})

it('a primeira visita mostra o capítulo e as tentativas da mesa sobrevivem à recarga',()=>{
  let v=new Viagem(new JogoFinal(),padrao(),1)
  expect(v.tela).toBe('inicio')
  v.p.iniciado=true;v.tela='';v.tempo(dt)
  expect(v.tela).toBe('capitulo')
  expect(v.capitulo).toBe(1)
  v.tela='';v.j.mudar('farol',MESA.z)
  v.passo(dt,{agir:true})
  const m=v.mesa,k=m.alvo[0]
  v.jogar((k+1)%m.qtd);v.tempo(1.3);v.jogar((k+2)%m.qtd)
  v=recarregar(v)
  expect(v.mesa.erros).toBe(2)
  expect(v.mesa.tentadas).toEqual(m.tentadas)
  v.jogar(k)
  expect(v.mesa.feitas).toEqual([k])
})
it('esperar não confirma uma lanterna, nem avança ou encerra o final',()=>{
  const v=partida()
  v.tela=''
  for(let i=0;i<2000;i++){v.tempo(dt);v.passo(dt)}
  expect(v.sinal).toBe(true)
  expect(v.j.luzes.every(x=>!x)).toBe(true)
  expect(v.j.modo).toBe('praca')
  expect(v.j.terminada).toBe(false)
})


import {tentativa,fechar,falhar} from '../conforto/ajuste.js'
import {combate,Pausa,CHAVE,gravar,ler} from '../conforto/regras.js'
import {mesa,colocar,completa,rodadas} from './enigmas.js'
import {areas,ARENA,RELOGIO,ESPELHO,PONTE,VAOS,RODADAS,LONGE,LEVA,distancia,zonas} from './plano.js'
export const SAVE='ecos-v1'
export const achados=['Sombra de ouro','Palavra de areia','Palmeira cantante','Olho do vento','Sonda de âmbar','Tábua que responde','Dente de cristal','Peixe do oásis']
const toques=['disco','lanterna','folhas','aro','cristal','madeira','mandibula','perola']
const frases=['O sol poente marcou o caminho!','Vire o outro espelho. Devagar. Meu focinho tá no meio.']
const pistas={
  oasis:['Quem deixou essas marcas?','F • Entre no carro.','Siga as marcas na areia.'],
  caca:['Para onde vai o vento?','W acelera · S freia · F planta','Vou ajudar a virar. Escolha quando plantar!'],
  relogio:['De que lado cai a sombra?','F • Relógio de sol','Siga até o relógio.'],
  ponte:['Ouviu a madeira?','Depois do eco, pule antes do vão.','Vamos saltar juntos!'],
  espelho:['O que mudou de lado?','F • Espelho do nascente','Olhe o canto de cima.'],
  batalha:['Quais vespas ficaram?','J listras · K coroa · L cauda','Vou guiar o próximo golpe.'],
  vigia:['Quando o olho abre?','Olhe o verde e aperte F.','Eu chamo o vigia.'],
  mandibula:['Ouviu as duas batidas?','Espere o eco e aperte F no verde.','Vamos travar juntos!'],
  arco:['Onde termina a trilha?','F • Atravesse o arco.','Continue em frente.']
}
const dicasMesa=[
  ['De que lado o sol faz sombra?','Volte as horas e procure o lado oposto.','Vamos testar uma sombra juntos!'],
  ['O que o espelho troca?','Compare a primeira linha de trás para frente.','Vamos virar uma figura juntos!']
]
export class Viagem{
  constructor(j,p,seed=ler('ecos-semente')??Date.now()){
    this.seed=Number.isSafeInteger(seed)&&seed>=0?seed:0
    Object.assign(this,{j,p,mesas:{},id:-1,segredos:[],usos:{},tela:p.iniciado?'':'inicio',
      local:'',mensagem:'',duracao:0,pausa:new Pausa(),parado:0,erro:-1,ate:0,
      relogio:0,pedido:0,dica:0,som:'',peixe:0,pescados:0,eco:-1})
    this.rodada=tentativa(p.combate,p.pistas.combate)
    this.aplicar()
  }
  aplicar(){
    const {p,j}=this
    const r=combate(p,this.rodada.degrau)
    r.padroes=3;r.quantidade=Math.min(r.calmo?r.quantidade:Math.round(.8*r.quantidade),390)
    j.usos=this.usos;j.conforto=p;j.ritmo=r
    const b=j.batalha;b.ritmo=r
    if(j.modo!=='batalha'||b.venceu)return
    const vivos=b.bichos.filter(o=>o.ativo)
    if(vivos.length>r.quantidade){
      b.meta=b.abertos+Math.ceil((b.meta-b.abertos)*r.quantidade/vivos.length)
      vivos.slice(r.quantidade).forEach(o=>{o.ativo=false})
      b.grade.preencher(b.bichos)
    }
  }
  direcao(){return pistas[this.j.modo]?.[1]??''}
  dizer(s){this.mensagem=s;this.duracao=3.8;this.parado=0;this.sinal=false}
  lembrar(i){
    if(!this.segredos.includes(i))this.segredos.push(i)
    this.som=toques[i];this.usos[i]=!this.usos[i]
    this.dizer(achados[i]);this.salvar()
  }
  get atual(){return this.mesas[this.id]}
  get mesa(){return this.atual?.m}
  pronta(i){return !!this.mesas[i]?.fim}
  escolher(i){
    if(this.pronta(i))return
    const a=tentativa(this.p.pensamento,this.p.pistas.pensamento)
    this.mesas[i]??={a,m:mesa(i,a.degrau,this.seed),limite:rodadas(a.degrau)}
    this.id=i;this.tela=this.local='mesa';this.erro=-1;this.pedido=this.ate=this.parado=0
    this.duracao=0;this.sinal=false;this.repetir();this.salvar()
  }
  repetir(){
    this.eco=-1
  }
  jogar(i){
    if(this.tela!=='mesa'||this.relogio<this.ate||this.eco>=0||this.atual.fim)return
    const t=this.atual,{a,m}=t
    const r=colocar(m,i)
    if(r==='espera')return
    this.som=r==='erro'?'poca':m.id?'cristal':'disco'
    this.erro=-1
    if(r==='erro'){
      this.ate=this.relogio+(m.erros>=2?2.15:1.22);this.erro=i
      this.dizer(m.pista)
      if(falhar(a))this.pedido=.05
    }else{
      this.ate=this.relogio+.36;this.pedido=0
      this.dizer(a.seguidas?'Você tentou de novo e conseguiu!':m.id?'A imagem virou!':'A sombra chegou!')
      a.seguidas=0
      if(r==='feito'){
        if(m.rodada+1<t.limite){
          t.m=mesa(m.id,m.n,this.seed,m.rodada+1);this.repetir()
        }else{
          t.fim=true;this.lembrar(m.id);this.tela='feito';this.dizer(frases[m.id])
          if(this.p.pensamento===a.ritmo)fechar(this.p.pistas.pensamento,a,14*t.limite)
        }
      }
    }
    this.salvar()
  }
  seguir(){
    if(this.tela!=='feito'||!this.atual?.fim)return
    this.tela=this.local='';this.pedido=this.dica=0
    this.som=this.id?'lanterna':'concha'
    this.j.mudar(this.id===0?'ponte':'batalha')
    this.salvar()
  }
  ajuda(){
    this.pedido=0
    if(this.local==='mesa'){
      this.tela='mesa'
      const t=this.atual,m=t.m
      m.nivel=Math.min(3,m.nivel+1);t.a.ajudas++
      this.dizer(dicasMesa[m.id][m.nivel-1])
      if(m.erros>=2)t.limite=m.rodada+1
      this.erro=-1
      if(m.nivel===3&&!m.juntos&&m.feitas.length+1<m.alvo.length&&this.relogio>=this.ate&&this.eco<0){
        m.juntos=true;this.jogar(m.alvo[m.feitas.length])
      }
    }else{
      this.tela='';this.dica=Math.min(3,this.dica+1);this.rodada.ajudas++
      this.dizer(pistas[this.j.modo]?.[this.dica-1]??'Vamos juntos!')
    }
    this.salvar()
  }
  get seguro(){
    if(this.tela)return this.tela==='mesa'&&this.relogio>=this.ate&&this.eco<0
    const j=this.j
    if(j.modo==='caca')return j.caca.fase==='espera'||j.caca.fase==='placar'||
      (j.caca.fase==='corre'&&j.caca.v<.2&&distancia(j.caca,j.caca.tornado)>30)
    if(j.naArena)return this.pedido>0&&!j.batalha.ataque&&(j.modo==='batalha'||j.guardiao.fase==='descanso')
    return !j.terminada&&j.mov.noChao&&!j.mov.velocidade
  }
  tempo(dt){
    this.relogio+=dt
    if(this.tela&&this.tela!=='mesa')return
    if(this.tela){
      this.atual.a.tempo+=dt
    }else if(this.j.naArena)this.rodada.tempo+=dt
    this.duracao-=dt;this.parado+=dt
    if(this.parado>25)this.sinal=true
    const aviso=this.pausa.passo(dt,this.p.pausa,this.seguro&&!this.pedido)
    if(aviso==='aviso'){this.dizer('Pausa em 2 minutos');this.aviso=this.relogio+4}
    if(aviso==='pausa'){
      this.antes=this.tela;this.guardou=this.salvar();this.tela='pausa'
    }else if(this.pedido&&this.seguro&&(this.pedido-=dt)<=0){
      this.pedido=0;this.antes=this.tela;this.tela='ajuda'
    }
  }
  passo(dt,e={}){
    if(this.tela)return
    const j=this.j,p=j.mov.pos
    if(e.agir&&j.modo==='relogio'&&distancia(p,RELOGIO)<2.6)return this.escolher(0)
    if(e.agir&&j.modo==='espelho'&&distancia(p,ESPELHO)<2.6)return this.escolher(1)
    if(this.dica===3&&j.modo==='batalha'&&e.golpe>=0)e={...e,golpe:j.batalha.proximo}
    j.dica=this.dica
    j.passo(dt,e)
    if(j.modo==='oasis'&&p.z<8&&!this.segredos.includes(2))this.lembrar(2)
    if(j.modo==='caca'&&j.caca.v>.2||j.mov.velocidade>.2)this.parado=0
    for(const ev of j.eventos){
      if(['escapou','trocar','caiu','levado','longe'].includes(ev)&&falhar(this.rodada))this.pedido=.01
      if(['folhas','trava','sonda','apoio',...areas].includes(ev)){
        this.pedido=this.dica=this.rodada.seguidas=0;this.parado=0;this.sinal=false
      }
      if(ev==='longe')this.dizer('Mais perto! A sonda ainda não alcança.')
      if(ev==='pousou')this.dizer('Tudo inteiro! Tente de novo.')
      if(ev==='caiu')this.dizer('De volta ao apoio!')
      if(ev==='aviso-vento'&&!this.segredos.includes(3)){this.lembrar(3);this.som=''}
      if(ev==='sonda'&&!this.segredos.includes(4)){this.lembrar(4);this.som=''}
      if(ev==='caca'){this.tela='capitulo';this.capitulo=2}
      if(ev==='relogio'){this.tela='capitulo';this.capitulo=3}
      if(ev==='apoio'){
        if(!this.segredos.includes(5))this.lembrar(5)
        this.dizer('Você chegou ao apoio!')
      }
      if(ev==='mandibula')this.lembrar(6)
      if(ev==='trava'||ev==='vigia'){
        if(this.rodada.ritmo===this.p.combate)fechar(this.p.pistas.combate,this.rodada,20)
        this.rodada=tentativa(this.p.combate,this.p.pistas.combate);this.aplicar()
        this.dizer(ev==='vigia'?'As vespas deram passagem!':j.travas?['Um eco a menos!','Só falta um!','O nó se soltou!'][j.travas-1]:'O vigia acordou!')
      }
      if(areas.includes(ev)||['trava','rodada','apoio'].includes(ev))this.salvar()
    }
  }
  salvar(){
    gravar(CHAVE,this.p)
    return gravar(SAVE,estado(this))
  }
}

export function estado(v){
  const {seed,id,mesas,segredos,usos,rodada,j,dica}=v
  const {modo,travas,medalha,vao,batalha:b,etapa,guardiao,abertura}=j
  return structuredClone({versao:1,seed,id,mesas,segredos,usos,rodada,modo,travas,medalha,
    marcas:j.caca.marcas,vao,dica,etapa,guardiao,abertura,pos:{...j.mov.pos,y:0},
    pendente:v.local==='mesa',total:b.total,carga:b.carga,meta:b.meta,
    abertos:b.abertos,padroes:[...(b.padroes??[])],vivos:b.bichos.map(o=>[o.ativo,o.x,o.z])})
}
export function retomar(v,d){
  const faixa=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
  const valido=a=>faixa(a?.degrau,1,5)&&Number.isFinite(a.tempo)
  if(d?.versao!==1||!Number.isSafeInteger(d.seed)||d.seed<0||!areas.includes(d.modo)||d.modo==='fim')return false
  if(!faixa(d.travas,0,3)||!valido(d.rodada)||!Array.isArray(d.segredos)||!d.segredos.every(i=>faixa(i,0,7)))return false
  if(![d.pos?.x,d.pos?.z,d.etapa,d.abertura,d.guardiao?.t].every(Number.isFinite)||
     !['aviso','aberto','descanso'].includes(d.guardiao?.fase)||!faixa(d.dica,0,3))return false
  const zona=zonas[d.modo]
  if(zona&&(Math.abs(d.pos.x)>zona[0]||d.pos.z<zona[1]||d.pos.z>zona[2]))return false
  if(!faixa(d.medalha,0,3)||!Array.isArray(d.marcas)||d.marcas.length>RODADAS)return false
  for(const a of d.marcas){
    if(!Array.isArray(a?.rivais)||a.rivais.length!==2||![a.jogador,...a.rivais].every(x=>Number.isFinite(x)&&x>LEVA&&x<=LONGE)
      ||a.lugar!==1+a.rivais.filter(x=>x<a.jogador).length)return false
  }
  const q=d.vao
  if(![q?.s,q?.base,q?.y,q?.vy].every(Number.isFinite)||q.s<0||q.s>PONTE.de-PONTE.ate||
    q.base!==0&&!VAOS.some(z=>q.base===PONTE.de-z+1.3))return false
  const mesas={}
  for(const [k,t] of Object.entries(d.mesas??{})){
    const id=Number(k),o=t?.m
    if(!faixa(id,0,1)||!valido(t?.a)||!faixa(t.limite,1,7)||!faixa(o?.rodada,0,t.limite-1)||!Array.isArray(o.feitas))return false
    const m=mesa(id,t.a.degrau,d.seed,o.rodada)
    for(const i of o.feitas)if(!['certo','feito'].includes(colocar(m,i)))return false
    m.juntos=!!o.juntos;m.nivel=faixa(o.nivel,0,3)?o.nivel:0
    mesas[id]={...t,m,fim:completa(m)}
  }
  if(d.pendente&&(!faixa(d.id,0,1)||!mesas[d.id]))return false
  if(d.modo==='batalha'&&(!Array.isArray(d.vivos)||!faixa(d.vivos.length,1,390)||!faixa(d.meta,1,d.vivos.length)
    ||!faixa(d.abertos,0,d.vivos.length)||!faixa(d.carga,0,80)
    ||!d.vivos.every(r=>Array.isArray(r)&&typeof r[0]==='boolean'&&Number.isFinite(r[1])&&Number.isFinite(r[2]))
    ||!Array.isArray(d.padroes)||!d.padroes.every(i=>faixa(i,0,2))))return false
  const {j}=v,b=j.batalha
  Object.assign(v,{mesas,seed:d.seed,id:d.id,segredos:[...d.segredos],usos:{...d.usos},rodada:{...d.rodada},dica:d.dica})
  Object.assign(j,{modo:d.modo,travas:d.travas,medalha:d.medalha,guardiao:{...d.guardiao},abertura:d.abertura,etapa:d.etapa})
  j.mov.colocar({...d.pos,y:0})
  j.vao={s:q.y?q.base:q.s,base:q.base,y:0,vy:0,g:.78}
  if(j.modo==='ponte')j.mov.colocar({x:0,z:PONTE.de-j.vao.s})
  if(j.modo==='caca'){
    j.reiniciarRodada([...d.marcas])
    if(d.marcas.length===RODADAS){
      const ultima=d.marcas.at(-1)
      Object.assign(j.caca,{fase:'placar',rodada:RODADAS,planta:ultima.jogador,pausa:3})
      j.caca.rivais.forEach((a,i)=>{a.planta=ultima.rivais[i];a.fase='placar'})
    }
  }else j.caca.marcas=[...d.marcas]
  b.total=d.total||0
  if(j.modo==='batalha'){
    b.iniciar(ARENA,d.vivos.length,d.meta,j.ritmo)
    b.bichos.forEach((o,i)=>{[o.ativo,o.x,o.z]=d.vivos[i]})
    b.carga=d.carga;b.abertos=d.abertos;b.padroes=new Set(d.padroes);b.grade.preencher(b.bichos)
  }
  if(d.pendente){
    v.local='mesa'
    if(v.pronta(v.id)){v.tela='feito';v.mensagem=frases[v.id]}
    else v.escolher(v.id)
  }
  v.aplicar()
  if(!v.tela)v.dizer(j.modo==='caca'?'Rodada pronta! W para continuar.':'Ficamos aqui!')
  return true
}


import {tentativa,fechar,falhar} from '../conforto/ajuste.js'
import {combate,Pausa,CHAVE,gravar,ler} from '../conforto/regras.js'
import {mesa,colocar,completa,rodadas} from './enigmas.js'
import {areas} from './plano.js'
export const SAVE='celeste-v1'
export const achados=['Lua invertida','Olho solar','Vento de fita','Peixe voador','Anel de ouro','Pluma verde','Guardião de luz','Peixe do lago']
const toques=['cristal','lanterna','madeira','mapa','aro','asa','espirito','perola']
const frases=['Mais leve! Agora trave o céu antes que ele gire!','O céu cabe no espelho!']
const pistas={
  voo:['Onde brilha o vento?','Siga as luzes com A e D.','Vou guiar até a próxima argola.'],
  roda:['Para que lado a roda está caindo?','A e D • Leve a roda para o meio.','Eu equilibro até a próxima ilha.'],
  vaos:['O que muda quando a Lua vira?','Pule na marca de ouro.','Vamos saltar juntos!'],
  batalha:['Quais vespas ficaram?','J listras · K coroa · L cauda','Vou guiar o próximo golpe.'],
  vigia:['Quando o olho abre?','Olhe o verde e aperte F.','Eu chamo o vigia.'],
  serpe:['Quando a seta para?','Aperte F com o anel verde.','Vamos travar juntos!']
}
export class Viagem{
  constructor(j,p,seed=ler('celeste-semente')??Date.now()){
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
    this.som=m.id?'cristal':'disco'
    this.erro=-1
    if(r==='erro'){
      this.ate=this.relogio+(m.erros>=2?2.15:1.22);this.erro=i
      this.dizer(m.pista)
      if(falhar(a))this.pedido=.05
    }else{
      this.ate=this.relogio+.36;this.pedido=0
      this.dizer(a.seguidas?'Você tentou de novo e conseguiu!':m.id?'O raio chegou!':'Você virou o disco!')
      a.seguidas=0
      if(r==='feito'){
        if(m.rodada+1<t.limite){
          t.m=mesa(m.id,m.n,this.seed,m.rodada+1);this.repetir()
        }else{
          t.fim=true;this.tela='feito';this.dizer(frases[m.id])
          if(this.p.pensamento===a.ritmo)fechar(this.p.pistas.pensamento,a,14*t.limite)
        }
      }
    }
    this.salvar()
  }
  seguir(){
    this.tela=this.local='';this.pedido=this.dica=0
    this.som=this.id?'lanterna':'concha'
    if(this.id===0)this.j.mudar('vaos')
    else{
      this.j.mudar('batalha',-30)
      const n=this.j.ritmo.quantidade
      this.j.batalha.iniciar({x:0,z:-36},n,Math.ceil(n*.82),this.j.ritmo)
    }
    this.salvar()
  }
  ajuda(){
    this.pedido=0
    if(this.local==='mesa'){
      this.tela='mesa'
      const t=this.atual,m=t.m
      m.nivel=Math.min(3,m.nivel+1);t.a.ajudas++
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
    if(j.modo==='roda')return j.roda.v<.2
    if(j.modo==='voo'||j.modo==='vara')return j.voo.v<.2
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
  passo(dt,e){
    if(this.tela)return
    const j=this.j,p=j.mov.pos
    if(e.agir&&j.modo==='discos'&&p.z<2)return this.escolher(0)
    if(e.agir&&j.modo==='lentes'&&p.z<-25)return this.escolher(1)
    if(this.dica===3&&j.modo==='batalha'&&e.golpe>=0)e={...e,golpe:j.batalha.proximo}
    j.dica=this.dica
    j.passo(dt,e)
    if(j.modo==='vila'&&p.z<8&&!this.segredos.includes(2))this.lembrar(2)
    if(j.modo==='roda'&&j.roda.v>.2||j.voo.v>.2)this.parado=0
    if(this.pedido&&j.modo==='voo')this.sinal=true
    for(const ev of j.eventos){
      if(['escapou','trocar','caiu','perdeu'].includes(ev)&&falhar(this.rodada))this.pedido=.01
      if(['folhas','trava','argola','apoio','pouso','voo','roda','discos','lentes','vigia','serpe'].includes(ev)){
        this.pedido=this.dica=this.rodada.seguidas=0;this.parado=0;this.sinal=false
      }
      if(ev==='caiu')this.dizer(j.modo==='roda'?'De volta ao apoio!':'De volta à faixa!')
      if(ev==='rasante')this.lembrar(3)
      if(ev==='argola'&&!this.segredos.includes(4))this.lembrar(4)
      if(ev==='roda'){this.tela='capitulo';this.capitulo=2;j.voo.v=0}
      if(ev==='discos'){this.tela='capitulo';this.capitulo=3}
      if(ev==='apoio'){
        if(!this.segredos.includes(5))this.lembrar(5)
        this.dizer('Você chegou ao apoio!');this.salvar()
      }
      if(ev==='serpe')this.lembrar(6)
      if(ev==='trava'||ev==='vigia'){
        if(this.rodada.ritmo===this.p.combate)fechar(this.p.pistas.combate,this.rodada,20)
        this.rodada=tentativa(this.p.combate,this.p.pistas.combate);this.aplicar()
        this.dizer(ev==='vigia'?'As vespas deram passagem!':j.travas?['Um giro a menos!','Só falta um!','O nó se soltou!'][j.travas-1]:'O vigia acordou!')
      }
      if(areas.includes(ev)||ev==='trava'||ev==='argola')this.salvar()
    }
  }
  salvar(){
    gravar(CHAVE,this.p)
    return gravar(SAVE,estado(this))
  }
}
export function estado(v){
  const {seed,id,mesas,segredos,usos,rodada,j,dica}=v
  const {modo,travas,voo,roda,vao,batalha:b,etapa,guardiao,abertura}=j
  return {versao:1,seed,id,mesas,segredos,usos,rodada,modo,travas,voo,roda,vao,dica,etapa,guardiao,abertura,
    pos:{...j.mov.pos,y:0},pendente:v.local==='mesa',total:b.total,carga:b.carga,meta:b.meta,
    abertos:b.abertos,padroes:[...(b.padroes??[])],vivos:b.bichos.map(o=>[o.ativo,o.x,o.z])}
}
export function retomar(v,d){
  const faixa=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
  const valido=a=>faixa(a?.degrau,1,5)&&Number.isFinite(a.tempo)
  if(d?.versao!==1||!Number.isSafeInteger(d.seed)||d.seed<0||!areas.includes(d.modo)||d.modo==='fim')return false
  if(!faixa(d.travas,0,3)||!valido(d.rodada)||!Array.isArray(d.segredos)||!d.segredos.every(i=>faixa(i,0,7)))return false
  if(![d.pos?.x,d.pos?.z,d.etapa,d.abertura,d.guardiao?.t].every(Number.isFinite)||
     !['aviso','aberto','descanso'].includes(d.guardiao?.fase))return false
  for(const grupo of ['roda','voo','vao'])for(const [k,x] of Object.entries(v.j[grupo])){
    const valor=d[grupo]?.[k]
    if(Array.isArray(x)?!Array.isArray(valor):!Number.isFinite(valor))return false
  }
  if(!faixa(d.voo.tentados,0,18)||d.voo.s<0||d.voo.s>1444||d.roda.s<0||d.roda.s>73)return false
  const mesas={}
  for(const [k,t] of Object.entries(d.mesas??{})){
    const id=Number(k),o=t?.m
    if(!faixa(id,0,1)||!valido(t?.a)||!faixa(t.limite,1,7)||!faixa(o?.rodada,0,t.limite-1)||!Array.isArray(o.feitas))return false
    const m=mesa(id,t.a.degrau,d.seed,o.rodada)
    for(const i of o.feitas)if(!['certo','feito'].includes(colocar(m,i)))return false
    m.juntos=!!o.juntos;m.nivel=faixa(o.nivel,0,3)?o.nivel:0
    mesas[id]={...t,m,fim:completa(m)}
  }
  if(d.pendente&&!mesas[d.id])return false
  if(d.modo==='batalha'&&(!Array.isArray(d.vivos)||!faixa(d.vivos.length,1,390)||!faixa(d.meta,1,d.vivos.length)
    ||!d.vivos.every(r=>Number.isFinite(r?.[1])&&Number.isFinite(r[2]))||!Array.isArray(d.padroes)))return false
  const {j}=v,b=j.batalha
  Object.assign(v,{mesas,seed:d.seed,id:d.id,segredos:d.segredos,usos:d.usos??{},rodada:d.rodada,dica:d.dica})
  for(const k of ['modo','travas','voo','roda','vao','etapa','guardiao','abertura'])j[k]=d[k]
  j.mov.colocar({...d.pos,y:0})
  j.roda.v=j.roda.dx=j.voo.v=j.voo.dx=j.voo.dy=0
  if(j.modo==='roda')j.retomando=true
  if(j.modo==='vaos'&&j.vao.y)Object.assign(j.vao,{s:Math.max(0,j.vao.base),y:0,vy:0})
  b.total=d.total||0
  if(j.modo==='batalha'){
    b.iniciar({x:0,z:-36},d.vivos.length,d.meta,j.ritmo)
    b.bichos.forEach((o,i)=>{[o.ativo,o.x,o.z]=d.vivos[i]})
    b.carga=d.carga;b.abertos=d.abertos;b.padroes=new Set(d.padroes);b.grade.preencher(b.bichos)
  }
  if(d.pendente){
    v.local='mesa'
    if(v.pronta(v.id)){v.tela='feito';v.mensagem=frases[v.id]}
    else v.escolher(v.id)
  }
  v.aplicar()
  if(!v.tela)v.dizer(['roda','voo','vara'].includes(j.modo)?'Ficamos aqui! W para continuar.':'Ficamos aqui!')
  return true
}

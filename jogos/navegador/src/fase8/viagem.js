import { tentativa, fechar, falhar } from '../conforto/ajuste.js'
import { combate, Pausa, CHAVE, gravar } from '../conforto/regras.js'
import { mesa, colocar, opcoes, completo, lotes } from './oficina.js'
import { VALVULA, OFICINA, distancia, inicioDe, limitar } from './plano.js'
export const SAVE='forja-v1'
export const achados=['Dente de cobre','Assobio da mola','Estrela de vidro','Chapéu de peso','Serrote cantor','Régua de fogo','Giro da raposa','Peixe de vidro']
export const efeitos=['Inverta as rodas','Impulso no carro','Toque o vidro','Bata na bigorna','Puxe o serrote','Acenda os trilhos','Dê uma volta','Pesque no lago']
const toques=['roda-corrente','asa','cristal','bronze','madeiraVelha','brasa','raposa','perola']
const frase=['As rodas se encontraram!','Você montou a pista!','O vidro ganhou forma!','Os pratos se alinharam!']
export class Viagem{
  constructor(j,p,seed=Date.now()>>>0){
    Object.assign(this,{j,p,seed,mesas:{},id:-1,segredos:[],usos:{},tela:p.iniciado?'':'inicio',
      antes:'',mensagem:'',duracao:0,pausa:new Pausa(),parado:0,sinal:false,erro:-1,ate:0,
      relogio:0,pedido:0,local:'',dica:0,som:'',peixe:0,pescados:0})
    this.rodada=tentativa(p.combate,p.pistas.combate)
    this.aplicar()
  }
  aplicar(){
    const {p,j}=this,r=combate(p,this.rodada.degrau)
    j.usos=this.usos
    r.padroes=3;r.base=r.vel
    r.quantidade=Math.min(r.calmo?r.quantidade:Math.round(.8*r.quantidade),390)
    j.ritmo=r;j.conforto=p
    const b=j.batalha
    b.ritmo=r
    if(j.modo!=='batalha'||b.venceu)return
    const vivos=b.bichos.filter(o=>o.ativo)
    if(vivos.length>r.quantidade){
      b.meta=b.abertos+Math.ceil((b.meta-b.abertos)*r.quantidade/vivos.length)
      vivos.slice(r.quantidade).forEach(o=>{o.ativo=false})
      b.grade.preencher(b.bichos)
    }
  }
  dizer(s){this.mensagem=s;this.duracao=3.6;this.parado=0;this.sinal=false}
  lembrar(i){
    if(!this.segredos.includes(i))this.segredos.push(i)
    this.som=toques[i]
    this.usos[i]=!this.usos[i]
    this.j.usos=this.usos
    if(i===1&&this.j.modo==='corrida')this.j.rali.eu.turbo=2
    if(i===6)this.j.giroRaposa=this.j.tempo
    this.dizer(achados[i]+' • '+efeitos[i])
    this.salvar()
  }
  get atual(){return this.mesas[this.id]}
  get mesa(){return this.atual?.m}
  get rodadas(){return this.atual?.limite??lotes(this.mesa.n)}
  pronta(i){return !!this.mesas[i]?.fim}
  escolher(i){
    if(this.pronta(i))return
    const a=tentativa(this.p.pensamento,this.p.pistas.pensamento)
    this.mesas[i]??={a,m:mesa(i,a.degrau,this.seed),plano:[]}
    this.id=i;this.tela=this.local='mesa';this.pedido=0;this.erro=-1;this.ate=0;this.duracao=0;this.parado=0;this.sinal=false
  }
  jogar(i){
    if(this.tela!=='mesa'||this.relogio<this.ate||this.atual.fim)return
    const t=this.atual,{a,m}=t
    const r=colocar(m,i)
    if(r==='espera')return
    if(r==='erro'){
      this.ate=this.relogio+(m.erros>=2?1.8:.95);this.erro=i;this.som='rolha'
      this.dizer(m.pista)
      if(falhar(a))this.pedido=.05
    }else{
      this.ate=this.relogio+.32;this.erro=-1;this.pedido=0;this.som='disco'
      this.dizer(a.seguidas?'Você tentou de novo e conseguiu!':['Encaixou!','Isso!','Bem no lugar!'][m.feitas.length%3])
      a.seguidas=0
      if(r==='feito'){
        if(m.id===1)t.plano.push(...m.feitas.map(k=>m.opcoes[k]))
        const prox=tentativa(this.p.pensamento,this.p.pistas.pensamento)
        if(prox.ritmo!==a.ritmo)Object.assign(a,{ritmo:prox.ritmo,degrau:prox.degrau})
        if(m.rodada+1<(t.limite??lotes(a.degrau))){
          t.m=mesa(m.id,a.degrau,this.seed,m.rodada+1)
        }else{
          t.fim=true;this.tela='feito'
          this.dizer(frase[m.id]);this.som=['roda-corrente','concha','mosaico','bronze'][m.id]
          fechar(this.p.pistas.pensamento,a,18*lotes(a.degrau))
        }
      }
    }
    this.salvar()
  }
  seguir(){
    const j=this.j
    this.tela='';this.local='';this.pedido=this.dica=0
    if(this.id===0){j.mudar('bancada');j.mov.colocar(inicioDe('bancada'));this.som='portao'}
    else if(this.id===1){
      j.largada(this.atual.plano,this.atual.a.degrau)
      this.capitulo=2;this.tela='capitulo';this.som='corrida'
    }else if(!this.pronta(2)||!this.pronta(3))this.escolher(this.id===2?3:2)
    else{
      j.mudar('travessia');j.mov.colocar(inicioDe('travessia'))
      this.capitulo=3;this.tela='capitulo';this.som='canal'
    }
    this.salvar()
  }
  ajuda(){
    this.pedido=0
    if(this.local==='mesa'){
      this.tela='mesa'
      const m=this.mesa
      m.nivel=Math.min(3,m.nivel+1)
      this.atual.a.ajudas++
      // Aceitar a oferta da raposa dispensa repetições da mesma tarefa.
      // Mesmo a rodada mais curta dos trilhos tem duas bifurcações.
      if(m.erros>=2&&!this.atual.limite)this.atual.limite=m.rodada+1
      this.erro=-1
      if(m.nivel===3&&!m.juntos&&m.feitas.length+1<m.alvo.length&&this.relogio>=this.ate){
        m.juntos=true
        this.jogar(opcoes(m)[0])
      }
    }else{
      this.tela='';this.dica=Math.min(3,this.dica+1);this.rodada.ajudas++
      this.dizer(this.j.modo==='batalha'?'Qual besouro ficou para trás?':'Já viu o círculo ficar verde?')
    }
    this.salvar()
  }
  get seguro(){
    if(this.tela)return this.tela==='mesa'&&this.relogio>=this.ate
    const j=this.j
    return !j.terminada&&!j.batalha.ataque&&j.mov.noChao&&
      (j.naArena?this.pedido>0&&(j.modo==='batalha'||['sobe','preso'].includes(j.brasa.fase)):j.modo==='corrida'?j.rali.eu.v<.1:!j.mov.velocidade)
  }
  tempo(dt){
    this.relogio+=dt
    if(this.tela&&this.tela!=='mesa')return
    if(this.tela)this.atual.a.tempo+=dt
    if(this.j.naArena)this.rodada.tempo+=dt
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
    if(e.agir&&j.mov.noChao){
      if(j.modo==='chegada'&&distancia(p,VALVULA)<3.7)return this.escolher(0)
      if(j.modo==='bancada'&&p.z<-2.4)return this.escolher(1)
      if(j.modo==='oficina'&&distancia(p,OFICINA)<3.7)return this.escolher(this.pronta(2)||p.x>.4&&!this.pronta(3)?3:2)
    }
    if(j.modo==='travessia'&&this.rodada.ritmo!==this.p.combate){
      this.rodada=tentativa(this.p.combate,this.p.pistas.combate)
      this.aplicar()
    }
    if(this.dica>=2&&j.modo==='brasa')j.ritmo.raio=2.2
    if(this.dica===3&&j.modo==='batalha'&&e.golpe>=0)e={...e,golpe:j.batalha.proximo}
    const antes=j.modo
    j.passo(dt,e)
    for(const ev of j.eventos){
      if(['escapou','trocar','empurrao'].includes(ev)&&falhar(this.rodada))this.pedido=.08
      if(['folhas','pisada'].includes(ev)){
        this.pedido=this.dica=this.rodada.seguidas=0;this.parado=0;this.sinal=false
      }
      if(ev==='pisada'||ev==='brasa'&&antes==='batalha'){
        if(this.rodada.ritmo===this.p.combate)fechar(this.p.pistas.combate,this.rodada,20)
        this.rodada=tentativa(this.p.combate,this.p.pistas.combate);this.aplicar()
        this.dizer(ev==='brasa'?'Você abriu o caminho!':['Uma volta no nó!','Só mais uma!','Você soltou o nó!'][j.pisadas-1])
        this.salvar()
      }
      if(ev==='volta'){this.dizer('Trecho '+j.rali.volta+' • Você passou pelo fole!');this.salvar()}
      if(ev==='chegadaRali'){
        for(const lado of new Set(j.rali.p.plano))if(lado)this.lembrar(lado<0?4:5)
        this.dizer(j.rali.lugar+'º lugar • '+achados[this.segredos.at(-1)])
      }
      if(ev==='agua'||ev==='vapor'||ev==='fole'&&j.naArena){
        if(!this.segredos.includes(6))this.lembrar(6)
        this.dizer({agua:'A água amoleceu as cascas!',vapor:'O vapor deixou todos lentos!',fole:'O fole encheu sua linha de luz!'}[ev])
      }
    }
    if(j.modo==='corrida'&&!j.rali.aguarda&&j.rali.eu.v>.3){this.parado=0;this.sinal=false}
    if(antes!==j.modo)this.salvar()
  }
  estado(){
    const {seed,id,mesas,segredos,rodada,j}=this
    const {modo,pisadas,rali,batalha:b}=j
    return {seed,id,mesas,segredos,usos:this.usos,rodada,modo,pisadas,pos:{...j.mov.pos},
      corrida:modo==='corrida'?{carros:rali.carros,volta:rali.volta,tempo:rali.tempo,media:rali.media}:null,
      total:b.total,carga:b.carga,meta:b.meta,abertos:b.abertos,vivos:b.bichos.map(o=>o.ativo),
      pendente:this.local==='mesa'}
  }
  salvar(){gravar(CHAVE,this.p);return gravar(SAVE,this.estado())}
}
export function retomar(v,d){
  if(!d||!Number.isInteger(d.seed)||!['chegada','bancada','corrida','oficina','travessia','batalha','brasa','arco'].includes(d.modo))return false
  const {j}=v
  const faixa=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
  if(!faixa(d.pisadas,0,3)||!faixa(d.rodada?.degrau,1,5)||!Array.isArray(d.segredos)||
    !d.segredos.every(i=>faixa(i,0,7))||![d.pos?.x,d.pos?.z].every(Number.isFinite))return false
  const mesas={}
  for(const [k,t] of Object.entries(d.mesas??{})){
    const id=Number(k),o=t?.m
    if(!faixa(id,0,3)||!faixa(t?.a?.degrau,1,5)||!faixa(o?.n,1,5)||!faixa(o.rodada,0,6)||
      !Array.isArray(o.feitas)||!Array.isArray(t.plano)||t.plano.length>60||!t.plano.every(i=>faixa(i,-1,1)))return false
    const m=mesa(id,o.n,d.seed,o.rodada)
    for(const i of o.feitas)if(!opcoes(m).includes(i)||colocar(m,i)==='erro')return false
    m.nivel=faixa(o.nivel,0,3)?o.nivel:0
    m.juntos=!!o.juntos
    if(t.limite!=null&&!faixa(t.limite,1,7))return false
    m.tentadas=Array.isArray(o.tentadas)?o.tentadas.filter(i=>faixa(i,0,m.opcoes.length-1)&&!opcoes(m).includes(i)).slice(-8):[]
    m.erros=m.tentadas.length
    mesas[id]={...t,m,fim:completo(m)}
  }
  if(d.pendente&&!mesas[d.id])return false
  if(d.modo==='corrida'&&(!mesas[1]?.fim||d.corrida?.carros?.length!==4||!d.corrida.carros.every(o=>[o.s,o.v,o.faixa].every(Number.isFinite))))return false
  if(d.modo==='batalha'&&(!Array.isArray(d.vivos)||!faixa(d.vivos.length,1,390)||!faixa(d.meta,1,d.vivos.length)))return false
  Object.assign(v,{mesas,seed:d.seed,id:d.id,segredos:d.segredos,usos:d.usos??{},rodada:d.rodada})
  j.pisadas=d.pisadas;j.modo=d.modo
  j.mov.colocar(d.pos)
  const b=j.batalha
  b.total=d.total||0
  if(j.modo==='corrida'){
    j.largada(mesas[1].plano,mesas[1].a.degrau)
    Object.assign(j.rali,d.corrida,{aguarda:true})
  }else if(j.modo==='batalha'){
    b.iniciar({x:0,z:-34},d.vivos.length,d.meta,j.ritmo)
    b.bichos.forEach((o,i)=>o.ativo=!!d.vivos[i])
    b.carga=limitar(d.carga,0,80);b.abertos=d.abertos
    b.grade.preencher(b.bichos)
  }else if(j.modo==='brasa')j.chamar()
  else if(j.modo==='arco'){j.abertura=1;j.etapa=4}
  if(d.pendente){
    v.local='mesa'
    if(v.pronta(v.id)){v.tela='feito';v.mensagem=frase[v.id]}
    else v.escolher(v.id)
  }
  j.eventos.length=0;v.aplicar()
  if(!v.tela)v.dizer(j.modo==='corrida'?'Ficamos aqui! W para continuar.':'Ficamos aqui!')
  return true
}

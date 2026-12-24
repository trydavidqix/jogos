import { tentativa, fechar, falhar } from '../conforto/ajuste.js'
import { combate, Pausa, CHAVE, gravar } from '../conforto/regras.js'
import { mesa, colocar, opcoes, completa, etapas } from './trilhas.js'
import { CORREIO, distancia, CLAREIRA, DEGRAUS, ENTREGAS } from './plano.js'

export const SAVE='floresta-v1'
export const blocos=[[0,1],[2],[3,4],[5,6]]
export const achados=['Apito de folha','Caixa de estrelas','Trilho de luz','Pulo duplo','Chuva dourada','Eco do bosque','Giro da raposa','Peixe da lua']
export const efeitos=['Toque um assobio','Acenda a carga','Marque o caminho','Pule um cogumelo','Mude a cor da chuva','Ouça o bosque','Veja a raposa girar','Solte um peixe no lago']
const falas=['Você alinhou as sementes!','A balança ficou reta!','A carta chegou!','O desenho continuou!','Todos os brotos beberam!','Você repetiu o eco!','Todas as peças couberam!']
export class Viagem {
  constructor(j,p,seed=Date.now()>>>0){
    this.j=j;this.p=p;this.seed=seed
    this.mesas={};this.grupo=-1;this.id=-1
    this.segredos=[];this.usos={};this.ramo=0
    this.tela=p.iniciado?'':'inicio'
    this.antes='';this.mensagem='';this.duracao=0;this.pausa=new Pausa()
    this.parado=0;this.sinal=false;this.erro=-1;this.ate=0;this.relogio=0
    this.falhas={};this.pedido=0;this.local='';this.dica=0
    this.ultimo=0;this.som='';this.peixe=0;this.pescados=0
    this.rodada=tentativa(p.combate,p.pistas.combate)
    this.aplicar()
  }
  aplicar(){
    const {p,j}=this
    if(this.atual&&!this.atual.fim&&this.atual.a.ritmo!==p.pensamento){
      this.atual.proximo=tentativa(p.pensamento,p.pistas.pensamento)
    }else if(this.atual)delete this.atual.proximo
    const r=combate(p,this.rodada.degrau)
    j.ritmo=r
    j.conforto=p
    j.usos=this.usos
    const b=j.batalha
    if(!b.bichos.length)return
    b.ritmo=r
    // Ao reduzir a multidão, preservar os acertos e o avanço proporcional.
    const vivos=b.bichos.filter(o=>o.ativo)
    if(vivos.length>r.quantidade&&!b.venceu){
      const faltam=Math.ceil((b.meta-b.abertos)*r.quantidade/vivos.length)
      vivos.slice(r.quantidade).forEach(o=>{o.ativo=false})
      b.meta=b.abertos+faltam
      b.grade.preencher(b.bichos)
    }
  }
  dizer(texto){
    this.mensagem=texto;this.duracao=3.1
    this.parado=0;this.sinal=false
  }
  salvar(){
    gravar(CHAVE,this.p)
    return gravar(SAVE,this.estado())
  }
  lembrar(i){
    if(!this.segredos.includes(i))this.segredos.push(i)
    this.usos[i]=!this.usos[i]
    if(i===6)this.j.giroRaposa=this.j.tempo
    this.som=['concha','lanterna','perola','cogumelo','poca','cervo','folhas','rolha'][i]
    this.dizer(achados[i]+' • '+efeitos[i])
    this.salvar()
  }
  get atual(){return this.mesas[this.id]}
  get mesa(){return this.atual?.m}
  pronta(i){return !!this.mesas[i]?.fim}
  abrir(g){
    this.grupo=g
    const id=blocos[g].find(i=>!this.pronta(i))
    if(id===undefined)return false
    this.escolher(id)
    return true
  }
  escolher(id){
    if(this.pronta(id)||!blocos[this.grupo]?.includes(id))return
    const p=this.p
    if(!this.mesas[id]){
      const a=tentativa(p.pensamento,p.pistas.pensamento)
      this.mesas[id]={a,m:mesa(id,a.degrau,this.seed)}
    }
    this.pedido=0;this.local='mesa'
    this.id=id;this.tela='mesa';this.erro=-1;this.parado=0;this.sinal=false
  }
  jogar(i){
    const {m,a}=this.atual
    if(this.tela!=='mesa'||this.relogio<this.ate||this.atual.fim)return
    const res=colocar(m,i)
    if(res==='espera')return
    this.erro=-1
    if(res==='erro'){
      this.erro=i;this.ate=this.relogio+.95
      this.som='rolha'
      if(falhar(a)){this.pedido=.06;this.local='mesa'}
    }else{
      this.pedido=0
      const repetiu=a.seguidas>0
      a.seguidas=0
      this.som='perola'
      this.dizer(repetiu?'Você tentou de novo e conseguiu!':res==='feito'?falas[m.id]:
        ['Achou a próxima!','Essa ficou no lugar!','Mais uma certa!'][m.feitas.length%3])
      if(res==='feito'){
        this.ate=this.relogio+.36
        if(m.rodada+1<etapas(m.n)){
          // Ao trocar de ritmo conserve as peças da rodada em curso.
          const n=this.atual.proximo?.degrau??m.n
          if(this.atual.proximo){
            Object.assign(a,{ritmo:this.atual.proximo.ritmo,degrau:n})
            delete this.atual.proximo
          }
          this.atual.m=mesa(m.id,n,m.semente,Math.min(m.rodada+1,etapas(n)-1))
        }else{
          this.atual.fim=true
          if(this.p.pensamento===a.ritmo)fechar(this.p.pistas.pensamento,a,18*etapas(m.n))
          this.tela='feito'
        }
      }
    }
    this.salvar()
  }
  seguir(){
    if(this.abrir(this.grupo))return
    this.local='';this.dica=0;this.pedido=0
    this.tela=this.grupo===1&&!this.ramo?'escolha':''
    this.salvar()
  }
  ajuda(){
    this.pedido=0
    if(this.local==='mesa'){
      const {m,a}=this.atual
      this.tela='mesa'
      m.nivel=Math.min(3,m.nivel+1)
      a.ajudas++
      if(m.nivel===3&&opcoes(m).length&&m.feitas.length===0){
        m.ver=false
        this.jogar(opcoes(m)[0])
      }
    }else{
      this.tela=''
      this.dica=Math.min(3,this.dica+1)
      if(this.j.naArena)this.rodada.ajudas++
      this.dizer(this.dica>1?this.j.naArena?'Veja o desenho do golpe.':this.j.pequeno?'Pule reto no cogumelo.':'Siga pelo meio da trilha.':this.local.startsWith('golpe')?'Qual broto ainda está aqui?':this.j.pequeno?'E se pular sem virar?':this.j.naArena?'Viu o círculo ficar verde?':'E se soltar o acelerador?')
    }
    this.salvar()
  }
  falha(k){
    if(this.local!==k){this.dica=0;this.falhas[k]=0}
    this.local=k
    this.falhas[k]=(this.falhas[k]||0)+1
    if(this.falhas[k]%2===0)this.pedido=.55
    if(this.j.naArena)falhar(this.rodada)
  }
  get seguro(){
    const j=this.j
    if(this.tela)return this.tela==='mesa'&&this.relogio>=this.ate
    if(j.terminada||j.batalha.ataque||!j.mov.noChao)return false
    if(j.modo==='cervo')return j.cervo.fase==='baixo'&&j.cervo.t>.4
    if(j.modo==='correio')return Math.abs(j.correio.v)<.1
    return !j.mov.velocidade&&(!j.naArena||j.batalha.venceu||this.pedido>0)
  }
  tempo(dt){
    this.relogio+=dt
    if(this.tela&&this.tela!=='mesa')return
    if(this.tela==='mesa')this.atual.a.tempo+=dt
    if(this.j.naArena&&!this.tela)this.rodada.tempo+=dt
    this.duracao-=dt
    this.parado+=dt
    if(this.parado>25)this.sinal=true
    const aviso=this.pausa.passo(dt,this.p.pausa,this.seguro&&!this.pedido)
    if(aviso==='aviso'){this.dizer('Pausa em 2 minutos');this.aviso=this.relogio+4}
    if(aviso==='pausa'){
      this.antes=this.tela
      this.guardou=this.salvar()
      this.tela='pausa'
    }else if(this.pedido&&this.seguro&&(this.pedido-=dt)<=0){
      this.pedido=0;this.antes=this.tela;this.tela='ajuda'
    }
  }
  passo(dt,e){
    const j=this.j,p=j.mov.pos,v=j.correio
    if(this.tela)return
    if(j.modo==='chegada'&&e.agir&&j.mov.noChao&&distancia(p,CORREIO)<3.85&&this.abrir(0))return
    if(j.modo==='correio'&&v.entregues===1&&!this.ramo){
      if(!this.abrir(1))this.tela='escolha'
      return
    }
    if(j.pequeno&&j.degrau===2&&j.mov.noChao&&e.saltar&&this.abrir(2))return
    if(j.modo==='ponte'&&p.z<-126&&this.abrir(3))return
    if(j.modo==='ponte'&&this.rodada.ritmo!==this.p.combate){
      this.rodada=tentativa(this.p.combate,this.p.pistas.combate)
      this.aplicar()
    }
    const r=j.ritmo
    if(this.dica>=2){
      if(j.pequeno&&this.dica>=3)e={...e,x:0,z:1}
      if(j.modo==='cervo')r.raio=2.7
      if(j.modo==='batalha'&&this.dica===3&&e.golpe>=0)e={...e,golpe:j.batalha.proximo}
    }
    if(j.modo==='correio'){
      v.ramo=this.ramo
      v.assistir=this.dica>=2||this.p.pensamento==='passeio'
    }
    if(j.pequeno&&this.p.pensamento==='passeio')e={...e,x:(e.x||0)*.32}
    const antes=j.modo
    j.passo(dt,e)
    let salva=false
    for(const ev of j.eventos){
      if(['carga','queda','empurrao'].includes(ev))this.falha(ev+j.degrau+'-'+v.entregues+'-'+j.pisadas)
      if(ev==='trocar'&&!j.batalha.venceu)this.falha('golpe'+j.pisadas)
      if(ev==='folhas'){
        this.parado=0;this.sinal=false
        this.rodada.seguidas=0
        this.pedido=0;this.dica=0;this.local=''
      }
      if(ev==='pisada'){
        if(this.rodada.ritmo===this.p.combate)fechar(this.p.pistas.combate,this.rodada,20)
        this.rodada=tentativa(this.p.combate,this.p.pistas.combate)
        this.aplicar()
      }
      if(ev==='cogumelo'&&j.degrau===3&&this.usos[3]){
        j.degrau++;j.mov.colocar(DEGRAUS[3]);this.usos[3]=false
      }
      if(ev==='entrega'&&v.entregues===1)v.v=0
      const elogio={correio:'Você achou o furgão!',entrega:'Carta entregue!',recolher:'Você recuperou a caixa!',
        cogumelo:['No primeiro chapéu!','Duas ilhas de cogumelo!','Já passou da metade!','Falta só um salto!','Chegou ao topo!'][j.degrau-1],
        ponte:'Você acordou o salgueiro!',batalha:'A clareira se abriu!',pisada:'Mais um laço solto!',solta:'Você soltou o nó!',fim:'Você encontrou a semente!'}[ev]
      if(elogio){
        this.dizer(this.falhas[this.local]?'Você tentou de novo e conseguiu!':elogio)
        this.local='';this.pedido=0;this.dica=0;salva=true
      }
    }
    if(j.modo!==antes&&(j.pequeno||j.modo==='ponte')){
      this.capitulo=j.pequeno?2:3
      this.tela='capitulo'
    }
    if(antes!==j.modo||salva)this.salvar()
  }
  estado(){
    const j=this.j,v=j.correio,b=j.batalha
    return {seed:this.seed,grupo:this.grupo,id:this.id,mesas:this.mesas,ramo:this.ramo,segredos:this.segredos,usos:this.usos,
      modo:j.modo,pos:{...j.mov.pos},entregues:v.entregues,s:v.s,lado:v.lado,corda:v.corda,degrau:j.degrau,pisadas:j.pisadas,
      total:b.total,abertos:b.abertos,meta:b.meta,carga:b.carga,vivos:b.bichos.map(o=>o.ativo),respira:j.cervo.fase==='respira',
      rodada:this.rodada,pendente:this.tela==='mesa'||this.antes==='mesa'}
  }
}

export function retomar(v,d){
  if(!d||!Number.isInteger(d.seed)||!['chegada','correio','formiga','ponte','batalha','cervo','arco'].includes(d.modo))return false
  const j=v.j,b=j.batalha,c=j.correio
  const faixa=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
  if(!faixa(d.entregues,0,3)||!faixa(d.pisadas,0,3)||!faixa(d.degrau,0,5)||!faixa(d.grupo,-1,3)||
    !faixa(d.ramo,-1,1)||!Array.isArray(d.segredos)||!d.segredos.every(i=>faixa(i,0,7))||
    !Number.isFinite(d.pos?.x)||!Number.isFinite(d.pos?.z)||!faixa(d.total,0,5000)||
    !faixa(d.rodada?.degrau,1,5)||!Array.isArray(d.vivos)||d.vivos.length>600||
    (d.modo==='correio'&&(d.entregues>2||![d.lado,d.corda,d.s].every(Number.isFinite)))||
    (['batalha','cervo'].includes(d.modo)&&d.pisadas>=3))return false
  const mesas={}
  for(const [k,item] of Object.entries(d.mesas??{})){
    const i=Number(k),a=item?.a,o=item?.m
    if(!faixa(i,0,6)||!faixa(a?.degrau,1,5)||!faixa(o?.rodada,0,etapas(a.degrau)-1)||!Array.isArray(o.feitas)||o.feitas.length>15)return false
    const m=mesa(i,a.degrau,d.seed,o.rodada)
    m.ver=false
    for(const n of o.feitas)if(!opcoes(m).includes(n)||colocar(m,n)==='erro')return false
    m.ver=!!o.ver;m.nivel=faixa(o.nivel,0,3)?o.nivel:0
    mesas[i]={m,a,fim:completa(m)}
  }
  Object.assign(v,{mesas,seed:d.seed,ramo:d.ramo,segredos:d.segredos,usos:d.usos||{},rodada:d.rodada,grupo:d.grupo})
  j.pisadas=d.pisadas;j.degrau=d.degrau
  c.entregues=d.entregues;c.repor();c.ramo=v.ramo
  j.modo=d.modo
  j.mov.colocar({x:Math.min(14,Math.max(-14,d.pos.x)),z:Math.max(-163,Math.min(11,d.pos.z))})
  if(j.modo==='correio'){
    c.s=Math.max(ENTREGAS[c.entregues-1]??0,Math.min(ENTREGAS[c.entregues],d.s))
    c.lado=Math.min(3,Math.max(-3,d.lado));c.corda=Math.max(0,Math.min(1,d.corda))
    j.mov.colocar(c)
  }
  if(j.pequeno)j.mov.colocar(j.apoio)
  b.total=d.total
  if(j.naArena){
    j.onda()
    if(!d.respira&&faixa(d.meta,1,d.vivos.length)&&faixa(d.abertos,0,d.meta+600)){
      b.iniciar(CLAREIRA,d.vivos.length,d.meta,j.ritmo)
      b.bichos.forEach((o,i)=>o.ativo=!!d.vivos[i])
      b.abertos=d.abertos;b.carga=faixa(d.carga,0,80)?d.carga:0
      if(d.modo==='cervo'||!d.vivos.some(Boolean))j.chamar()
    }
  }
  if(j.modo==='arco'){
    j.etapa=4;j.abertura=1
    Object.assign(j.cervo,{x:-2.8,z:-157,fase:'respira',t:2})
  }
  j.eventos.length=0
  v.aplicar()
  if(d.pendente&&blocos[d.grupo]?.includes(d.id)&&mesas[d.id]&&!v.pronta(d.id))v.escolher(d.id)
  v.dizer('Ficamos aqui!')
  return true
}

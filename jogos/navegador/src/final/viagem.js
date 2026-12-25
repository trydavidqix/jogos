import {tentativa,fechar,falhar} from '../conforto/ajuste.js'
import {combate,Pausa,CHAVE,gravar,ler} from '../conforto/regras.js'
import {mesa,colocar,completa,rodadas} from './enigmas.js'
import {areas,ILHAS,MESA,NO,PRAIA,distancia,meia} from './plano.js'
export const SAVE='volta-v1'
export const achados=['Luz de bolso','Onda de madeira','Janela dupla','Caminho do fio','Três puxões','Pata na areia','Quatro puxões = biscoito','Peixe da lua']
const toques=['vidro0','gota','farol','corda','solta','areia','papel','gota']
const frases=['O farol acendeu!','Achei a ponta da linha!']
const pistas={
  praca:['De que ilha veio?','Compare a lembrança com o emblema.','Vou apontar a lanterna.'],
  cais:['Ouviu o mar chegando?','Espere a espuma ou pule.','O mar espera por você.'],
  farol:['Por onde passa a luz?','F • Examine a mesa.','Procure a lente do farol.'],
  rede:['Quantos puxões fortes você sentiu?','Segure F e solte no terceiro.','Vou segurar por mais tempo.'],
  volta:['O que ela faz quando você para?','Espere um pouquinho. Veja o que ela faz.','Vamos esperar juntos.'],
  gesto:['Como você quer chamar sua amiga?','Pare e use E para acenar. Ou pesque com F na margem.','Depois, dê alguns passos.']
}
const dicasMesa=[
  ['Uma janela só basta?','Confira cada abertura nas duas chapas.','Vamos olhar a luz juntos!'],
  ['Qual linha sai da sua mão?','Siga só o seu fio, cruzamento por cruzamento.','Vamos seguir uma linha juntos!']
]
export class Viagem{
  constructor(j,p,seed=ler('volta-semente')??Date.now()){
    this.seed=Number.isSafeInteger(seed)&&seed>=0?seed:0
    j.preparar(this.seed)
    Object.assign(this,{j,p,mesas:{},id:-1,segredos:[],usos:{},capitulo:1,tela:p.iniciado?'capitulo':'inicio',primeiro:!p.iniciado,
      local:'',mensagem:'',duracao:0,pausa:new Pausa(),parado:0,erro:-1,ate:0,
      relogio:0,pedido:0,dica:0,som:'',peixe:0,pescados:0,eco:-1})
    this.rodada=tentativa(p.combate,p.pistas.combate)
    this.aplicar()
  }
  aplicar(){
    const {j,p}=this
    if(this.rodada.ritmo!==p.combate)this.rodada=tentativa(p.combate,p.pistas.combate)
    j.usos=this.usos;j.conforto=p;j.ritmo=combate(p,this.rodada.degrau)
  }
  direcao(){
    const j=this.j
    if(j.modo==='praca')return ILHAS[j.mao]?.verso??'Siga para o cais.'
    if(j.modo==='farol'&&j.acendeu)return j.no?'F • Desembarace a linha.':'Veja onde a luz vai parar.'
    if(j.modo==='rede'&&j.rede.i===8)return 'Volte para a areia.'
    if(j.modo==='volta'&&j.sentada)return 'Agora, vá até ela.'
    if(j.modo==='gesto'&&j.escolha)return 'Dê alguns passos.'
    return pistas[j.modo]?.[1]??''
  }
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
    this.som=r==='erro'?'erro':'papel'
    this.erro=-1
    if(r==='erro'){
      this.ate=this.relogio+(m.erros>=2?2.15:1.22);this.erro=i
      this.dizer(m.pista)
      if(falhar(a))this.pedido=.05
    }else{
      this.ate=this.relogio+.36;this.pedido=0
      this.dizer(a.seguidas?'Você tentou de novo e conseguiu!':m.id?'O fio chegou!':'A luz passou!')
      a.seguidas=0
      if(r==='feito'){
        if(m.rodada+1<t.limite){
          t.m=mesa(m.id,m.n,this.seed,m.rodada+1);this.repetir()
        }else{
          t.fim=true
          if(!m.id){this.j.acendeu=true;this.j.eventos.push('farol')}
          this.lembrar(m.id+2);this.tela='feito';this.dizer(frases[m.id])
          if(this.p.pensamento===a.ritmo)fechar(this.p.pistas.pensamento,a,14*t.limite)
        }
      }
    }
    this.salvar()
  }
  seguir(){
    if(this.tela!=='feito'||!this.atual?.fim)return
    this.tela=this.local='';this.pedido=this.dica=0
    this.som='papel'
    if(this.id===1)this.j.mudar('rede',-65)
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
    return j.modo!=='fim'&&!j.veio&&j.rede.fase!=='segura'&&j.pesca.fase==='livre'&&
      !j.escorrega&&j.mov.noChao&&j.mov.velocidade<.1
  }
  tempo(dt){
    this.relogio+=dt
    if(!this.tela&&this.primeiro){this.tela='capitulo';this.primeiro=false}
    if(this.tela&&this.tela!=='mesa')return
    if(this.tela){
      this.atual.a.tempo+=dt
    }else if(this.j.modo==='rede')this.rodada.tempo+=dt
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
    if(e.agir&&j.modo==='farol'){
      if(!j.acendeu&&distancia(p,MESA)<2.4)return this.escolher(0)
      if(j.no&&distancia(p,NO)<2.4)return this.escolher(1)
    }
    j.dica=this.dica
    j.passo(dt,e)
    if(j.mov.velocidade>.2)this.parado=0
    const eventos=j.eventos
    for(const ev of eventos){
      if(['pisca','molhou','cedo','tarde','escapou'].includes(ev)&&falhar(this.rodada))this.pedido=.01
      if(['acende','cais','ilhota','solta','volta','senta','aceno','peixe'].includes(ev)){
        this.pedido=this.dica=this.rodada.seguidas=0;this.parado=0;this.sinal=false
      }
      if(ev==='pisca')this.dizer('A lembrança veio de outra ilha.')
      if(ev==='fechado')this.dizer(this.direcao())
      if(ev==='ilhota'||ev==='volta'){
        this.capitulo=ev==='ilhota'?2:3;this.tela='capitulo'
        if(ev==='volta')this.dizer('Pode soltar. Eu já sei voltar.')
      }
      if(ev==='solta'){
        if(this.rodada.ritmo===this.p.combate)fechar(this.p.pistas.combate,this.rodada,9)
        this.rodada=tentativa(this.p.combate,this.p.pistas.combate)
        this.aplicar()
      }
      const i={acende:0,ilhota:1,solta:4,senta:5,veio:6}[ev]
      if(i!==undefined&&!this.segredos.includes(i)){this.lembrar(i);this.som=''}
      const texto={
        todas:'O cais se abriu!',cedo:'Espere os três puxões fortes.',tarde:'Solte no terceiro puxão.',
        falso:'Esse foi fraquinho!',
        aceno:'Vem comigo? Vou bem devagar.',peixe:'Guardei o melhor lugar pra você.',
        escapou:'A gente tenta de novo. Dessa vez eu seguro.',veio:'Você veio!'
      }[ev]
      if(texto&&(ev!=='escapou'||j.pesca.tentativas===1))this.dizer(texto)
    }
    if(eventos.some(e=>areas.includes(e)||['acende','ilhota','solta','no','senta','aceno','peixe','veio'].includes(e)))this.salvar()
  }
  salvar(){
    gravar(CHAVE,this.p)
    return gravar(SAVE,estado(this))
  }
}

export function estado(v){
  const {seed,id,mesas,segredos,usos,rodada,j,dica}=v
  const {modo,etapa,ordem,luzes,mao,ultima,ondas,acendeu,facho,no,rede,quieto,sentada,raposa,
    pesca,escolha,origem,veio,juntos,terminada}=j
  return structuredClone({versao:1,seed,id,mesas,segredos,usos,rodada,modo,dica,etapa,
    capitulo:v.capitulo,cartao:v.tela==='capitulo',pendente:v.local==='mesa',
    pos:{x:j.mov.pos.x,z:j.mov.pos.z,rumo:j.mov.angulo},
    ordem,luzes,mao,ultima,ondas,acendeu,facho,no,feitos:rede.feitos,
    quieto,sentada,raposa,pesca,escolha,origem,veio,juntos,terminada})
}

const faixa=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
const ponto=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z)
const oito=a=>Array.isArray(a)&&a.length===8&&a.every(x=>typeof x==='boolean')
const valido=a=>faixa(a?.degrau,1,5)&&Number.isFinite(a.tempo)
export function retomar(v,d){
  if(d?.versao!==1||!Number.isSafeInteger(d.seed)||d.seed<0||!areas.includes(d.modo))return false
  if(!valido(d.rodada)||!Array.isArray(d.segredos)||!d.segredos.every(i=>faixa(i,0,7)))return false
  if(!ponto(d.pos)||!ponto(d.raposa)||![d.pos.rumo,d.etapa,d.quieto,d.juntos,d.facho].every(Number.isFinite))return false
  if(!faixa(d.capitulo,1,3)||!faixa(d.dica,0,3)||!oito(d.luzes)||!oito(d.feitos))return false
  if(!Array.isArray(d.ordem)||d.ordem.length!==8||new Set(d.ordem).size!==8||!d.ordem.every(i=>faixa(i,0,7)))return false
  const n=d.luzes.filter(Boolean).length,i=d.feitos.filter(Boolean).length
  if(d.ordem.some((a,k)=>d.luzes[a] !== (k<n))||d.mao!==(d.ordem[n]??-1)||d.ultima!==(d.ordem[n-1]??-1))return false
  if(d.feitos.some((f,k)=>f!==(k<i)))return false
  if(!Array.isArray(d.ondas)||d.ondas.length>7||!d.ondas.every(o=>Number.isFinite(o?.z)&&Number.isFinite(o.t)&&
    (o.lado===1||o.lado===-1)&&['aviso','passa'].includes(o.fase)))return false
  if(!['livre','espera','morde'].includes(d.pesca?.fase)||!Number.isFinite(d.pesca.t)||!Number.isSafeInteger(d.pesca.tentativas))return false
  if(![null,'aceno','pesca'].includes(d.escolha)||d.escolha&&!ponto(d.origem))return false
  if(![d.acendeu,d.no,d.sentada,d.veio,d.terminada].every(x=>typeof x==='boolean'))return false
  if(d.quieto<0||d.quieto>1||d.etapa<0||d.facho<0||d.juntos<0||d.terminada&&d.modo!=='fim')return false
  const zona={praca:[-20,26],cais:[-68,-20],farol:[-86,-65],rede:[-66,-20]}[d.modo]
  if(zona&&(d.pos.z<zona[0]||d.pos.z>zona[1]))return false
  const praia=['volta','gesto','fim'].includes(d.modo)
  if(praia?distancia(d.pos,PRAIA)>PRAIA.raio+.001:Math.abs(d.pos.x)>(meia(d.pos.z)??-1)+.001)return false
  if(d.veio&&!d.escolha||d.no&&!d.acendeu||d.modo==='fim'&&!d.veio)return false
  const mesas={}
  for(const [k,t] of Object.entries(d.mesas??{})){
    const id=Number(k),o=t?.m
    if(!faixa(id,0,1)||!valido(t?.a)||!faixa(t.limite,1,4)||!faixa(o?.rodada,0,t.limite-1)||!Array.isArray(o.feitas))return false
    const m=mesa(id,t.a.degrau,d.seed,o.rodada)
    for(const i of o.feitas)if(!['certo','feito'].includes(colocar(m,i)))return false
    m.juntos=!!o.juntos;m.nivel=faixa(o.nivel,0,3)?o.nivel:0
    if(!Array.isArray(o.tentadas)||!o.tentadas.every(i=>faixa(i,0,m.qtd-1)&&i!==m.alvo[m.feitas.length]))return false
    m.tentadas=[...o.tentadas];m.erros=m.tentadas.length
    mesas[id]={...t,a:{...t.a},m,fim:completa(m)}
  }

  if(d.pendente&&(!faixa(d.id,0,1)||!mesas[d.id]))return false
  if(mesas[0]?.fim&&!d.acendeu)return false
  const j=v.j
  Object.assign(v,{mesas,seed:d.seed,id:d.id,segredos:[...d.segredos],usos:{...d.usos},rodada:{...d.rodada},
    dica:d.dica,capitulo:d.capitulo,primeiro:false,tela:d.cartao?'capitulo':'',local:'',pedido:0})
  for(const k of ['modo','etapa','dica','seed','ordem','luzes','ultima','ondas','acendeu','facho','no','quieto',
    'sentada','raposa','pesca','escolha','origem','veio','juntos','terminada'])j[k]=structuredClone(d[k])
  j.eventos.length=0
  j.escorrega=j.aviso=j.eco=0;j.largar=false
  j.errada=null
  j.mov.colocar(d.pos)
  // Reabrir a meio do salto põe o menino no chão. Reavisar a onda próxima.
  if(j.modo==='cais')for(const o of j.ondas){
    if(Math.abs(o.z-d.pos.z)<2.5){o.fase='aviso';o.t=0}
  }
  // Recomeçar o puxão, nunca exigir que F continue pressionada depois de uma recarga.
  Object.assign(j.rede,{feitos:[...d.feitos],i,fase:'livre',t:0,puxao:0,pulso:0,janela:false})
  if(d.pendente){
    v.local='mesa';v.tela=v.pronta(d.id)?'feito':'mesa'
    if(v.pronta(d.id))v.mensagem=frases[d.id]
  }
  v.aplicar()
  if(!v.tela&&d.modo!=='fim')v.dizer('Ficamos aqui!')
  return true
}

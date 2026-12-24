import {Vector3} from 'three'
import {CombateArmas} from '../armas/combate.js'
import {InventarioArmas} from '../armas/inventario.js'
import {TIPOS_ARMA} from '../armas/catalogo.js'
import {criarEfeitos} from '../armas/efeitos.js'

const {atan2,cos,hypot,min,sin,PI}=Math

const SEM_ARGOLAS=[]

// Liga as armas de pescador ao herói e aos inimigos da campanha.
// O combate decide tempos e alcances; o Confronto decide vida, couraça e vitória.
export class Porte{
  constructor(inventario=new InventarioArmas()){
    this.inv=inventario
    this.combate=new CombateArmas({arma:this.inv.armaAtual(),isca:this.inv.iscaAtual,moverHeroi:false})
    this.alvos=[]
    this.jogo=null
    this.argolas=[]
    this.salto=null
    this.mira=0
    this.golpe=null
    this.fase='';this.t=0
    this.estado=null
  }
  get arma(){return this.combate.arma}
  get argolaPerto(){return !this.salto&&this.arma.tipo==='gancho'&&this.alvos.some(a=>a.argola&&a.vivo&&a.d<13)}
  equipar(){this.combate.equipar(this.inv.armaAtual(),this.inv.iscaAtual)}
  espaco(i){this.inv.selecionarEspaco(i);this.equipar()}
  rodar(d){this.inv.rodarEspaco(d);this.equipar()}
  // Troca a arma do espaço atual pela próxima que não está nos outros dois.
  proxima(){
    const {espacos,espaco,tipoAtual}=this.inv,n=TIPOS_ARMA.length,i=TIPOS_ARMA.indexOf(tipoAtual)
    for(let k=1;k<n;k++){
      const tipo=TIPOS_ARMA[(i+k)%n]
      if(!espacos.includes(tipo)){this.inv.equiparNoEspaco(espaco,tipo);break}
    }
    this.equipar()
  }
  isca(){this.inv.proximaIsca();this.equipar()}
  melhorar(){
    const pode=this.inv.podeMelhorar()
    if(pode){this.inv.melhorar();this.equipar()}
    return pode
  }
  largar(){this.combate.repor();this.golpe=null}
  // Vira para um inimigo ao alcance, de preferência à frente; sem nenhum, segue em frente.
  mirar(m,modo){
    const {x,z}=m.pos,longe=this.arma[modo].alcance*1.1+.9
    let menor=Infinity
    this.mira=m.angulo
    for(const a of this.alvos){
      if(!a.vivo)continue
      const d=hypot(a.x-x,a.z-z)
      if(d>=longe)continue
      const rumo=atan2(a.x-x,a.z-z),peso=d*(2-cos(rumo-m.angulo))
      if(peso<menor){menor=peso;this.mira=rumo}
    }
  }
  listar(m,jogo,argolas){
    if(jogo!==this.jogo||argolas!==this.argolas){
      this.jogo=jogo
      this.argolas=argolas
      this.alvos=(jogo?.todos??[]).map((o,id)=>({id,o,peso:o.chefe?'pesado':'leve',raio:o.raioCorpo*.8}))
      for(const g of argolas)this.alvos.push({id:this.alvos.length,argola:g,o:{vida:0},peso:'argola',raio:.55,x:g.x,y:g.y,z:g.z})
      this.combate.repor()
    }
    const prende=/^(gancho|arpao)$/.test(this.arma.tipo)
    for(const a of this.alvos){
      if(a.argola){
        a.x=a.argola.x;a.z=a.argola.z
        // Já ao lado dela não há para onde ser puxado.
        const {destino}=a.argola
        a.d=hypot(a.x-m.pos.x,a.z-m.pos.z)
        a.vivo=prende&&Math.abs(a.y-m.pos.y)<9&&hypot(destino.x-m.pos.x,destino.z-m.pos.z)>1.5
        continue
      }
      a.vivo=jogo.alcancavel(a.o,m.pos)
      a.x=a.o.x;a.z=a.o.z;a.y=jogo.piso(a.x,a.z)??0
    }
  }
  // O gancho prende na argola e leva o herói num arco até ao chão seguro ao lado dela.
  puxar(m,g){
    const {x,z}=g.destino,p=m.pos,y=m.piso(x,z)
    if(y==null)return
    const d=hypot(x-p.x,z-p.z)
    this.salto={g,t:0,dura:.3+d/19,de:{x:p.x,y:p.y,z:p.z},para:{x,y,z},alto:.7+d*.09}
  }
  voar(dt,m){
    const s=this.salto,{de,para}=s
    s.t=min(1,s.t+dt/s.dura)
    const k=s.t*s.t*(3-2*s.t),p=m.pos
    p.x=de.x+(para.x-de.x)*k
    p.z=de.z+(para.z-de.z)*k
    p.y=de.y+(para.y-de.y)*k+s.alto*sin(PI*k)
    m.vx=m.vz=m.vy=0
    m.noChao=false
    m.plataforma=null
    m.angulo=atan2(para.x-de.x,para.z-de.z)
    m.fracaoSalto=s.t
    if(s.t===1){p.y=para.y;this.salto=null}
  }
  passo(dt,m,jogo,pode,olhos=.78,argolas=SEM_ARGOLAS){
    const c=this.combate
    this.listar(m,jogo,argolas)
    if(this.salto&&m.galeria)this.salto=null
    if(!pode&&(c.ocupada||c.carregando))this.largar()
    // Sempre fresca: o combate só a lê no primeiro instante de cada golpe.
    this.mirar(m,c._acao?.modo??(c.carregando&&c.fracaoCarga>.7?'forte':'normal'))
    const p=m.pos
    const {eventos,deslocamentoHeroi:d,estado}=c.passo(dt,{x:p.x,y:p.y+olhos*.72-.95,z:p.z,angulo:this.mira},this.alvos)
    this.estado=estado
    for(const e of eventos)if(e.tipo==='prendeu'&&this.alvos[e.alvoId]?.argola)this.puxar(m,this.alvos[e.alvoId].argola)
    if(this.salto){
      if(estado.corda)estado.corda.y1=this.salto.g.y
      this.voar(dt,m)
    }
    for(const e of eventos)if(e.tipo==='acertou'){
      const {o}=this.alvos[e.alvoId],vida=o.vida
      e.valeu=jogo.golpear(o,m,e.dano)
      if(vida&&!o.vida)this.inv.adicionarRecursos(o.chefe?{pecasChefe:1}:{conchas:1})
    }
    // Fogo e veneno das iscas gastam aos poucos.
    for(const e of eventos)if(e.tipo==='dano_continuo'){
      const {o}=this.alvos[e.alvoId]
      if(!o.vida||!jogo.alcancavel(o,m.pos)||o.chefe&&(o.fase==='aviso'||o.fase==='ataque'))continue
      jogo.ferir(o,m,.5)
      if(!o.vida)this.inv.adicionarRecursos(o.chefe?{pecasChefe:1}:{conchas:1})
    }
    // Escudo levantado defende como a tecla K, enquanto houver fôlego.
    if(jogo&&c.bloqueando)jogo.escudo=Math.max(jogo.escudo,.05)
    for(const a of this.alvos){
      const {o}=a
      if(!o.vida)continue
      const tempo=Math.max(a.preso??0,a.atordoado??0,a.bolha??0,a.congelado??0)
      if(tempo>0)jogo.prender(o,tempo)
      // O empurrão e o puxão só valem onde há chão livre.
      if(!o.chefe&&(a.x!==o.x||a.z!==o.z)&&!jogo.bloqueado(a.x,a.z)&&jogo.piso(a.x,a.z)!=null){o.x=a.x;o.z=a.z}
    }
    if(jogo&&!this.salto&&(d.dx||d.dz)){
      const x=p.x+d.dx,z=p.z+d.dz
      if(!jogo.bloqueado(x,z)&&jogo.piso(x,z)!=null){p.x=x;p.z=z}
    }
    if(c.ocupada){
      // Acima de 120 fps pode ainda não ter havido um passo do combate.
      if(c._acao.anguloTravado)m.angulo=c._acao.angulo
      if(c.fase!==this.fase){this.fase=c.fase;this.t=0}
      this.t+=dt
      const cfg=this.arma[estado.modo]
      const dura={preparacao:cfg.prep,acerto:cfg.acerto??.1,voo:.12,girando:cfg.duracaoGiro??.72,bloqueando:cfg.duracaoBloqueio??.9}[c.fase]??cfg.rec??.2
      this.golpe={tipo:this.arma.tipo,nivel:this.arma.nivel,modo:estado.modo,fase:c.fase,progresso:min(1,this.t/dura)}
    }else{this.golpe=null;this.fase='';this.t=0}
    return eventos
  }
}

const NOMES={cana:'Cana',arpao:'Arpão',lanca:'Lança',tridente:'Tridente',rede:'Rede',ancora:'Âncora',estilingue:'Estilingue',
  bolhas:'Bolhas',lanca_agua:'Lança-água',baiacu:'Baiacu',remo:'Remo',escudo:'Escudo',gancho:'Gancho'}
function criarBarra(){
  const caixa=document.createElement('div')
  caixa.id='armas'
  document.body.append(caixa)
  let antes=''
  return (porte,mostrar,aviso)=>{
    const {inv,combate:c}=porte,r=inv.recursos,custo=inv.custoMelhoria()
    const nivel=t=>'★'.repeat(inv.nivelDe(t))
    const texto=!mostrar?'':inv.espacos.map((t,i)=>`<b class="${i===inv.espaco?'ativa':''}"><kbd>${i+1}</kbd>${NOMES[t]??t}<i>${nivel(t)}</i></b>`).join('')+
      `<small>${aviso||`<kbd>X</kbd>Trocar <kbd>Z</kbd>${inv.iscaInfo().nome} ${custo?`<kbd>U</kbd>Melhorar: ${r.peixes}/${custo.peixes} peixes, ${r.conchas}/${custo.conchas} conchas${custo.pecasChefe?`, ${r.pecasChefe}/${custo.pecasChefe} peça de chefe`:''}`:'Nível máximo'}`}</small>`
    if(texto!==antes){antes=texto;caixa.innerHTML=texto;caixa.hidden=!mostrar}
    if(mostrar)caixa.style.setProperty('--folego',c.folego/c.folegoMax)
  }
}

// Entradas, efeitos e barra. `livre()` diz se o jogador pode usar armas agora.
export function criarArmas({tela,cena,livre,campanha,storage}){
  const porte=new Porte(new InventarioArmas({storage})),{combate}=porte,efeitos=criarEfeitos(cena,{mostrarNumeros:false})
  const grupo=cena.getObjectByName('efeitos_armas'),barra=criarBarra(),ponta=new Vector3()
  let aviso='',relogio=0,toque=null
  const dizer=s=>{aviso=s;relogio=1.6}
  const fora=e=>e.ctrlKey||e.altKey||e.metaKey||e.target?.closest?.('input,select,button')
  addEventListener('keydown',e=>{
    if(e.repeat||fora(e)||!livre())return
    if(/^Digit[123]$/.test(e.code))porte.espaco(+e.code[5]-1)
    else if(e.code==='KeyX')porte.proxima()
    else if(e.code==='KeyZ')porte.isca()
    else if(e.code==='KeyU')dizer(porte.melhorar()?'Arma melhorada!':'Ainda faltam peixes ou conchas')
    else if(e.code==='KeyJ')combate.segurar(true)
  })
  addEventListener('keyup',e=>{if(e.code==='KeyJ')combate.segurar(false)})
  // No arquipélago arrastar roda a câmera: só o clique curto ataca.
  tela.addEventListener('pointerdown',e=>{
    if(e.button||!livre())return
    toque={x:e.clientX,y:e.clientY,t:e.timeStamp}
    if(campanha())combate.segurar(true)
  })
  addEventListener('pointerup',e=>{
    if(e.button||!toque)return
    const curto=e.timeStamp-toque.t<260&&hypot(e.clientX-toque.x,e.clientY-toque.y)<6
    toque=null
    if(campanha())combate.segurar(false)
    else if(curto&&livre())combate.atacar('normal')
  })
  tela.addEventListener('wheel',e=>{if(campanha()&&livre()&&e.deltaY)porte.rodar(e.deltaY)},{passive:true})
  addEventListener('blur',()=>{toque=null;porte.largar()})
  return {
    porte,
    get golpe(){return porte.golpe},
    get guardada(){return !!porte.estado?.semArmaNaMao},
    // Antes de animar o corpo: regras e acertos.
    passo(dt,m,jogo,pode,acenar,olhos,argolas){
      if(acenar&&pode)combate.atacar('normal')
      const eventos=porte.passo(dt,m,jogo,pode,olhos,argolas)
      efeitos.reagir(eventos)
      if(eventos.some(e=>e.tipo==='sem_folego'))dizer('Sem fôlego para atacar')
      if((relogio-=dt)<=0)aviso=''
      return eventos
    },
    // Depois de animar: a corda sai da ponta da arma, na cena onde está o herói.
    desenhar(dt,raiz,naMao,camera,mostrar){
      if(grupo.parent!==raiz)raiz.add(grupo)
      const {estado}=porte
      if(estado?.corda&&naMao){
        naMao.ponta(ponta)
        estado.corda.x0=ponta.x;estado.corda.y0=ponta.y;estado.corda.z0=ponta.z
      }
      efeitos.atualizar(dt,estado,camera)
      barra(porte,mostrar,aviso)
    },
  }
}

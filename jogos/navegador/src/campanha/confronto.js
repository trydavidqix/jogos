import {regioes} from '../mapa/lugares.js'
import {alturaRota,travessas,suave} from '../mapa/relevo.js'
import {MovimentoForte} from './forte.js'

const {abs,hypot,sin,cos,min,max}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const chave='ambar-expedicoes-v1'
export class Jornada{
  constructor(dados,livre=false){
    this.livre=livre
    this.vitorias=0
    this.tesouros=0
    this.check=0
    try{
      this.dados=dados??globalThis.localStorage
      const salvo=JSON.parse(this.dados.getItem(chave)??'null')
      if(Number.isInteger(salvo?.vitorias)&&salvo.vitorias>=0&&salvo.vitorias<=regioes.length){
        this.vitorias=salvo.vitorias
        this.tesouros=salvo.tesouros&255
        this.check=salvo.check===1||salvo.check===2?salvo.check:0
      }
    }catch{this.dados=null}
  }
  salvar(){
    const {vitorias,tesouros,check}=this
    try{this.dados?.setItem(chave,JSON.stringify({vitorias,tesouros,check}))}catch{this.dados=null}
  }
  get ultima(){return this.livre?regioes.length-1:min(this.vitorias,regioes.length-1)}
  get completa(){return this.vitorias===regioes.length}
  get total(){return regioes.filter(r=>this.tesouros&(1<<r.i)).length}
}

const ataques=[
  ['onda','pinça'],['carga','onda'],['raízes','carga','raízes'],['brasas','onda','brasas'],
  ['carga','gelo','carga'],['vento','onda','vento'],['pinça','areia','carga'],['brasas','carga','onda','raízes']
]
const raios={onda:9,'pinça':2.8,carga:1.28,'raízes':1.72,brasas:1.95,gelo:2.4,vento:8,areia:2.5,golpe:1.18}
// O centro acompanha a animação de voo. O alvo é o dorso, sem chifres ou asas.
export function centroCorpo(o,r,t){
  return alturaRota(r,o.x,o.z)+o.escala*((o.voa?1.51:.88)+(o.voa?.18:.04)*sin(4*t)+.18*Number(o.fase==='aviso'))
}
export function dorso(o,r,t){
  return centroCorpo(o,r,t)+o.escala*(o.tipo==='sentinela'||o.tipo==='vigia'?1.34:.81)
}
function inimigo(p,vida,tipo,chefe=false){
  const escala=chefe?(tipo==='dragao'?1.92:1.5):.55
  const voa=['vespa','serpe','dragao'].includes(tipo)
  return {...p,base:p,chefe,tipo,escala,voa,raioDorso:.24+.76*escala,raioCorpo:.22+.62*escala,
    vida,max:vida,fase:'ronda',relogio:0,ciclo:0,brilho:0,angulo:0}
}
export class Confronto{
  expedicao=true
  tempo=0
  escudo=0
  recarga=0
  imunidade=0
  proximo=0
  vida=6
  efeito=0
  efeitoDano=0
  obstaculos=[]
  aviso=''
  duracao=0
  mercador=false
  lentidao=0
  queimadura=0
  pulso=0
  constructor(jornada,i=jornada.ultima,ponto=0){
    if(!regioes[i]||i>jornada.ultima)throw new RangeError('Região bloqueada')
    this.jornada=jornada
    this.r=regioes[i]
    if(this.soPisada)this.forte=new MovimentoForte()
    const r=this.r
    this.pontes=travessas(r)
    this.limiteQueda=alturaRota(r,r.colo,-15)-1.4
    this.feita=i<jornada.vitorias
    this.estado=jornada.livre?ponto:this.feita?0:jornada.check
    this.guardas=r.guardas.map((p,j)=>inimigo(p,2+(i>=4?1:0),j===1?'vigia':{2:'cogumelo',4:'lobo',5:'vespa',7:'sombra'}[i]??(i%2?'besouro':'vespa')))
    this.boss=inimigo(r.arena,7+i,r.tipo,true)
    this.todos=[...this.guardas,this.boss]
    if(this.estado>0)this.guardas[0].vida=this.guardas[1].vida=0
    if(this.estado>1)this.guardas[2].vida=0
    if(this.estado===3)this.boss.vida=0
  }
  get soPisada(){return this.r.i===0}
  get gravidade(){return this.r.i===5&&this.estado>=1?.78:1}
  get reliquia(){return !!(this.jornada.tesouros&(1<<this.r.i))}
  get partida(){return this.estado===1?{x:this.r.colo,z:-14}:this.estado>=2?this.r.alta:this.r.inicio}
  get noMercado(){return this.r.i===1&&!this.mercador}
  get gelo(){return this.r.i===4&&this.estado===1}
  piso(x,z){
    if(z< -15&&z> -25){
      if(!this.estado || !this.pontes.some(p=>abs(z-p.z)<=p.comprimento/2+.001&&abs(x-this.r.colo)<=p.largura/2))return null
    }
    return alturaRota(this.r,x,z)
  }
  bloqueado(x,z){
    if(z>10||z< -51.5||abs(x)>14.2||(!this.estado&&z< -14.85))return true
    if(this.estado<2&&z< -36)return true
    if(z< -15&&z> -25 && abs(x-this.r.colo)>1.95)return true
    return this.obstaculos.some(o=>abs(o.x-x)<o.w&&abs(o.z-z)<o.d)
  }
  retorno(z){
    if(this.estado>=2)return this.r.alta
    if(z<=-25.3)return this.r.posto
    if(z>=-14.9)return this.estado?{x:this.r.colo,z:-14}:this.r.inicio
  }
  avisar(texto,t=2){this.aviso=texto;this.duracao=t}
  avancar(m){
    this.estado++
    if(!this.feita&&!this.jornada.livre){
      if(this.estado===3){this.jornada.vitorias++;this.jornada.check=0}
      else this.jornada.check=this.estado
      this.jornada.salvar()
    }
    this.vida=6
    m.seguro=this.estado===1?{x:this.r.colo,z:-14}:this.r.alta
    this.avisar(['','Travessia liberada','Arena aberta  ·  Vida restaurada','Nó solto  ·  O guardião pode descansar'][this.estado])
  }
  objetivo(p){
    const r=this.r
    if(this.estado===3)return ['Passe pelo arco de luz',r.marco]
    if(this.estado===2)return ['Vença '+r.chefe,this.boss]
    if(this.estado===1&&p.z> -25)return [r.vao?'Corra e salte entre as ilhas':'Cruze a ponte',p.z> -13.1||abs(p.x-r.colo)>1.77?r.trilha[2]:r.posto]
    const alvos=this.estado?this.guardas.slice(2):this.guardas.slice(0,2)
    const alvo=alvos.find(o=>o.vida)
    return alvo?[this.soPisada?'Pule sobre as sentinelas':'Derrube as sentinelas',alvo]:[this.estado?r.segunda:r.primeira,this.estado?r.alta:r.baixa]
  }
  dano(m,contato=false){
    if(this.imunidade>0||!contato&&this.escudo>0)return
    if(!contato&&this.pulso){
      this.pulso=0;this.imunidade=1.1
      this.avisar('O amuleto da feira absorveu o golpe')
      return
    }
    this.vida--
    this.imunidade=1.1
    this.efeitoDano=.36
    if(this.vida>0)return
    this.vida=6
    this.imunidade=2
    this.lentidao=this.queimadura=0
    for(const o of this.todos)if(o.vida){
      Object.assign(o,o.base,{vida:o.max,fase:'ronda',relogio:0})
    }
    m.voltar()
    this.avisar('Fôlego recuperado  ·  Tente outra vez')
  }
  encostar(m){
    if(!this.soPisada||this.imunidade>0)return false
    const p=m.fisica
    for(const o of this.todos){
      if(!o.vida||o.chefe&&!this.naArena(p))continue
      const d=dist(p,o)
      if(d>o.raioCorpo)continue
      // O casco afunila junto ao dorso. As asas não são paredes verticais.
      const topo=dorso(o,this.r,this.tempo)
      const altura=topo-alturaRota(this.r,o.x,o.z)
      const ombro=max(0,1-(topo-p.y)/(.55*altura))
      if(p.y>=topo||d>o.raioCorpo*(1-.55*ombro))continue
      // Escudo e amuleto bloqueiam golpes. Contato direto sempre fere.
      const fatal=this.vida===1
      this.dano(m,true)
      if(!fatal){
        this.avisar('Contato lateral  ·  Pule por cima!',.85)
        m.repelir(d?(p.x-o.x)/d:-sin(m.angulo),d?(p.z-o.z)/d:-cos(m.angulo))
      }
      return true
    }
    return false
  }
  atacar(m){
    if(this.soPisada||this.proximo>0||this.estado===3)return
    const p=m.pos
    let alvo,menor=7.6
    for(const o of this.todos){
      if(!o.vida||o.chefe&&!this.naArena(p)||!o.chefe&&(o.base.z<-25)!==(p.z<=-25))continue
      const d=dist(p,o)
      if(d<menor){menor=d;alvo=o}
    }
    if(!alvo)return
    const o=alvo
    this.alvo=o
    this.proximo=this.reliquia?.32:.42
    this.efeito=.23
    if(o.chefe && (o.fase==='aviso'||o.fase==='ataque')){
      this.avisar('Couraça fechada  ·  Defenda!',.44)
      return
    }
    this.ferir(o,m,o.fase==='atordoado'?2:1)
  }
  // Acerto de uma arma de pescador. `dano` vem do catálogo (12 é o golpe mais fraco).
  golpear(o,m,dano){
    if(!this.alcancavel(o,m.pos))return false
    this.alvo=o
    if(o.chefe&&(o.fase==='aviso'||o.fase==='ataque')){
      this.avisar('Couraça fechada  ·  Defenda!',.44)
      return false
    }
    const forca=max(1,Math.round(2*Math.sqrt(dano/12))/2)
    this.ferir(o,m,o.fase==='atordoado'?forca*2:forca)
    return true
  }
  // Rede, âncora e puxões param os inimigos comuns. Os chefes só com a defesa.
  prender(o,tempo){
    if(!o.vida||o.chefe)return
    if(o.fase!=='atordoado'||o.relogio<tempo){o.fase='atordoado';o.relogio=tempo}
  }
  alcancavel(o,p){
    return !this.soPisada&&this.estado!==3&&o.vida>0&&(o.chefe?this.naArena(p):(o.base.z<-25)===(p.z<=-25))
  }
  ferir(o,m,dano){
    o.brilho=.18
    o.vida=max(0,o.vida-dano)
    if(!o.vida){
      o.fase='morto'
      if(o.chefe)this.avancar(m)
    }
  }
  alturaSalto(p){
    if(this.forte){
      // Mesmo arco em todo o pátio. A aproximação a Tenaz aumenta o alcance aos poucos.
      const arena=this.estado===2?1-suave(3.5,7,dist(p,this.boss)):0
      return 1.87+1.6*arena
    }
    // O impulso especial só vale junto a um alvo. As lacunas mantêm o salto normal.
    if(this.naArena(p))return this.boss.voa?this.boss.escala*2.7+.66:4.15
    if(p.z> -14||p.z< -26){
      for(const o of this.guardas)if(o.vida&&dist(p,o)<3.6)return 1.94
    }
    return 0
  }
  mola(p){
    return dist(p,this.r.baixa)<.98||dist(p,this.r.alta)<.98
  }
  sobPes(o,p){
    return o.vida>0&&(!o.chefe||this.naArena(p))&&dist(p,o)<=o.raioDorso
  }
  pisar(m,anterior){
    if(m.noChao||m.vy>=0||m.emRecuo)return false
    const p=m.fisica
    for(const o of this.todos){
      const antes=o.topoAntes
      o.topoAntes=undefined
      if(!this.sobPes(o,p))continue
      const topo=dorso(o,this.r,this.tempo)
      // Cruzamento de cima para baixo, nunca por contato lateral ou ao subir.
      const limite=this.soPisada?(antes??topo):topo-.045
      if(anterior<limite||p.y>topo)continue
      p.y=topo
      this.ferir(o,m,o.chefe?3:o.max)
      if(o.vida){o.fase='atordoado';o.relogio=.53}
      this.proximo=max(this.proximo,.32)
      this.imunidade=max(this.imunidade,.32)
      this.queimadura=0
      this.pisada={x:p.x,y:topo,z:p.z,t:this.tempo}
      if(this.estado!==3)this.avisar(o.vida?'Acertou!  ·  Mire o próximo salto':'Sentinela vencida',.68)
      return true
    }
    return false
  }
  naArena(p){
    return this.estado===2&&dist(p,this.r.arena)<6.65
  }
  decidir(o,m,dt){
    if(!o.vida){
      o.brilho=max(0,o.brilho-dt)
      return
    }
    if(o.chefe&&o.fase==='ronda'&&!this.naArena(m.pos))return
    const p=m.pos,r=this.r
    o.brilho=max(0,o.brilho-dt)
    o.relogio-=dt
    const d=dist(p,o),longe=dist(p,o.base)>(o.chefe?12:9)
    const ritmo=o.chefe&&o.vida<=o.max/2?.76:1
    if(o.fase==='aviso'){
      if(o.relogio>0)return
      o.fase='ataque'
      o.relogio=o.duracao
      o.acertou=false
    }
    if(o.fase==='ataque'){
      const f=1-max(0,o.relogio)/o.duracao
      const salto=p.y-alturaRota(r,p.x,p.z)
      let acerto
      if(o.golpe==='carga'){
        // A ponta da arma alcança a marca. O corpo para antes do jogador.
        const alcance=dist(o.origem,o.mira)
        const escala=alcance>0?max(0,1-2.45/alcance):0
        const dx=(o.mira.x-o.origem.x)*f,dz=(o.mira.z-o.origem.z)*f
        o.x=o.origem.x+dx*escala
        o.z=o.origem.z+dz*escala
        o.impacto={x:o.origem.x+dx,z:o.origem.z+dz}
        acerto=dist(o.impacto,p)<o.raio&&salto<1.05
      }else if(o.golpe==='onda'||o.golpe==='vento'){
        o.onda=o.raio*f
        acerto=abs(d-o.onda)<.55&&salto<.42
      }else acerto=dist(p,o.mira)<o.raio&&salto<.7
      if(acerto&&!o.acertou){
        o.acertou=true
        if(this.escudo>0){
          this.aparou=true
          o.fase='atordoado';o.relogio=1.6
          this.avisar(this.soPisada?'Defesa perfeita  ·  Pule sobre ele!':'Defesa perfeita  ·  Dano em dobro',1.3)
          return
        }
        if(!this.imunidade){
          if(o.golpe==='raízes'||o.golpe==='gelo'||o.golpe==='areia')this.lentidao=1.55
          if(o.golpe==='brasas')this.queimadura=1.25
        }
        this.dano(m)
      }
      if(o.relogio<=0){o.fase='pausa';o.relogio=1.35*ritmo}
      return
    }
    if(o.fase==='pausa'||o.fase==='atordoado'){
      if(o.relogio>0)return
      o.fase='ronda'
    }
    const ativo=!longe && (o.chefe?this.naArena(p):o.fase==='persegue'||d<7.8)
    o.fase=ativo?'persegue':'ronda'
    const a=ativo?p:{x:o.base.x+sin(this.tempo+o.base.z)*1.25,z:o.base.z+cos(this.tempo*.71)*.73}
    o.angulo=Math.atan2(a.x-o.x,a.z-o.z)
    if(ativo&&d<(o.chefe?7.6:o.tipo==='vigia'?5:1.5)){
      const tipos=ataques[r.i]
      o.golpe=o.chefe?tipos[o.ciclo++%tipos.length]:o.tipo==='vigia'?'brasas':'golpe'
      o.raio=raios[o.golpe]
      o.origem={x:o.x,z:o.z}
      o.mira={x:p.x,z:p.z}
      o.impacto=o.origem
      o.onda=0
      o.fase='aviso'
      o.relogio=(o.chefe?1.12:.9)*ritmo
      o.duracao=o.golpe==='carga'?.52:o.raio>=8?1.22:.31
      return
    }
    const passo=min(dist(o,a),dt*(ativo?2.16:.79))
    const x=o.x+sin(o.angulo)*passo,z=o.z+cos(o.angulo)*passo
    if(!this.bloqueado(x,z)&&this.piso(x,z)!=null){o.x=x;o.z=z}
  }
  passo(m,dt,entrada){
    const p=m.pos,r=this.r
    this.aparou=false
    // O voo e a postura de ataque também movem a superfície entre quadros.
    if(this.soPisada)for(const o of this.todos){
      o.topoAntes=m.vy<0&&this.sobPes(o,m.fisica)?dorso(o,r,this.tempo):undefined
    }
    this.tempo+=dt
    if(this.queimadura>0){
      if(!m.noChao)this.queimadura=0
      else if(this.queimadura<=dt)this.dano(m)
    }
    for(const k of ['proximo','imunidade','escudo','recarga','efeito','efeitoDano','duracao','lentidao','queimadura'])this[k]=max(0,this[k]-dt)
    if(entrada.defender&&this.recarga===0){this.escudo=.72;this.recarga=this.soPisada&&this.reliquia?1.25:1.7}
    if(entrada.atacar)this.atacar(m)
    for(const o of this.todos)this.decidir(o,m,dt)
    if(!this.reliquia&&dist(p,r.desvio)<1.45){
      this.jornada.tesouros|=1<<r.i
      this.jornada.salvar()
      this.avisar(r.reliquia+(this.soPisada?'  ·  Escudo recarrega mais rápido':'  ·  Disparos mais rápidos'),3)
    }
    if(!entrada.pescar||!m.noChao)return
    if(this.noMercado&&dist(p,r.vendedor)<2){
      this.pulso=1;this.mercador=true
      this.avisar('◆ Amuleto recebido  ·  B para ler o recibo de Mira',4)
      return
    }
    if(this.estado===3&&dist(p,r.marco)<2.6)return r.i===7?'final':'seguir'
    if(this.estado===0&&dist(p,r.baixa)<2.25&&!this.guardas[0].vida&&!this.guardas[1].vida)this.avancar(m)
    else if(this.estado===1&&dist(p,r.alta)<2.25&&!this.guardas[2].vida)this.avancar(m)
  }
}

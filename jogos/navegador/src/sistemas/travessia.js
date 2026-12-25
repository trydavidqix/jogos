import { Movimento, QUEDA_PERIGOSA } from '../heroi/controlo.js'
import { Agil } from '../heroi/agil.js'
import { piso, apoio, centro, Tabuleiros, terreno, ponteEm, bloqueioMar,rochaMarinha } from '../mapa/relevo.js'
import { paredeGruta, gruta, mar, saltos, lanternas, aros, lancamento } from '../mapa/lugares.js'

const contorno=[[0,0],[.44,0],[-.44,0],[0,.44],[0,-.44],[.32,.32],[.32,-.32],[-.32,.32],[-.32,-.32]]
const provas=[...saltos.flat(),...lanternas.map(([x,z])=>({x,z})),...aros,lancamento]

// Nem o teto das grutas nem os percursos de precisão dão apoio ao salto extra.
function permiteImpulso(x,z){
  return !ponteEm(x,z)&&!gruta(x,z)&&!paredeGruta(x,z)&&
    !provas.some(p=>Math.hypot(x-p.x,z-p.z)<4)
}

// O eixo Y da física é absoluto. O controlador da bancada continua no plano original.
export class Travessia extends Movimento {
  constructor(obstaculo=()=>false,solo=piso,rocha=null){
    super({raio:90,altura:.95})
    this.obstaculo=obstaculo
    this.solo=solo
    this.rocha=rocha
    this.nadando=false
    this.imersao=0
    this.faseNado=0
    // O golfinho nada mais depressa e salta mais alto. No menino valem 1.
    this.nadoVezes=this.saltoMar=1
    this.tabuleiros=new Tabuleiros()
    this.agil=new Agil()
    this.carga=0
    this.tempo=0
    this.seguro={x:0,z:0}
    this.quedas=0
    this.voltar()
  }
  andarBase=(dt,alvo,direcao)=>super.mover(dt,alvo,direcao)
  pisoBase=(x,z)=>this.piso(x,z)
  piso(x,z){
    return this.galeria ? this.galeria.piso(x,z) : this.solo(x,z,this.tabuleiros)
  }
  apoioQueda(x,z,t){
    const p=apoio(x,z,this.tempo+t)
    return p && p.y<=this.pos.y ? p.y : this.piso(x,z)
  }
  // No arquipélago a energia de queda se renova ao voltar à trilha.
  vidaQueda=100
  cair(altura){
    if(!this.ritmoQueda || this.galeria || altura<QUEDA_PERIGOSA)return false
    if(this.ritmoQueda==='aventura'){
      this.vidaQueda=Math.max(0,this.vidaQueda-Math.max(30,Math.floor(30*altura/QUEDA_PERIGOSA)))
      this.danoQueda=true
      if(this.vidaQueda)return
      this.vidaQueda=100
    }else if(this.ritmoQueda!=='passeio')return
    this.quedas++
    this.voltar()
    return true
  }
  passo(dt,e,az){
    this.danoQueda=false
    const pista=saltos.some(fila=>fila.some(p=>Math.abs(p.x-this.pos.x)<2.5&&Math.abs(p.z-this.pos.z)<3.8))
    this.limiteAereo=this.galeria||pista ? 3.2 : e.aPe ? 4.8 : 0
    // Pousar de asa ou desembarcar também devolve o apoio.
    if(this.noChao||this.nadando)this.apice=0
    if(this.noChao&&this.agil.impulso)this.agil.limparParede()
    if(this.galeria?.forte){
      this.galeria.forte.correndo=!!e.correr
      if(e.arrancada&&!this.emRecuo)this.galeria.forte.arrancada=true
    }
    this.agil.ler(e)
    this.descer=!!e.mergulhar
    this.subir=!!e.segurarSalto
    if(e.saltar&&!this.noChao&&this.vy<=0&&!this.nadando)this.repique=true
    if(!this.subir)this.repique=false
    super.passo(dt,e,az)
    // O controlador compartilhado projeta o movimento da bancada acima de zero.
    if(this.nadando)this.pos.y=this.fisica.y
  }
  get submerso(){return this.nadando && this.imersao>.57}
  tocaRocha(x,y,z){
    if(!this.rocha)return false
    for(const [a,b] of contorno)
      if(this.rocha(x+a,z+b,y-.25,y+.89))return true
    return false
  }
  // Busca radial em passos menores que meia coluna da malha (1/12 m).
  // Pode sair do contato inicial, mas não entrar de novo na rocha, cortar
  // a praia ou atravessar outra pedra. O vão sob uma ponte continua livre.
  aguaLivre(y){
    const {x,z}=this.fisica,rumo=Math.atan2(this.vx,this.vz)
    const dentro=this.rocha(x,z,y-.25,y+.89)
    const raios=Array.from({length:64},(_,i)=>{
      const a=rumo+(i%2?-1:1)*Math.ceil(i/2)*Math.PI/32
      return {dx:Math.sin(a),dz:Math.cos(a),dentro}
    })
    for(let d=.04;d<=2.4;d+=.04){
      let abertos=0
      for(const r of raios){
        if(r.fechado)continue
        const a=x+r.dx*d,b=z+r.dz*d
        const contato=this.rocha(a,b,y-.25,y+.89)
        if((contato&&!r.dentro)||bloqueioMar(a,y,b,.58)||
           terreno(a,b)>.08||(!ponteEm(a,b)&&this.piso(a,b)!=null)){
          r.fechado=true
          continue
        }
        abertos++
        r.dentro=contato
        if(!contato&&!this.tocaRocha(a,y,b))return {x:a,z:b}
      }
      if(!abertos)break
    }
    return null
  }
  afastarDaRocha(dt){
    const p=this.fisica,{x,z}=this.saidaRocha
    const d=Math.hypot(x-p.x,z-p.z),k=Math.min(1,3.2*dt/d)
    p.x+=(x-p.x)*k
    p.z+=(z-p.z)*k
    if(k===1){
      this.saidaRocha=null
      if(!this.nadando)this.entrarNaAgua()
    }
  }
  entrarNaAgua(){
    const p=this.fisica,y=mar.superficie-.45
    // Antes de deitar o corpo, deslizar pela beirada até caberem os ombros.
    if(this.tocaRocha(p.x,y,p.z)){
      this.saidaRocha=this.aguaLivre(y)
      // Uma fresta cercada por pedra não é uma entrada no mar. Manter
      // apoio para poder voltar a pé ou saltar, sem afundar na malha.
      if(!this.saidaRocha){
        this.noChao=true
        this.vy=0
        p.y=mar.superficie+.08
      }
      return
    }
    this.salpico={x:p.x,z:p.z}
    this.agil.limparParede()
    this.agil.modo=null
    this.nadando=true
    this.vy=Math.max(-3.2,this.vy*.44)
    this.coyote=this.saltoPendente=0
    this.repique=false
  }
  nadar(dt,alvo,direcao){
    const p=this.fisica
    const forte=this.agil.nadar(this,dt,alvo,direcao,mar.superficie)
    if(forte<0)return
    // O impulso de cada braçada alterna com o deslize. O arrasto é maior
    // na superfície e freia o movimento mesmo sem nova direção.
    const profundo=Math.min(1,this.imersao/.8)
    const esforco=Math.min(1,alvo/this.andar)
    const rapido=alvo>this.andar
    const frequencia=2.35+Math.min(3.9,Math.hypot(this.velocidade,this.vy))*1.36
    this.faseNado=(this.faseNado+dt*frequencia)%(2*Math.PI)
    const impulso=1+.14*Math.sin(this.faseNado*2)
    const v=esforco*this.nadoVezes*(forte||(rapido?3.76:2.16))*impulso*(1+.05*profundo)
    const arrasto=v?4.7:2.35+.73*this.velocidade-.45*profundo
    const k=1-Math.exp(-dt*arrasto)
    if(v){
      const a=direcao-this.angulo
      const curva=Math.atan2(Math.sin(a),Math.cos(a))
      this.angulo+=Math.max(-5.3*dt,Math.min(5.3*dt,curva*(1-Math.exp(-dt*8))))
    }
    this.vx+=(v*Math.sin(direcao)-this.vx)*k
    this.vz+=(v*Math.cos(direcao)-this.vz)*k
    this.velocidade=Math.hypot(this.vx,this.vz)
    const x=Math.max(mar.esquerda,Math.min(mar.direita,p.x+dt*this.vx))
    const z=Math.max(mar.norte,Math.min(mar.sul,p.z+dt*this.vz))
    const h=terreno(x,z),ponte=ponteEm(x,z)
    // O centro ainda pode estar sobre a água quando o rosto já atingiu o
    // barranco. A ponte tem piso próprio acima do nadador, nunca é uma saída.
    const alcance=.6/Math.max(.04,this.velocidade)
    const encosta=terreno(x+this.vx*alcance,z+this.vz*alcance)
    const parede=encosta>Math.max(ponte?.96:1.14,p.y+1.23)
    const barreira=(a,b)=>bloqueioMar(a,p.y,b,.58)||this.tocaRocha(a,p.y,b)
    const obstruido=barreira(x,z)
    // Uma posição de nado já em contato também precisa de uma saída.
    if(obstruido&&this.tocaRocha(p.x,p.y,p.z)){
      this.saidaRocha=this.aguaLivre(p.y)
      if(this.saidaRocha)return
    }
    const submerso=this.imersao>=.45
    const livreNaAgua=submerso?h<p.y+.24:ponte||this.piso(x,z)==null
    if(!obstruido && !parede && h<=.1 && livreNaAgua){
      p.x=x;p.z=z
    }else if(!ponte && this.imersao<.45 && this.velocidade>.04){
      // Procurar um apoio plano para a saída, sem prender o nadador na face do barranco.
      for(let d=0;d<=.7;d+=.09){
        const a=x+d*this.vx/this.velocidade,b=z+d*this.vz/this.velocidade
        if(ponteEm(a,b))break
        const apoio=this.piso(a,b)
        if(apoio==null||apoio<.12){
          if(this.rocha?.(a,b,p.y-.25,p.y+.89))break
          continue
        }
        if(apoio>1.14 || this.obstaculo(a,b)||paredeGruta(a,b))break
        if(terreno(a,b)<.1 || this.rocha?.(a,b,apoio+.08,apoio+1.35) || terreno(a+.05*this.vx/this.velocidade,b+.05*this.vz/this.velocidade)>apoio+.066 ||
          terreno(a-.08*this.vx/this.velocidade,b-.08*this.vz/this.velocidade)<apoio-.11)continue
        p.x=a;p.z=b;p.y=apoio
        this.nadando=false;this.pertoRocha=false;this.imersao=0;this.noChao=true
        this.vy=this.saltoPendente=0
        this.coyote=.12
        return
      }
    }
    if(obstruido){
      // Só deslizar em água livre, sem contornar uma pedra por dentro da praia.
      const livre=(a,b)=>!barreira(a,b)&&terreno(a,b)<=Math.min(.1,p.y+(this.imersao<.45?.7:.24))
      if(z!==p.z&&livre(p.x,z)){p.z=z;this.vx=0}
      else if(x!==p.x&&livre(x,p.z)){p.x=x;this.vz=0}
      else this.vx=this.vz=0
      this.velocidade=Math.hypot(this.vx,this.vz)
    }
    const fundo=terreno(p.x,p.z)
    const tunel=rochaMarinha(p.x,p.z)
    const dentro=tunel && p.y< -2
    const minimo=dentro?-tunel.teto+.48:0
    const limite=tunel&&!dentro?.23:Math.max(0,mar.superficie-fundo-1.08)
    // Empuxo raso, flutuação neutra em profundidade e amortecimento antes
    // do fundo. A velocidade vertical também controla a inclinação do corpo.
    const empuxo=this.imersao<.65?1.12*(1-this.imersao/.65):0
    const vertical=this.descer?-Math.min(2.7,(limite-this.imersao)*4.8):
      this.subir?Math.min(3.45,this.imersao*7+.32):empuxo
    this.vy+=(vertical-this.vy)*(1-Math.exp(-dt*(this.descer||this.subir?5.8:4.7)))
    const nova=Math.max(minimo,Math.min(limite,this.imersao-dt*this.vy))
    const altura=mar.superficie-.45-nova
    if(bloqueioMar(p.x,altura,p.z,.49)||this.tocaRocha(p.x,altura,p.z))this.vy=0
    else this.imersao=nova
    if((this.imersao===minimo&&this.vy>0)||(this.imersao===limite&&this.vy<0))this.vy=0
    const centroY=mar.superficie-.45-this.imersao
    const onda=Math.max(fundo+.04,centroY+.038*Math.sin(this.tempo*3.1))
    p.y=this.tocaRocha(p.x,onda,p.z)?centroY:onda
    // Recolher a braçada antes que a cabeça ultrapasse o limite do corpo.
    const dx=Math.sin(this.angulo),dz=Math.cos(this.angulo)
    this.pertoRocha=!!this.rocha && [.62,.95,1.28,1.6].some(d=>
      this.rocha(p.x+dx*d,p.z+dz*d,p.y-.36,p.y+1))
    this.fracaoSalto=.51
    this.coyote=this.saltoPendente=0
    this.derrapa=false
  }
  mergulharEm(ponto,seguro){
    this.mudarArea(null,seguro,Math.PI)
    const {x,z,profundidade}=ponto
    this.nadando=true;this.noChao=false;this.imersao=profundidade
    Object.assign(this.pos,{x,z,y:-.45-profundidade})
    Object.assign(this.fisica,this.pos);Object.assign(this.publicada,this.pos)
  }
  mudarArea(galeria,partida,angulo){
    this.galeria=galeria
    this.seguro={...partida}
    this.angulo=angulo
    this.carga=this.acumulador=0
    this.voltar()
  }
  voltar(){
    this.galeria?.forte?.reiniciar()
    this.vidaQueda=100
    // Se o retorno ocorreu no meio do quadro, descartar os subpassos
    // da entrada antiga para não sair correndo do novo apoio.
    this.acumulador=0
    this.agil.reiniciar()
    this.emRecuo=false
    this.quique=null
    this.repique=false
    this.saidaRocha=null
    this.pertoRocha=false
    this.nadando=false
    this.imersao=0
    const {x,z}=this.seguro
    Object.assign(this.pos,{x,z,y:this.piso(x,z)})
    Object.assign(this.fisica,this.pos)
    Object.assign(this.publicada,this.pos)
    this.vx=this.vy=this.vz=this.velocidade=this.saltoPendente=0
    this.noChao=true
    this.plataforma=null
    this.coyote=.12
    this.apice=0
    this.fracaoSalto=1
  }
  iniciarSalto(duplo=false){
    super.iniciarSalto()
    this.agil.pulo=false
    this.repique=false
    const altura=this.galeria?.alturaSalto?.(this.fisica)
    const forte=this.galeria?.forte
    if(forte){
      forte.duplo=!duplo
      forte.saltar(this,duplo?1.32:altura)
    }else if(altura)this.vy=Math.sqrt(32*altura*this.galeria.gravidade)
  }
  repelir(dx,dz){
    this.galeria?.forte?.reiniciar()
    this.emRecuo=true
    this.vx=dx*3.6;this.vz=dz*3.6
    this.velocidade=3.6
    this.vy=2.8
    this.noChao=false
    this.coyote=this.saltoPendente=0
    this.tempoMinimo=.12
    this.cortado=this.cortePendente=false
    this.fracaoSalto=0
    this.apice=this.fisica.y
  }
  quicar(altura,elemento){
    const impacto=-this.vy
    super.iniciarSalto()
    this.impacto=impacto
    this.repique=false
    this.plataforma=null
    this.cortado=this.cortePendente=false
    this.vy=Math.sqrt(32*altura*(this.galeria?.gravidade??1))
    const forte=this.galeria?.forte
    if(forte){
      forte.impulso=0
      forte.inicioArrancada=-Infinity
      forte.duplo=true
      forte.saltar(this,altura)
    }
    // O quique curto deve funcionar mesmo sem manter o botão pressionado.
    this.tempoMinimo=.12
    this.limiteCorte=2.7
    this.quique={...this.fisica,elemento,t:this.tempo}
  }
  atualizarSalto(dt){
    if(this.nadando||this.saidaRocha||this.agil.trajeto)return
    if(this.noChao) this.coyote=.12
    const forte=this.galeria?.forte
    if(this.coyote>0 && this.saltoPendente>0) this.iniciarSalto()
    else if(!this.noChao&&forte?.podeSaltar(this))this.iniciarSalto(true)
    if(this.noChao) return
    if(this.cortado && this.tempoMinimo<=0) this.vy=Math.min(this.vy,this.limiteCorte)
    this.tempoMinimo-=dt
    const agil=forte&&!this.emRecuo
    const subida=agil?24:16,topo=agil?13:8
    const g=(Math.abs(this.vy)<.6?topo:this.vy>0?subida:agil?35:24)*(this.galeria?.gravidade??1)
    const v=Math.max(agil?-13:-9,this.vy-g*dt)
    this.yAntes=this.fisica.y
    this.fisica.y+=(this.vy+v)*dt/2
    this.vy=v
    // Distribui o movimento restante até o ápice, mesmo ao soltar o salto cedo.
    if(v>0){
      const inicial=v+g*dt
      const falta=(Math.max(0,inicial-.6)/subida+Math.min(inicial,.6)/topo)/(this.galeria?.gravidade??1)
      this.fracaoSalto+=(.5-this.fracaoSalto)*Math.min(1,dt/falta)
    }else{
      const {x,y,z}=this.fisica
      const plataforma=!this.galeria && apoio(x,z,this.tempo)
      const base=plataforma && plataforma.y<=y+.06 ? plataforma.y : this.piso(x,z)??0
      this.apice=Math.max(this.apice,this.yAntes,y)
      const progresso=Math.sqrt(Math.min(1,(this.apice-y)/Math.max(.05,this.apice-base)))
      this.fracaoSalto=Math.max(.5,Math.min(this.fracaoSalto+dt*3,.5+.5*progresso))
    }
    this.coyote=Math.max(0,this.coyote-dt)
    this.saltoPendente=Math.max(0,this.saltoPendente-dt)
  }
  mover(dt,alvo,direcao){
    const p=this.fisica, {x,y,z}=p
    const antes=this.tempo
    this.tempo+=dt
    if(this.saidaRocha){this.afastarDaRocha(dt);return}
    if(this.nadando){this.nadar(dt,alvo,direcao);return}
    if(this.agil.trajeto){this.agil.seguir(this,dt);return}
    this.embaloAntes=this.velocidade
    if(this.plataforma && this.noChao)
      p.x+=centro(this.plataforma,this.tempo)-centro(this.plataforma,antes)
    if(!this.galeria)this.tabuleiros.passo(x,z,dt,this.noChao,this.carga,this.velocidade,this.tempo)
    this.carga=0
    // O gelo prolonga a frenagem sobre o tabuleiro, sem mudar os saltos.
    const desliza=this.galeria?.gelo&&this.noChao&&z< -15&&z> -25&&!alvo&&this.velocidade>.04
    const forte=this.galeria?.forte
    const passos=this.galeria?.lentidao>0?alvo*.51:alvo
    if(forte&&!this.emRecuo)forte.mover(this,dt,passos,direcao)
    else if(desliza)super.mover(dt,this.velocidade*Math.exp(-dt*2.85),Math.atan2(this.vx,this.vz))
    else if(this.galeria)super.mover(dt,passos,direcao)
    else{
      if(this.agil.pulo&&!this.noChao&&!this.emRecuo&&!this.agil.modo&&permiteImpulso(x,z)){
        const face=this.agil.parede(this,alvo?direcao:null)
        if(face)this.agil.impulsionar(this,face)
      }
      this.agil.mover(this,dt,passos,direcao,this.andarBase,this.pisoBase)
    }
    // Projetar a passada na encosta mantém o comprimento do passo em três dimensões.
    if(this.noChao && !this.plataforma && alvo>0){
      const dx=p.x-x,dz=p.z-z,l=Math.hypot(dx,dz)
      if(l>1e-6){
        const frente=this.piso(x+dx*.12/l,z+dz*.12/l)
        if(frente!==null){
          const inclinacao=Math.max(-1,Math.min(1,(frente-y)/.12))
          const fator=1/Math.sqrt(1+inclinacao*inclinacao)*Math.min(1.09,1-inclinacao*.14)
          p.x=x+dx*fator;p.z=z+dz*fator
        }
      }
    }
    const bloqueado=(a,b)=>{
      if(this.galeria ? this.galeria.bloqueado(a,b) : this.obstaculo(a,b)||paredeGruta(a,b))return true
      const h=this.piso(a,b)
      // Sem degrau gratuito por subpasso: uma parede vertical nunca vira uma escada.
      const limite=this.noChao?Math.hypot(a-x,b-z)*1.4+.0001:.055
      return h!=null && h-y>limite
    }
    if(bloqueado(p.x,p.z)){
      if(!this.galeria){
        const {x:a,z:b}=p
        p.x=x;p.z=z
        if(this.agil.transpor(this,alvo,direcao))return
        if(alvo&&!this.emRecuo&&!this.agil.modo&&this.tempo>=this.agil.sondarEm){
          this.agil.sondarEm=this.tempo+.16
          if(permiteImpulso(x,z)&&this.agil.parede(this))this.agil.dicaAte=this.tempo+1.6
        }
        p.x=a;p.z=b
      }
      if(Math.abs(p.z-z)>1e-8 && !bloqueado(x,p.z)){p.x=x;this.vx=0}
      else if(Math.abs(p.x-x)>1e-8 && !bloqueado(p.x,z)){p.z=z;this.vz=0}
      else {p.x=x;p.z=z;this.vx=this.vz=0}
      this.velocidade=Math.hypot(this.vx,this.vz)
    }
    if(!this.noChao&&this.vy<0&&this.galeria?.pisar?.(this,this.yAntes)){
      this.vx*=.38;this.vz*=.38
      this.velocidade=Math.hypot(this.vx,this.vz)
      this.quicar(this.subir?2.16:.86,'inimigo')
      return
    }
    if(this.galeria?.encostar?.(this))return
    const candidata=this.galeria?null:apoio(p.x,p.z,this.tempo)
    const pedra=candidata && candidata.y<=y+.06?candidata:null
    const solo=pedra?.y??this.piso(p.x,p.z)
    // Pedras são plataformas de mão única. Saltar por baixo não ergue o jogador.
    const delta=solo==null?Infinity:y-solo
    if((this.noChao && delta<.11 && delta>=-.06) ||
       (!this.noChao && this.vy<=0 && delta<=.004 && delta>=-.06)){
      this.emRecuo=false
      if(!this.noChao&&this.subir&&this.vy< -1.5&&(pedra&&this.repique||this.galeria?.mola?.(p))){
        p.y=solo
        this.quicar(pedra?1.32:2.28,pedra??'altar')
        return
      }
      this.repique=false
      if(!this.noChao){
        if(this.cair(this.apice-solo))return
        this.carga=this.impacto=-this.vy
        if(!this.galeria)this.agil.aterrar(this,this.impacto)
      }
      this.noChao=true
      p.y=solo
      this.vy=0
      this.fracaoSalto=1
      this.apice=0
      this.plataforma=pedra
      if(this.galeria){
        const retorno=this.galeria.retorno(p.z)
        if(retorno)this.seguro=retorno
      }else if(!pedra && solo>.25 && (Math.abs(p.x)<2 || p.z>-8.35 || p.z<-23 || Math.abs(p.x)>8))
        this.seguro={x:p.x,z:p.z}
    }else{
      this.noChao=false
      this.plataforma=null
    }
    if(this.galeria?.expedicao && solo==null && p.y<this.galeria.limiteQueda){
      this.quedas++
      this.voltar()
    }else if(!this.galeria && solo==null && p.y<mar.superficie+.11 && this.vy<=0){
      this.entrarNaAgua()
      if(this.nadando)this.nadar(dt,alvo,direcao)
    }else if(p.y<.015 || (this.galeria && p.y<.2 && solo==null && this.vy<0)){
      this.salpico={x:p.x,z:p.z}
      this.quedas++
      this.voltar()
    }
  }
}

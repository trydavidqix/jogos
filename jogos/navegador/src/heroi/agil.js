const {atan2,cos,exp,hypot,max,min,sin}=Math
const curva=(de,para,limite)=>{
  const erro=atan2(sin(para-de),cos(para-de))
  return de+max(-limite,min(limite,erro))
}
export const CORRIDA=1.5        // arrancada em relação à corrida normal
const LIMITE=1.9                // o mais depressa que se desliza a descer
const FOLEGO=4.2                // segundos de arrancada seguida
const ROLAR=.52
const QUEDA_ROLAR=7.4           // acima da aterragem de um salto no plano (6,8 m/s)
const BRACO=1.2                 // até onde as mãos chegam acima dos pés, no ar
const DEGRAU=.62                // o que se passa a correr, sem saltar
const NADO=4.7                  // braçada forte, em m/s
// A pedra dá o mesmo empurrão nas quatro idades. Mesmo os passos curtos
// da primeira idade precisam vencer a saliência abaixo da parede.
const SAIDA=.18, VERTICAL=5.1, HORIZONTAL=3.2
const sondas=Array.from({length:12},(_,i)=>[sin(i*Math.PI/6),cos(i*Math.PI/6)])

// Movimento solto do mapa aberto: arrancada com fôlego, deslize, rolamento, escalada,
// passagem por cima de obstáculos, braçada forte e salto de golfinho.
// Sem Three.js. Trabalha dentro do passo fixo da Travessia.
export class Agil{
  constructor(){this.folego=1;this.faces=[];this.reiniciar()}
  reiniciar(){
    this.modo=null            // 'deslizar', 'rolar', 'trepar', 'passar' ou 'golfinho'
    this.trajeto=null         // de onde até onde, em 'trepar' e 'passar'
    this.pulo=false
    this.t=0
    this.descanso=0
    this.cansado=this.correndo=false
    this.arranque=this.deslizar=this.pedido=false
    this.lado=1
    this.limparParede()
    this.dicaAte=this.sondarEm=0
  }
  get progresso(){return this.modo==='rolar'?min(1,this.t/ROLAR):this.trajeto?min(1,this.t/this.trajeto.dura):0}
  ler({aPe=false,arranque=false,deslizar=false,saltar=false}){
    if(saltar)this.pulo=true
    this.arranque=!!arranque
    this.fator=aPe?1:CORRIDA
    // Um toque vale um deslize: segurar a tecla não o repete.
    if(deslizar&&!this.deslizar)this.pedido=true
    if(!deslizar)this.pedido=false
    this.deslizar=!!deslizar
  }
  gastar(n){
    this.folego=max(0,this.folego-n)
    this.descanso=.55
    if(!this.folego)this.cansado=true
  }
  recuperar(dt){
    this.descanso=max(0,this.descanso-dt)
    if(!this.descanso)this.folego=min(1,this.folego+dt/2.6)
    if(this.folego>.3)this.cansado=false
  }
  limparParede(){
    this.faces.length=0
    this.impulso=null
  }
  aterrar(m,impacto){
    this.limparParede()
    if(this.modo==='golfinho')this.modo=null
    if(!this.arranque||impacto<QUEDA_ROLAR||m.velocidade<m.andar)return
    this.modo='rolar'
    this.t=0
  }
  // A soma das amostras altas aponta para dentro, mesmo nas faces oblíquas.
  // Usar o mesmo piso da colisão evita saltar em árvores e limites invisíveis.
  parede(m,direcao){
    const {x,y,z}=m.fisica
    let a=0,b=0
    for(const [u,v] of sondas){
      if(m.piso(x+u*.28,z+v*.28)>y+.85){a+=u;b+=v}
    }
    const n=hypot(a,b)
    if(n<1.6)return null
    const dx=-a/n,dz=-b/n,rumo=atan2(a,b)
    if(m.piso(x-dx*.28,z-dz*.28)<=y+.85||m.obstaculo(x-dx*.28,z-dz*.28))return null
    if(this.beirada(m,rumo,y,.2,BRACO,.4)||
      (direcao!=null&&this.beirada(m,direcao,y,.2,BRACO,.4)))return null
    // A normal pode variar um pouco entre triângulos da mesma falésia.
    if(this.faces.some(f=>f.dx*dx+f.dz*dz>.5 && Math.abs((x-f.x)*f.dx+(z-f.z)*f.dz)<.85))return null
    if(m.obstaculo(x+dx*.32,z+dz*.32)||m.piso(x+dx*.32,z+dz*.32)>y+.05)return null
    // Em trilhas o piso pode ignorar a malha para manter a passagem aberta.
    // Não tomar esse recorte como parede nem lançar o corpo dentro da pedra.
    if(m.rocha){
      for(let i=0;i<=8;i++){
        const t=SAIDA*i/8,d=t*HORIZONTAL,subida=t*(VERTICAL-8*t)
        if(m.rocha(x+dx*d,z+dz*d,y+.12+subida,y+.9+subida))return null
      }
    }
    return {x,y,z,dx,dz}
  }
  impulsionar(m,face){
    const {dx,dz}=face
    this.faces.push(face)
    this.dicaAte=0
    m.iniciarSalto()
    this.impulso={...face,inicio:m.tempo,salto:m.saltos}
    m.apice=face.y
    m.tempoMinimo=SAIDA
    m.vy=VERTICAL
    m.velocidade=HORIZONTAL
    m.vx=dx*HORIZONTAL
    m.vz=dz*HORIZONTAL
  }
  mover(m,dt,alvo,rumo,base,piso){
    this.t+=dt
    this.pulo=false
    if(m.noChao===(this.modo==='golfinho'))this.modo=null
    this.recuperar(dt)
    if(this.pedido&&m.noChao&&!this.modo&&m.velocidade>m.correr*.7){
      this.modo='deslizar'
      this.t=0
      this.pedido=false
      this.lado=-this.lado
      this.gastar(.12)
      const v=max(m.velocidade,m.correr*this.fator*1.08)/m.velocidade
      m.vx*=v;m.vz*=v
    }
    this.correndo=this.arranque&&!this.cansado&&alvo>0&&!this.modo
    if(this.modo==='deslizar'){this.escorregar(m,dt,alvo,rumo,piso);return}
    if(this.modo==='rolar'){
      if(this.t>=ROLAR)this.modo=null
      else{this.levar(m,dt,max(m.velocidade,m.correr*1.2),rumo,alvo?3.2:0);return}
    }
    const v=hypot(m.vx,m.vz),frente=v>.01&&cos(rumo-atan2(m.vx,m.vz))
    if(!m.noChao){
      // Dar tempo para o pé sair da parede mesmo com o avanço ainda pressionado.
      if(this.impulso&&m.tempo-this.impulso.inicio<SAIDA){
        m.angulo=curva(m.angulo,atan2(m.vx,m.vz),17*dt)
        base(dt,0,rumo)
        return
      }
      // No ar, o embalo só se perde se o jogador puxar para trás.
      if(this.correndo)alvo*=this.fator
      if(alvo&&frente>.3)alvo=max(alvo,min(v,m.correr*LIMITE))
      base(dt,alvo,rumo)
      return
    }
    if(!this.correndo||v<m.correr*.9||frente<.2){
      base(dt,alvo,rumo)
      return
    }
    this.gastar(dt/FOLEGO)
    m.derrapa=false
    const meta=alvo*this.fator
    this.levar(m,dt,v<meta?min(meta,v+m.correr*3.4*dt):max(meta,v-m.correr*2*dt),rumo,7)
  }
  // Um topo só serve se couber lá o corpo: quase plano e sem nada em cima.
  firme(m,x,z,h){
    if(m.obstaculo(x,z))return false
    for(const [a,b] of [[.16,0],[-.16,0],[0,.16],[0,-.16]]){
      const v=m.piso(x+a,z+b)
      if(v==null||Math.abs(v-h)>.17)return false
    }
    return true
  }
  // Primeiro apoio à frente entre `baixo` e `alto` acima de y.
  beirada(m,rumo,y,baixo,alto,longe){
    const {x,z}=m.fisica,dx=sin(rumo),dz=cos(rumo)
    for(let d=.12;d<=longe;d+=.08){
      const h=m.piso(x+dx*d,z+dz*d)
      if(m.obstaculo(x+dx*d,z+dz*d)||h!=null&&h-y>alto)return null
      if(h==null||h-y<baixo)continue
      // A borda fica aqui; pousar um pouco para dentro.
      for(const e of [.3,.2]){
        const a=x+dx*(d+e),b=z+dz*(d+e),topo=m.piso(a,b)
        if(topo!=null&&topo-y>=baixo&&topo-y<=alto&&this.firme(m,a,b,topo))return {x:a,y:topo,z:b,d:d+e}
      }
    }
    return null
  }
  ir(m,modo,fim,rumo,pico,dura,v){
    const {x,y,z}=m.fisica
    this.modo=modo
    this.t=0
    this.trajeto={x,y,z,fim,rumo,pico,dura,v}
    m.vx=m.vy=m.vz=0
    m.velocidade=v
    m.noChao=false
    m.derrapa=false
    m.plataforma=null
    m.saltoPendente=m.coyote=0
    return true
  }
  // Chamado quando uma parede trava o passo. Devolve true se o corpo passa a subir.
  transpor(m,alvo,rumo){
    if(!alvo||this.modo==='trepar'||this.modo==='passar')return false
    const y=m.fisica.y
    if(!m.noChao){
      if(!m.subir||m.vy>2.6||this.modo==='golfinho')return false
      const fim=this.beirada(m,rumo,y,.2,BRACO,.4)
      return !!fim&&this.ir(m,'trepar',fim,rumo,fim.y,.3+.2*(fim.y-y),min(alvo,m.correr*.8))
    }
    const v=m.embaloAntes
    if(v<m.correr*.72||cos(rumo-m.angulo)<.7)return false
    // Se o chão volta logo atrás, passar por cima; senão, ficar no topo.
    const {x,z}=m.fisica
    let fim=null,alto=y
    for(let d=.1;d<=1.75;d+=.08){
      const a=x+sin(rumo)*d,b=z+cos(rumo)*d,h=m.piso(a,b)
      if(h==null||h-y>DEGRAU||m.obstaculo(a,b))break
      alto=max(alto,h)
      if(alto-y<.1){if(d>.5)return false;continue}
      if(h-y<.12&&h-y>-.5&&this.firme(m,a,b,h)){fim={x:a,y:h,z:b,d};break}
    }
    const topo=fim?null:this.beirada(m,rumo,y,.1,DEGRAU,.5)
    if(topo){fim=topo;alto=topo.y}
    if(!fim)return false
    return this.ir(m,'passar',fim,rumo,alto+(fim===topo?.05:.1),max(.24,fim.d/max(v,m.andar)),v)
  }
  seguir(m,dt){
    this.t+=dt
    this.recuperar(dt)
    const {x,y,z,fim,rumo,pico,dura,v}=this.trajeto
    const q=min(1,this.t/dura),p=m.fisica
    let k=q,altura
    if(this.modo==='trepar'){
      // Primeiro puxar o corpo para cima, depois entrar no topo.
      const s=min(1,q/.72),e=max(0,(q-.5)/.5)
      altura=y+(fim.y-y)*(s*s*(3-2*s))
      k=e*e*(3-2*e)
    }else{
      const base=y+(fim.y-y)*q
      altura=base+max(0,pico-(y+fim.y)/2)*4*q*(1-q)
    }
    p.x=x+(fim.x-x)*k;p.z=z+(fim.z-z)*k;p.y=altura
    m.angulo=curva(m.angulo,rumo,16*dt)
    m.fracaoSalto=.5
    m.vy=0
    if(q<1)return
    this.modo=this.trajeto=null
    this.limparParede()
    m.noChao=true
    m.coyote=.12
    m.fracaoSalto=1
    m.apice=0
    m.vx=sin(rumo)*v;m.vz=cos(rumo)*v
    m.velocidade=v
  }
  // Fôlego e saídas da água. Devolve a velocidade da braçada forte, ou 0.
  nadar(m,dt,alvo,rumo,superficie){
    const {pulo}=this
    this.pulo=this.pedido=false
    this.modo=null
    this.recuperar(dt)
    this.correndo=this.arranque&&!this.cansado&&alvo>0
    if(this.correndo)this.gastar(dt/FOLEGO)
    if(m.imersao<.3&&alvo){
      const fim=pulo&&this.beirada(m,rumo,superficie,.1,1.45,1.15)
      if(fim){
        this.sair(m,superficie-.3)
        this.ir(m,'trepar',fim,rumo,fim.y,.42+.16*fim.y,m.andar)
        return -1
      }
      if(this.correndo&&m.velocidade>3.3&&(pulo||m.subir&&m.vy>1.7)){
        this.sair(m,superficie+.02)
        this.modo='golfinho'
        this.t=0
        this.gastar(.1)
        m.vy=5.1*(m.saltoMar??1)
        m.vx*=1.12;m.vz*=1.12
        m.apice=m.fisica.y
        m.fracaoSalto=.2
        m.tempoMinimo=1
        m.cortado=m.cortePendente=false
        return -1
      }
    }
    return this.correndo?NADO:0
  }
  sair(m,y){
    m.salpico={x:m.fisica.x,z:m.fisica.z}
    m.nadando=m.pertoRocha=m.noChao=false
    m.imersao=0
    m.fisica.y=y
    m.coyote=m.saltoPendente=0
  }
  escorregar(m,dt,alvo,rumo,piso){
    const {x,z}=m.fisica,v=hypot(m.vx,m.vz)
    const ux=m.vx/(v||1),uz=m.vz/(v||1)
    const aqui=piso(x,z),frente=piso(x+ux*.3,z+uz*.3)
    // A descida empurra, a subida trava.
    const ladeira=aqui==null||frente==null?0:max(-1,min(1,(aqui-frente)/.3))
    const nova=max(0,min(m.correr*LIMITE,v+(ladeira*13-m.correr*(.35+1.5*this.t))*dt))
    m.derrapa=false
    this.levar(m,dt,nova,rumo,alvo?1.9:0)
    if(ladeira>.12)this.t=min(this.t,.5)
    if(nova<m.correr*.6||(!this.deslizar&&this.t>.34))this.modo=null
  }
  levar(m,dt,v,rumo,giro){
    const {vx,vz}=m
    const a=curva(atan2(vx,vz),rumo,giro*dt)
    m.vx=sin(a)*v;m.vz=cos(a)*v
    m.angulo=curva(m.angulo,a,14*dt)
    m.velocidade=v
    m.fisica.x+=m.vx*dt
    m.fisica.z+=m.vz*dt
    const frontal=((m.vx-vx)*sin(m.angulo)+(m.vz-vz)*cos(m.angulo))/dt
    m.acelera+=(frontal-m.acelera)*(1-exp(-dt/.045))
  }
}

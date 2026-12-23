import {suave} from '../mapa/relevo.js'

const {atan2,cos,exp,hypot,max,min,sin}=Math
const duracao=.18

// Uma instância por visita ao Forte. Todas as durações são em segundos.
export class MovimentoForte{
  constructor(){this.reiniciar()}
  reiniciar(){
    this.inicioArrancada=-Infinity
    this.duplo=false
    this.arrancada=false
    this.impulso=this.recarga=0
    this.usouNoAr=false
  }
  saltar(m,altura){
    m.vy=Math.sqrt(2*24*altura)
    m.tempoMinimo=.078
    m.limiteCorte=3.1
  }
  podeSaltar(m){
    if(!this.duplo||m.emRecuo||!m.saltoPendente)return false
    const p=m.fisica
    // Perto da aterrissagem, preserve o comando para o próximo salto do chão.
    return m.vy>0||p.y-m.piso(p.x,p.z)>.1-m.vy*.08
  }
  mover(m,dt,alvo,rumo){
    const {vx,vz,noChao}=m
    if(noChao)this.usouNoAr=false
    this.recarga=max(0,this.recarga-dt)
    if(this.arrancada&&!this.recarga&&(noChao||!this.usouNoAr)){
      this.inicioArrancada=m.tempo
      this.direcao=alvo?rumo:m.angulo
      this.impulso=duracao
      this.recarga=.62
      this.usouNoAr=!noChao
    }
    this.arrancada=false
    const disparou=this.impulso>0
    if(disparou)rumo=this.direcao
    if(alvo||disparou){
      const erro=atan2(sin(rumo-m.angulo),cos(rumo-m.angulo))
      const giro=(noChao?27:21)*dt
      m.angulo+=max(-giro,min(giro,erro))
    }
    // Ajuste vetorial: uma curva muda a direção sem somar velocidade na diagonal.
    const velocidade=alvo*(this.correndo?1.22:1.48)
    const dx=sin(rumo)*velocidade-vx,dz=cos(rumo)*velocidade-vz
    const oposto=alvo>0&&vx*sin(rumo)+vz*cos(rumo)<0
    const aceleracao=noChao?(oposto?16:alvo?9:13):(oposto?7:alvo?5.8:4.4)
    const ajuste=min(1,aceleracao*m.correr*dt/(hypot(dx,dz)||1))
    m.derrapa=noChao&&oposto&&!disparou&&m.velocidade>m.andar
    if(disparou){
      const v=4.2+5.4*suave(0,duracao,this.impulso)
      m.vx=sin(rumo)*v;m.vz=cos(rumo)*v
      this.impulso=max(0,this.impulso-dt)
    }else{
      m.vx+=dx*ajuste;m.vz+=dz*ajuste
    }
    m.velocidade=hypot(m.vx,m.vz)
    m.fisica.x+=m.vx*dt;m.fisica.z+=m.vz*dt
    const frontal=((m.vx-vx)*sin(m.angulo)+(m.vz-vz)*cos(m.angulo))/dt
    m.acelera+=(frontal-m.acelera)*(1-exp(-dt/.045))
  }
}

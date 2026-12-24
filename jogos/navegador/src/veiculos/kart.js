// Física do kart. Não conhece o Three.js: o mundo só entrega `altura(x, z)`.
// Eixos como o herói: ângulo 0 = virado para +Z, frente (sin a, cos a), direita (-cos a, sin a).
// Passo fixo de 120 Hz. `entrada`: {acelerar -1..1, direcao -1..1 (+ = direita), travar, turbo, buzina}.
const {sin,cos,abs,min,max,exp,hypot,atan2,sign}=Math

export const PASSO=1/120
export const G=16
export const medidas={entre:1.38,base:1.5}

const limite=(v,a=-1,b=1)=>Number.isFinite(v)?min(b,max(a,v)):0
const aproxima=(v,alvo,passo)=>abs(alvo-v)<=passo?alvo:v+sign(alvo-v)*passo

export class Kart{
  constructor({
    altura=()=>0,raio=Infinity,x=0,z=0,angulo=0,
    escala=1,velMax=14,velTurbo=20,velRe=5,acel=14,acelTurbo=24,giro=1.9,gravidade=G,
  }={}){
    this.altura=(px,pz)=>{const h=altura(px,pz);return Number.isFinite(h)?h:0}
    this.raio=raio
    this.escala=escala
    this.entre=medidas.entre*escala
    this.base=medidas.base*escala
    this.velMax=velMax
    this.velTurbo=velTurbo
    this.velRe=velRe
    this.acel=acel
    this.acelTurbo=acelTurbo
    this.giro=giro
    this.gravidade=gravidade
    this.repor(x,z,angulo)
  }

  repor(x=0,z=0,angulo=0){
    this.x=x;this.z=z;this.angulo=angulo
    this.vx=0;this.vz=0;this.vy=0
    const s=this.solo(x,z,angulo)
    this.y=s.g;this.inclina=s.inclina;this.rola=s.rola
    this.noChao=true;this.tempoAr=0
    this.esterco=0;this.energia=1;this.turbo=false;this.buzina=false
    this.impacto=0;this.distancia=0;this.acc=0
  }

  get velocidade(){return this.vx*sin(this.angulo)+this.vz*cos(this.angulo)}
  get lateral(){return -this.vx*cos(this.angulo)+this.vz*sin(this.angulo)}
  get rapidez(){return hypot(this.vx,this.vz)}
  get derrapa(){return this.noChao&&abs(this.lateral)>2.2}

  // Plano das quatro rodas: altura média e inclinações (inclina + = nariz para cima, rola + = lado esquerdo mais alto).
  solo(x,z,a){
    const e=this.entre,b=this.base
    const fx=sin(a),fz=cos(a),rx=-cos(a),rz=sin(a)
    const h=(lx,lz)=>this.altura(x+fx*lz+rx*lx,z+fz*lz+rz*lx)
    const fd=h(e/2,b/2),fe=h(-e/2,b/2),td=h(e/2,-b/2),te=h(-e/2,-b/2)
    return {g:(fd+fe+td+te)/4,inclina:atan2((fd+fe-td-te)/2,b),rola:atan2((fe+te-fd-td)/2,e)}
  }

  passo(dt,entrada={}){
    this.impacto=0
    this.acc+=Number.isFinite(dt)?min(max(dt,0),.1):0
    while(this.acc>=PASSO){this.acc-=PASSO;this.um(PASSO,entrada)}
  }

  um(dt,e){
    const ac=limite(e.acelerar),dir=limite(e.direcao),trava=!!e.travar
    this.buzina=!!e.buzina
    this.esterco+=(dir-this.esterco)*(1-exp(-10*dt))
    this.turbo=!!e.turbo&&this.energia>.02
    this.energia=limite(this.energia+(this.turbo?-.5:.2)*dt,0,1)

    const a=this.angulo,fx=sin(a),fz=cos(a),rx=-cos(a),rz=sin(a)
    let vf=this.vx*fx+this.vz*fz,vl=this.vx*rx+this.vz*rz
    if(this.noChao){
      const vmax=this.turbo?this.velTurbo:this.velMax,alvo=ac>0?ac*vmax:ac*this.velRe
      if(ac!==0){
        const freia=ac*vf<0
        vf=aproxima(vf,alvo,(freia?26:abs(vf)>abs(alvo)?6:this.turbo?this.acelTurbo:this.acel)*dt)
      }else vf=aproxima(vf,0,3.5*dt)
      if(trava)vf=aproxima(vf,0,10*dt)
      vl*=exp(-(trava?1.4:9)*dt)
      const ve=abs(vf)
      if(ve>.05)this.angulo-=this.giro*this.esterco*min(1,ve/3)/(1+ve*.08)*(trava?1.5:1)*sign(vf)*dt
    }
    this.vx=fx*vf+rx*vl
    this.vz=fz*vf+rz*vl
    this.distancia+=vf*dt

    this.x+=this.vx*dt
    this.z+=this.vz*dt
    const rr=hypot(this.x,this.z)
    if(rr>this.raio){
      const nx=this.x/rr,nz=this.z/rr,rad=this.vx*nx+this.vz*nz
      this.x=nx*this.raio;this.z=nz*this.raio
      if(rad>0){this.vx-=1.5*rad*nx;this.vz-=1.5*rad*nz}
    }

    // Vertical: segue o chão enquanto a curva do terreno não for mais forte que a gravidade; senão voa.
    const g=this.gravidade
    const s=this.solo(this.x,this.z,this.angulo)
    const yb=this.y+this.vy*dt-.5*g*dt*dt
    if(this.noChao&&yb<=s.g+1e-4){
      this.vy=limite((s.g-this.y)/dt,-30,30)
      this.y=s.g
    }else if(!this.noChao&&yb<=s.g){
      const im=max(0,-(this.vy-g*dt))
      this.impacto=max(this.impacto,im)
      const k=1-min(.3,im*.02)
      this.vx*=k;this.vz*=k
      this.noChao=true;this.y=s.g;this.vy=0
    }else{
      this.noChao=false
      this.y=yb
      this.vy-=g*dt
    }
    this.tempoAr=this.noChao?0:this.tempoAr+dt

    if(this.noChao){
      const k=1-exp(-20*dt)
      this.inclina+=(s.inclina-this.inclina)*k
      this.rola+=(s.rola-this.rola)*k
    }else{
      const k=1-exp(-3*dt)
      this.inclina+=(atan2(this.vy,max(this.rapidez,3))*.7-this.inclina)*k
      this.rola-=this.rola*k
    }
  }
}

// Regra da lavagem dos mosaicos (base do Codex): máscara do lodo e mira do jato. Sem DOM.
import { MOSAICOS, SALA, suave } from './plano.js'

const { abs, sin, cos, hypot, min, max, floor, ceil, PI }=Math
const nx=96, ny=64

// A mesma cobertura alimenta o relevo da sujeira e a contagem. v cresce para cima.
export function criarMascara() {
  const dose=new Float32Array(nx*ny), dados=new Uint8Array(dose.length)
  let soma=0
  return {
    dados, versao:0, limpa:false, progresso:0,
    /** Já lavada: para retomar uma partida guardada. */
    encher() { dose.fill(1);dados.fill(255);soma=dose.length;this.limpa=true;this.progresso=1;this.versao++ },
    lavar(u,v,dt) {
      if(this.limpa || dt<=0 || !Number.isFinite(u+v)) return this.progresso
      const x=u*nx-.5,y=v*ny-.5,r=17
      for(let j=max(0,ceil(y-r));j<=min(ny-1,y+r);j++) {
        for(let i=max(0,ceil(x-r));i<=min(nx-1,x+r);i++) {
          const k=j*nx+i
          if(dose[k]===1) continue
          const d=((i-x)**2+(j-y)**2)/(r*r)
          if(d>=1) continue
          const antes=dose[k]
          dose[k]=min(1,antes+dt*2.1*suave(1,.08,d))
          soma+=dose[k]-antes
          dados[k]=Math.round(255*dose[k])
        }
      }
      this.versao++
      this.progresso=soma/dose.length
      if(this.progresso>=.86) {
        this.limpa=true
        this.progresso=1
        dados.fill(255)
      }
      return this.progresso
    }
  }
}

// O raio vem da câmera, mas o fio de água sai da mão.
export function apontar(p,angulo,raio) {
  if(!raio) return null
  const {x,y,z,dx,dy,dz}=raio
  const norma=hypot(dx,dy,dz)
  if(!Number.isFinite(x+y+z+norma) || norma<.00001) return null
  const a={ax:p.x+.3*cos(angulo)+.29*sin(angulo),ay:p.y+.91,az:p.z-.3*sin(angulo)+.29*cos(angulo)}
  let t=48/norma, mosaico=-1,u=0,v=0
  for(const [i,m] of MOSAICOS.entries()) {
    const s=sin(m.rumo),c=cos(m.rumo),den=dx*s+dz*c
    if(den>=-.00001) continue
    const d=((m.x-x)*s+(m.z-z)*c)/den
    if(d<=0 || d>t) continue
    const h=.5+((x+d*dx-m.x)*c-(z+d*dz-m.z)*s)/m.larg
    const l=.5+(y+d*dy-m.y)/m.alt
    if(h<-.08 || h>1.08 || l<-.12 || l>1.12) continue
    t=d;mosaico=i;u=max(0,min(1,h));v=max(0,min(1,l))
  }
  if(mosaico===-1) {
    for(const d of [((dx>0?SALA.meia:-SALA.meia)-x)/dx,
      ((dz>0?SALA.z0:SALA.z1)-z)/dz,((dy>0?SALA.teto:SALA.chao)-y)/dy]) {
      if(d>0) t=min(t,d)
    }
  }
  return {...a,bx:x+t*dx,by:y+t*dy,bz:z+t*dz,mosaico,u,v}
}

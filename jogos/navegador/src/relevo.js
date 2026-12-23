// A malha e o personagem consultam a mesma grade de triângulos, em metros.
import {ilhas,ligacoes,costa,picos,construcoes,saltos,gruta,eixo,subidaFarol} from './lugares.js'
import {galeria as g,recife,cavernas,pilares,santuario,praiaLua,trilhaLua} from './lugares.js'
export {ilhas,saltos,gruta,eixo} from './lugares.js'
export const pontes=ligacoes.map(([i,j])=>{
  const [x,z,r,h]=ilhas[i], [a,b,s,k]=ilhas[j]
  const d=Math.hypot(a-x,b-z), u=(a-x)/d,v=(b-z)/d
  return {x,z,u,v,h,k,d,i,j,inicio:r-.8,fim:d-s+.8}
})
const {min,max,sin,cos,hypot,abs,exp}=Math
const limitar=t=>min(1,max(0,t))
export function suave(a,b,x){
  const t=limitar((x-a)/(b-a))
  return t*t*(3-2*t)
}

// Superfície das expedições. A travessia é um tabuleiro ou três ilhotas.
export function alturaRota(r,x,z){
  const encosta=suave(-1,-36,z)
  const lateral=suave(8,19,abs(x))*suave(-16,-11,z)
  return 3+r.subida*encosta+lateral*(1.1+.63*cos(.86*x+z*.5))+
    .14*sin(.7*x+z*.4)*suave(-15,-10,z)*suave(8,3,z)
}
export function travessas(r){
  const intervalo=r.i===5?1.12:.64
  const partes=r.vao?3:1
  const comprimento=(10-intervalo*(partes+1))/partes
  return Array.from({length:partes},(_,j)=>({
    z:-15-(r.vao?intervalo+comprimento/2+j*(intervalo+comprimento):5),
    largura:r.vao?3.6:4,comprimento:r.vao?comprimento:10
  }))
}
export function distanciaRota(r,x,z){
  let d=Infinity
  for(let i=1;i<r.trilha.length;i++){
    const a=r.trilha[i-1],b=r.trilha[i],u=b.x-a.x,v=b.z-a.z
    const k=limitar(((x-a.x)*u+(z-a.z)*v)/(u*u+v*v))
    d=min(d,hypot(x-a.x-u*k,z-a.z-v*k))
  }
  return d
}
export function trilha(x,z){
  let dist=1e3, y=0, ponte=false
  for(const p of pontes){
    const t=max(0,min(p.d,(x-p.x)*p.u+(z-p.z)*p.v))
    const b=hypot(x-p.x-t*p.u,z-p.z-t*p.v)
    if(b>=dist) continue
    dist=b
    y=p.h+(p.k-p.h)*suave(0,p.d,t)
    ponte=t>p.inicio && t<p.fim
  }
  // Depois do cristal, a trilha faz uma curva suave até o patamar do farol.
  const {origem:[a,b,,h],destino,curva}=subidaFarol
  if(z<=b){
    const t=limitar((z-b)/(destino.z-b))
    const eixoX=a+(destino.x-a)*t+curva*sin(Math.PI*t)**2
    const d=hypot(x-eixoX,min(0,z-destino.z))
    if(d<dist) return {dist:d,y:h+(destino.y-h)*suave(0,.78,t),ponte:false}
  }
  return {dist,y,ponte}
}
export function alturaPonte(p,t){
  const f=limitar((t-p.inicio)/(p.fim-p.inicio))
  return p.h+(p.k-p.h)*suave(0,p.d,t)-.34*sin(Math.PI*f)
}
function amostra(x,z){
  const a=abs(x), w=x+.92*sin(z*.56)+.37*sin(x*1.6+z*1.3), b=z+.85*sin(x*.63)+.31*cos(z*1.8-x*.91)
  let d=-100
  for(const [u,v,r,s] of costa) d=max(d,(1-hypot((w-u)/r,(b-v)/s))*min(r,s))
  const t=trilha(x,z)
  let base=0, perto=Infinity
  for(const [u,v,,h] of ilhas){
    const k=hypot(x-u,z-v)
    if(k<perto){perto=k;base=h}
  }
  let y=base+.58*sin(.57*x+.2*z)+.27*cos(z*1.2)+.16*sin(x*1.28-z*.84)
  for(const [u,v,r,h] of picos){
    const f=hypot(w-u,b-v)/r
    if(f<1.6) y+=h*exp(-2.1*f*f)
  }
  // Cristas recortadas pela erosão, limitadas à parte alta e fora das rotas.
  const altura=y-base
  if(altura>1.3 && t.dist>2.9){
    const rugas=abs(sin(w*1.74+.76*b+.49*sin(b*2.15)))+.46*abs(sin(3.76*w-2.03*b))
    const crista=.82-rugas+.19*cos(2.84*b+w)+.09*sin(5.1*x+6.6*z)
    y+=crista*min(2.24,altura*.23)*suave(1.3,4,altura)*suave(2.9,4.27,t.dist)
  }
  y=(y-.36)*suave(.3,4.8,d)+.36
  // Taludes junto aos vãos das pontes e às duas rotas de saltos.
  let caminho=t.dist
  const faixa=suave(3.2,1.04,t.dist)
  d=t.ponte? min(d,t.dist-1.6):max(d,1.7-t.dist)
  y+=(t.y-y)*faixa
  if(z<-5 && z>-22 && a>2 && a<7.5){
    const f=suave(2.4,1.35,abs(a-4.8))
    const margem=z+9
    d+=(margem-d)*f
    y+=(1.08-y)*f*suave(-5,-7,z)
    caminho=min(caminho,abs(a-4.8)+max(0,z+7))
  }
  if(a>17 && z<-16 && z>-39){
    const u=abs(a-eixo(1,z))
    const f=suave(3.7,1.7,u)*suave(-16,-20,z)*suave(-39,-34,z)
    const chao=(x<0?2.1:1.35)-suave(-20,-34,z)*(x<0?1.72:.97)
    y+=(chao-y)*f
    d=max(d,2.4-u-max(0,-35-z))
    caminho=min(caminho,u+max(0,z+20)+max(0,-34-z))
  }
  if(z<-17 && z>-21 && a>21){
    const f=suave(2.3,.9,abs(a-(23+(-17-z)*.75)))
    y+=((x<0?2.1:1.35)-y)*f
  }
  // Reservar a linha de corrida entre o cristal e a pista. O plantio e
  // a colisão consultam a mesma faixa, inclusive no retorno pela praia.
  if(x>19&&x<28&&z>=-17&&z< -4){
    caminho=min(caminho,acessoJardim(x,z))
  }
  for(const c of construcoes){
    const d=hypot(x-c.x,z-c.z)
    if(d<c.plano[0]) y+=(c.y-y)*suave(...c.plano,d)
  }
  // Recorte rochoso, com pequenas praias na cota do mar.
  y=-1.9+(y+1.9)*suave(-.95,.14,d)
  // Quem volta pelas pedras do Porto aterrissa no talude. Manter a cota
  // de pesca, mas distribuir a subida até a praça por mais de um triângulo.
  if(z> -11 && z< -8 && a>3 && a<6.6){
    const f=suave(1.7,.98,abs(a-4.8))*suave(-11,-9.9,z)*suave(-8,-8.5,z)
    y+=(min(1.08,.73+.91*(z+9.02))-y)*f
  }
  // Uma saída contínua da água para quem volta nadando da última pedra.
  // Sem o declive de areia, um triângulo íngreme prendia o pé em x=23,92.
  if(x>22 && x<26 && z> -8 && z< -3.5){
    const f=suave(1.86,.92,abs(x-24))*suave(-8,-6.8,z)*suave(-3.5,-4.8,z)
    y+=((-.38*(z+5.68))-y)*f
  }
  // A plataforma continental usa a mesma malha da praia, inclusive sob as pontes.
  if(y<-.1){
    const fundo=-6.7+.76*sin(x*.38+z*.13)+.57*cos(z*.53-x*.14)+.18*sin(1.7*x+1.3*z)
    y+=(fundo-y)*suave(-.83,-7.2,d)
  }
  const distancia=hypot((w-recife.x)*.91,b-recife.z)
  if(distancia<recife.raio+6){
    const areia=.92+.18*cos(x*.79)+.13*sin(z*.95)+1.62*exp(-.26*((x-24)**2+(z-22)**2))
    y=max(y,areia-.21*max(0,distancia-2)-7*suave(recife.raio,recife.raio+6,distancia))
    caminho=min(caminho,abs(x-recife.x)+max(0,z-recife.z))
  }
  // Trincheiras de erosão submarina, com taludes irregulares e uma calha livre.
  if(y<-.6 && a>30){
    const r=abs(x-(x>0?42:-46))
    const f=suave(12,5,r+sin(z*.48))*suave(26,14,z)*suave(-60,-49,z)
    const leito=-10.64+.39*sin(z*.94+x*.46)+.18*cos(z*2.3-x*1.72)+.36*cos(x*1.09)
    y+=(leito-y)*f
  }
  // A rampa contorna a cabeceira da ponte. Preservar a linha da água.
  if(x>2 && x<16 && z< -46 && z> -57 && y>0){
    const r=rampaLua(x,z)
    const f=suave(2.16,.94,r.dist)*suave(.08,.31,y)
    y+=(r.y-y)*f
    caminho=min(caminho,r.dist)
  }
  return [y,caminho]
}
export function acessoJardim(x,z){
  const [a,b]=ilhas[2],p=saltos[2][0]
  return hypot(x-a-(p.x-a)*suave(b,-7,z),max(0,z-p.z))
}
export function rampaLua(x,z){
  const a=praiaLua,b=trilhaLua
  const dx=b.x-a.x,dz=b.z-a.z
  const t=limitar(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz))
  const d=hypot(x-a.x-t*dx,z-a.z-t*dz)
  const u=limitar((b.z-z)/(b.z-ilhas[4][1]))
  const volta=hypot(x-b.x*(1-u),z-b.z+u*(b.z-ilhas[4][1]))
  if(volta<d)return {dist:volta,y:b.y+(ilhas[4][3]-b.y)*u}
  return {dist:d,y:a.y+(b.y-a.y)*suave(0,1,t)}
}
export const passo=.4, lado=331, linhas=341, x0=-66,z0=-88

// O casco visível e as colisões compartilham esta seção transversal.
export function secao(c,z){
  const centro=c.x+.61*sin(.48*z)+.27*cos(1.05*z)
  const raio=3.87+.42*cos(.87*z)+.19*sin(z*2.63)
  return {centro,raio}
}
export function abobada(z,u){
  return -3.64-.24*cos(1.2*z)-1.51*u**2-.17*sin(2.17*z+u*5)
}
export function rochaMarinha(x,z){
  if(abs(x)<34)return null
  for(const c of cavernas){
    if(z>c.inicio||z<c.fim||abs(c.x-x)>8)continue
    const {centro,raio}=secao(c,z),u=(x-centro)/raio
    if(abs(x-centro)>raio+1.86)continue
    return {c,u,teto:abobada(z,u)}
  }
  return null
}
export function bloqueioMar(x,y,z,folga=0){
  if(z< -37 && z> -49 && x>33 && x<51 && y< -2.8){
    for(const p of pilares)
      if(y<p.topo+folga && (p.x-x)**2+(p.z-z)**2<(.64+folga)**2)return true
    // O portal é um anel de bronze vazado, com entrada livre pelo centro.
    if(abs(z-santuario.z+4)<.22+folga && abs(hypot(x-santuario.x,y-santuario.y)-2.84)<.2+folga)return true
  }
  const r=rochaMarinha(x,z)
  return !!r && y< -1.32+folga && (Math.abs(r.u)>1-folga*.23||y>r.teto-folga)
}
export const alturas=new Float32Array(lado*linhas), caminhos=new Float32Array(alturas.length)
for(let i=0;i<alturas.length;i++){
  const [y,d]=amostra(x0+i%lado*passo,z0+Math.floor(i/lado)*passo)
  alturas[i]=y;caminhos[i]=d
}
export function terreno(x,z,valores=alturas){
  const u=(x-x0)/passo,v=(z-z0)/passo,i=Math.floor(u),j=Math.floor(v)
  if(i<0||j<0||i>=lado-1||j>=linhas-1) return -2
  const k=j*lado+i,s=u-i,t=v-j
  return s+t<1 ? valores[k]*(1-s-t)+valores[k+1]*s+valores[k+lado]*t :
    valores[k+1]*(1-t)+valores[k+lado]*(1-s)+valores[k+lado+1]*(s+t-1)
}
export function ponteEm(x,z){
  for(const p of pontes){
    const t=(x-p.x)*p.u+(z-p.z)*p.v
    if(t>=p.inicio-.55 && t<=p.fim+.55 && abs((x-p.x)*p.v-(z-p.z)*p.u)<=1.13) return p
  }
  return null
}
// A primeira forma de vibração de cada vão se anula nos dois apoios.
export function perfil(p,t){
  return Math.sin(Math.PI*limitar((t-p.inicio)/(p.fim-p.inicio)))
}
export class Tabuleiros {
  constructor(){
    this.estados=new Map(pontes.map(p=>[p,{y:0,v:0}]))
  }
  passo(x,z,dt,noChao,impacto,velocidade,tempo){
    const suporte=noChao?ponteEm(x,z):null
    for(const [p,mola] of this.estados){
      if(p!==suporte && !mola.v && !mola.y)continue
      const carga=p===suporte?perfil(p,(x-p.x)*p.u+(z-p.z)*p.v):0
      const peso=.075+.009*Math.min(6,velocidade*2)*Math.sin(tempo*15)*.25
      mola.v-=carga*Math.min(.64,impacto*.085)
      mola.v+=(-110*(mola.y+carga*peso)-7.2*mola.v)*dt
      mola.y+=mola.v*dt
      if(!carga && abs(mola.v)+abs(mola.y)<.00015)mola.v=mola.y=0
    }
  }
  altura(p,t){return this.estados.get(p).y*perfil(p,t)}
}
export function pisoGaleria(x,z,aberta){
  if(z>g.inicio || z<g.mirante || abs(x)>g.largura)return null
  if(z>=g.margem || z<=g.outra || (aberta && abs(x)<=g.meiaPonte))return g.piso
  return null
}
export function piso(x,z,tabuleiros){
  for(const p of pontes){
    const t=(x-p.x)*p.u+(z-p.z)*p.v
    if(t>=p.inicio-.55 && t<=p.fim+.55 && abs((x-p.x)*p.v-(z-p.z)*p.u)<=1.13) return alturaPonte(p,t)+(tabuleiros?.altura(p,t)??0)
  }
  const h=terreno(x,z)
  return h>.08?h:null
}
export function centro(p,t){return p.x+(p.movel?.61*sin(t*1.85+p.z):0)}
export function apoio(x,z,t){
  if(x>22 && x<26 && z>-5.3 && z<4.8){
    for(const p of saltos[2])if(abs(x-centro(p,t))<=p.meio && abs(z-p.z)<=p.meio)return p
  }
  if(abs(x)>2 && abs(x)<8 && z<-9 && z>-23){
    for(const p of saltos[x<0?0:1]) if(abs(x-centro(p,t))<=p.meio && abs(z-p.z)<=p.meio) return p
  }
  return null
}

import * as T from 'three'
import {revestir} from '../visual/materiais.js'
import {eixo,terreno,caminhos,gruta,trilha} from './relevo.js'
import {xGruta,xQueda,farol,subidaFarol} from './lugares.js'

const {sin,cos,abs,min,max,PI,hypot}=Math
const limitar=x=>max(0,min(1,x))
const liso=x=>limitar(x)**2*(3-2*limitar(x))
function grade(pos,idx){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox()
  return g
}

// Perfis de fratura compartilhados pelos veios do penhasco e pelos blocos soltos.
// As juntas inclinadas cortam os anéis em alturas diferentes.
export function macico(fase,perfil='laje'){
  const pico=perfil==='pico',miudo=perfil==='cascalho',pedra=miudo||perfil==='pedra'
  const n=miudo?7:pedra?16:pico?52:36,camadas=miudo?4:pedra?9:pico?38:26
  const p=[],idx=[]
  for(let i=0;i<=camadas;i++){
    const fracao=i/camadas
    const t=pedra?fracao:fracao+.035*sin(PI*2*fracao)
    const base=pedra?.55*Math.pow(Math.max(0,1-(2*t-1)**2),.28):
      pico?.57*(1-.48*t-.12*t*t)*Math.sqrt(1-liso((t-.84)/.16)):
      .543*(1-.15*t)*Math.sqrt(1-liso((t-.84)/.16))
    for(let j=0;j<n;j++){
      const a=2*PI*j/n,b=a+fase+.17*sin(t*4+fase),x=cos(a),z=sin(a)
      const junta=abs(sin(t*16.5+fase+x*.82+z*.43+.35*sin(3*b)))
      const rotura=abs(sin(b*4.+.31*sin(b*7)+t*.85))
      const saliencia=.105*cos(3*b+.6*t)+.06*sin(5*b)+.042*sin(11*b+4*t)
      const corte=.112*(1-rotura)**3+.118*(1-junta)**4
      const rugosidade=.029*cos(19*b+11*t)*sin(t*43)+.018*sin(b*13+t*55)
      const r=base*(1+saliencia-corte+rugosidade)
      const u=r*x+(.067*sin(fase)+.054*sin(t*3+fase))*t
      const v=r*z+.064*t*cos(fase+.4*t)
      const h=(pedra?t:1-(1-t)**1.35)-.5+r*((pedra?.21:.105)*sin(a+fase)+.058*sin(b*3+t*1.6)+.02*sin(b*13+t*4))
      p.push(u,h,v)
      if(i){
        const k=i*n+j,l=i*n+(j+1)%n
        if(!pedra||i>1)idx.push(k-n,k,l-n)
        if(i<camadas)idx.push(k,l,l-n)
      }
    }
  }
  if(!pedra)for(let i=2;i<n;i++)idx.push(0,i-1,i)
  return grade(p,idx)
}

// Arco contínuo. A altura do teto segue a trilha e as paredes respeitam a passagem central.
export function abobada(s){
  const pos=[],idx=[],arco=36,n=(arco+1)*2,passos=74
  for(let i=0;i<=passos;i++){
    const t=i/passos,z=-20.42-t*11.74,a=eixo(s,z),b=terreno(a,z)
    for(let j=0;j<n;j++){
      // Contorno fechado em U invertido, com a volta por fora do teto.
      const interno=j<=arco,theta=PI*(interno?j:j-arco-1)/arco
      let x,y
      if(interno){
        x=-2.24*cos(theta)
        y=-.54+4.42*max(0,sin(theta))**.45
      }else{
        x=4.46*cos(theta);y=-.61+9.47*max(0,sin(theta))**.42
      }
      const c=sin(.94*x+.81*y+t*11+s)+.42*cos(x*3.2+y*2.7-t*18)
      const d=.12*sin(x*5+z*2.7+y*2.2)+.066*cos(y*8.-x*5.+t*55.)
      const h=y+(.24*c+d)*(interno?.71:1.75)
      const r=x+.17*c+d
      pos.push(a+r,b+h,z+(.26*c+d)*(.5+abs(t-.5)))
      if(i){
        const k=i*n+j,l=i*n+(j+1)%n
        idx.push(k-n,l-n,k,k,l-n,l)
      }
    }
  }
  // Liga as bordas internas às externas nas duas entradas, deixando o vão livre.
  for(const off of [0,n*passos])for(let i=0;i<arco;i++){
    const a=off+i,b=off+n-1-i
    if(off)idx.push(a,a+1,b-1,a,b-1,b)
    else idx.push(a,b-1,a+1,a,b,b-1)
  }
  return grade(pos,idx)
}

// Cordilheira além da área de voo. As nervuras convergem na crista,
// continuam no contraforte e se abrem em leques junto ao mar.
export function cordilheira(){
  const pos=[],idx=[],n=410,m=72
  for(let i=0;i<=m;i++){
    const t=i/m,d=t*2-1
    for(let j=0;j<=n;j++){
      const x=214*(j/n-.5),u=x+1.6*sin(.13*x)+2.4*d
      const z=-90-51*t+3.27*sin(x*.085)+1.55*sin(x*.27+3*d)
      const eixo=d+.14*cos(u*.16)+.05*sin(.32*x)+.013*sin(.81*x)
      const veio=u*.77+1.24*sin(d*3.1+x*.29)+.32*sin(x*1.35+d*5.)
      const sulcos=abs(sin(veio))+.56*abs(sin(veio*2.35+eixo*4.))+.34*abs(cos(veio*4.1))
      // Colos baixos entre cumes e espigões que apontam para o mar.
      const perfil=8+27*abs(sin(.078*u+.43))**1.65+.076*u*sin(.049*u)+6*cos(.27*x)-3*abs(sin(.44*x))
      const espigao=.5+.5*cos(.48*u+1.4*sin(eixo*5)+.38*sin(veio))
      const queda=liso(1-abs(eixo))*(1-.63*abs(eixo))
      const crista=(perfil+3.3-(1.26+3.5*abs(eixo))*sulcos)*queda
      const frente=(10+7*espigao-3*sulcos)*liso(1-abs(eixo+.47)*2.1)
      const h=(max(crista,frente)+min(crista,frente)*.24)*liso((107-abs(x))/16)
      pos.push(x,h-2,z)
      if(i&&j){
        const k=i*(n+1)+j
        idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
      }
    }
  }
  const geo=grade(pos,idx),p=geo.attributes.position,normais=geo.attributes.normal
  const cores=[],uv=[]
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),x=p.getX(i)
    const alto=liso((y+1.8*sin(x*2.5)-18)/12)
    const claro=alto*liso((normais.getY(i)-.24)*2.2)
    const base=1.18+.23*sin(y*2.44-x*.59)+.18*sin(y*4+x*2.5)
    cores.push(base*(.52+alto*.23)+claro*2.75,base*(.83+alto*.21)+claro*3.1,base*(.82+alto*.29)+claro*3.6)
    uv.push(x*.113+.043*p.getZ(i),.124*y+.027*x-.046*p.getZ(i))
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(cores,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  return geo
}

export function esculpir(cena,formas,por,mapas,tempo){
  const fundo=new T.Mesh(cordilheira(),new T.MeshLambertMaterial({vertexColors:true,map:mapas?.fenda0?.value??null}))
  fundo.name='Cordilheira do norte'
  cena.add(fundo)
  formas.rocha=macico(.48,'pedra')
  formas.laje=macico(2.15)
  formas.pico=macico(5.1,'pico')
  formas.escombro=macico(4.5,'cascalho')
  let seed=15321
  const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  function penha(x,z,base,topo,w,d,aguda=false,az=0){
    por(aguda?'pico':'laje',0x776b5a,x,(base+topo)*.5,z,w,topo-base,d,az)
  }
  function bloco(x,y,z,k,a){
    por('rocha',0x7d867c,x,y,z,k,k*(.42+.37*rand()),k*(.69+.38*rand()),a,rand()*.32-.16)
  }
  // Embasamento do farol e blocos soltos nas laterais da subida.
  // A base inteira fica dentro do raio de colisão já reservado para o farol.
  for(let i=0;i<22;i++){
    const a=2*PI*i/22
    const x=farol.x+1.46*cos(a),z=farol.z+1.46*sin(a)
    por('rocha',0x616969,x,farol.y+.085,z,.44,.49+.16*sin(a*7),.64,-a,.14)
  }
  for(let i=0;i<37;i++){
    const t=(i+.5)/37
    const z=subidaFarol.origem[1]+(farol.z-subidaFarol.origem[1])*t
    const x=farol.x+(i%3?-1:1)*(1.79+.83*sin(i*2.7)**2+.57*t)
    const k=.29+.88*cos(i*2.4)**4
    por('rocha',0x736b55,x,terreno(x,z)-.13*k,z,k,k*.73,k*1.14,i*1.9,.18)
  }
  for(const s of [-1,1]){
    const mat=new T.MeshStandardMaterial({color:0x506057,side:T.DoubleSide})
    revestir(mat,'gruta',mapas,tempo)
    const tunel=new T.Mesh(abobada(s),mat)
    tunel.receiveShadow=tunel.castShadow=true;cena.add(tunel)
    const altura=terreno(s*xGruta,-21)
    // Cabeceira da cachoeira e ombros assimétricos com rocha exposta.
    for(const lado of [-1,1]){
      const x=s*xGruta+lado*3.35
      // Recuar o contraforte, sem alterar a cachoeira espelhada do Jardim.
      const recuo=s===-1 && lado===1?1.72:0
      penha(x+recuo*.63,-21.5,altura-.85,altura+8.13+rand(),2.9,3.8,false,rand()*3)
      penha(x+lado*.62+recuo,-23.9,altura-.5,altura+9.85+rand()*.75,3.5,5.2,true,rand()*3)
      for(let i=0;i<6;i++){
        const w=.76+rand()*1.34
        penha(x+lado*(rand()-.4),-20.28-rand()*1.2,altura-.8,altura+2.35+rand()*4.86,w,w*1.5,false,i)
        bloco(x+lado*(rand()-.42),altura+.06,-19.58+rand()*.65,.35+rand()*1.23,i)
      }
    }
    bloco(s*xGruta,altura+7.26,-21.22,3.62,.1)
    // Garganta central. A abertura entre as torres conduz a água ao mar.
    const topo=s<0?8.23:7.39
    penha(s*xQueda,-25.5,-1.7,topo,4.92,3.25,false,.1)
    for(const lado of [-1,1]){
      const x=s*(xQueda+lado*2.18)
      penha(x,-25.13,-1.4,topo+.54+rand()*2.38+lado*s*.83,lado<0?1.87:2.79,4.86,false,.18*s)
      for(let j=0;j<6;j++){
        const dx=(rand()-.46)*1.12
        const base=rand()*2-2
        penha(x+s*dx,-23.63-rand()*.8,base,topo*(.41+rand()*.68),.98+rand()*.84,1.37+rand()*.84,false,j*.25)
      }
      // Pequenas prateleiras de rocha sustentam as raízes ao lado da água.
      for(let j=0;j<3;j++){
        const a=j*2.39+lado*.91+s*1.7
        const u=x+s*(lado*.24+.21*sin(a))
        const b=topo*(.31+.27*j+.09*cos(a)),v=-23.13+.28*sin(a)
        const k=.74+.25*cos(a*3.1)
        por('rocha',0x697958,u,b,v,1.66*k,k*.94,k*1.23,a,.1)
        for(let l=0;l<5;l++){
          const f=l*2.4+a,esc=k*(.4+.22*cos(f))
          const px=u+k*.54*sin(f),pz=v+.34*k*cos(f)
          por('samambaia',l%2?0x78972f:0x577f22,px,b+.18*k,pz,esc,esc*1.45,esc,f,-.36)
          if(l%2)por('hera',0x668735,px,b+.24*k,v+.47*k,k,.73+esc*1.7,k,f*.21)
        }
      }
      for(let j=0;j<16;j++){
        const k=.31+rand()**2*1.3
        const u=x+(rand()-.5)*2.1
        if(abs(u)>1.9)bloco(u,k*.09,-22.87+rand()*1.07,k,rand()*6.28)
      }
    }
    for(let i=0;i<14;i++){
      const u=s*(4.7+rand()*3.79),v=-26.9-rand()*2.9
      const h=topo+.83+rand()*3.7+.58*(-26.9-v)
      penha(u,v,1,h,2.1+rand()*1.5,2.75+rand()*1.6,i%3!==0,i)
      if(i%3===0)bloco(u,h-.53,v,1.54,i)
    }
    for(let i=0;i<6;i++){
      const x=s*(7.4+.3*i),z=-31.7-i*.69
      penha(x,z,1.35,12.7+4.5*sin(i*.7+.8)+rand()*1.5,3.44,4.76,true,i*.24)
    }
  }
  // Cascalho fino depositado em leques junto a barrancos e nas duas margens.
  for(let i=0;i<960;i++){
    const x=rand()*74-37,z=rand()*83-70,h=terreno(x,z)
    if(h<-.08||h>12||gruta(x,z))continue
    const declive=hypot(terreno(x+.25,z)-h,terreno(x,z+.25)-h)
    const d=terreno(x,z,caminhos)
    if(declive>.29||d<.66||d>1.45&&declive<.097&&h>.8)continue
    for(let j=0;j<12;j++){
      const u=x+(rand()-.5)*1.38,v=z+(rand()-.5)*1.14,b=terreno(u,v)
      if(b<-.14||trilha(u,v).dist<.51)continue
      const k=(.036+.29*rand()**3)*(b<.48?1.94:.93)
      por('escombro',0x686859,u,b-.028*k,v,k,k*.62,k*.78,rand()*6.28,.12)
    }
  }
}


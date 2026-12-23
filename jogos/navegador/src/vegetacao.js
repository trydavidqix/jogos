import {plantar,ramagem} from './arvores.js'
import * as T from 'three'
import {terreno,caminhos,gruta,trilha} from './relevo.js'
import {xGruta,recife as ilhaCoral,leitoCachoeira} from './lugares.js'
const {cos,sin,abs,hypot}=Math
function textura(folha){
  if(typeof document==='undefined') return null
  const tela=document.createElement('canvas')
  tela.width=tela.height=128
  const c=tela.getContext('2d')
  if(folha){
    let s=730
    const rand=()=> (s=Math.imul(s,16807)>>>0)/4294967296
    for(let i=0;i<190;i++){
      const a=rand()*6.28,r=Math.sqrt(rand())*56
      c.fillStyle='hsl(72 18% '+(58+rand()*42)+'%)'
      c.beginPath();c.ellipse(64+r*cos(a),64+r*sin(a),3+rand()*7,2+rand()*2,a+.5,0,6.29);c.fill()
    }
  }else{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#fff');g.addColorStop(.38,'#ffffff73');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  }
  return new T.CanvasTexture(tela)
}
export function vegetacao(cena,rand,por,bloqueios,formas,tempo,mapas){
  formas.folha=new T.PlaneGeometry()
  formas.folha.userData.mat=new T.MeshLambertMaterial({map:textura(true),side:T.DoubleSide,alphaTest:.42})
  formas.hera=ramagem(true,tempo)
  formas.samambaia=ramagem(false,tempo)
  const halo=textura(false)
  const nevoas=[]
  function bruma(x,y,z,w,h,opacity,color=0xe1fcff){
    const m=new T.Sprite(new T.SpriteMaterial({map:halo,color,opacity,transparent:true,depthWrite:false,fog:false}))
    m.position.set(x,y,z);m.scale.set(w,h,1);cena.add(m)
    nevoas.push([m,x])
  }
  const arvores=[]
  function arvore(x,y,z,k,cor){
    const fase=rand()*6.28,galhos=[]
    for(let i=0;i<6;i++){
      const r=i===5?0:.55+rand()*.65
      const h=i===5?4.05:2.55+rand()
      const dados=Array.from({length:9},()=>[rand(),rand()])
      galhos.push({r,h,dados})
    }
    arvores.push({x,y,z,k,cor,fase,galhos})
  }
  function cipos(x,y,z,r){
    for(let i=0;i<12;i++){
      const a=rand()*6.28,h=r*(.26+rand()*.84),u=x+r*cos(a),v=z+r*sin(a)
      if(hypot(x,z+27)>53){
        por('folha',0x5b893a,u,y-h*.4,v,.72,h,1,1.57-a)
      }else por('hera',i%3?0x537726:0x749934,u,y,v,1,h,1,1.57-a)
    }
  }
  // Estratos irregulares que afinam para baixo, com uma aba sob a vegetação.
  const recife=new T.CylinderGeometry(.6,.15,1,13,7)
  const p=recife.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),h=p.getY(i),a=Math.atan2(z,x)
    const f=1+.18*sin(5*a+2*h)+.16*cos(3*a-h)+.14*sin(h*19+a*2)
    p.setXYZ(i,x*f+h*h*.22,h+.041*sin(a*4+h*7),z*f)
  }
  recife.computeVertexNormals();formas.recife=recife
  // Agulhas de basalto e ilhotas distantes em faixas de profundidade.
  for(let i=0;i<64;i++){
    // O arquipélago decorativo fica além dos cantos da área de nado.
    const a=2.4*i,r=89+rand()*32,x=r*cos(a),z=r*sin(a)-27
    const w=2+rand()*7,y=7+rand()*34
    const suspensa=i%3!==0
    const h=suspensa?w*(1.4+rand()*1.47):y+8
    for(let j=0;j<7;j++){
      const f=j*2.4,l=j===0?h:h*(.43+.4*rand()),u=x+(j?w*.53*cos(f):0),v=z+(j?w*.53*sin(f):0)
      por('recife',0x344656,u,y-l*.5,v,w*(j?.67:1.42),l,w*(j?.66:1.31),f,.11*sin(i+j))
      for(let b=0;b<3;b++){
        const a=f+b*.33
        por('folha',0x35664c,u+w*.36*cos(a),y-.23*b,v+w*.36*sin(a),w*.39,w*.51,1,1.57-a)
      }
      por('bola',0x44784e,u,y+.21*sin(f),v,w*.97,w*.39,w*.97,f)
    }
    if(i%2===0) cipos(x,y,z,w*.82)
    for(let b=0;b<5;b++){
      const u=x+w*.48*cos(b*1.25),v=z+w*.48*sin(b*1.25),k=w*(.16+.2*rand())
      por('tronco',0x514b34,u,y+k*.42,v,k*.18,k,k*.18)
      por('bola',0x36654e,u,y+k,v,k*1.3,k,k*1.35)
      for(let f=0;f<6;f++){
        const d=f*2.39
        por('folha',0x428258,u+.52*k*cos(d),y+k*1.2,v+.52*k*sin(d),k*1.46,k*1.55,1,1.57-d)
      }
    }
    if(i%3===0) bruma(x,rand()*11,z,44,13,.63)
  }
  for(let i=0;i<4100;i++){
    const x=rand()*78-39,z=rand()*89-74,y=terreno(x,z),d=terreno(x,z,caminhos)
    if(y<.09 || (abs(x)>21 && abs(x)<31 && z<-19 && z>-33) || gruta(x,z) || Math.abs(x)<2.1 && z>-8 || (abs(x)<7&&z>-24&&z<-5)) continue
    const inclina=abs(terreno(x+.35,z)-y)+abs(terreno(x,z+.35)-y)
    if(d<1.38 || trilha(x,z).dist<1.32) continue
    if(inclina>.46 || y<.39){
      const k=.3+rand()*1.7
      por('rocha',0x535960,x,y-.65,z,k*1.28,k*1.49,k*1.32,x)
      if(y>3 && rand()<.22) cipos(x,y,z,.5+k*.36)
    }else if(i<640 && d>2.65 && !bloqueios.some(([u,v])=>hypot(u-x,v-z)<3.05) && !(abs(x)>21&&abs(x)<31&&z<-18)){
      bloqueios.push([x,z,.44,y+6.6])
      const cor=x<-15&&z>-28?[0xba4c26,0xdb8127,0xf5ab2c]:x>15?[0x5c9638,0xae79ad,0x326b35]:[0x57861e,0x93af23,0x386c24]
      arvore(x,y-.15,z,.76+rand()*.78,cor[i%3])
    }else{
      const k=.2+rand()*.6
      for(let j=0;j<8;j++){
        const f=j*2.4
        if(!leitoCachoeira(x,z))por('samambaia',j%3?0x548023:0x829e24,x,y-.02,z,k,k*1.72,k,f,-.18-.39*sin(f))
      }
      if(rand()<.65) for(let j=0;j<4;j++){
        const u=x+rand()*.42,v=z+rand()*.43
        if(!leitoCachoeira(u,v))por('samambaia',0x90ad33,u,terreno(u,v)-.015,v,.34,.49,.35,j*2.4,-.29)
      }
    }
  }
  // Vegetação nos ressaltos úmidos das duas gargantas.
  for(const s of [-1,1]){
    for(const lado of [-1,1]){
      const x=s*xGruta+lado*3.35
      cipos(x,terreno(s*xGruta,-21)+7.72,-21.5,1.51)
      for(let j=0;j<12;j++){
        const a=j*2.4
        por('samambaia',0x719e28,x+.29*cos(a),terreno(s*xGruta,-21)+7.35,-20.4+.22*sin(a),.9,1.2,.92,a,-.31)
      }
    }
  }
  const tons=[0x367450,0x72933b,0x336337]
  for(const [i,[u,v]] of [[-4,.9],[3.3,1.7],[-2.2,3.8]].entries()){
    const x=ilhaCoral.x+u,z=ilhaCoral.z+v,y=terreno(x,z)
    bloqueios.push([x,z,.48,y+5.4])
    arvore(x,y-.15,z,.89+i*.08,tons[i])
    for(let j=0;j<20;j++){
      const a=j*2.4,r=.61+rand(),px=x+r*cos(a),pz=z+r*sin(a)
      por('samambaia',tons[j%3],px,terreno(px,pz)-.02,pz,.46,.91,.46,a,-.34)
    }
  }
  plantar(cena,arvores,tempo,mapas)
  // Bancos de nuvens baixos e faíscas de pólen.
  for(let i=0;i<22;i++){
    const a=i*2.4
    bruma(cos(a)*45,2+rand()*5,-29+sin(a)*47,22+rand()*15,4+rand()*5,.31)
  }
  const geo=new T.BufferGeometry(),pts=[]
  for(let i=0;i<720;i++) pts.push(rand()*72-36,rand()*14,rand()*82-70)
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  const poeira=new T.Points(geo,new T.PointsMaterial({color:0xffeaaa,size:.18,map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  cena.add(poeira)
  return t=>{
    for(const [m,x] of nevoas) m.position.x=x+Math.sin(.19*t+x)*.84
    poeira.position.set(Math.sin(t*.38),.53*Math.cos(t*.74),.7*Math.sin(t*.53))
    tempo.value=t
  }
}

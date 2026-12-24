import {pigmento} from '../visual/paletas.js'
import * as T from 'three'
import {terreno,caminhos,gruta,suave,passo} from './relevo.js'
import {luzNatural} from '../visual/materiais.js'
import {leitoCachoeira} from './lugares.js'

const N=128, largura=16, escala=N/largura
// Campo de molas em torno do jogador, indexado no espaço do mundo.
// A textura circular permite caminhar sem deslocar a grade a cada passo.
export class VentoLocal {
  constructor(){
    this.estado=new Float32Array(N*N*4)
    this.dados=new Uint8Array(N*N*4).fill(128)
    this.mapa=new T.DataTexture(this.dados,N,N)
    this.mapa.magFilter=this.mapa.minFilter=T.LinearFilter
    this.mapa.wrapS=this.mapa.wrapT=T.RepeatWrapping
    this.ativas=new Set()
    this.resto=0
  }
  soprar(x,z,dx,dz,raio,forca){
    const r=raio*escala,a=x*escala,b=z*escala
    for(let i=Math.floor(a-r);i<=a+r;i++) for(let j=Math.floor(b-r);j<=b+r;j++){
      const u=(i-a)/r,v=(j-b)/r,f=1-u*u-v*v
      if(f<=0)continue
      const k=4*((i&(N-1))+N*(j&(N-1)))
      this.estado[k+2]+=forca*f*f*(dx+1.6*u)
      this.estado[k+3]+=forca*f*f*(dz+1.6*v)
      this.ativas.add(k)
    }
  }
  animar(dt){
    if(!this.ativas.size)return
    this.resto+=Math.min(.08,dt)
    const h=1/120,e=this.estado
    while(this.resto>=h){
      this.resto-=h
      for(const k of this.ativas){
        for(let l=k;l<=k+1;l++){
          e[l+2]-=(86*e[l]+11.5*e[l+2])*h
          e[l]=T.MathUtils.clamp(e[l]+e[l+2]*h,-1,1)
          this.dados[l]=Math.round(128+127*e[l])
        }
        if(Math.abs(e[k])+Math.abs(e[k+1])+Math.abs(e[k+2])+Math.abs(e[k+3])<.009){
          this.ativas.delete(k);e.fill(0,k,k+4)
          this.dados[k]=this.dados[k+1]=128
        }
      }
    }
    this.mapa.needsUpdate=true
  }
}

function folhas(tempo,vento,jogador,clima,tintaCapim){
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide})
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{segundos:tempo,clima,tintaCapim,pressao:{value:vento.mapa},jogador:{value:jogador}})
    s.vertexShader=luzNatural+pigmento+`
      uniform vec4 tintaCapim;
      attribute vec4 raiz;
      attribute vec3 semente;
      varying vec3 pigmento;
      uniform sampler2D pressao;
      uniform vec3 jogador;
    `+s.vertexShader.replace('#include <begin_vertex>',`
      vec2 p=raiz.xz;
      float v=position.y,dist=distance(raiz.xyz,cameraPosition);
      float r=semente.x, a=semente.y;
      float t=segundos;
      vec2 vento=normalize(vec2(1.,-.39));
      float rajada=lufada(p);
      float brisa=.47+.17*rajada+.11*sin(a+p.x*4.+t*2.7);
      vec2 toque=(texture2D(pressao,(p+.0625)/16.).rg*255.-128.)/127.;
      toque*=1.-smoothstep(5.5,7.6,distance(jogador.xz,p));
      vec2 natural=vec2(cos(a),sin(a));
      vec2 dobra=vento*brisa+natural*(.37+.41*r)+toque*1.36;
      float grau=length(dobra);
      vec2 eixo=dobra/max(.001,grau);
      // Arco de comprimento constante. O pé já nasce inclinado em tufos expostos.
      float curvatura=clamp(.24+grau*.93+.17*sin(a),.16,1.94);
      float inicio=.43*min(1.7,grau);
      float theta=inicio+v*curvatura;
      float h=raiz.w*mix(.44,1.,smoothstep(.06,.68,distance(raiz.xyz,jogador)));
      // Evita fios atravessando a lente em órbitas baixas na encosta.
      h*=smoothstep(.45,1.56,dist);
      vec3 transformed=raiz.xyz;
      transformed.xz+=eixo*h*(cos(inicio)-cos(theta))/curvatura;
      transformed.y+=h*(sin(theta)-sin(inicio))/curvatura;
      vec3 tangente=vec3(eixo.x*sin(theta),cos(theta),eixo.y*sin(theta));
      vec3 olho=normalize(cameraPosition-transformed);
      vec3 lado=cross(tangente,olho);
      lado/=max(.035,length(lado));
      float faixa=(.010+.010*r)*clamp(dist*.22,1.,2.15);
      if(position.z>0.)faixa*=.29;
      transformed+=lado*position.x*faixa*smoothstep(.45,1.56,dist);
      float mancha=clamp(semente.z+.035*rajada+.09*sin(4.*p.x+3.*p.y),0.,1.);
      vec3 raizCor=mix(vec3(.014,.093,.042),vec3(.078,.216,.031),mancha);
      vec3 ponta=mix(vec3(.063,.383,.078),vec3(.58,.82,.078),mancha);
      if(p.x< -15. && p.y> -29.) ponta=mix(ponta,vec3(.97,.41,.035),.44);
      if(r>.964) ponta=mix(ponta,vec3(.86,.61,.16),.58);
      float sol=smoothstep(.03,.97,clareira(transformed));
      vec3 luz=normalize(vec3(-.8,.68,-.79));
      vec3 meio=normalize(luz+olho);
      float especular=pow(max(0.,1.-pow(abs(dot(tangente,meio)),2.)),26.);
      float brilho=pow(1.-abs(dot(tangente,luz)),2.);
      float contra=pow(max(0.,dot(olho,-luz)),2.);
      float variacao=.83+.27*r+.08*cos(a*7.);
      float oclusao=smoothstep(.03,1.,v);
      pigmento=mix(raizCor,ponta,smoothstep(.0,.94,v))*variacao;
      pigmento=pintar(pigmento,tintaCapim,.82);
      pigmento*=mix(vec3(.46,.61,.83),vec3(1.13,1.08,.88),sol);
      pigmento+=vec3(1.,.79,.24)*sol*oclusao*variacao*
        (.039*brilho+.054*especular+.115*contra*v);
      if(position.z>0.)pigmento=mix(vec3(.17,.088,.023),vec3(.93,.64,.19),sol)*(.63+.55*r);
      pigmento*=1.-.66*exp(-dot(raiz.xyz-jogador,raiz.xyz-jogador)*11.);
    `)
    s.fragmentShader='varying vec3 pigmento;uniform vec4 clima;\n'+s.fragmentShader
      .replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
      .replace('#include <opaque_fragment>',`
        outgoingLight=pigmento*mix(vec3(.39,.55,.72),vec3(1.),getShadowMask());
        outgoingLight*=mix(vec3(1.),vec3(1.58,.78,.49),clima.y);
        outgoingLight*=mix(vec3(1.),vec3(.8,1.22,1.13),clima.x);
        outgoingLight=mix(outgoingLight,vec3(.74,.87,1.)*(.34+pigmento.g),clima.z*.89);
        outgoingLight*=1.-clima.w*.33;
        #include <opaque_fragment>`)
  }
  return mat
}

const amostras=5400
function tufo(i,j,mat,raiz,semente,solo=terreno,regional=false){
  const g=new T.InstancedBufferGeometry()
  // Quatro segmentos deixam a ponta arquear sem formar uma quina.
  const vertices=[],idx=[]
  for(let n=0;n<5;n++){
    const v=n/4,w=Math.pow(1-v,.55)*(.79+.37*Math.sin(Math.PI*v))
    vertices.push(-w,v,0,w,v,0)
    const k=2*n
    if(n<4)idx.push(k,k+2,k+1)
    if(n<3)idx.push(k+1,k+2,k+3)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(Array(10).fill([0,1,0]).flat(),3))
  g.setIndex(idx)
  let quantidade=0
  let seed=((i*48731+j*12011)^875412)>>>0
  const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  // Amostras prefixadas. Reduzir instanceCount mantém os mesmos fios mais distantes.
  // Distribuir famílias de folhas. Cada raiz ainda segue o relevo da sua encosta.
  let cx,cz
  for(let n=0;n<amostras;n++){
    if(n%5===0){cx=(i+rand())*3;cz=(j+rand())*3}
    const angulo=n*2.4,raio=.074*rand()
    const x=cx+raio*Math.cos(angulo),z=cz+raio*Math.sin(angulo),y=solo(x,z)
    if(y<(regional?.36:.63)||(!regional&&(gruta(x,z)||leitoCachoeira(x,z))))continue
    const d=solo(x,z,caminhos)+.07*Math.sin(5*x+2*z)+.045*Math.sin(z*12+x)
    if(d<.58+rand()*.28)continue
    const declive=Math.hypot(solo(x+.11,z)-y,solo(x,z+.11)-y)
    if(declive>.12)continue
    const b=.48+.23*Math.sin(x*1.5+z*.5)+.19*Math.sin(z*2.12-x*.63)
    const h=(.145+.15*rand()+b*.15)*suave(.48,1.21,d)*suave(.13,.04,declive)
    if(h<.05)continue
    const r=rand(),a=quantidade*4,bv=quantidade*3
    raiz[a]=x;raiz[a+1]=y-.018;raiz[a+2]=z;raiz[a+3]=h*(r>.964?1.22:1)
    semente[bv]=r;semente[bv+1]=angulo+rand()*.46;semente[bv+2]=b
    quantidade++
  }
  if(!quantidade){g.dispose();return null}
  g.setAttribute('raiz',new T.InstancedBufferAttribute(raiz.slice(0,quantidade*4),4))
  g.setAttribute('semente',new T.InstancedBufferAttribute(semente.slice(0,quantidade*3),3))
  g.boundingSphere=new T.Sphere();g.boundingSphere.center.set((i+.5)*3,solo((i+.5)*3,(j+.5)*3),(j+.5)*3)
  g.boundingSphere.radius=2.9
  let raio2=0
  const c=g.boundingSphere.center
  for(let n=0;n<quantidade*4;n+=4){
    raio2=Math.max(raio2,(raiz[n]-c.x)**2+(raiz[n+1]-c.y)**2+(raiz[n+2]-c.z)**2)
  }
  g.boundingSphere.radius=Math.max(2.9,Math.sqrt(raio2)+.79)
  const m=new T.Mesh(g,mat)
  m.receiveShadow=true
  // As espigas são uma pequena fração dos fios, com a mesma curvatura da haste.
  const graos=[],indices=[],bases=[],cores=[]
  for(let n=0;n<quantidade;n++)if(semente[n*3]>.996){
    bases.push(raiz[4*n],raiz[4*n+1],raiz[4*n+2],raiz[4*n+3])
    cores.push(semente[3*n],semente[3*n+1],semente[3*n+2])
  }
  if(bases.length){
    const espigas=new T.InstancedBufferGeometry()
    for(let n=0;n<13;n++){
      const v=.75+n*.019,d=(n%2?1:-1)*(1-n/18),k=graos.length/3
      graos.push(0,v,1,1.45*d,v+.012,1,2.65*d,v+.055,1,.48*d,v+.037,1)
      indices.push(k,k+1,k+2,k,k+2,k+3)
    }
    espigas.setIndex(indices)
    espigas.setAttribute('position',new T.Float32BufferAttribute(graos,3))
    espigas.setAttribute('normal',new T.Float32BufferAttribute(Array(graos.length/3).fill([0,1,0]).flat(),3))
    espigas.setAttribute('raiz',new T.InstancedBufferAttribute(new Float32Array(bases),4))
    espigas.setAttribute('semente',new T.InstancedBufferAttribute(new Float32Array(cores),3))
    espigas.instanceCount=bases.length/4
    espigas.boundingSphere=g.boundingSphere
    const trigo=new T.Mesh(espigas,mat)
    trigo.receiveShadow=true;m.add(trigo)
  }
  m.layers.set(1)
  m.children.forEach(o=>o.layers.set(1))
  return m
}

export function criarCampina(cena,tempo,clima,solo=terreno,tinta={value:new T.Vector4(0,0,0,0)}){
  // Memória de trabalho reutilizada a cada bloco. Só os fios que
  // realmente nasceram ganham um buffer permanente na malha.
  cena.userData.tintaCapim=tinta
  const raiz=new Float32Array(4*amostras),semente=new Float32Array(3*amostras)
  const vento=new VentoLocal(),jogador=new T.Vector3(),mat=folhas(tempo,vento,jogador,clima,tinta)
  const blocos=new Map(),ponteiro=new T.Vector2(),raio=new T.Raycaster(),ponto=new T.Vector3()
  let ultimo=null,pendente=false,anterior=0
  function ligar(canvas){
    canvas.addEventListener('pointermove',ev=>{
      if(ev.buttons!==0||ev.pointerType==='touch')return
      const rect=canvas.getBoundingClientRect()
      ponteiro.set(2*(ev.clientX-rect.left)/rect.width-1,1-2*(ev.clientY-rect.top)/rect.height)
      pendente=true
    })
  }
  function atualizar(camera,x,y,z,t,mapa,leve=false,escala=1){
    const economico=leve||escala<.88
    const alcance=economico?10:13
    const densidade=economico?.38:escala<.95?.74:1
    const dt=Math.max(0,Math.min(.06,t-anterior))
    anterior=t
    if(!mapa && pendente){
      pendente=false
      raio.setFromCamera(ponteiro,camera)
      for(let d=.4;d<14;d+=passo*.2){
        raio.ray.at(d,ponto)
        if(terreno(ponto.x,ponto.z)+.23<ponto.y)continue
        const dx=ultimo?ponto.x-ultimo.x:0,dz=ultimo?ponto.z-ultimo.z:0
        if(ultimo && t-ultimo.t<.22 && Math.hypot(dx,dz)<2.8)
          vento.soprar(ponto.x,ponto.z,dx*6,dz*6,.83,2.1)
        ultimo={x:ponto.x,z:ponto.z,t}
        break
      }
    }
    if(dt>0 && Math.abs(y-solo(x,z))<.64){
      const vx=(x-jogador.x)/dt,vz=(z-jogador.z)/dt
      if(Math.hypot(vx,vz)<7)vento.soprar(x,z,vx*.23,vz*.23,.57,dt*152)
    }
    jogador.set(x,y,z);vento.animar(dt)
    const cam=camera.position
    for(const [k,b] of blocos){
      if(Math.hypot(b.x-cam.x,b.z-cam.z)>19){
        if(b.m){cena.remove(b.m);b.m.traverse(o=>o.geometry.dispose())}
        blocos.delete(k)
      }else if(b.m)b.m.visible=false
    }
    if(mapa || cam.y>23)return
    const fimX=Math.floor(cam.x/3),fimZ=Math.floor(cam.z/3)
    let feitos=0
    // Gera primeiro os blocos mais próximos para limitar o custo ao mudar de região.
    for(let r=0;r<=5;r++) for(let i=fimX-r;i<=fimX+r;i++) for(let j=fimZ-r;j<=fimZ+r;j++){
      if(Math.max(Math.abs(fimX-i),Math.abs(fimZ-j))!==r)continue
      const a=i*3+1.5,b=j*3+1.5,d=Math.hypot(a-cam.x,b-cam.z)
      if(d>alcance)continue
      const k=i*1024+j
      if(!blocos.has(k)){
        // A primeira vista é montada durante o carregamento. Quando a
        // câmera vira ou sai da água, repartir o trabalho mesmo sem cache.
        if(t>0 && feitos>=2)continue
        const m=tufo(i,j,mat,raiz,semente,solo,solo!==terreno)
        if(m)cena.add(m)
        blocos.set(k,{m,x:a,z:b});feitos++
      }
      const m=blocos.get(k).m
      if(!m)continue
      const dist=m.geometry.boundingSphere.center.distanceTo(cam)
      m.geometry.instanceCount=Math.floor(m.geometry.attributes.raiz.count*densidade*Math.min(1,Math.pow(4.35/Math.max(1,dist),3.5)))
      // À distância o prado em lote já cobre estes blocos.
      m.visible=dist<13 && m.geometry.instanceCount>0
      if(m.children.length)m.children[0].visible=dist<6.5
    }
  }
  return {ligar,atualizar,vento}
}

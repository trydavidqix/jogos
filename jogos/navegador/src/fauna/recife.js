import * as T from 'three'
import {sementes} from '../mapa/ornamentos.js'

const {sin,cos,PI}=Math

// Uma colônia, uma malha. Os ramos-filhos nascem dentro do tronco e se
// orientam para a luz. Os anéis terminais claros são as pontas de crescimento.
export function gorgonia(){
  const p=[],idx=[],cores=[],rand=sementes(498)
  function ramo(x,y,z,a,h,r,n){
    const curva=rand()-.5
    let u,v,w
    for(let i=0;i<4;i++){
      const t=i/3,b=a+curva*t
      u=x+h*t*sin(b);v=y+h*t*cos(b);w=z+h*.21*sin(4*t+a)
      const raio=r*(1-.63*t)*(i===3&&!n?.16:1)
      for(let j=0;j<5;j++){
        const f=j*2*PI/5,k=p.length/3,l=j===4?k-4:k+1
        p.push(u+cos(b)*raio*cos(f),v-sin(b)*raio*cos(f),w+raio*sin(f))
        const luz=.58+.5*t+.39/(1+n)
        cores.push(luz,luz*luz,luz*luz)
        if(i)idx.push(k-5,k,l-5,l-5,k,l)
      }
    }
    if(!n)return
    for(const s of [-1,1])ramo(u,v,w,a*.62+s*(.25+.61*rand()),h*(.56+.31*rand()),r*.69,n-1)
  }
  for(let i=-1;i<=1;i++)ramo(0,0,0,i*.87,.43,.048,3)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(cores,3))
  geo.setIndex(idx);geo.computeVertexNormals()
  return geo
}

export function calcario(){
  const g=new T.IcosahedronGeometry(.68,2),p=g.attributes.position
  const cores=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const k=1+.18*sin(8*x+3*y)*cos(7*z)+.09*sin(13*y-6*z)
    p.setXYZ(i,x*k+.13*y,y*k,z*k)
    const l=.45+.46*y+.14*sin(x*17+z*13)
    cores.push(l*.96,l+.18*y,l*.94)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(cores,3))
  g.computeVertexNormals()
  return g
}

// Bolhas emitidas na passagem do rosto. Cada ponto conserva a origem
// enquanto sobe, inclusive se o nadador inverter o rumo.
export function criarBolhas(cena){
  const n=64,p=new Float32Array(n*3),inicio=new Float32Array(n).fill(-10)
  const geo=new T.BufferGeometry(),tempo={value:0}
  geo.setAttribute('position',new T.BufferAttribute(p,3))
  geo.setAttribute('inicio',new T.BufferAttribute(inicio,1))
  const bolhas=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{t:tempo},
    vertexShader:`
      attribute float inicio;uniform float t;varying float op;
      void main(){
        float a=t-inicio,id=float(gl_VertexID);
        vec3 q=position+vec3(.08*sin(id+a*5.),a*(.74+.19*cos(id)),.085*cos(id+a*6.));
        vec4 mv=modelViewMatrix*vec4(q,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((10.+6.*sin(id*7.))*(1.+.35*a)/max(.2,-mv.z),1.,20.);
        op=(1.-smoothstep(1.4,2.4,a))*smoothstep(.0,.21,-q.y)*smoothstep(.0,.14,a);
      }`,
    fragmentShader:`
      varying float op;void main(){
        vec2 q=gl_PointCoord-.5;
        float r=length(q);
        float borda=smoothstep(.22,.46,r)*(1.-smoothstep(.43,.5,r));
        float luz=1.-smoothstep(.04,.18,length(q+vec2(.13,.21)));
        gl_FragColor=vec4(.7+luz,1.,1.,op*(.46*borda+.9*luz));
      }`
  }))
  bolhas.layers.set(2);bolhas.frustumCulled=false;cena.add(bolhas)
  const b=new T.Vector3()
  let livre=0,proxima=0
  return (t,heroi)=>{
    tempo.value=t
    if(t<proxima||!heroi)return
    heroi.ossos('cabeca').getWorldPosition(b)
    b.y+=.11
    p.set(b.toArray(),livre*3);inicio[livre]=t
    livre=(livre+1)%n;proxima=t+(sin(t*3)>.12?.047:.39)
    geo.attributes.position.needsUpdate=geo.attributes.inicio.needsUpdate=true
  }
}

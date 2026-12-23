import * as T from 'three'
import {galeria as g} from './lugares.js'
import {oficina,sementes,drusa,portal,cortina} from './ornamentos.js'
import {criarQueda} from './cascatas.js'
import {luzNatural} from '../visual/materiais.js'

const {sin,cos,PI}=Math
const ouro=0xdda755,escuro=0x594030,patina=0x276668,marfim=0xdbc38b
const altura=g.piso

function ponteMovel(cena,mapas,tempo){
  const l=g.margem-g.outra
  // Duas folhas articuladas nas laterais deixam o salão visível com a ponte fechada.
  const folhas=[-1,1].map(s=>{
    const folha=new T.Group()
    folha.position.set(s*g.meiaPonte,altura,g.outra)
    cena.add(folha)
    const {peca:p,construir}=oficina(folha,mapas,tempo)
    for(let i=0;i<20;i++){
      const z=(i+.5)*l/20
      p('madeira',i%3?0xa5693d:0xc38653,-s*g.meiaPonte/2,-.088,z,g.meiaPonte-.005,.176,l/20-.012)
      p('disco',ouro,-s*.23,.006,z,.063,.023,.063)
      if(i%4===0)p('bronze',ouro,-s*.1,-.065,z,.23,.17,.08)
    }
    p('madeira',escuro,-s*.39,-.26,l/2,.27,.25,l)
    p('bronze',patina,-s*.12,-.09,l/2,.12,.19,l)
    p('bronze',ouro,-s*1.01,-.075,l/2,.054,.17,l)
    for(const z of [.12,l-.12])p('disco',ouro,0,-.12,z,.48,.27,.48,PI/2,0,PI/2)
    construir()
    return {s,folha}
  })
  return descida=>{
    for(const {s,folha} of folhas)folha.rotation.z=-s*(1-descida)*PI*.5
  }
}
function rodaHidraulica(cena,mapas,tempo){
  const roda=new T.Group()
  roda.position.set(g.roda.x,altura+1.18,g.roda.z)
  cena.add(roda)
  const {peca:p,construir}=oficina(roda,mapas,tempo)
  for(const lado of [-1,1]){
    for(const r of [.88,1.02,.35]){
      p('anel',r===.88?patina:ouro,0,0,lado*.24,r,r,1.74)
    }
    p('disco',patina,0,0,lado*.25,.62,.18,.62,0,PI/2)
    p('disco',ouro,0,0,lado*.36,.39,.09,.39,0,PI/2)
    p('luz',0x66ffec,0,0,lado*.42,.23,.32,.13)
  }
  for(let i=0;i<16;i++){
    const a=PI*i/8
    if(i%2===0)p('madeira',0xa06032,.52*cos(a),.52*sin(a),0,1.02,.15,.3,0,0,a)
    p('madeira',0x995834,.98*cos(a),.98*sin(a),0,.28,.11,.5,0,0,a+.35)
    p('bronze',ouro,1.092*cos(a),1.092*sin(a),0,.057,.12,.55,0,0,a+.35)
    p('luz',0xffd791,.95*cos(a),.95*sin(a),.26,.092,.1,.09,0,0,a)
  }
  construir()
  return roda
}

// Ondas acopladas e espuma nas bases das quedas. A lâmina está na cota de recuperação.
function reservatorio(cena,tempo){
  const agua=new T.Mesh(new T.PlaneGeometry(42,48).rotateX(-PI/2),new T.ShaderMaterial({
    uniforms:{segundos:tempo},
    vertexShader:`varying vec3 v;void main(){
      v=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
    }`,
    fragmentShader:luzNatural+`
    varying vec3 v;
    void main(){
      vec2 p=v.xz;float t=segundos;
      vec2 onda=vec2(campo(p*2.7+t*.62),campo(p*4.9-t*.87))-.5;
      float c=campo(p*1.4+onda*.8+.24*t);
      float brilho=pow(1.-abs(2.*c-1.),12.);
      float raio=length(vec2(abs(p.x)-5.,p.y+8.));
      float espuma=1.-smoothstep(.15,2.1,raio+c*.7);
      float borda=min(abs(p.y+5.),abs(p.y+11.));
      vec3 n=normalize(vec3(onda.x*.28,1.,onda.y*.28));
      vec3 r=reflect(normalize(v-cameraPosition),n);
      float luz=pow(max(0.,dot(r,normalize(vec3(.4,.6,-.6)))),32.);
      vec3 cor=mix(vec3(.003,.051,.086),vec3(.018,.31,.32),c+.2*brilho);
      cor+=vec3(.17,.61,.68)*(espuma*brilho+espuma*.48+smoothstep(.72,.93,c)*.23);
      cor+=vec3(1.,.79,.44)*luz*(.32+c);
      cor*=.42+.58*smoothstep(0.,1.4,borda+smoothstep(3.,4.,abs(p.x)));
      gl_FragColor=vec4(mix(cor,vec3(.044,.17,.21),smoothstep(10.,32.,distance(v,cameraPosition))),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }))
  agua.position.z=-14
  cena.add(agua)
}

function brilhos(cena,rand,tempo){
  const dados=[]
  for(let i=0;i<570;i++)dados.push((rand()-.5)*14,rand()*8,3-rand()*29)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(dados,3))
  cena.add(new T.Points(geo,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{t:tempo},
    vertexShader:`uniform float t;varying float a;
      void main(){
        vec3 p=position;
        p.x+=.22*sin(t*.51+position.y);
        p.y+=.36*cos(t*.63+p.z);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(21./-mv.z,1.,9.);
        a=(.52+.48*sin(p.x*17.+t*1.6))*smoothstep(.5,2.,-mv.z);
      }`,
    fragmentShader:`varying float a;void main(){
      gl_FragColor=vec4(1.,.89,.55,(1.-smoothstep(0.,.5,length(gl_PointCoord-.5)))*a);
    }`
  })))
}

export function criarGaleria(mapas,ambiente){
  const cena=new T.Scene(),tempo={value:0},rand=sementes(7339)
  cena.background=new T.Color(0x578994)
  cena.fog=new T.FogExp2(0x244854,.036)
  cena.environment=ambiente;cena.environmentIntensity=.33
  const {peca:p,construir}=oficina(cena,mapas,tempo)
  const ponte=ponteMovel(cena,mapas,tempo),roda=rodaHidraulica(cena,mapas,tempo)
  const quedas=[]
  const luz=(x,y,z,cor,w,r)=>{
    const l=new T.PointLight(cor,w,r)
    l.position.set(x,y,z);cena.add(l)
    return l
  }
  const sol=new T.DirectionalLight(0xffe6ae,3.25)
  sol.position.set(5,16,-14);sol.target.position.set(-2,0,-6)
  sol.castShadow=true;sol.shadow.mapSize.set(2048,2048)
  Object.assign(sol.shadow.camera,{left:-14,right:14,bottom:-14,top:14,near:.2,far:44})
  sol.shadow.normalBias=.018;sol.shadow.bias=-.00015;sol.shadow.radius=3
  cena.add(sol,sol.target,new T.HemisphereLight(0xbde9ff,0x52cfca,.74))
  luz(-1.85,3.25,-2.36,0xffac50,6,5.6)
  luz(3,3,-4.5,0x38f5ff,16,6)
  luz(-2.75,3.4,-12,0x41eaff,22,7)
  luz(0,4,-21,0xffcb71,90,11)
  const sinal=luz(-1,2.2,-4.6,0x63ffe9,0,4)
  // Blocos desiguais, com juntas e faixas de metal nas bordas do canal.
  function cais(inicio,fim){
    const n=Math.ceil((fim-inicio)/1.07)
    for(let i=0;i<n;i++){
      const dz=(fim-inicio)/n,z=inicio+(i+.5)*dz
      let x=-g.largura
      while(x<g.largura){
        let w=1.05+rand()*1.34
        if(g.largura-x-w<.66)w=g.largura-x
        p('laje',0x756f5b,x+w/2,altura-.192,z,w-.009,.384,dz-.008)
        x+=w
      }
    }
    p('laje',0x504d45,0,altura/2-.35,(inicio+fim)/2,g.largura*2,altura+.1,fim-inicio)
    for(const s of [-1,1]){
      for(const x of [1.32,1.44])p('bronze',ouro,s*x,altura+.003,(inicio+fim)/2,.035,.014,fim-inicio)
      for(let j=0;j<n;j++){
        const z=inicio+(j+.5)*(fim-inicio)/n
        p('laje',marfim,s*g.largura,altura+.07,z,.34,.36,(fim-inicio)/n-.023)
      }
    }
  }
  cais(g.margem,g.inicio+2.6);cais(g.mirante,g.outra)
  // Nicho de retorno e suportes da roda.
  portal(p,0,altura,3.12,1.44,2.3,PI)
  const saida=cortina(tempo)
  saida.rotation.y=PI
  saida.scale.set(1.43,1.31,1)
  saida.position.set(0,altura+1.78,3.2)
  cena.add(saida)
  p('laje',0x343e45,0,altura+2.1,5.46,12,5,.9)
  for(const s of [-1,1]){
    p('madeira',escuro,g.roda.x,altura+.62,g.roda.z+s*.48,.18,1.24,.19)
    p('disco',ouro,g.roda.x,altura+1.18,g.roda.z+s*.5,.34,.14,.34,0,PI/2)
  }
  function coluna(x,z,h,r){
    const y=altura
    p('laje',marfim,x,y-.98,z,r*2.75,2.5,r*2.75)
    for(let j=0;j<7;j++){
      p('laje',marfim,x,y+.31+(j+.5)*h/7,z,1.88*r,h/7-.022,1.88*r,.02*rand())
    }
    for(const a of [.23,.52,h-.15,h+.18]){
      p('bronze',a>.5?ouro:patina,x,y+a,z,2.28*r,.11,2.28*r)
    }
    for(const s of [-1,1])p('bronze',ouro,x+s*r*.69,y+h*.51,z+r*.95,.049,h-.6,.074)
    p('laje',marfim,x,y+h+.4,z,r*2.8,.46,r*2.8)
  }
  for(const s of [-1,1]){
    for(const [z,h] of [[1.95,6.8],[-4.7,6.1],[-11.55,7.2],[-15.72,7.2]]){
      const x=s*3.98
      coluna(x,z,h,.54)
      drusa(p,rand,s*3.42,altura,z+.44,1.2+rand(),11)
      p('laje',marfim,x-s*.49,altura+4.87,z,1.91,.27,1.63)
      for(let j=0;j<8;j++){
        const n=7+Math.floor(rand()*21),u=x-s*(.52+rand()*.59),v=z+rand()*.74
        for(let k=0;k<n;k++){
          const a=j*3.7+k*2.4
          p('folha',k%3?0x477f37:0x83a739,u+.12*cos(a),altura+4.8-.108*k,v+.11*sin(a),.163,.42,.082,a,.79)
        }
        p('penha',0x4f6342,u,altura+4.86,v,.87,.42,.71,rand())
      }
      for(let i=0;i<16;i++){
        const u=(rand()-.5)*.81
        p('penha',0x44483a,x+u,altura+.12,z+rand(),.5+rand()*.63,.18+rand()*.51,.75,rand())
      }
    }
    for(let j=0;j<19;j++){
      const z=4-j*1.86
      for(let i=0;i<4;i++){
        const w=2.2+rand()*3.6
        const x=s*(5.6+w*.5+rand()*1.6+(z< -16?3:0))
        p('penha',0x4c4941,x,i*3.8,z,w,5+rand()*3.2,3+rand()*3,rand()*.33,.2*rand())
      }
      if(j%2===0){
        const x=s*(4.9+rand()*1.1)
        p('penha',0x6a6855,x,.32,z,2.5,1.7,2.8,rand())
        drusa(p,rand,x,1,z,1.1+rand()*1.9)
      }
    }
    for(let i=0;i<52;i++){
      const z=3-rand()*31,x=s*(4.4+rand()*2.2)
      const h=7.6+rand()*3
      p('penha',0x5d584c,x,h,z,3+rand()*2,1.32+rand()*2,3,rand(),.32)
      const n=6+Math.floor(rand()*24)
      for(let j=0;j<n;j++){
        const u=x-s*.83+.12*cos(j*.4)
        p('folha',j%3===0?0x659939:0x315829,u,h-.114*j,z+.12*sin(j*2.4),.15,.42,.055,j*2.4,.62)
      }
    }
    quedas.push(criarQueda(cena,5.26*s,-9.6,0,7.8,1.74,tempo,rand))
    for(let i=0;i<5;i++){
      const z=-19-i*2.72
      coluna(s*(5.6+rand()*.64),z,3.2+rand()*6,.73)
    }
  }
  // Arco de aduelas e instrumento de bronze sobre o salão inferior.
  portal(p,0,altura,-15.86,3.99,3.8)
  for(const s of [-1,1]){
    p('laje',0x9a8975,1.74*s,altura+.26,g.mirante,3.45,.52,.45)
    p('bronze',ouro,1.74*s,altura+.55,g.mirante,3.45,.06,.48)
  }
  const zFundo=-26
  for(let j=0;j<12;j++){
    const x=(j-5.5)*1.85
    p('penha',0x4f4f43,x,4,zFundo-2.7,4.4,14+rand()*6,5.1,rand()*.3)
  }
  quedas.push(criarQueda(cena,0,zFundo,0,10.6,6.2,tempo,rand))
  for(const r of [1.23,1.45,2.46,2.64])p('anel',ouro,0,5.42,-22.3,r,r,2.7)
  for(let i=0;i<36;i++){
    const a=2*PI*i/36
    p('bronze',ouro,1.92*cos(a),5.42+1.92*sin(a),-22.31,i%3?.38:1.04,.082,.14,0,0,a)
    if(i%3===0)p('luz',0xffd068,2.56*cos(a),5.42+2.56*sin(a),-22.12,.19,.3,.2,0,0,a)
  }
  p('cristal',0x6cfff7,0,5.36,-22.31,.86,1.71,.86)
  construir()
  reservatorio(cena,tempo)
  brilhos(cena,rand,tempo)
  fachos(cena,tempo)
  return {cena,atualizar(t,mecanismo){
    tempo.value=t
    for(const queda of quedas)queda(0,0,4,t)
    roda.rotation.z=-mecanismo.giro*PI*2
    ponte(mecanismo.descida)
    sinal.intensity=mecanismo.ligado?5+sin(4*t):0
  }}
}

// Luz filtrada pelas frestas no alto da galeria. A profundidade das pedras recorta cada feixe.
function fachos(cena,tempo){
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{segundos:tempo},
    vertexShader:`varying vec3 v;varying vec3 normalM;
      void main(){
        v=(modelMatrix*vec4(position,1.)).xyz;
        normalM=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
      }`,
    fragmentShader:luzNatural+`
      varying vec3 v;varying vec3 normalM;
      void main(){
        vec2 faixa=v.xz-vec2(.4375,-.5)*v.y;
        float ru=campo(faixa*2.+vec2(segundos*.032,0.));
        float luz=pow(max(0.,normalM.z),1.6)*smoothstep(1.4,6.,v.y);
        gl_FragColor=vec4(1.,.92,.71,luz*(.025+.21*ru*ru));
      }`
  })
  const raio=new T.CylinderGeometry(.63,1.92,12,32,1,true)
  for(const [x,z,r] of [[-2,-3,1],[.3,-4,.56],[-.7,-9,1.4],[2,-14,.84]]){
    const m=new T.Mesh(raio,mat)
    m.position.set(x+2.18,6.6,z-2.5)
    m.scale.set(r,1,r)
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(.4375,1,-.5).normalize())
    cena.add(m)
  }
}

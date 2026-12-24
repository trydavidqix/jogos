import {corpoPeixe,aleteo,escamas} from './peixes.js'
import {calcario,gorgonia,criarBolhas} from './recife.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {terreno} from '../mapa/relevo.js'
import {sementes} from '../mapa/ornamentos.js'
import {recife,cardumes,cavernas} from '../mapa/lugares.js'

const {sin,cos,PI}=Math

// Animais com eixo longitudinal +Z. A posição local define o atraso da cauda,
// a amplitude das nadadeiras e a curvatura das asas.
function animal(tipo){
  const partes=[]
  function oval(cor,x,y,z,w,h,d,az=0,rx=0,rz=0){
    const g=tipo==='peixe'?new T.SphereGeometry(1,7,5):new T.SphereGeometry(1,10,7)
    g.scale(w,h,d).rotateY(az).rotateX(rx).rotateZ(rz).translate(x,y,z)
    const c=new T.Color(cor),cores=[]
    for(let i=0;i<g.attributes.position.count;i++)cores.push(c.r,c.g,c.b)
    g.setAttribute('color',new T.Float32BufferAttribute(cores,3));partes.push(g)
  }
  if(tipo==='peixe'){
    partes.push(corpoPeixe())
    for(const s of [-1,1]){
      oval(0xe4ba64,.062*s,.034,.208,.014,.026,.026)
      oval(0x0b1621,.072*s,.035,.211,.009,.019,.019)
      oval(0xffffff,.08*s,.043,.216,.004,.005,.005)
    }
  }else if(tipo==='tartaruga'){
    oval(0xdacb87,0,-.074,0,.41,.13,.54)
    oval(0x436d43,0,.023,0,.42,.202,.54)
    for(let j=-1;j<=1;j++){
      oval(0x769034,0,.198-j*j*.033,j*.226,.148,.037,.13)
      for(const s of [-1,1])oval(0x617931,s*.212,.164-j*j*.029,j*.201,.083,.045,.112)
    }
    oval(0x8caa53,0,.004,.538,.143,.122,.19)
    for(const s of [-1,1]){
      oval(0x1a2321,s*.112,.042,.623,.033,.036,.038)
      oval(0x85a854,s*.51,-.066,.13,.339,.056,.11,s*.63,0,-s*.18)
      oval(0x6a8c42,s*.29,-.082,-.39,.11,.048,.215,-s*.61)
    }
  }else{
    oval(0xe4e7e8,0,0,0,.103,.112,.343)
    oval(0xffffff,0,.087,.245,.1,.111,.14)
    oval(0xfaa929,0,.072,.399,.037,.03,.105)
    for(const s of [-1,1]){
      oval(0x26231f,.084*s,.118,.282,.014,.017,.017)
      oval(0xcfd8e3,.31*s,.045,0,.36,.038,.135,0,0,.19*s)
      oval(0x3e4c59,.751*s,.055,-.09,.301,.025,.089,.42*s,0,-.18*s)
      oval(0xe6e5de,.056*s,.02,-.321,.094,.032,.205,.27*s)
    }
  }
  const geo=mergeGeometries(partes)
  for(const g of partes)g.dispose()
  return geo
}
function grupo(cena,tipo,n,tempo){
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.48})
  const animacao={
    peixe:aleteo,
    tartaruga:'transformed.y+=sin(fase*2.7+position.z)*max(0.,abs(position.x)-.32)*.65;',
    gaivota:'transformed.y+=sin(fase*4.2-abs(position.x)*1.6)*pow(abs(position.x),1.28)*.43;'
  }
  if(tipo==='peixe'){mat.side=T.DoubleSide;mat.roughness=.29;mat.metalness=.14}
  mat.customProgramCacheKey=()=>tipo
  mat.onBeforeCompile=s=>{
    s.uniforms.t=tempo
    if(tipo==='peixe')escamas(s)
    s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfloat fase=t+float(gl_InstanceID)*.73;'+animacao[tipo])
  }
  const m=new T.InstancedMesh(animal(tipo),mat,n)
  m.name=tipo;m.frustumCulled=false;m.layers.set(tipo==='gaivota'?1:2)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  cena.add(m)
  return m
}
function jardimMarinho(cena,rand,tempo,mapas){
  const calcita=new T.MeshStandardMaterial({vertexColors:true,roughness:.79})
  if(mapas)calcita.onBeforeCompile=s=>{
    s.uniforms.veio=mapas.rocha0
    s.vertexShader='varying vec3 veioP;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      veioP=(instanceMatrix*vec4(position,1.)).xyz;`)
    s.fragmentShader='varying vec3 veioP; uniform sampler2D veio;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 uvRocha=veioP.xz+veioP.y*vec2(.34,.71);
      vec3 v=texture2D(veio,uvRocha*.47).rgb;
      diffuseColor.rgb*=.41+4.8*v;
    `)
  }
  const pedra={geo:calcario(),material:calcita,lotes:new Map()}
  const coral={geo:gorgonia(),material:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),lotes:new Map()}
  const folha=new T.PlaneGeometry(.14,1,1,6).translate(0,.5,0)
  const verde=new T.MeshLambertMaterial({side:T.DoubleSide})
  verde.onBeforeCompile=s=>{
    s.uniforms.t=tempo
    s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.x+=.24*position.y*sin(t*1.52+position.y*4.+instanceMatrix[3].x);
      transformed.x*=1.-.86*position.y;
      transformed*=smoothstep(.85,1.76,length(cameraPosition-instanceMatrix[3].xyz));
    `)
  }
  // Não deixar uma haste ou ponta de coral tapar a lente durante o mergulho.
  const alga={geo:folha,material:verde,lotes:new Map()}
  coral.material.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed*=smoothstep(.95,1.83,length(cameraPosition-instanceMatrix[3].xyz));
    `)
  }
  const obj=new T.Object3D()
  function item(m,cor,x,y,z,w,h,d,az,inclina){
    const chave=Math.floor(x/16)*256+Math.floor(z/16)
    if(!m.lotes.has(chave))m.lotes.set(chave,[])
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,az,inclina,'YXZ')
    obj.updateMatrix()
    m.lotes.get(chave).push([obj.matrix.clone(),new T.Color(cor)])
  }
  for(let i=0;i<1050;i++){
    const c=cavernas[i%3]
    const [a,b]=i<245?[recife.x,recife.z-14]:i<405?[4,-16]:[0,-27]
    const x=i>=850?c.x+(rand()-.5)*7:a+(rand()-.5)*(i<405?18:111)
    const z=i>=850?c.inicio-21*rand():b+(rand()-.5)*(i<405?15:118),y=terreno(x,z)
    if(y> -1.65)continue
    const k=.27+rand()*.83
    item(pedra,i%3?0x98a797:0xc2aa87,x,y-.08,z,k*1.33,k*.72,k,rand()*6,.11)
    const cor=[0xff704a,0xff83a6,0xffaa29,0xbc55bf][i%4]
    if(i%3===0){
      item(coral,cor,x,y+.11*k,z,k,k*(.72+rand()*.63),k,rand()*6,.26*rand()-.13)
      continue
    }
    for(let j=0;j<9;j++){
      const az=j*2.4,h=k*(.4+rand()*.71)
      item(alga,j%2?0x418749:0x79a644,x+cos(az)*k*.34,y+.09,z+sin(az)*k*.34,k,h*1.4,k,az,.25+.56*rand())
    }
  }
  // A névoa já cobre o fundo a 32 m. Descartar setores inteiros antes de
  // enviar as ramificações de cada coral à GPU, inclusive no passe de sombra.
  const jardim=new T.Group()
  for(const tipo of [pedra,coral,alga]){
    for(const lote of tipo.lotes.values()){
      const m=new T.InstancedMesh(tipo.geo,tipo.material,lote.length)
      m.layers.set(2);m.receiveShadow=true;m.castShadow=tipo===pedra
      lote.forEach(([base,cor],i)=>{m.setMatrixAt(i,base);m.setColorAt(i,cor)})
      m.computeBoundingSphere()
      jardim.add(m)
    }
  }
  cena.add(jardim)
  return jardim
}

export function criarFauna(cena,mapas){
  const rand=sementes(836),tempo={value:0},obj=new T.Object3D()
  const peixes=grupo(cena,'peixe',cardumes.length*10,tempo)
  const especies=new T.InstancedBufferAttribute(new Float32Array(cardumes.length*10),1)
  peixes.geometry.setAttribute('especie',especies)
  const tartarugas=grupo(cena,'tartaruga',cardumes.length,tempo)
  const aves=grupo(cena,'gaivota',16,tempo)
  const jardim=jardimMarinho(cena,rand,tempo,mapas)
  const particulas=new T.BufferGeometry(),dados=[]
  for(let i=0;i<980;i++)dados.push(rand()*24-12,rand()*8,rand()*24-12)
  particulas.setAttribute('position',new T.Float32BufferAttribute(dados,3))
  const plancton=new T.Points(particulas,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:tempo},
    vertexShader:`uniform float t;varying float op;
      void main(){
        vec3 p=position;
        p.y=mod(p.y+t*(.16+.1*sin(p.x)),8.)-8.;
        p.xz+=.18*vec2(sin(p.z+t),cos(p.y+t));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(12./-mv.z,1.,6.);
        op=.48*smoothstep(.35,2.,-mv.z);
      }`,
    fragmentShader:`varying float op;void main(){
      gl_FragColor=vec4(.62,1.,.97,op*(1.-smoothstep(.15,.5,length(gl_PointCoord-.5))));
    }`
  }))
  plancton.layers.set(2);cena.add(plancton)
  const bolhas=criarBolhas(cena)
  function mover(m,i,x,y,z,a,k,banco=0,subida=0){
    obj.position.set(x,y,z);obj.rotation.set(subida,a,banco,'YXZ');obj.scale.setScalar(k)
    obj.updateMatrix();m.setMatrixAt(i,obj.matrix)
  }
  return (t,mov,heroi,abaixo=mov.submerso)=>{
    tempo.value=t
    const {x,y,z}=mov.pos
    aves.visible=!mov.submerso
    for(let i=0;i<16;i++){
      const a=i*2.39+t*(.21+.017*(i%4)),r=9+i%5
      const [u,v]=i<5?[recife.x,recife.z]:i<10?[-22,-12]:[0,-51]
      mover(aves,i,u+r*sin(a),8+i%6+.55*sin(a*3),v+r*cos(a),a+PI/2,.67,.15*sin(a))
    }
    aves.instanceMatrix.needsUpdate=true
    peixes.visible=tartarugas.visible=abaixo
    plancton.visible=abaixo
    plancton.position.set(Math.round(x/8)*8,0,Math.round(z/8)*8)
    jardim.visible=abaixo
    if(!abaixo)return
    for(const m of jardim.children){
      const {center,radius}=m.boundingSphere
      m.visible=(x-center.x)**2+(z-center.z)**2<(32+radius)**2
    }
    bolhas(t,heroi)
    peixes.count=tartarugas.count=0
    for(let i=0;i<cardumes.length;i++){
      const [u,v]=cardumes[i]
      if((x-u)**2+(z-v)**2>25**2)continue
      for(let j=0;j<=10;j++){
        const lento=j===10
        if(lento&&i>=10)continue
        const a=i*2.4+j*.16+t*(lento?.18:.46)+.21*sin(.76*t+i)
        const r=lento?2.16:2.39+.72*sin(j*2.1+i)+.24*cos(t+j)
        let px=u+r*sin(a),pz=v+.73*r*cos(a)+.43*sin(a*2)
        let py=lento?-2.31+.46*cos(a*3):-1.7-(j%4)*.43+.28*cos(a*3+j)+.29*sin(t*.58+i)
        if(i>=10&&i<=16)py-=4.3
        const dist=Math.hypot(px-x,py-y,pz-z)
        const desvio=1-T.MathUtils.smoothstep(dist,.35,2.1)
        const dx=(px-x)/Math.max(dist,.02),dz=(pz-z)/Math.max(dist,.02)
        px+=dx*desvio*1.42;pz+=dz*desvio*1.42
        const rumo=Math.atan2(r*cos(a)+dx*desvio*2.,-.73*r*sin(a)+.86*cos(2*a)+dz*desvio*2.)
        const h=terreno(px,pz)
        py=Math.max(h+.58,py)
        if(h> -1.13)continue
        if(!lento)especies.setX(peixes.count,i<3?i:3+i%3)
        const m=lento?tartarugas:peixes
        mover(m,m.count++,px,py,pz,rumo,lento?.82:.49+.14*sin(j*3.7+i),.13*sin(2*a),.16*sin(a*3+j))
      }
    }
    especies.needsUpdate=peixes.instanceMatrix.needsUpdate=tartarugas.instanceMatrix.needsUpdate=true
  }
}

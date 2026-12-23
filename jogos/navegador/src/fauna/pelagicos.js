import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {sementes} from '../mapa/ornamentos.js'
import {cavernas} from '../mapa/lugares.js'
import {terreno} from '../mapa/relevo.js'

const {sin,cos,PI}=Math
function forma(tipo){
  const partes=[]
  function malha(g,cor,x=0,y=0,z=0,rx=0,rz=0){
    g.rotateX(rx).rotateZ(rz).translate(x,y,z)
    const v=[],p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const c=new T.Color(cor)
      if(tipo==='raia' && cor===0x164758){
        if(p.getY(i)<-.02)c.set(0xd0e4d8)
        else if(sin(p.getX(i)*27)*cos(p.getZ(i)*29)>.77)c.set(0xe6eac0)
      }
      v.push(c.r,c.g,c.b)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(v,3));partes.push(g)
  }
  function oval(c,x,y,z,w,h,d,rx=0,rz=0){
    malha(new T.SphereGeometry(1,16,10).scale(w,h,d),c,x,y,z,rx,rz)
  }
  if(tipo==='raia'){
    // Duas faces contínuas. A corda e a espessura diminuem até a ponta da asa.
    const manta=new T.SphereGeometry(1,74,40)
    const p=manta.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),k=Math.abs(x)
      p.setXYZ(i,2.38*x,p.getY(i)*(.224-.19*k),p.getZ(i)*(.97-.75*k)+.21-.48*k*k)
    }
    manta.computeVertexNormals();malha(manta,0x164758)
    oval(0x23515d,0,0,-1.47,.038,.033,1.34)
    for(const s of [-1,1]){
      oval(0x326072,s*.31,.018,1.02,.113,.084,.39,.2)
      oval(0x051623,s*.43,.112,.8,.059,.053,.059)
      oval(0xeffee4,s*.43,.145,.83,.021,.022,.021)
    }
  }else if(tipo==='tubarao'){
    oval(0x638d95,0,0,0,.24,.25,1.12)
    oval(0xcfdacb,0,-.093,.07,.224,.183,1.03)
    oval(0x486878,0,.24,-.05,.038,.31,.146,-.52)
    oval(0x486878,0,.06,-1.17,.063,.078,.49,.81)
    oval(0x486878,0,-.11,-1.11,.044,.061,.29,-.83)
    for(const s of [-1,1]){
      oval(0x587e90,s*.363,-.111,.06,.37,.036,.16,0,-.22*s)
      oval(0x10191b,s*.137,.05,.916,.029,.031,.033)
      for(let j=0;j<4;j++)oval(0x233d47,s*(.211+j*.005),0,.46-j*.055,.008,.085,.012,.19)
    }
  }else{
    malha(new T.SphereGeometry(.36,24,12,0,PI*2,0,PI*.56).scale(1,.72,1),0xafdfff)
    oval(0xff99db,0,.039,0,.23,.17,.23)
    for(let i=0;i<15;i++){
      const a=i*2.4,r=i%3?.26:.12,h=.57+.36*sin(a*3.1)
      malha(new T.CylinderGeometry(.013,.002,h,4,9),i%3?0xb5eeff:0xff9adc,r*sin(a),-h/2,r*cos(a))
    }
  }
  const geo=mergeGeometries(partes)
  for(const g of partes)g.dispose()
  return geo
}

export function criarPelagicos(cena,tempo){
  const rand=sementes(953),o=new T.Object3D()
  function grupo(tipo,n,shader){
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.43})
    if(tipo==='medusa')Object.assign(mat,{transparent:true,opacity:.62,depthWrite:false,emissive:new T.Color(0x68439d)})
    mat.customProgramCacheKey=()=>tipo
    mat.onBeforeCompile=s=>{
      s.uniforms.marTempo=tempo
      s.vertexShader='uniform float marTempo;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nfloat t=marTempo+float(gl_InstanceID);'+shader)
    }
    const m=new T.InstancedMesh(forma(tipo),mat,n)
    m.layers.set(2);m.frustumCulled=false;m.name=tipo;cena.add(m)
    return m
  }
  const raias=grupo('raia',4,`
    transformed.y+=.21*position.x*position.x*sin(t*1.72-abs(position.x)*1.32);
    transformed.x+=.12*max(0.,-position.z-.65)*sin(t*2.1+position.z);`)
  const tubaroes=grupo('tubarao',5,`
    transformed.x+=.21*sin(t*3.96+position.z*2.41)*pow(max(0.,.61-position.z),1.46);`)
  const medusas=grupo('medusa',34,`
    transformed.xz*=1.+.14*sin(t*2.8+position.y*4.);
    transformed.x+=.17*max(0.,-position.y)*sin(t*3.+position.y*5.);`)
  const enxame=Array.from({length:34},(_,i)=>{
    const c=cavernas[i%5===0?2:1]
    return [c.x+(i%2?1:-1)*(1.31+rand()),-5.92-rand()*2.9,c.inicio-rand()*17,.64+.71*rand()]
  })
  function situar(m,x,y,z,a,k,b=0){
    o.position.set(x,y,z);o.rotation.set(0,a,b,'YXZ');o.scale.setScalar(k);o.updateMatrix()
    m.setMatrixAt(m.count++,o.matrix)
  }
  return (pos,arena,livre)=>{
    const t=tempo.value
    raias.count=tubaroes.count=medusas.count=0
    const perto=(x,z)=>Math.hypot(pos.x-x,pos.z-z)<27
    for(const [i,[x,y,z,k]] of enxame.entries()){
      if(perto(x,z))situar(medusas,x+.28*sin(t+i),y+.38*sin(t*.79+i),z+.29*cos(t+i),i,k)
    }
    for(const [i,[x,z]] of [[arena.x,arena.z],[27,3],[-45,-16],[11,29]].entries()){
      if(!perto(x,z))continue
      const a=i*1.8+t*(i||livre?.28:.49),r=i?3.7:4.22
      const u=x+r*sin(a),v=z+r*cos(a)
      situar(raias,u,Math.max(terreno(u,v)+1.4,(i?-3.41:-6.6)+.52*cos(2*a)),v,a+PI/2,i?.56:1.04,.13*sin(a))
    }
    for(const [i,[x,z]] of [[39,17],[43,-50],[-42,-50],[18,33],[-26,9]].entries()){
      if(!perto(x,z))continue
      const a=t*.29+2.35*i,u=x+5.23*sin(a),v=z+4.18*cos(a)
      situar(tubaroes,u,Math.max(terreno(u,v)+1.26,-3.85+.48*sin(2*a)),v,a+PI/2,.83+.17*cos(i))
    }
    for(const m of [raias,tubaroes,medusas]){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}
  }
}

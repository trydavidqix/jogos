// Só na ausência dos módulos de arte. Todas as peças são geradas em memória.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const caixa=new T.BoxGeometry(), bola=new T.IcosahedronGeometry(.5,1)
const cone=new T.ConeGeometry(.5,1,7), disco=new T.CylinderGeometry(.5,.5,1,36)
function oficina(cena) {
  const partes=[], mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92})
  function por(forma,cor,x,y,z,w,h,d,a=0) {
    const g=forma.index?forma.toNonIndexed():forma.clone()
    g.deleteAttribute('uv')
    const cores=new Float32Array(g.attributes.position.count*3), c=new T.Color(cor)
    for (let i=0;i<cores.length;i+=3) c.toArray(cores,i)
    g.setAttribute('color',new T.BufferAttribute(cores,3))
    partes.push(g.scale(w,h,d).rotateY(a).translate(x,y,z))
  }
  function juntar() {
    const o=new T.Mesh(mergeGeometries(partes),mat)
    o.castShadow=o.receiveShadow=true
    cena.add(o)
    for (const g of partes) g.dispose()
    partes.length=0
    return o
  }
  return {por,juntar}
}

export function tabuleiro(_,cena,P) {
  const {por,juntar}=oficina(cena), casas=[]
  const {sin,cos,PI}=Math
  let seed=127
  const sorte=()=> (seed=seed*16807%2147483647)/2147483647
  const rio=z=>P.RIOS.some(r=>z>r.z0-.1 && z<r.z1+.1)
  por(caixa,0x296f79,0,P.AGUA-.16,-49,110,.3,170)
  const margens=[10,-30,-35,-50,-54,-70,-76,-120]
  for(let i=0;i<8;i+=2){
    const a=margens[i],b=margens[i+1]
    por(caixa,0x9e6132,0,-.52,(a+b)/2,26,.85,a-b)
    por(caixa,i===6?0x698c47:0xaab65a,0,-.055,(a+b)/2,26,.11,a-b)
  }
  for(const {z0,z1} of P.RIOS) for(let i=0;i<70;i++)
    por(caixa,0x8dd3c3,sorte()*26-13,P.AGUA,sorte()*(z1-z0)+z0,.15+sorte()*.8,.03,.045)
  for(let i=1;i<P.CAMINHO.length;i++){
    const [x,z]=P.CAMINHO[i-1],[u,v]=P.CAMINHO[i],n=Math.ceil(Math.hypot(u-x,v-z)/.55)
    for(let k=0;k<n;k++){
      const t=(k+.5)/n, b=z+(v-z)*t
      if(!rio(b))por(caixa,k%3?0xe0b466:0xe6b96c,x+(u-x)*t,.008,b,P.LARGURA,.025,.59,Math.atan2(x-u,z-v))
    }
  }
  for (const b of P.PONTES){
    const {z0,z1}=P.RIOS[b.rio]
    for(let z=z0+.2;z<z1;z+=.4)por(caixa,Math.abs(z+73)<1?0xe8a02c:0xa5592d,b.x,0,z,b.largura,.16,.37)
  }
  por(disco,0x7d4230,-6,.04,-22,3.4,.11,3.4)
  for (let i=0;i<3;i++) {
    por(disco,0xffd489,-6+(i-1)*.86,.11,-22,.66,.06,.66)
    por(disco,0x568b8c,3,P.AGUA+.02,-50-(i+.5)*4/3,1.5,.035,1.08)
  }
  for(const s of [-1,1]){
    por(caixa,0x754430,s*7.4,.5,-28,11,.95,.25)
    for(let i=0;i<16;i++)por(caixa,0xa05c32,s*(2+i*.71),.61,-28,.54,1.23,.42)
    por(caixa,0x9f542d,3+s*1.25,.25,-49.87,.28,.84,.29)
    por(bola,0xf5c345,3+s*1.25,.72,-49.87,.36,.32,.36)
  }
  // Moinho e fundo da floresta para testar os dois enquadramentos baixos.
  casas.push({x:5.7,z:-21,r:1.55})
  por(disco,0xf5c996,5.7,1.9,-21,2.85,3.8,2.85)
  por(cone,0xb63e29,5.7,4.6,-21,3.84,2,3.84)
  por(caixa,0x684938,5.7,.77,-19.58,.82,1.5,.15)
  const chao=juntar()
  for(let i=0;i<4;i++){
    const a=PI*i/2
    por(caixa,0x8c4a27,sin(a)*1.3,cos(a)*1.3,0,i%2?2.65:.11,i%2?.11:2.65,.12)
    por(caixa,0xffedb5,sin(a)*1.86,cos(a)*1.86,.08,i%2?1.64:.48,i%2?.48:1.64,.1)
  }
  por(bola,0x944021,0,0,.2,.6,.6,.4)
  const aspas=juntar()
  aspas.position.set(5.7,3.35,-19.38)
  for(let i=0;i<56;i++){
    const x=sorte()*40-20,z=-116+sorte()*12
    por(cone,0x2d5940,x,2.9,z,5,6+sorte()*9,5)
  }
  for(let i=0;i<380;i++){
    const z=8-sorte()*122,x=(sorte()>.5?1:-1)*(5.6+sorte()*7)
    if(rio(z) || z<-14&&z>-29 && x<0 || casas.some(c=>Math.hypot(x-c.x,z-c.z)<1.6+c.r)) continue
    const h=1+sorte()*1.75, casa=z>-62 && i%5===0
    casas.push({x,z,r:casa?1.38:.48})
    if(casa){
      por(caixa,0xf6d095,x,.9,z,2,1.8,1.75)
      por(cone,0xb63e29,x,2.4,z,3.15,1.64,3.16)
      por(caixa,0x75462f,x,.6,z+.89,.59,1.2,.11)
      for(const s of [-1,1])por(caixa,0x498685,x+s*.68,1.15,z+.89,.43,.53,.12)
    }else{
      por(caixa,0x6a462b,x,h/2,z,.33,h,.33)
      if(z<-82)for(let k=0;k<3;k++)por(cone,k===0?0x215339:0x38734e,x,h*(1+k*.39),z,2.5-k*.58,h*1.14,2.5-k*.58)
      else por(bola,[0xba4026,0xc96a21,0xe8a91f,0x7c903a][i%4],x,h,z,2,1.45*h,1.99)
    }
  }
  const folha=new T.IcosahedronGeometry(.5,0)
  for(let i=0;i<1300;i++){
    const x=sorte()*26-13,z=7-sorte()*115
    if(!rio(z))por(folha,i%4?0x798e39:0xffbc41,x,.025,z,.18,.07,.096,sorte()*3)
  }
  const base=juntar()
  for(let i=-3;i<=3;i++)por(caixa,0x32766b,i*.53,.87,0,.49,1.85,.25)
  por(caixa,0xf4bc4b,0,1.58,0,3.7,.15,.3)
  const portao=juntar()
  portao.position.z=-28
  const pontes=Array.from({length:3},(_,i)=>{
    por(bola,0xbab9ad,3,-.17,-50-(i+.5)*4/3,2.35,.49,1.54)
    return juntar()
  })
  return {casas,atualizar(dt,t,s){
    aspas.rotation.z=t*(s.calmo ? .12 : .42)
    portao.position.y=-2.2*s.portao
    pontes.forEach((b,i)=>b.visible=s.passadico>2-i)
  },liberar(){cena.remove(chao,aspas,base,portao,...pontes)}}
}

export function seixos(_,cena,maximo){
  const {por,juntar}=oficina(cena)
  por(bola,0x788897,0,.31,0,.66,.65,.59)
  for(const x of [-.115,.115]) {
    por(bola,0xfff6d5,x,.39,.255,.16,.195,.09)
    por(bola,0x292335,x,.39,.3,.085,.118,.053)
    por(bola,0x423e41,x,.08,.08,.19,.15,.28)
  }
  const pedra=juntar()
  cena.remove(pedra)
  const grupo=new T.InstancedMesh(pedra.geometry,pedra.material,maximo)
  grupo.castShadow=true; grupo.frustumCulled=false
  cena.add(grupo)
  return {mostrar(lista){
    grupo.count=lista.length
    lista.forEach((b,i)=>{
      pedra.position.set(b.x,b.y,b.z)
      pedra.rotation.y=b.rumo
      pedra.scale.y=b.modo==='dorme' ? .63 : 1+.08*Math.sin(6.28*b.passo)
      pedra.updateMatrix();grupo.setMatrixAt(i,pedra.matrix)
    })
    grupo.instanceMatrix.needsUpdate=true
  },liberar(){cena.remove(grupo);grupo.dispose()}}
}

import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {argolas} from './lugares.js'
import {liberarVisao} from '../visual/materiais.js'

// Ferragem, filete de latão e madeira em um lote, sem uma nova passagem de sombra.
export function instalarArgolas(cena,bloqueios,mapas){
  const pecas=[]
  for(const {x,y,z,destino} of argolas){
    const giro=Math.atan2(destino.x-x,destino.z-z)
    const ferro=0x30456a,latao=0xffb836
    function por(geo,cor,a,b,c){
      geo.translate(a,b,c).rotateY(giro).translate(x,y,z)
      const cores=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3)
      const tinta=new T.Color(cor)
      for(let i=0;i<cores.count;i++)cores.setXYZ(i,tinta.r,tinta.g,tinta.b)
      geo.setAttribute('color',cores)
      pecas.push(geo)
    }
    const caixa=(w,h,d)=>new T.BoxGeometry(w,h,d)
    // O poste fica atrás do anel, fora da linha de chegada.
    bloqueios.push([x-.57*Math.sin(giro),z-.57*Math.cos(giro),.43,y+.89])
    por(caixa(.24,3.8,.24),0x935232,0,-1.01,-.57)
    por(caixa(.21,.17,1.02),0xc47a41,0,.68,-.31)
    por(caixa(.13,.14,.67).rotateX(-.76),0x693926,0,.405,-.365)
    for(const h of [-2,-1.86,.13,.79])por(caixa(.28,.093,.28),h<0?ferro:latao,0,h,-.57)
    por(caixa(.13,.24,.14),ferro,0,.51,0)
    por(new T.TorusGeometry(.383,.087,10,40),ferro,0,0,0)
    for(const s of [-1,1])por(new T.TorusGeometry(.383,.037,6,40),latao,0,0,.075*s)
    for(let i=0;i<4;i++)por(caixa(.17,.18,.21),0xffda73,Math.sin(i*Math.PI/2)*.38,Math.cos(i*Math.PI/2)*.38,0)
  }
  const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.24,roughness:.48})
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=vColor.rgb*smoothstep(.71,.95,vColor.r)*.88;`)
  }
  liberarVisao(mat,mapas)
  const m=new T.Mesh(mergeGeometries(pecas),mat)
  m.name='Argolas'
  m.layers.set(1)
  cena.add(m)
}

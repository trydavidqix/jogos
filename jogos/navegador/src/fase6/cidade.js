import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { sorte, folhosa, conifera, erva, flor } from '../fase1/mata.js'
import { CASAS, GRADE, ARCO, ENTRADA } from './plano.js'

const {PI,cos,sin}=Math
const cores=[0xc43e28,0xffbd3d,0x1e8686,0xffe6aa,0x41679d]
const ouro=0xefab49
export function malha(g,geo,mat,x=0,y=0,z=0){
  const o=new T.Mesh(geo,typeof mat==='number'?new T.MeshStandardMaterial({color:mat}):mat)
  o.position.set(x,y,z);o.castShadow=o.receiveShadow=true
  g.add(o)
  return o
}

// Uma instância por pedra, merlão ou bandeira, com pequenas variações de cor.
function lotes(pai){
  const lista=new Map(),obj=new T.Object3D()
  function por(geo,mat,cor,x,y,z,w=1,h=1,d=1,ry=0,rz=0,matrix){
    obj.position.set(x,y,z);obj.rotation.set(0,ry,rz,'YXZ');obj.scale.set(w,h,d)
    obj.updateMatrix()
    if(matrix)obj.matrix.multiply(matrix)
    if(!lista.has(geo))lista.set(geo,{mat,itens:[]})
    lista.get(geo).itens.push([obj.matrix.clone(),new T.Color(cor)])
  }
  function juntar(){
    for(const [geo,{mat,itens}] of lista){
      const o=new T.InstancedMesh(geo,mat,itens.length)
      itens.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c)})
      o.receiveShadow=true;o.castShadow=itens.length<1800
      pai.add(o)
    }
  }
  return {por,juntar}
}
async function bairro(por,R){
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/mapa/valdora/feira.glb')
  scene.updateMatrixWorld(true)
  function porCasa(nome,x,z,ang,k,h=k,d=k){
    const o=scene.getObjectByName(nome).getObjectByProperty('isMesh',true)
    const mat=o.material
    mat.map.anisotropy=8
    mat.color.setRGB(1.48,1.36,1.22)
    por(o.geometry,mat,0xffffff,x,-.06,z,k,h,d,ang,0,o.matrixWorld)
  }
  CASAS.forEach(({x,z,rumo,lado},i)=>{
    const nome=['Oficina','Estalagem','Solar'][(i+(lado>0?1:0))%3]
    const k=nome==='Solar'?.39:nome==='Oficina'?.61:.58
    porCasa(nome,x,z,rumo,k,k*(1.15+R()*.38),k)
    porCasa('Barril',x-lado*3.1,z+2.7,R()*3,.85)
    porCasa('Caixa',x-lado*3.2,z+1.6,R()*.4,1)
  })
  for(const l of [-1,1]){
    porCasa('Carroca',l*6.9,11.3,-l*1.1,.85)
    porCasa('Poco',l*8.6,-9,.18,.88)
    porCasa('Cerca',l*9.3,-20,PI/2,1.8)
    porCasa('Cerca',l*9.3,-25,PI/2,1.8)
  }
}

export async function criarCidade(cena,M){
  const R=sorte(842),{por,juntar}=lotes(cena)
  await bairro(por,R)
  const pedra=new T.MeshStandardMaterial({roughness:.92})
  const cubo=new RoundedBoxGeometry(1,1,1,1,.038),chao=new RoundedBoxGeometry(1,1,1,1,.057)
  const liso=new T.BoxGeometry(),torre=new T.CylinderGeometry(1,1,1,24)
  const telha=new T.ConeGeometry(1,1,12),bola=new T.SphereGeometry(1,12,8)
  const bloco=(...args)=>por(cubo,pedra,...args)
  const linha=(...args)=>por(liso,pedra,...args)
  // O veio acompanha o chão mesmo onde as juntas se desencontram.
  const calcario=new T.MeshStandardMaterial({roughness:.89,map:M.tx.rocha,normalMap:M.tx.rochaN,
    normalScale:new T.Vector2(.43,.43)})
  calcario.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec3 local=(instanceMatrix*vec4(position,1.)).xyz;
      vMapUv=vNormalMapUv=local.xz*.22;`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 matiz=texture2D(map,vMapUv).rgb;
      diffuseColor.rgb*=clamp(.65+matiz*1.67,vec3(.69),vec3(1.34));`)
  }
  const pavimento=[0xaa8562,0xc39c73,0xc7a17e,0xb09070,0xb89168,0xb28e71]
  linha(0x675044,0,-.16,0,45,.26,80)
  for(let i=-54;i<50;i++){
    const z=i*.61
    for(let k=-13;k<=13;k++){
      const x=(k+.5*(i&1))*.91
      if(Math.abs(x)<5.35&&Math.abs(z)<5.25)continue
      const cor=pavimento[Math.floor(R()*pavimento.length)]
      por(chao,calcario,Math.abs(k)===3&&z>10?0xd9b981:cor,x,-.086+R()*.008,z,.901,.16,.60,0)
    }
  }
  const canteiro=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
  const grama=erva(R,24,.29,.023),flores=[flor('margarida',R),flor('papoula',R)]
  const folha=new T.SphereGeometry(1,6,4)
  for(const l of [-1,1]){
    for(const z of [25,18.3,12,9,3,-3,-9,-15.8,-28.3,-32.8,-34.2]){
      const x=l*(z>10?4.6:z< -30?3.5:z< -12?6.6:8)
      for(let k=0;k<110;k++){
        const s=.45+R()*1.04
        por(grama,canteiro,0xffffff,x+(R()-.5)*2.65,-.01,z+(R()-.5)*1.8,s,s,s,R()*PI)
      }
      for(let k=0;k<11;k++)por(flores[k%2],canteiro,0xffffff,x+R()*2-1,-.01,z+R()-.5,1,1,1,R()*PI)
    }
    for(let i=0;i<420;i++){
      const z=R()*55-31,x=l*(z>10?3.6:z< -12?6.9:6.3)*(.24+R()*.94)
      if(Math.abs(z)<6&&Math.abs(x)<5.9)continue
      por(folha,pedra,[0xba521c,0x8e872e,0xe39c30,0xffd75e][i%4],x,.016,z,.031+R()*.047,.009,.067+R()*.05,R()*PI)
    }
    for(let k=0;k<20;k++){
      const z=-36-R()*24
      por(bola,pedra,0x678541,l*(3+R()*24),-1,z,6,3+R()*5,6)
    }
    for(let k=0;k<15;k++)porCasaMuro(l,k)
  }
  function porCasaMuro(l,k){
    const x=l*16
    bloco(0xb58561,x,3,26-k*4,2,6,4.1)
    bloco(0xd0a47b,x,6.52,26-k*4,2.4,1.27,1.87)
  }
  const tijolos=[0xb68f65,0xa68b73,0xc79f74,0xc6a981,0x957f6c]
  function muro(z,limite,altura){
    for(const l of [-1,1]){
      const n=14,w=(20-limite)/n
      linha(0x715946,l*(10+limite/2),altura*.32,z,20-limite,altura*.64,1.25)
      for(let j=0;j<altura;j++)for(let i=0;i<n;i++){
        const largura=i===0&&j%2?.5:1
        bloco(tijolos[Math.floor(R()*5)],l*(limite+(i+.5-(j%2)*(i===0?.25:.5))*w),j*.64+.32,z,w*largura-.01,.633,1.4+R()*.055)
      }
      for(let k=0;k<9;k++)bloco(0xbc9a79,l*(limite+.5+k*1.97),altura*.64+.38,z,1.08,.88,1.52)
      bloco(0xe5bd86,l*(10+limite/2),altura*.64,z,20-limite,.28,1.78)
      const x=l*(limite+2.18),h=altura*.64+3.1
      por(torre,pedra,0xb5916b,x,h/2,z,2,h,2)
      for(const y of [.5,h*.53,h-.84,h-.3])por(torre,pedra,0xd1ad86,x,y,z,2.2,.26,2.2)
      for(let j=0;j<4;j++){
        por(telha,pedra,j%2?0x286373:0x326876,x,h+1.84+j*.92,z,2.63-.48*j,4.32,2.63-.48*j)
      }
      por(bola,pedra,ouro,x,h+6.6,z,.26,.38,.26)
      for(let i=-2;i<=2;i++){
        const a=i*.68
        bloco(0x312c34,x+2*sin(a),h-2.1,z+2*cos(a),.31,1.45,.09,a)
      }
      for(const s of [-1,1])bloco(0xdf9a37,x+.89*s,h-4.9,z+1.94,.075,3.54,.12)
      bloco(l<0?0x147277:0x992f29,x,h-4.9,z+1.94,1.72,3.54,.09)
      bloco(ouro,x,h-4.84,z+2.01,.71,.71,.09,0,PI/4)
    }
    const a=limite+.25
    for(let k=0;k<19;k++){
      const r=PI*(k+.5)/19
      aduela(r,k)
    }
    function aduela(r,k){
      bloco(k===9?ouro:0xe9c291,a*cos(r),3.05+a*sin(r),z,.82,k===9?1.12:.9,1.53,0,r)
    }
    for(const l of [-1,1])for(let i=0;i<5;i++)bloco(0xe4c396,l*a,i*.61+.3,z,.82,.6,1.53)
  }
  muro(GRADE.z,2.91,8);muro(ARCO.z,2.81,10)
  muro(ENTRADA.z,4.22,7)
  const grade=new T.Group();cena.add(grade)
  const ferro=new T.MeshStandardMaterial({color:0x393339,metalness:.48,roughness:.53})
  const barras=lotes(grade)
  for(let i=-5;i<=5;i++)barras.por(cubo,ferro,0xffffff,i*.51,2.86,0,.13,5.8,.14)
  for(let i=0;i<4;i++)barras.por(cubo,ferro,0xffffff,0,.6+i*1.43,0,5.62,.16,.18)
  barras.juntar()
  const bandeira=new T.BufferGeometry()
  bandeira.setAttribute('position',new T.Float32BufferAttribute([-.26,0,0,.26,0,0,.09,-.63,.18],3))
  bandeira.computeVertexNormals()
  const pano=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.92})
  function cordao(x,w,h,z,n){
    const y=i=>h-1.08*sin(PI*i/n)
    for(let i=0;i<n;i++){
      const a=x+(i+.5)*w/n,b=(y(i)+y(i+1))/2,r=Math.atan2(y(i+1)-y(i),w/n)
      linha(0x6a4622,a,b,z,w/n+.035,.028,.028,0,r)
      por(bandeira,pano,cores[(i+n)%5],a,b,z,1.16,.85+R()*.35,1,0,r)
    }
  }
  for(const z of [21.7,14,9.3])cordao(-6.8,13.6,5.35,z,18)
  for(const l of [-1,1])for(const z of [-5,1,7,-24]){
    const x=l*(z===-24?9.8:7.33)
    bloco(0x64371f,x,2.5,z,.15,5.1,.15)
    por(bola,pedra,ouro,x,5.12,z,.17,.22,.17)
    cordao(l>0?x:x-6,6,5,z,8)
  }
  const arv=folhosa(R,5.9,.94,18),pin=conifera(R,10,.21,.08,44,2.6)
  function plantar(t,x,z,k){
    const a=R()*PI*2
    por(t.tronco,M.tronco,0xffffff,x,-.1,z,k,k,k,a)
    por(t.copa,M.copa,t===arv?0xffefac:0xccfff5,x,-.1,z,k,k,k,a)
  }
  for(const l of [-1,1]){
    for(const z of [25,18,11,3,-4,-16,-23,-29])plantar(arv,l*(z>9?6.7:10.4),z,.87+R()*.6)
    for(let i=0;i<16;i++)plantar(pin,l*(1+R()*23),-36-R()*12,.64+R())
    for(let i=0;i<6;i++)por(telha,pedra,0x6e8e94,l*(R()*45),6,-65-R()*34,20,20+R()*30,23)
  }
  // Rosácea de bronze nivelada com o piso.
  for(const r of [5.36,5.58,6.6]){
    const anneau=malha(cena,new T.RingGeometry(r,r+.09,96),0xeab45a,0,.011,-22)
    anneau.rotation.x=-PI/2
  }
  for(let i=0;i<32;i++){
    const a=i*PI/16
    bloco(i%2?0xc25836:0x227884,6.13*cos(a),.002,-22+6.13*sin(a),.58,.04,.58,PI/4-a)
  }
  juntar()
  return grade
}

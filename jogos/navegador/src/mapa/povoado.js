import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {liberarVisao} from '../visual/materiais.js'
import {casas,fachadas,aqueduto} from './lugares.js'
import {alturaRota} from './relevo.js'

// As peças vêm centradas no chão. Tamanho em metros depois da rotação.
function ajustar(peca,largura,altura,fundo,giro=0){
  const g=peca.geometry.clone().rotateY(giro)
  g.computeBoundingBox()
  const t=g.boundingBox.getSize(new T.Vector3())
  return g.scale(largura/t.x,altura/t.y,fundo/t.z)
}
function pintura(peca,mapas,tom){
  const mat=peca.material.clone()
  mat.color.set(tom)
  mat.side=T.FrontSide
  liberarVisao(mat,mapas)
  return mat
}

export function moradias(cena,mapas){
  casas.forEach(({x,y,z},i)=>{
    const {modelo,largura,altura,fundo,giro}=fachadas[i]
    const p=mapas.acervo[modelo]
    const casa=new T.Mesh(ajustar(p,largura,altura,fundo,giro),pintura(p,mapas,0xffeee0))
    if(i===1){
      // Só o vidro âmbar da pousada. Preserva a cruzeta e a moldura escuras.
      const mat=casa.material,antes=mat.onBeforeCompile,chave=mat.customProgramCacheKey()
      mat.customProgramCacheKey=()=>chave+'-vidro'
      mat.onBeforeCompile=s=>{
        antes.call(mat,s)
        s.uniforms.hora={value:cena.userData.hora}
        s.vertexShader='varying vec3 localCasa;\n'+s.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nlocalCasa=position;')
        s.fragmentShader='varying vec3 localCasa;uniform vec3 hora;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          float vidro=step(.48,localCasa.y)*step(localCasa.y,1.8)*step(.5,abs(localCasa.z))*step(abs(localCasa.x),.59)
            *smoothstep(.05,.13,diffuseColor.g)*(1.-smoothstep(.3,.55,diffuseColor.b/max(.01,diffuseColor.g)));
          totalEmissiveRadiance+=vec3(3.4,1.42,.27)*vidro*(hora.y+.27*hora.x+.18*hora.z);`)
      }
    }
    casa.name='Porto · '+modelo
    casa.position.set(x,y-.13,z)
    casa.castShadow=casa.receiveShadow=true
    cena.add(casa)
  })
}

// Apenas a fachada das duas estalagens junto à feira. As casas altas e
// os bairros de fundo usam lotes separados. Conservar as reservas da vila.
export function ampliarValdora(cena,r,mapas){
  const {acervo}=mapas
  const p=acervo.Forja
  for(const lote of cena.children){
    if(lote.name!=='Valdora · Estalagem'||!lote.castShadow)continue
    lote.geometry.computeBoundingBox()
    const pos=lote.geometry.boundingBox.getCenter(new T.Vector3())
    const matriz=new T.Matrix4(),local=new T.Vector3(),pontos=[]
    for(let i=0;i<lote.count;i++){
      lote.getMatrixAt(i,matriz)
      local.copy(pos).applyMatrix4(matriz)
      if(Math.abs(local.z-2)<2.2)pontos.push(Math.sign(local.x)*10)
    }
    if(!pontos.length||pontos.length!==lote.count)continue
    const g=ajustar(p,4.96,5.25,4.08)
    const forjas=new T.InstancedMesh(g,pintura(p,mapas,0xffdec1),pontos.length)
    forjas.name='Valdora · Ferreiros'
    pontos.forEach((x,i)=>{
      matriz.makeTranslation(x,alturaRota(r,x,2)-.33,2)
      forjas.setMatrixAt(i,matriz)
    })
    forjas.castShadow=forjas.receiveShadow=true
    lote.visible=false
    cena.add(forjas)
  }
  // Duas ordens de arcos atrás da muralha norte, além do limite jogável.
  const partes=[], {x,y,z,modulo:w}=aqueduto
  function por(nome,u,h,altura,largura=w){
    partes.push(ajustar(acervo[nome],largura,altura,nome==='Cornija'?2.4:1.55).translate(u,h,0))
  }
  for(let i=-5;i<=5;i++){
    const u=i*w
    por('Arco',u,0,14)
    por('Cornija',u,14,.91)
    if(i===4||i===-5){por('Quebrado',u,14.91,4.1);continue}
    const alto=Math.abs(i)===2
    por(alto?'Janela':'Ogiva',u,14.91,9)
    por('Cornija',u,23.91,.73)
    if(alto)por('Fenda',u,24.64,4.8)
  }
  const mat=acervo.Arco.material.clone()
  mat.color.set(0xffbf93)
  const ruina=new T.Mesh(mergeGeometries(partes),mat)
  ruina.name='Valdora · Aqueduto partido'
  ruina.position.set(x,y,z)
  cena.add(ruina)
}

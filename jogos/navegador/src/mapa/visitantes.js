import * as T from 'three'
import {bancosMarinhos} from './lugares.js'
import {terreno} from './relevo.js'
import {liberarVisao} from '../visual/materiais.js'

const {sin,cos,hypot,PI}=Math
const especies={
  tartaruga:{escala:.46,raio:2.1,velocidade:.37,ciclo:3.3,cor:0xffe6ad},
  raia:{escala:1.36,raio:2.65,velocidade:.41,ciclo:3.8,cor:0x79beff},
  golfinho:{escala:.125,raio:3.64,velocidade:.62,ciclo:5.7,cor:0xb0deff},
  cardume:{escala:1.19,raio:1.65,velocidade:.55,cor:0xffce98}
}

// O deslocamento de fuga é independente da órbita. Ele decai aos poucos
// depois que o nadador se afasta. A orientação segue a velocidade resultante.
export function criarPercurso(tipo,indice=0){
  const especie=especies[tipo],p=new T.Vector3(),fuga=new T.Vector3()
  const cardume=tipo==='cardume'
  const fase=indice*2.4
  let origem,tempo=0,ciclo=0,direcao=0
  return function avancar(centro,nadador,dt,obj){
    const inicio=origem!==centro
    if(inicio){
      origem=centro
      tempo=ciclo=0
      fuga.set(0,0,0)
    }
    const [x,y,z]=centro
    const dx=p.x-nadador.x,dy=p.y-nadador.y,dz=p.z-nadador.z
    const d=hypot(dx,dy,dz)
    const alerta=inicio?0:1-T.MathUtils.smoothstep(d,.6,cardume?2.45:3.25)
    const desvio=alerta*dt*(cardume?4:5)/Math.max(.15,d)
    fuga.multiplyScalar(Math.exp(-dt*(1.15-.72*alerta)))
    fuga.x+=dx*desvio
    fuga.y+=dy*desvio*.34
    fuga.z+=dz*desvio
    if(alerta>.9&&d<.15)fuga.x+=dt*2.7
    fuga.clampLength(0,cardume?1.55:2.2)
    tempo+=dt*(1+alerta*.8)
    ciclo+=dt*(1+alerta*1.12)
    const a=tempo*especie.velocidade+(cardume?.1*sin(fase+tempo):0)
    const largura=cardume?1.44*sin(fase)+.21*cos(tempo*2+fase):0
    const altura=cardume?.57*cos(2*fase):0
    const u=x+especie.raio*sin(a)+largura+fuga.x
    const v=z+especie.raio*(cos(a)-1)*.52+fuga.z+(cardume?.61*cos(fase):0)
    const h=y+altura+.26*sin(a*2.28+fase)+fuga.y
    const alvo=Math.atan2(u-p.x,v-p.z)
    const curva=Math.atan2(sin(alvo-direcao),cos(alvo-direcao))
    if(inicio)direcao=PI/2
    else if(dt>0)direcao+=curva*(1-Math.exp(-dt*(cardume?10:6)))
    p.set(u,Math.min(-.95,Math.max(h,terreno(u,v)+1.08)),v)
    obj.position.copy(p)
    const giro=direcao+(tipo==='raia'?PI/2:0)
    const cauda=cardume?.05*sin(ciclo*12+fase):0
    obj.rotation.set(-.09*cos(2*a+fase),giro+cauda,.1*sin(a+fase),'YXZ')
    obj.scale.setScalar(especie.escala*(cardume?.95+.18*sin(3*fase):1))
    if(!cardume)interpolar(obj,ciclo/especie.ciclo)
  }
}

// O primeiro quadro é a própria malha. Dois pesos bastam para transitar
// entre poses do clipe original, inclusive no fechamento do ciclo.
function interpolar(obj,fase){
  const pesos=obj.morphTargetInfluences
  const n=pesos.length+1,k=(fase%1)*n,i=Math.floor(k),j=(i+1)%n
  const f=k-i
  pesos.fill(0)
  if(i)pesos[i-1]=1-f
  if(j)pesos[j-1]=f
}

export function criarVisitantes(cena,mapas){
  const atualizadores=[],obj=new T.Object3D(),tempo={value:0}
  for(const [tipo,especie] of Object.entries(especies)){
    const original=mapas.acervo[tipo],cardume=tipo==='cardume'
    const mat=original.material.clone()
    mat.side=T.FrontSide
    mat.color.set(especie.cor).multiplyScalar(1.45)
    mat.emissiveMap=mat.map
    mat.emissive.copy(mat.color).multiplyScalar(.23)
    if(cardume){
      mat.onBeforeCompile=s=>{
        s.uniforms.nado=tempo
        s.vertexShader='uniform float nado;\n'+s.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          float cauda=1.-smoothstep(-.17,.06,position.z);
          transformed.x+=.051*cauda*cauda*sin(nado*13.+float(gl_InstanceID)*2.4+position.z*7.);
        `)
      }
    }
    liberarVisao(mat,mapas)
    const grupo=cardume?new T.InstancedMesh(original.geometry,mat,13):new T.Mesh(original.geometry,mat)
    grupo.name='Calha · '+tipo
    grupo.layers.set(2)
    grupo.visible=false
    cena.add(grupo)
    const mover=Array.from({length:cardume?grupo.count:1},(_,i)=>criarPercurso(tipo,i))
    atualizadores.push((banco,pos,dt)=>{
      const centro=banco[tipo]
      grupo.visible=hypot(centro[0]-pos.x,centro[2]-pos.z)<22
      if(!grupo.visible)return
      if(!cardume)return mover[0](centro,pos,dt,grupo)
      mover.forEach((passo,i)=>{
        passo(centro,pos,dt,obj)
        obj.updateMatrix()
        grupo.setMatrixAt(i,obj.matrix)
      })
      grupo.instanceMatrix.needsUpdate=true
      grupo.computeBoundingSphere()
    })
  }
  let anterior
  return (pos,t,abaixo)=>{
    const dt=anterior==null?0:T.MathUtils.clamp(t-anterior,0,.08)
    anterior=t
    if(!abaixo)return
    tempo.value=t
    const banco=bancosMarinhos[pos.x<0?0:1]
    for(const atualizar of atualizadores)atualizar(banco,pos,dt)
  }
}

import * as T from 'three'
import {luzLocal,criarPaleta} from '../visual/paletas.js'
import {sementes} from './ornamentos.js'
import {gruta} from './lugares.js'

export const estacoes=['Primavera','Verão','Outono','Inverno']
export class Calendario {
  constructor(indice=1,tempo='auto'){
    this.segundos=indice*180
    this.tempo=tempo
  }
  get indice(){return Math.floor(this.segundos/180)%4}
  get chove(){
    if(this.tempo!=='auto')return this.tempo==='chuva'
    return this.segundos%90> [55,76,45,38][this.indice]
  }
  get descricao(){
    return estacoes[this.indice]+' · '+(this.chove?(this.indice===3?'Neve':'Chuva'):'Sol')
  }
  avancar(){this.segundos=(this.indice+1)%4*180}
  alternar(){this.tempo=this.chove?'sol':'chuva'}
}

// Os pesos interpolados são compartilhados pelo céu, pelo mar e pela vegetação.
export function criarAmbiente(cena,sol,campina,mapas,parametros){
  const indice=['primavera','verao','outono','inverno'].indexOf(parametros.get('estacao'))
  const calendario=new Calendario(indice<0?1:indice,parametros.get('clima')||'auto')
  const clima=mapas.clima.value
  const alvo=new T.Vector4()
  const claro=new T.Color(0x8ddafd),cinza=new T.Color(0x648cb2),azul=new T.Color(0x0786aa)
  const quente=new T.Color(0xffe1ad),frio=new T.Color(0xcbe3ff)
  const rand=sementes(851),pos=[]
  for(let i=0;i<4200;i++)pos.push(rand()*24-12,rand()*17,rand()*24-12)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  const tempo={value:0}
  const gotas=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clima:mapas.clima,t:tempo},
    vertexShader:`uniform float t;uniform vec4 clima;varying float op,neve;
    void main(){
      neve=clima.z;
      vec3 p=position;
      float v=fract(p.x*71.);
      p.y=mod(p.y-t*mix(13.+v*4.,1.+v,neve),17.)-5.;
      p.x+=sin(t+p.z)*neve-p.y*.16;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(mix(204.,42.,neve)/max(.3,-mv.z),2.,58.);
      op=clima.w*smoothstep(.35,2.,-mv.z);
    }`,
    fragmentShader:`varying float op,neve;
    void main(){
      vec2 q=gl_PointCoord-.5;
      q.x=(q.x-.16*q.y)*mix(9.,1.,neve);
      float a=1.-smoothstep(.07,.49,length(q));
      gl_FragColor=vec4(.86,.95,1.,op*a*(.72+.28*neve));
    }`
  }))
  gotas.frustumCulled=false;gotas.layers.set(1);cena.add(gotas)
  const paleta=mapas.paleta??criarPaleta(),horizonte=new T.Color()
  const nevoa=cena.fog
  function passo(dt,mov,submerso){
    calendario.segundos+=dt
    tempo.value+=dt
    const i=calendario.indice
    alvo.set(i===0?1:0,i===2?1:0,i===3?1:0,calendario.chove?1:0)
    clima.lerp(alvo,dt===0?1:1-Math.exp(-dt*1.72))
    const {x,y,z}=mov.pos
    gotas.visible=clima.w>.01&&!submerso&&!gruta(x,z)
    gotas.position.set(x,y,z)
    sol.intensity=(4.52-.84*clima.z-2.95*clima.w)*(submerso?.78:1)
    sol.color.copy(quente)
    if(mapas.exterior)mapas.exterior.value=submerso||mov.galeria||gruta(x,z)?0:T.MathUtils.smoothstep(Math.hypot(x,z),16,21)*T.MathUtils.smoothstep(Math.hypot(Math.abs(x)-26,z+33),4,8)
    luzLocal(paleta,sol.color,x,z)
    sol.color.lerp(frio,Math.min(1,.68*clima.z+.75*clima.w+(submerso?.74:0)))
    const faixa=paleta.horizonte.value
    horizonte.setRGB(faixa.x,faixa.y,faixa.z)
    nevoa.color.copy(claro).lerp(horizonte,faixa.w*.87).lerp(cinza,clima.w)
    nevoa.density=.0104+.017*clima.w
    if(submerso){
      const fundo=T.MathUtils.smoothstep(-y,4,8)
      nevoa.color.copy(azul).multiplyScalar(1-.72*fundo)
      nevoa.density=.074+.029*fundo
    }
    campina.esfera.visible=!submerso
    campina.mostrarFundo(submerso)
    cena.background.copy(nevoa.color)
  }
  return {calendario,passo}
}

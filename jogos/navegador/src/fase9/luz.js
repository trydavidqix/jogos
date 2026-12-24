import * as T from 'three'
import {criarLuz as base} from '../fase1/luz.js'
import {suave} from './plano.js'
export function criarLuz(cena,r){
  const {sol,hemi,ceu}=base(cena,r)
  ceu.visible=false
  const ar=new T.Mesh(new T.SphereGeometry(160,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;void main(){
      vec3 d=normalize(v);
      float s=distance(d,normalize(vec3(-.285,.326,-1.)));
      vec3 col=mix(vec3(.94,.57,.45),vec3(.23,.48,.74),smoothstep(.015,.42,d.y));
      col=mix(col,vec3(.065,.19,.48),smoothstep(.35,.91,d.y));
      col+=vec3(1.,.55,.18)*(.6*exp(-5.*s)+1.55*exp(-21.*s)+2.*(1.-smoothstep(.039,.042,s)));
      gl_FragColor=vec4(col,1.);
    }`
  }))
  const luz=new T.PointLight(0xff973e,38,16,1.6)
  cena.add(ar,luz)
  sol.shadow.mapSize.set(2048,2048)
  Object.assign(sol.shadow.camera,{left:-22,right:22,top:22,bottom:-22})
  sol.shadow.camera.updateProjectionMatrix()
  sol.shadow.intensity=.74
  const alvo=new T.Vector3(),frio=new T.Color(0xb9dbff),quente=new T.Color(0xffc28a)
  return {atualizar(t,p,cam,j){
    ar.position.copy(cam.position)
    const casa=j.modo==='mini'?1-suave((j.patim.s-75)/15):0
    cena.fog.density=.012-casa*.007
    hemi.color.copy(frio).lerp(quente,casa)
    hemi.groundColor.set(casa>.5?0xaa5536:0x9ca9cc)
    hemi.intensity=1.3+casa*.32
    sol.target.position.copy(p)
    sol.position.copy(p).add(alvo.set(-45,37,-62))
    sol.color.set(0xffc38d);sol.intensity=3.35-casa*1.1
    if(casa){luz.position.set(p.x+3,p.y+3,p.z-3);luz.intensity=44*casa}
    else if(j.modo==='chegada'){luz.position.set(0,2.1,1.8);luz.intensity=25}
    else{luz.position.set(3.9,1.6,-9);luz.intensity=j.aceso?36:0}
  }}
}

import * as T from 'three'
import {criarLuz as base,SOL} from '../fase1/luz.js'
import {RUIDO,NOITE} from './ruido.js'
import {FAROL} from './plano.js'
// Sol dos quadros e lua do Abismo na mesma direção: as sombras nunca saltam.
SOL.set(-.50,.56,-.66).normalize()
const v3=v=>'vec3('+[v.x,v.y,v.z].map(n=>n.toFixed(5)).join()+')'
const AR=`vec3 corAr(vec3 d){float s=max(dot(normalize(vec3(d.x,d.y*.6,d.z)),${v3(SOL)}),0.);return fogColor*(.86+.35*s*s);}`
const HORAS={
  dia:{ar:[.60,.74,.86],luz:[1,.87,.68],sol:4.3,ceu:[.72,.86,1],chao:[.46,.42,.30],hemi:1.7,nev:.0042,amb:.75},
  lousa:{ar:[0,0,0],luz:[1,1,1],sol:3.2,ceu:[1,1,1],chao:[.7,.7,.7],hemi:2.2,nev:0,amb:.5},
  noite:{ar:[.034,.056,.118],luz:[.60,.76,1],sol:3.1,ceu:[.26,.46,.80],chao:[.17,.11,.28],hemi:1.4,nev:.0125,amb:.20},
  aurora:{ar:[.085,.150,.215],luz:[.72,.90,1],sol:3.0,ceu:[.30,.75,.72],chao:[.34,.17,.40],hemi:1.7,nev:.0095,amb:.32}
}
export const hora=j=>j.modo==='galeria'?'dia':j.modo==='giz'?'lousa':j.modo==='arco'||j.modo==='fim'?'aurora':'noite'
export function criarLuz(cena,r){
  const {sol,hemi,ceu}=base(cena,r),u={t:{value:0},forca:{value:0}}
  ceu.material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,
    vertexShader:'varying vec3 d0;void main(){d0=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader:`varying vec3 d0;uniform float t,forca;${RUIDO}${NOITE}
    void main(){vec3 d=normalize(d0);float s=max(dot(d,${v3(SOL)}),0.);
      vec3 c=noiteCeu(d,t,forca);c+=vec3(.75,.88,1.1)*(smoothstep(.9982,.9987,s)*3.+pow(s,120.)*.25+pow(s,12.)*.05);
      gl_FragColor=vec4(c,1.);}`})
  T.ShaderChunk.fog_pars_fragment=`#ifdef USE_FOG
  varying vec3 vAr;uniform vec3 fogColor;uniform float fogDensity;${AR}
  float quantoAr(vec3 r){return min(.97,1.-exp(-pow(max(length(r)-6.,0.)*fogDensity,1.15)));}
  #endif`
  sol.shadow.intensity=.92;sol.shadow.bias=-.0005;sol.shadow.normalBias=.045
  const L=34;Object.assign(sol.shadow.camera,{left:-L,right:L,top:L,bottom:-L,near:5,far:210});sol.shadow.camera.updateProjectionMatrix()
  const luzes=[new T.PointLight(0x6df0d8,0,26,1.7),new T.PointLight(0xffa04a,0,20,1.7)];cena.add(...luzes)
  const at={},c=new T.Color(),cor={ar:new T.Color(),luz:sol.color,ceu:hemi.color,chao:hemi.groundColor}
  const vz=SOL.clone(),vx=new T.Vector3(0,1,0).cross(vz).normalize(),vy=vz.clone().cross(vx),p=new T.Vector3(),g=new T.Vector3()
  let antes=''
  return {luzes,atualizar(t,alvo,cam,j,dt=1){
    const n=hora(j),h=HORAS[n],k=antes&&!(antes==='noite'&&n==='aurora'||antes===n)||!antes?1:1-Math.exp(-dt*1.4);antes=n==='aurora'&&k<1?'noite':n
    for(const q in cor)cor[q].lerp(c.setRGB(...h[q]),k)
    for(const q of ['sol','hemi','nev','amb'])at[q]=(at[q]??h[q])+(h[q]-(at[q]??h[q]))*k
    ceu.visible=j.modo!=='giz'
    u.forca.value+=((n==='aurora'?1:0)-u.forca.value)*k;u.t.value=t
    cena.fog.color.copy(cor.ar);cena.fog.density=at.nev
    sol.intensity=at.sol;hemi.intensity=at.hemi;cena.environmentIntensity=at.amb
    const noite=n==='noite'||n==='aurora'
    luzes[0].intensity=noite?16+3*Math.sin(t*1.1)+24*u.forca.value:0;luzes[0].position.set(alvo.x-5,3.2,alvo.z-4)
    luzes[1].intensity=j.modo==='infera'?34:0;luzes[1].color.set(0xa9b8ff);luzes[1].position.set(4.5,5,-600)
    cam.getWorldDirection(g);p.copy(alvo).addScaledVector(g.setY(0).normalize(),j.modo==='giz'?0:L*.55)
    const q=2*L/4096,a=Math.round(p.dot(vx)/q)*q,b=Math.round(p.dot(vy)/q)*q
    sol.target.position.set(0,0,0).addScaledVector(vx,a).addScaledVector(vy,b).addScaledVector(vz,p.dot(vz))
    sol.position.copy(sol.target.position).addScaledVector(SOL,100)
  }}
}

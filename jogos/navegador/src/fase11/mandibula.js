// Mandíbula: o crocodilo pronto da campanha, com 5 m e o focinho preso em âmbar.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const ESCALA=3.1,ocre=new T.Color(1.18,1.0,.74)
export async function criarMandibula(){
  const {scene,animations}=await new GLTFLoader().loadAsync('bichos/crocodilo.glb')
  const grupo=new T.Group(),mix=new T.AnimationMixer(scene),c={}
  scene.scale.setScalar(ESCALA);grupo.add(scene)
  let olhoE,olhoD,bacia
  scene.traverse(o=>{
    if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.material=o.material.clone();o.material.color.multiply(ocre)}
    if(!o.isBone)return
    if(o.name==='DEF-Spine_01')bacia=o
    if(o.name.startsWith('DEF-EyeL'))olhoE=o
    if(o.name.startsWith('DEF-EyeR'))olhoD=o
  })
  for(const a of animations){const k=mix.clipAction(a);k.play();k.setEffectiveWeight(0);c[a.name]=k}
  const peso={Idle_g:1,Run1_g:0,Lunge_g:0},bote=c.Lunge_g.getClip().duration
  // Três voltas de âmbar: cada trava solta uma.
  const ambar=new T.MeshPhysicalMaterial({color:0xff9a1f,emissive:0xa84606,emissiveIntensity:.55,roughness:.12,clearcoat:1,transparent:true,opacity:.86})
  const nos=new T.Group();grupo.add(nos)
  const voltas=[0,1,2].map(i=>{const m=new T.Mesh(new T.TorusGeometry(.40-.035*i,.062,12,36),ambar);m.position.z=.30+.21*i;m.castShadow=true;nos.add(m);return m})
  const q=new T.Vector3(),alvo=new T.Vector3(),e=new T.Vector3(),d=new T.Vector3()
  return {grupo,atualizar(t,dt,{fase='dorme',andando=0,travas=0,bate=0}){
    const quer={Idle_g:0,Run1_g:0,Lunge_g:0}
    if(andando)quer.Run1_g=1;else if(fase==='bate')quer.Lunge_g=1;else quer.Idle_g=1
    const k=1-Math.exp(-dt*7)
    for(const n in peso){peso[n]+=(quer[n]-peso[n])*k;c[n].setEffectiveWeight(peso[n])}
    c.Idle_g.timeScale=fase==='dorme'?.4:.8;c.Run1_g.timeScale=.62
    c.Lunge_g.timeScale=0;c.Lunge_g.time=Math.min(.98,bate)*bote
    scene.position.set(0,0,0);mix.update(dt)
    grupo.updateMatrixWorld(true)
    // O clipe do bote salta metros: aqui o corpo avança pouco e as patas ficam no lugar.
    bacia.getWorldPosition(q);grupo.worldToLocal(q)
    scene.position.set(-q.x,0,-q.z+Math.max(-.6,Math.min(1.5,q.z*.25)))
    grupo.updateMatrixWorld(true)
    // A direção do focinho sai dos dois olhos: funciona em qualquer pose.
    olhoE.getWorldPosition(e);olhoD.getWorldPosition(d);grupo.worldToLocal(e);grupo.worldToLocal(d);q.copy(e).add(d).multiplyScalar(.5);alvo.copy(e).sub(d);alvo.set(-alvo.z,0,alvo.x)
    if(alvo.z<0)alvo.negate()
    nos.position.copy(q).addScaledVector(alvo.normalize(),.28);nos.position.y-=.30
    nos.rotation.y=Math.atan2(alvo.x,alvo.z)
    voltas.forEach((m,i)=>{const s=i<3-travas?1:Math.max(0,m.scale.x-dt*2.4);m.scale.setScalar(s);m.visible=s>.01})
  }}
}

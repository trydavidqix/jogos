import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const {sin,cos,exp,min,max,PI,hypot}=Math

// Medidas em metros, à escala do menino. `anda` entra na física do mapa.
export const CORPOS={
  urso:{ficheiro:'urso',anda:{andar:1.25,correr:3.7,altura:.62},parado:'Stand_Breathing_01'},
  raposa:{ficheiro:'raposa',anda:{andar:1.7,correr:4.9,altura:1.12},parado:'Idle'},
  golfinho:{ficheiro:'golfinho',nado:1.62,salto:1.13,parado:'Take 001'},
  falcao:{ficheiro:'falcao',parado:'Take 001'}
}
const AJUSTE={
  urso(g){g.scale.setScalar(1.36/1.72)},
  raposa(g){g.scale.setScalar(.78/1.4)},
  golfinho(g,s){
    s.scale.setScalar(1.95/23.4);s.updateMatrixWorld(true)
    const c=new T.Box3().setFromObject(s).getCenter(new T.Vector3())
    s.position.set(-c.x,-c.y,-c.z)
  },
  falcao(g,s){s.rotation.y=PI;g.scale.setScalar(2.1/2.73)}
}
const OURO=new T.Color(0xffc23d)

// O golpe do urso traz um avanço de vários metros na raiz. Quem move o corpo é a física.
function semDeriva(clipe){
  for(const t of clipe.tracks){
    if(!/(Root|Pelvis)[^.]*\.position$/.test(t.name))continue
    const v=t.values,n=t.times.length,ini=t.times[0],dura=t.times[n-1]-ini||1
    const d=[0,1,2].map(e=>v[(n-1)*3+e]-v[e])
    for(let i=0;i<n;i++)for(let e=0;e<3;e++)v[i*3+e]-=d[e]*(t.times[i]-ini)/dura
  }
}
export async function criarCorpos(cena){
  const loader=new GLTFLoader(),raiz=new T.Group(),bichos={}
  raiz.name='Formas';raiz.rotation.order='YXZ';raiz.visible=false
  cena.add(raiz)
  await Promise.all(Object.entries(CORPOS).map(async([id,c])=>{
    const {scene,animations}=await loader.loadAsync('bichos/'+c.ficheiro+'.glb')
    const grupo=new T.Group(),mats=[]
    grupo.add(scene)
    AJUSTE[id](grupo,scene)
    scene.traverse(o=>{
      if(!o.isMesh)return
      o.castShadow=o.receiveShadow=true;o.frustumCulled=false
      o.layers.enable(2)
      o.material=o.material.clone()
      mats.push({m:o.material,cor:o.material.color.clone(),brilho:o.material.emissive?.clone()})
    })
    const mix=new T.AnimationMixer(scene),clipes={},pesos={}
    for(const a of animations){
      semDeriva(a)
      clipes[a.name]=mix.clipAction(a);clipes[a.name].play()
      pesos[a.name]=a.name===c.parado?1:0
      clipes[a.name].setEffectiveWeight(pesos[a.name])
    }
    grupo.visible=false
    raiz.add(grupo)
    bichos[id]={grupo,mix,clipes,pesos,mats,escala:grupo.scale.x,ouro:false}
  }))
  const troca=criarClarao(cena)
  let tempo=0,patada=0,cavar=0,cauda=0,inclina=0,rola=0
  function misturar(b,nome,dt){
    const k=1-exp(-11*dt)
    let soma=0
    for(const n in b.pesos){b.pesos[n]+=((n===nome?1:0)-b.pesos[n])*k;soma+=b.pesos[n]}
    for(const n in b.pesos)b.clipes[n].setEffectiveWeight(b.pesos[n]/soma)
  }
  return {
    raiz,bichos,
    // Para compilar os materiais atrás do aviso de abertura.
    mostrarTodos(v){raiz.visible=v;for(const id in bichos)bichos[id].grupo.visible=v},
    dourar(id,v){
      const b=bichos[id]
      if(!b||b.ouro===v)return
      b.ouro=v
      for(const {m,cor,brilho} of b.mats){
        m.color.copy(cor);if(brilho)m.emissive.copy(brilho)
        if(!v)continue
        // A pele do golfinho é quase preta: precisa de mais luz própria para parecer ouro.
        if(id==='golfinho'){m.color.copy(OURO).multiplyScalar(2.6);m.emissive?.lerp(OURO,.3)}
        else{m.color.lerp(OURO,.45);m.emissive?.lerp(OURO,.16)}
      }
    },
    patada(){patada=.62},
    cavar(){cavar=.8},
    clarao(pos){troca.soltar(pos)},
    atualizar(dt,forma,mov,voo,progresso=1,calmo=false){
      tempo+=dt
      troca.passo(dt,calmo)
      patada=max(0,patada-dt);cavar=max(0,cavar-dt)
      const b=bichos[forma]
      raiz.visible=!!b
      if(!b)return
      for(const id in bichos)bichos[id].grupo.visible=id===forma
      const {x,y,z}=mov.pos,v=forma==='falcao'?voo.velocidade:mov.velocidade
      raiz.position.set(x,y,z)
      const cresce=calmo?1:.5+.5*sin(min(1,progresso)*PI/2)+.1*sin(progresso*PI)
      b.grupo.scale.setScalar(b.escala*cresce)
      let rx=0,rz=0,alto=0,ritmo=1
      if(forma==='urso'){
        const nome=patada?'Attack_Run_01_AttackF':v>1.9?'Run':v>.14?'Walk':'Stand_Breathing_01'
        misturar(b,nome,dt)
        b.clipes.Walk.timeScale=max(.7,min(1.8,v/1.4))
        b.clipes.Run.timeScale=max(.75,min(1.35,v/3.4))
        if(!mov.noChao)rx=max(-.3,min(.3,-mov.vy*.07))
      }else if(forma==='raposa'){
        const nome=!mov.noChao||v>2.1?'Run':v>.14||cavar?'Walk':'Idle'
        misturar(b,nome,dt)
        b.clipes.Walk.timeScale=cavar?2.6:max(.6,min(2.2,v/.9))
        b.clipes.Run.timeScale=mov.noChao?max(.7,min(1.9,v/2.5)):.25
        if(cavar)rx=.3+.07*sin(tempo*34)
        else if(!mov.noChao)rx=max(-.5,min(.5,-mov.vy*.1))
      }else if(forma==='golfinho'){
        const forca=min(1,v/6)
        ritmo=.7+forca*1.6
        // Fora da água o corpo segue a curva do salto; dentro, a da subida.
        rx=max(-1.1,min(1.1,-Math.atan2(mov.vy,max(1.4,v))))+(mov.nadando?.06*sin(tempo*(5+7*forca)):0)
        alto=mov.nadando?.34:.28
      }else{
        const subindo=max(0,voo.subida)/6
        ritmo=voo.batendo>.12||subindo>.4?1.1+voo.batendo*1.5:.2
        rx=max(-.7,min(.9,-voo.subida*.075))
        rz=-voo.banco*1.05
        alto=.32
      }
      inclina+=(rx-inclina)*(1-exp(-dt*(forma==='golfinho'?14:8)))
      rola+=(rz-rola)*(1-exp(-dt*9))
      raiz.rotation.set(inclina,mov.angulo,rola,'YXZ')
      b.grupo.position.y=alto
      if(b.clipes['Take 001'])b.clipes['Take 001'].timeScale=ritmo
      b.mix.update(dt)
    }
  }
}

// Anel e gotas de luz âmbar no instante da troca. Uma só geometria reaproveitada.
function criarClarao(cena){
  const N=18,gotas=new T.InstancedMesh(new T.IcosahedronGeometry(.07,1),
    new T.MeshBasicMaterial({color:0xffcf68,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),N)
  const anel=new T.Mesh(new T.TorusGeometry(1,.055,6,40).rotateX(PI/2),
    new T.MeshBasicMaterial({color:0xffb443,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  gotas.frustumCulled=false;gotas.visible=anel.visible=false
  gotas.name=anel.name='Troca de forma'
  cena.add(gotas,anel)
  const m=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),s=new T.Vector3()
  let t=1
  return {
    soltar({x,y,z}){t=0;gotas.position.set(x,y,z);anel.position.set(x,y+.15,z)},
    passo(dt,calmo){
      if(t>=1){gotas.visible=anel.visible=false;return}
      t=min(1,t+dt/.7)
      const u=1-(1-t)**3
      anel.visible=true;gotas.visible=!calmo
      anel.scale.setScalar(.35+u*1.35);anel.material.opacity=.85*(1-t)
      for(let i=0;i<N;i++){
        const a=i*2.399+t*1.7,r=(.35+.65*((i*7)%N)/N)*(.3+u*1.1)
        p.set(cos(a)*r,.15+u*(.5+1.3*((i*5)%N)/N)-t*t*.5,sin(a)*r)
        s.setScalar((1-t)*(.6+.7*((i*3)%N)/N))
        gotas.setMatrixAt(i,m.compose(p,q,s))
      }
      gotas.instanceMatrix.needsUpdate=true
      gotas.material.opacity=1-t*t
    }
  }
}

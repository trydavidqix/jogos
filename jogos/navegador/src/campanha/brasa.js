import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

export async function carregarBrasa(){
  return criarBrasa(await new GLTFLoader().loadAsync('/bichos/brasa.glb'))
}

// O chão da arena é plano. Cada pata perde a sombra de contato ao levantar.
function apoio(g,scene){
  const patas=['GarraE','GarraD','GarraTrasE','GarraTrasD'].map(n=>scene.getObjectByName(n))
  const geo=new T.CircleGeometry(1,20).rotateX(-Math.PI/2)
  const cores=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*4),4)
  cores.setW(0,.76)
  geo.setAttribute('color',cores)
  const sombra=new T.InstancedMesh(geo,new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false
  }),patas.length)
  sombra.frustumCulled=false
  g.add(sombra)
  const p=new T.Vector3(),matriz=new T.Matrix4()
  return ()=>{
    for(let i=0;i<patas.length;i++){
      g.worldToLocal(patas[i].getWorldPosition(p))
      const raio=.18*(1-T.MathUtils.smoothstep(p.y,.05,.22))
      matriz.makeScale(raio,1,raio*1.22).setPosition(p.x,.004,p.z+.024)
      sombra.setMatrixAt(i,matriz)
    }
    sombra.instanceMatrix.needsUpdate=true
  }
}

// Uma só nuvem local. As fagulhas da boca acompanham o focinho até o disparo.
function fagulhas(g){
  const n=64,geo=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(3*n),3)
  const cor=new T.BufferAttribute(new Float32Array(3*n),3)
  geo.setAttribute('position',pos)
  geo.setAttribute('color',cor)
  const pontos=new T.Points(geo,new T.PointsMaterial({
    size:.037,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false
  }))
  pontos.frustumCulled=false
  g.add(pontos)
  return (t,boca,calor,jato)=>{
    for(let i=0;i<n;i++){
      const f=(t*(.68+.13*(i%5))+i*.618)%1,a=2.4*i+f*2
      const fogo=i>=24
      const raio=fogo?.035+f*.19:.13+.12*f
      const x=raio*Math.cos(a),y=raio*Math.sin(a)
      if(fogo)pos.setXYZ(i,boca.x+x,boca.y+y+f*(.19-jato*.36),boca.z+f*(.22+.65*jato))
      else pos.setXYZ(i,x,.89+f*.58,y+.4*Math.cos(i))
      const b=Math.sin(Math.PI*f)*(fogo?calor*1.32+2*jato:calor+.35)
      cor.setXYZ(i,b,.36*b,.055*b)
    }
    pos.needsUpdate=cor.needsUpdate=true
  }
}

export function criarBrasa({scene,animations}){
  const corpo=scene.getObjectByProperty('isSkinnedMesh',true)
  const material=corpo.material
  corpo.castShadow=corpo.receiveShadow=true
  corpo.frustumCulled=false
  const mixer=new T.AnimationMixer(scene)
  const tocar=nome=>mixer.clipAction(T.AnimationClip.findByName(animations,nome)).play()
  const repouso=tocar('Idle'),passo=tocar('Walk').setEffectiveWeight(0)
  mixer.update(0)
  scene.updateMatrixWorld(true)
  const ossos=['Dorso','Peito','Pescoco','Nuca','Cabeca'].map(nome=>scene.getObjectByName(nome))
  const base=ossos.map(osso=>osso.quaternion.clone())
  const [dorso,peito,pescoco,nuca,cabeca]=ossos
  const focinho=cabeca.worldToLocal(new T.Vector3(0,.69,.822))
  const boca=new T.Vector3(),v=new T.Vector3()
  // Somente as pontas das patas entram no cálculo de apoio durante a passada.
  const garras=[]
  for(let i=0;i<corpo.geometry.attributes.position.count;i++){
    if(corpo.getVertexPosition(i,v).applyMatrix4(corpo.matrixWorld).y<.045)garras.push(i)
  }

  function montar(g,o,cena){
    g.add(scene)
    const emitir=fagulhas(g)
    const luz=new T.PointLight(0xff6319,0,5)
    // Manter a luz na cena após a derrota evita recompilar os materiais.
    cena.add(luz)
    const sombrear=apoio(g,scene)
    let anterior,x=o.x,z=o.z,andar=0,preparo=0,impacto=0,queda=0
    g.rotation.y=o.angulo
    return t=>{
      if(!g.visible){luz.intensity=0;return}
      const dt=anterior==null?0:T.MathUtils.clamp(t-anterior,0,.1)
      anterior=t
      const velocidade=dt?Math.hypot(o.x-x,o.z-z)/dt:0
      x=o.x;z=o.z
      const giro=o.angulo-g.rotation.y
      g.rotation.y+=Math.atan2(Math.sin(giro),Math.cos(giro))*(1-Math.exp(-14*dt))
      const dano=o.brilho/.18
      g.scale.setScalar(o.escala*1.72*(o.vida?1:dano))

      const aviso=o.fase==='aviso',onda=o.golpe==='onda'
      const ataque=o.fase==='ataque'
      const tempo=ataque?o.duracao-o.relogio:0
      const golpe=ataque?1-T.MathUtils.smoothstep(tempo,.06,onda?.56:.31):0
      const suavizar=T.MathUtils.damp
      andar=suavizar(andar,Math.min(1,velocidade/2),12,dt)
      preparo=suavizar(preparo,aviso?1:0,aviso?3.5:23,dt)
      impacto=suavizar(impacto,golpe,25,dt)
      queda=suavizar(queda,o.fase==='atordoado'||!o.vida?1:0,13,dt)
      // Restaurar a pose do clipe antes da mistura evita acumular as rotações.
      for(let i=0;i<ossos.length;i++)ossos[i].quaternion.copy(base[i])
      repouso.setEffectiveWeight(1-andar)
      passo.setEffectiveWeight(andar).setEffectiveTimeScale(T.MathUtils.clamp(velocidade/3,.55,1.65))
      mixer.update(dt)
      for(let i=0;i<ossos.length;i++)base[i].copy(ossos[i].quaternion)

      // A onda ergue a cabeça antes de bater no chão. As brasas saem de uma
      // postura baixa, com o pescoço estendido na direção da mira.
      const arco=(onda?-.28:.14)*preparo+(onda?.38:-.13)*impacto+.34*queda
      dorso.rotateX(arco*.36)
      peito.rotateX(arco*.64)
      pescoco.rotateX(arco*.65-.23*dano)
      nuca.rotateX((onda?-.25:-.17)*preparo+.24*impacto+.17*queda)
      cabeca.rotateX(.21*impacto-.18*dano)
      cabeca.rotateZ(.32*queda+.055*Math.sin(t*2.7)*(1-preparo))
      scene.position.y=0
      g.updateMatrixWorld(true)
      if(andar>.01){
        let solo=Infinity
        for(const i of garras)solo=Math.min(solo,corpo.getVertexPosition(i,v).applyMatrix4(corpo.matrixWorld).y)
        scene.position.y=(g.position.y-solo)/g.scale.y
      }
      sombrear()
      g.worldToLocal(cabeca.localToWorld(boca.copy(focinho)))
      const calor=preparo*.8+impacto
      material.emissiveIntensity=2.1+.36*Math.sin(5*t)+3.6*calor+6*dano-1.1*queda
      material.color.setRGB(1+2*dano,1+1.6*dano,1+dano)
      g.localToWorld(luz.position.set(boca.x,boca.y*.72,boca.z*.8))
      luz.intensity=(4+12*calor+6*dano)*(o.vida?1:dano)
      emitir(t,boca,calor,onda?0:impacto)
    }
  }

  return {material,montar,liberar(){
    mixer.stopAllAction()
    mixer.uncacheRoot(scene)
    corpo.skeleton.dispose()
    for(const textura of new Set(Object.values(material).filter(v=>v?.isTexture))){
      textura.dispose()
      textura.image?.close?.()
    }
  }}
}

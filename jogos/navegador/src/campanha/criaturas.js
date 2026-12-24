import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {alturaRota} from '../mapa/relevo.js'
import {centroCorpo} from './confronto.js'
import {liberarVisao} from '../visual/materiais.js'

// Modelos prontos (fontes em CREDITOS.md). `tamanho` é a maior dimensão em
// metros já com a escala do inimigo. `golpe` é a fração do clipe de ataque em
// que a pancada acerta. Os clipes são procurados pelo fim do nome. `sobe` afasta
// do chão as asas de quem voa, `costas` vira um modelo feito ao contrário e
// `tomba` é quanto roda de lado ao cair do ar.
export const elenco={
  cervo:{tamanho:3.9,eixo:'y',parado:'Stand_Breathing_01',andar:'Run',passada:2.6,quadrupede:true,morte:'Death_Stand_R01'},
  lobisomem:{tamanho:3.3,eixo:'y',parado:'Idle',andar:'Run',passada:3.4,ataque:'Attack',golpe:.36},
  lobo:{arquivo:'lobisomem',tamanho:1.35,eixo:'y',parado:'Idle',andar:'Run',passada:1.8,ataque:'Attack',golpe:.36},
  crocodilo:{tamanho:3.3,eixo:'y',parado:'Idle_g',andar:'Run1_g',passada:3.2,ataque:'Lunge_g',golpe:.16},
  sombra:{arquivo:'pesadelo',tamanho:1.5,eixo:'y',parado:'Rest',andar:'Run',passada:2,ataque:'Attak',golpe:.45,brilho:.35},
  cogumelo:{tamanho:1.15,eixo:'x',parado:'idle',andar:'walking',passada:.8},
  dragao:{tamanho:8.4,eixo:'x',parado:'Flying',voa:true,sobe:.9,brilho:.85},
  leviata:{tamanho:4.6,eixo:'y',parado:'|ArmatureAction',voa:true,sobe:1.7,ritmo:2.5,tomba:1.4},
  vespa:{tamanho:1.25,eixo:'x',parado:'Flying',voa:true,ritmo:2,costas:true},
  espirito:{tamanho:1.3,eixo:'y',parado:'Take 001',flutua:.16}
}
// Quem aparece em cada região: chefe, sentinelas e a vigia que atira de longe.
export const papeis={
  2:{chefe:'cervo',guarda:'cogumelo',vigia:'espirito'},
  4:{chefe:'lobisomem',guarda:'lobo',vigia:'espirito'},
  5:{chefe:'leviata',guarda:'vespa',vigia:'espirito'},
  6:{chefe:'crocodilo',guarda:'vespa',vigia:'espirito'},
  7:{chefe:'dragao',guarda:'sombra',vigia:'espirito'}
}
export const papel=(i,o)=>papeis[i]?.[o.chefe?'chefe':o.tipo==='vigia'?'vigia':'guarda']
const arquivo=nome=>elenco[nome].arquivo??nome
const achar=(clipes,nome)=>nome&&(clipes.find(a=>a.name===nome)??clipes.find(a=>a.name.endsWith(nome)))

export async function carregarCriaturas(i){
  const l=new GLTFLoader(),modelos=new Map()
  const nomes=[...new Set(Object.values(papeis[i]).map(arquivo))]
  // Um modelo que falhe deixa só esse inimigo com o visual simples.
  await Promise.all(nomes.map(async nome=>{
    try{modelos.set(nome,await l.loadAsync('/bichos/'+nome+'.glb'))}
    catch(erro){console.warn(nome+' usará o visual simples',erro)}
  }))
  return criarCriaturas(i,modelos)
}

export function criarCriaturas(i,modelos){
  const texturas=new Set(),limpar=[]
  for(const {scene} of modelos.values())scene.traverse(m=>{
    if(!m.isMesh)return
    // As extensões físicas do ficheiro custam mais e não se notam aqui.
    if(m.material.isMeshPhysicalMaterial){
      const simples=new T.MeshStandardMaterial()
      T.MeshStandardMaterial.prototype.copy.call(simples,m.material)
      simples.defines={STANDARD:''}
      m.material=simples
    }
    for(const v of Object.values(m.material))if(v?.isTexture)texturas.add(v)
  })
  function para(o){
    const nome=papel(i,o),gltf=nome&&modelos.get(arquivo(nome))
    if(!gltf)return
    const ator=montar(elenco[nome],gltf,o)
    limpar.push(ator.liberar)
    return ator
  }
  return {para,liberar(){
    for(const f of limpar)f()
    for(const t of texturas){t.dispose();t.image?.close?.()}
  }}
}

function montar(ficha,gltf,o){
  const modelo=clone(gltf.scene),g=new T.Group(),materiais=new Map()
  let pele
  modelo.traverse(m=>{
    if(!m.isMesh)return
    if(!materiais.has(m.material))materiais.set(m.material,m.material.clone())
    m.material=materiais.get(m.material)
    m.castShadow=m.receiveShadow=true
    // Nas regiões escuras a pele devolve um pouco da própria cor.
    if(ficha.brilho&&m.material.map){
      m.material.emissiveMap=m.material.map
      m.material.emissive.set(0xffffff);m.material.emissiveIntensity=ficha.brilho
    }
    if(m.isSkinnedMesh){m.frustumCulled=false;pele??=m}
  })
  const mats=[...materiais.values()],base=mats.map(m=>m.color.clone())
  const mixer=new T.AnimationMixer(modelo)
  const acao=nome=>{
    const c=achar(gltf.animations,nome)
    return c&&mixer.clipAction(c).play().setEffectiveWeight(0)
  }
  const parado=acao(ficha.parado),andar=acao(ficha.andar),ataque=acao(ficha.ataque),morte=acao(ficha.morte)
  if(ataque)ataque.paused=true
  if(morte)morte.paused=true
  parado?.setEffectiveWeight(1).setEffectiveTimeScale(ficha.ritmo??1)
  mixer.update(0)
  if(ficha.costas)modelo.rotation.y=Math.PI
  modelo.updateMatrixWorld(true)
  const caixa=new T.Box3().setFromObject(modelo,true),t=caixa.getSize(new T.Vector3()),c=caixa.getCenter(new T.Vector3())
  const escala=ficha.tamanho/t[ficha.eixo]
  const fundo=t.z*escala/2,deitado=(ficha.tomba?t.x:t.y)*escala*.23
  const corpo=new T.Group()
  corpo.add(modelo);corpo.scale.setScalar(escala);g.add(corpo)
  // Os pés ficam no chão. Quem voa gira em torno do centro do corpo.
  const apoio=new T.Vector3(-c.x,-(ficha.voa?c.y:caixa.min.y),-c.z)
  modelo.position.add(apoio)
  // Alguns clipes levam o corpo para a frente. O jogo já trata do deslocamento,
  // por isso a bacia fica presa na vertical do inimigo.
  const ossos=pele?.skeleton.bones,bacia=ossos?.find(b=>/pelvis|hip|spine/i.test(b.name))??ossos?.find(b=>/^bone/i.test(b.name))
  const v=new T.Vector3(),origem=new T.Vector3(),livre=modelo.position.clone()
  if(bacia){g.updateMatrixWorld(true);origem.copy(corpo.worldToLocal(bacia.getWorldPosition(v)))}

  let antes,x=o.x,z=o.z,ritmo=0,luta=0,fim=0
  function mover(t,r){
    const dt=antes==null?0:T.MathUtils.clamp(t-antes,0,.1)
    antes=t
    const vel=dt?Math.hypot(o.x-x,o.z-z)/dt:0
    x=o.x;z=o.z
    fim=o.vida?0:fim+dt
    const duracao=morte?2.1:1.7
    g.visible=fim<duracao
    if(!g.visible)return
    const solo=alturaRota(r,o.x,o.z)
    g.position.set(o.x,ficha.voa?centroCorpo(o,r,t)+(ficha.sobe??0):solo+(ficha.flutua&&o.vida?ficha.flutua*(1.4+Math.sin(t*2.3+o.base.x)):0),o.z)
    const giro=o.angulo-g.rotation.y
    if(o.vida)g.rotation.y+=Math.atan2(Math.sin(giro),Math.cos(giro))*(dt?1-Math.exp(-12*dt):1)
    // Fica um momento caído e só depois encolhe.
    g.scale.setScalar(Math.max(.001,1-T.MathUtils.smoothstep(fim,morte?1.6:1.2,duracao)))
    // Sem clipe de queda, tomba de costas. Quem voa cai até ao chão.
    const cai=morte?0:Math.min(1,fim/.42)**2
    if(ficha.voa)g.position.y+=(solo+deitado-g.position.y)*cai

    const aviso=o.fase==='aviso',golpe=o.fase==='ataque',tonto=o.fase==='atordoado'
    const amortecer=T.MathUtils.damp
    ritmo=amortecer(ritmo,golpe&&!ataque&&o.golpe==='carga'?1:golpe||aviso||!o.vida?0:Math.min(1,vel/.7),10,dt)
    luta=amortecer(luta,o.vida&&(aviso||golpe)?1:0,golpe||aviso?14:6,dt)
    const queda=morte?Math.min(1,fim*8):0
    if(ataque){
      const d=ataque.getClip().duration
      // Prepara devagar durante o aviso e bate quando o sinal no chão fecha.
      if(aviso)ataque.time=d*ficha.golpe*(1-T.MathUtils.clamp(o.relogio/1.1,0,1))
      else if(golpe)ataque.time=Math.min(d*.98,ataque.time+dt*1.5)
      ataque.setEffectiveWeight(luta*(1-queda))
    }
    const solta=1-(ataque?luta:0)
    andar?.setEffectiveWeight(ritmo*solta*(1-queda)).setEffectiveTimeScale(T.MathUtils.clamp(vel/ficha.passada,.45,1.8))
    parado?.setEffectiveWeight((andar?1-ritmo:1)*solta*(1-queda)).setEffectiveTimeScale((ficha.ritmo??1)*(tonto?.35:1))
    if(morte){morte.setEffectiveWeight(queda);morte.time=Math.min(fim,morte.getClip().duration-.01)}
    mixer.update(dt*(1-cai))
    // Sem clipe de ataque, o corpo recua no aviso e avança na pancada.
    const inclina=ataque?0:aviso?-.3:golpe?.34:0
    corpo.rotation.x=cai?-(ficha.voa?.25:1.45)*cai:amortecer(corpo.rotation.x,inclina+(ficha.voa?.12*ritmo:0),12,dt)
    corpo.rotation.z=cai&&ficha.voa?(ficha.tomba??.5)*cai:amortecer(corpo.rotation.z,tonto?.22:0,9,dt)
    // Inclinar roda pelo meio do corpo: sobe o que as patas ou as costas iam enterrar.
    const seno=Math.sin(corpo.rotation.x)
    corpo.position.y=ficha.voa?0:fundo*(cai?-seno*.8:ficha.quadrupede?(seno<0?-seno*.9:seno*.35):0)
    if(bacia){
      modelo.position.copy(livre)
      modelo.updateMatrixWorld(true)
      corpo.worldToLocal(bacia.getWorldPosition(v)).sub(origem)
      if(queda<.01||!morte){modelo.position.x-=v.x;modelo.position.z-=v.z}
    }
    const dano=T.MathUtils.clamp(o.brilho/.18,0,1),pisca=aviso?.5+.5*Math.sin(t*18):0
    for(let i=0;i<mats.length;i++){
      const b=base[i]
      mats[i].color.setRGB(b.r*(1+3*dano+.9*pisca),b.g*(1+2.4*dano-.25*pisca),b.b*(1+1.2*dano-.35*pisca))
    }
  }
  return {grupo:g,mover,vestir(mapas){for(const m of mats)liberarVisao(m,mapas,false,22)},liberar(){
    mixer.stopAllAction();mixer.uncacheRoot(modelo)
    modelo.traverse(m=>m.skeleton?.dispose())
  }}
}

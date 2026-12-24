import {Group,Quaternion,Vector3} from 'three'

const CIMA=new Vector3(0,1,0)
const guardadas=new Map()
async function carregar(ficheiro){
  if(!guardadas.has(ficheiro))guardadas.set(ficheiro,import('three/addons/loaders/GLTFLoader.js')
    .then(({GLTFLoader})=>new GLTFLoader().loadAsync('/armas/'+ficheiro)).then(g=>g.scene)
    .catch(erro=>{guardadas.delete(ficheiro);throw erro}))
  return guardadas.get(ficheiro)
}

// Põe a arma na mão direita, com a mesma pega e a mesma direção da cana do modelo.
export function criarArmaNaMao(heroi){
  const mao=heroi.ossos('maoD'),cana=heroi.ossos('cana0')
  // A cana é um filho da mão: a direção dela serve de eixo para qualquer arma.
  const eixo=heroi.ossos('cana1').position.clone().applyQuaternion(cana.quaternion).normalize()
  // O punho fica no ponto da cana mais perto do meio dos dedos.
  const dedos=heroi.ossos('dedos2aD').position
  const pega=cana.position.clone().addScaledVector(eixo,dedos.clone().sub(cana.position).dot(eixo))
  const suporte=new Group()
  suporte.name='arma-na-mao'
  suporte.position.copy(pega)
  suporte.quaternion.copy(new Quaternion().setFromUnitVectors(CIMA,eixo))
  suporte.scale.setScalar(heroi.alturaOlhos*.85+.08)
  mao.add(suporte)
  let atual=null,peca=null,pedido=0
  return {
    eixo,
    get id(){return atual},
    async usar(arma){
      if(atual===arma.id)return
      atual=arma.id
      const n=++pedido
      // A mão fica vazia um instante, nunca com a arma errada.
      peca?.removeFromParent()
      peca=null
      let nova
      try{nova=(await carregar(arma.ficheiro)).clone()}
      catch(erro){console.error('A arma não carregou.',erro);return}
      if(n!==pedido)return
      peca=nova
      peca.traverse(o=>{if(o.isMesh)o.castShadow=true;o.layers.enable(2)})
      // O escudo segura-se de pé: a face fica virada para o inimigo.
      if(arma.tipo==='escudo')peca.rotation.y=Math.PI/2
      suporte.add(peca)
    },
    // Carrega antes as armas dos três espaços, para a troca ser imediata.
    preparar(armas){for(const a of armas)carregar(a.ficheiro).catch(()=>{})},
    mostrar(sim){suporte.visible=sim},
    // De onde saem a corda e os tiros.
    ponta(destino){
      const no=peca?.getObjectByName('ponta')
      return (no??suporte).getWorldPosition(destino)
    },
    desligar(){pedido++;suporte.removeFromParent()},
  }
}

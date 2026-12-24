import * as THREE from 'three'
import {teto} from './asa.js'
import {terreno,bloqueioMar} from '../mapa/relevo.js'
import {gruta,paredeGruta} from '../mapa/lugares.js'

const {exp,sin,cos,max}=Math

// Fixar a referência de cada comando impede que a órbita realimente o movimento.
export class Rumo {
  ler(entrada,az){
    const {x=0,z=0}=entrada
    const direcao=Math.atan2(x,z)
    if(!this.ativo || (z>0 && Math.abs(x)<.01 && Math.abs(this.anterior)>.1))this.base=az
    this.ativo=Math.hypot(x,z)>.01
    this.anterior=direcao
    return this.base
  }
}

// Câmera do mapa: segue a pé, persegue em voo, mostra rosto ou corpo e desvia de rochas.
// A órbita segue o rumo e mantém o zoom. A lente acompanha a órbita até o primeiro obstáculo.
export function criarSeguimento(camera,orbita,mundo,mov){
  // Ler a preferência só quando muda. Consultar a mídia depois de atualizar
  // o HUD a cada quadro pode forçar o navegador a recalcular os estilos.
  const media=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  let reduzir=!!media?.matches
  media?.addEventListener('change',e=>{reduzir=e.matches})
  const lente=camera.clone()
  const ant=new THREE.Vector3(),agora=new THREE.Vector3(),v=new THREE.Vector3()
  const olho=new THREE.Vector3(),destino=new THREE.Vector3()
  let elevacao=0,pouso=0
  let altura=mov.pos.y, curva=0, foco=null,automatico=false
  orbita.enableRotate=false
  orbita.enableZoom=false
  let recuoInicial=orbita.target.y-.87
  orbita.addEventListener('start',()=>{foco=null})

  function enquadrar(dt,heroi,tam){
    const rosto=foco==='rosto', chao=mov.piso(mov.pos.x,mov.pos.z)??mov.pos.y
    const y=chao+(rosto?heroi.alturaOlhos-.03:.58*tam), d=(rosto?1.15:4.3)*tam
    const f=new THREE.Vector3(sin(mov.angulo+.22),rosto?.04:.13,cos(mov.angulo+.32))
      .multiplyScalar(d).add(agora).setY(y+(rosto?.05:.5*tam))
    const k=1-exp(-6*dt)
    camera.position.lerp(f,k);orbita.target.lerp(v.set(agora.x,y,agora.z),k)
    if(camera.position.distanceTo(f)<.004) foco=null
  }
  function perseguir(dt,voo){
    const {x,y,z}=mov.pos, dist=(voo.distancia??6.9)+voo.velocidade*.084
    destino.set(x-sin(voo.rumo)*dist,y+(voo.altura??3.46)-voo.subida*.071,z-cos(voo.rumo)*dist)
    camera.position.lerp(destino,1-exp(-dt*5.2))
    orbita.target.set(x,y+(voo.distancia?.9:1.25),z)
    camera.lookAt(orbita.target)
    curva+=(-voo.banco*.28-curva)*(1-exp(-dt*5))
    camera.rotateZ(curva)
  }
  // Encurta o braço da câmera perto de rochas sem alterar o zoom escolhido.
  function obstaculoNaAgua({x,y,z}){
    return y<terreno(x,z)+(mov.submerso?.79:.28)||bloqueioMar(x,y,z,.23)||mundo.rocha?.(x,z,y-.22,y+.22)
  }
  function desviar(voando,dt){
    const {x,z}=mov.pos
    const naAgua=mov.nadando||mov.saidaRocha
    lente.copy(camera)
    olho.subVectors(camera.position,orbita.target)
    const comprimento=olho.length()
    for(let d=.42;d<comprimento;d+=.15){
      destino.copy(orbita.target).addScaledVector(olho,d/comprimento)
      const {x:a,y:b,z:c}=destino
      if(naAgua ? obstaculoNaAgua(destino) :
         mov.galeria ? mov.galeria.camera(a,b,c) :
         b<(voando?max(teto(a,c),mundo.copa(a,c)):mov.piso(a,c)??0)+.31 ||
         (!voando && ((gruta(x,z)&&(d>1.82||paredeGruta(a,c))) || (mundo.obstaculo(a,c)&&b<(mov.piso(a,c)??0)+3)))){
        lente.position.copy(orbita.target).addScaledVector(olho,max(.5,d-(naAgua?.16:.14))/comprimento)
        break
      }
    }
    // Na margem, subir a lente antes que o braço encurte até o chapéu.
    // Conferir o novo segmento para não passar pelo teto de uma saliência.
    if(naAgua&&!mov.submerso){
      const d=lente.position.distanceTo(orbita.target)
      const extra=1.95*(1-THREE.MathUtils.smoothstep(d,.6,2.4))
      elevacao=max(extra,elevacao*exp(-dt*7))
      if(elevacao>.005){
        olho.subVectors(lente.position,orbita.target)
        olho.y+=elevacao
        const n=Math.ceil(olho.length()/.12)
        for(let i=1;i<=n;i++){
          destino.copy(orbita.target).addScaledVector(olho,i/n)
          if(obstaculoNaAgua(destino))break
          if(i===n)lente.position.copy(destino)
        }
        lente.lookAt(orbita.target)
      }
    }else elevacao=0
    // Perto da parede, passe por cima do ombro em vez de enquadrar só a nuca.
    if(!voando && !mov.galeria && !mov.nadando && gruta(x,z)){
      const curto=1-THREE.MathUtils.smoothstep(lente.position.distanceTo(orbita.target),.58,1.56)
      if(curto>0){
        lente.position.y+=curto*.79
        lente.fov+=curto*16
        lente.updateProjectionMatrix()
      }
    }
    lente.updateMatrixWorld()
  }
  return {
    lente,
    get altura(){return altura},
    focar(nome){foco=nome},
    chegar(interior){
      foco=null;recuoInicial=elevacao=pouso=0
      const {x,y,z}=mov.pos
      altura=y
      ant.set(x,y,z)
      orbita.target.set(x,y+(interior?1.3:1.1),z)
      camera.position.set(x,y+(interior?2.16:1.82),z+(interior?4.05:2.85))
      orbita.update()
    },
    atualizar(dt,voo,heroi,tam){
      const {x,y,z}=mov.pos
      const aPe=!voo.ativo&&!mov.galeria&&!mov.nadando&&!mov.saidaRocha
      const suave=aPe&&reduzir
      // Na queda alta o alvo ainda vem de cima. Dissipar esse atraso sem
      // afundar abaixo dos pés, deslocar o zoom ou simular uma segunda queda.
      if(!aPe||suave||!mov.noChao)pouso=0
      else if(mov.impacto>7.4)pouso=1
      else if(pouso)pouso=pouso<.001?0:pouso*exp(-dt*9)
      altura+=((mov.noChao||voo.ativo||mov.nadando?y:y-.35)-altura)*(1-exp(-dt*(10-6*pouso)))
      agora.set(x,altura,z)
      v.subVectors(agora,ant);ant.copy(agora)
      camera.position.add(v);orbita.target.add(v)
      // O enquadramento panorâmico de chegada converge para o de caminhada.
      if(foco||voo.ativo) recuoInicial=0
      if(recuoInicial && (mov.velocidade>.05 || camera.position.distanceTo(orbita.target)<7)){
        const passo=recuoInicial*(1-exp(-dt*3))
        orbita.target.y-=passo
        camera.position.y-=passo
        recuoInicial-=passo
      }
      if(mov.velocidade>.06 || mov.nadando || voo.ativo || mov.estado==='andar' || mov.estado==='correr'){automatico=true;foco=null}
      if(foco&&!voo.ativo) enquadrar(dt,heroi,tam)
      if(voo.ativo) perseguir(dt,voo)
      else{
        curva=0
        if(automatico && !foco){
          const atual=Math.atan2(camera.position.x-x,camera.position.z-z)
          const delta=mov.angulo+Math.PI-atual
          // Não rodar 180 graus contra a pedra enquanto o menino troca de pé.
          const giro=aPe&&mov.agil.impulso?THREE.MathUtils.smoothstep(mov.tempo-mov.agil.impulso.inicio,.22,.68):1
          const ang=atual+Math.atan2(sin(delta),cos(delta))*(1-exp(-dt*6.8*giro))
          const r=Math.min(mov.galeria?4.3:8,Math.hypot(camera.position.x-x,camera.position.z-z))
          const fundo=mov.nadando?THREE.MathUtils.smoothstep(mov.imersao,.14,.94):0
          const alvo=mov.nadando?.78-.48*fundo:mov.galeria?1.3:mov.agil.modo&&!suave?.66:.96
          orbita.target.y+=(altura+alvo-orbita.target.y)*(1-exp(-dt*9))
          const subida=mov.nadando?THREE.MathUtils.lerp(.47*r,.76-.086*mov.vy,fundo):
            mov.galeria?.91:Math.min(3.2,.39*r)
          camera.position.y+=(orbita.target.y+subida-camera.position.y)*(1-exp(-dt*8))
          camera.position.x=x+sin(ang)*r
          camera.position.z=z+cos(ang)*r
        }
        orbita.update()
      }
      const abertura=voo.ativo?53+voo.velocidade*1.1:suave?51:51+mov.velocidade*1.25
      camera.fov+=(abertura-camera.fov)*(1-exp(-dt*5))
      camera.updateProjectionMatrix()
      desviar(voo.ativo&&!voo.chao,dt)
    }
  }
}

import * as THREE from 'three'
import {teto} from './asa.js'
import {terreno,bloqueioMar} from './relevo.js'
import {gruta,paredeGruta} from './lugares.js'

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
  const lente=camera.clone()
  const ant=new THREE.Vector3(),agora=new THREE.Vector3(),v=new THREE.Vector3()
  const olho=new THREE.Vector3(),destino=new THREE.Vector3()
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
    const {x,y,z}=mov.pos, dist=6.9+voo.velocidade*.084
    destino.set(x-sin(voo.rumo)*dist,y+3.46-voo.subida*.071,z-cos(voo.rumo)*dist)
    camera.position.lerp(destino,1-exp(-dt*5.2))
    orbita.target.set(x,y+1.25,z)
    camera.lookAt(orbita.target)
    curva+=(-voo.banco*.28-curva)*(1-exp(-dt*5))
    camera.rotateZ(curva)
  }
  // Encurta o braço da câmera perto de rochas sem alterar o zoom escolhido.
  function desviar(voando){
    const {x,z}=mov.pos
    lente.copy(camera)
    olho.subVectors(camera.position,orbita.target)
    const comprimento=olho.length()
    for(let d=.42;d<comprimento;d+=.15){
      destino.copy(orbita.target).addScaledVector(olho,d/comprimento)
      const {x:a,y:b,z:c}=destino
      if(mov.nadando ? b<terreno(a,c)+(mov.submerso?.79:.28)||bloqueioMar(a,b,c,.23)||mundo.rocha?.(a,c,b-.22,b+.22) :
         mov.galeria ? mov.galeria.camera(a,b,c) :
         b<(voando?max(teto(a,c),mundo.copa(a,c)):mov.piso(a,c)??0)+.31 ||
         (!voando && ((gruta(x,z)&&(d>1.82||paredeGruta(a,c))) || (mundo.obstaculo(a,c)&&b<(mov.piso(a,c)??0)+3)))){
        lente.position.copy(orbita.target).addScaledVector(olho,max(.5,d-.14)/comprimento)
        break
      }
    }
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
      foco=null;recuoInicial=0
      const {x,y,z}=mov.pos
      altura=y
      ant.set(x,y,z)
      orbita.target.set(x,y+(interior?1.3:1.1),z)
      camera.position.set(x,y+(interior?2.16:1.82),z+(interior?4.05:2.85))
      orbita.update()
    },
    atualizar(dt,voo,heroi,tam){
      const {x,y,z}=mov.pos
      altura+=((mov.noChao||voo.ativo||mov.nadando?y:y-.35)-altura)*(1-exp(-dt*10))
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
          const ang=atual+Math.atan2(sin(delta),cos(delta))*(1-exp(-dt*6.8))
          const r=Math.min(mov.galeria?4.3:8,Math.hypot(camera.position.x-x,camera.position.z-z))
          const fundo=mov.nadando?THREE.MathUtils.smoothstep(mov.imersao,.14,.94):0
          const alvo=mov.nadando?.78-.48*fundo:mov.galeria?1.3:.96
          orbita.target.y+=(altura+alvo-orbita.target.y)*(1-exp(-dt*9))
          const subida=mov.nadando?THREE.MathUtils.lerp(.47*r,.76-.086*mov.vy,fundo):
            mov.galeria?.91:Math.min(3.2,.39*r)
          camera.position.y+=(orbita.target.y+subida-camera.position.y)*(1-exp(-dt*8))
          camera.position.x=x+sin(ang)*r
          camera.position.z=z+cos(ang)*r
        }
        orbita.update()
      }
      camera.fov+=((voo.ativo?53+voo.velocidade*1.1:51+mov.velocidade*1.25)-camera.fov)*(1-exp(-dt*5))
      camera.updateProjectionMatrix()
      desviar(voo.ativo)
    }
  }
}

import * as THREE from 'three'
import {teto} from './asa.js'
import {terreno,bloqueioMar} from '../mapa/relevo.js'
import {gruta,paredeGruta} from '../mapa/lugares.js'

const {exp,sin,cos,max}=Math

const grau=Math.PI/180
const {clamp,lerp}=THREE.MathUtils
const diferenca=a=>Math.atan2(sin(a),cos(a))

// Nas ilhas, o comando acompanha a vista. O nado e o templo ainda têm
// câmeras que giram sozinhas e precisam fixar o referencial da passada.
export class Rumo {
  ler(entrada,az,livre=true){
    if(livre){this.ativo=false;return az}
    const {x=0,z=0}=entrada
    const direcao=Math.atan2(x,z)
    if(!this.ativo || (z>0 && Math.abs(x)<.01 && Math.abs(this.anterior)>.1))this.base=az
    this.ativo=Math.hypot(x,z)>.01
    this.anterior=direcao
    return this.base
  }
}

// O braço desejado fica separado da lente encurtada por uma pedra e das
// câmeras temporárias. Nenhuma delas altera o ângulo ou o zoom escolhidos.
export class VistaAPe{
  constructor(az=0){
    this.az=az
    this.inclinacao=27*grau
    this.distancia=5.1
    this.espera=this.ajuda=this.pausa=0
    this.clique=false
    this.arrasto=null
  }
  manual(){
    this.pausa=3
    this.espera=this.ajuda=0
    this.sairDoFoco=true
  }
  girar(dx,dy){
    this.manual()
    this.az-=dx
    this.inclinacao=clamp(this.inclinacao+dy,10*grau,62*grau)
  }
  centralizar(angulo){
    this.manual()
    this.az=angulo+Math.PI
    this.inclinacao=27*grau
  }
  ler(e,m,dt,livre,reduzir){
    const clique=!!e.centralizar
    if(livre){
      if(clique&&!this.clique)this.centralizar(m.angulo)
      if(e.olharX||e.olharY)this.girar(e.olharX*dt*2.35,-e.olharY*dt*1.55)
      this.pausa=max(0,this.pausa-dt)
      // Um pequeno ajuste por caminhada contínua, nunca uma órbita sem fim.
      if(reduzir||this.arrasto||this.pausa||!m.noChao||m.velocidade<.2||e.z<0||(!e.x&&!e.z)){
        this.espera=this.ajuda=0
      }else{
        this.espera+=dt
        if(this.espera>1.6){
          const passo=Math.min(3*grau*dt,12*grau-this.ajuda)
          const desvio=diferenca(m.angulo+Math.PI-this.az)
          if(Math.abs(desvio)<Math.PI*.55){
            const ajuste=clamp(desvio,-passo,passo)
            this.az+=ajuste
            this.ajuda+=Math.abs(ajuste)
          }
        }
      }
    }else{
      this.arrasto=null
      this.espera=this.ajuda=0
    }
    this.clique=clique
  }
  ligar(tela,livre){
    const janela=tela.ownerDocument.defaultView
    const soltar=()=>{this.arrasto=null}
    tela.addEventListener('contextmenu',e=>{if(livre())e.preventDefault()})
    tela.addEventListener('pointerdown',e=>{
      if(!livre()||(e.button!==0&&e.button!==2))return
      this.arrasto={id:e.pointerId,x:e.clientX,y:e.clientY,botao:e.button}
      tela.setPointerCapture(e.pointerId)
    })
    tela.addEventListener('pointermove',e=>{
      const a=this.arrasto
      if(!a||a.id!==e.pointerId)return
      if(!livre()||!(e.buttons&(a.botao===0?1:2))){soltar();return}
      const dx=e.clientX-a.x,dy=e.clientY-a.y
      // Mesmo limiar do clique curto de armas.js.
      if(!a.moveu&&Math.hypot(dx,dy)<6)return
      a.moveu=true
      a.x=e.clientX;a.y=e.clientY
      this.girar(dx*.0045,dy*.0035)
    })
    tela.addEventListener('pointerup',e=>{
      // Um arrasto que volta à origem também não é um clique de ataque.
      if(this.arrasto?.moveu&&livre())e.stopPropagation()
      soltar()
    })
    tela.addEventListener('pointercancel',soltar)
    tela.addEventListener('lostpointercapture',soltar)
    janela.addEventListener('blur',soltar)
    tela.addEventListener('wheel',e=>{
      if(!livre()||e.ctrlKey||!e.deltaY)return
      e.preventDefault()
      this.manual()
      const passo=e.deltaMode?Math.sign(e.deltaY)*100:clamp(e.deltaY,-240,240)
      this.distancia=clamp(this.distancia*exp(passo*.001),3.2,7.2)
    },{passive:false})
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
  const vista=new VistaAPe(Math.atan2(camera.position.x-orbita.target.x,camera.position.z-orbita.target.z))
  const ant=new THREE.Vector3(),agora=new THREE.Vector3(),v=new THREE.Vector3()
  const olho=new THREE.Vector3(),destino=new THREE.Vector3()
  let elevacao=0,pouso=0
  let altura=mov.pos.y, curva=0, foco=null,automatico=false
  let inicial=true, distanciaLivre=Infinity, subidaLivre=0, recorte=false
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
  }
  function acompanhar(dt,suave,heroi){
    const alvo=orbita.target
    const dx=camera.position.x-alvo.x,dz=camera.position.z-alvo.z
    const az=Math.atan2(dx,dz),r=Math.hypot(dx,dz)
    const elevacao=camera.position.y-alvo.y
    const k=inicial?1:1-exp(-dt*12)
    // Interpolar ângulos em vez de cortar caminho através do menino na meia-volta.
    const giro=diferenca(vista.az-az)
    const limite=dt*(suave?3:5)
    const a=inicial?vista.az:az+clamp(giro*(1-exp(-dt*18)),-limite,limite)
    const ang=lerp(Math.atan2(elevacao,r),vista.inclinacao,k)
    const d=lerp(Math.hypot(r,elevacao),vista.distancia,k)
    const mira=mov.agil.modo&&!suave?.69:clamp((heroi.alturaOlhos??.9)+.1,.78,1.3)
    alvo.y=lerp(alvo.y,altura+mira,inicial?1:1-exp(-dt*9))
    alvo.x=agora.x;alvo.z=agora.z
    camera.position.set(alvo.x+sin(a)*cos(ang)*d,alvo.y+sin(ang)*d,alvo.z+cos(a)*cos(ang)*d)
    inicial=false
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
  function pedra(x,y,z){
    return y<(mov.piso(x,z)??0)+.29 || mundo.rocha?.(x,z,y-.15,y+.15)
  }
  // Quando há pouco espaço atrás do menino, tentar ver por cima do ombro.
  // Validar o novo segmento inteiro, inclusive o teto, antes de levantar a lente.
  function levantar(livre,dt){
    const alvo=orbita.target
    const extra=2.65*(1-THREE.MathUtils.smoothstep(livre,.55,2.8))
    subidaLivre=max(extra,subidaLivre*exp(-dt*8))
    if(subidaLivre<.005)return
    olho.subVectors(lente.position,alvo)
    olho.y+=subidaLivre
    // Em uma quina, a linha inclinada pode entrar na parede. Recolher
    // somente a componente horizontal, preservando a direção do comando.
    for(let tentativa=0;tentativa<6;tentativa++){
      // Na última tentativa, quase vertical. Conservar uma projeção
      // horizontal mínima para não perder o azimute em lookAt.
      if(tentativa===5){olho.x*=.0001;olho.z*=.0001}
      const n=Math.ceil(olho.length()/.13)
      let i=1
      for(;i<=n;i++){
        destino.copy(alvo).addScaledVector(olho,i/n)
        const {x,y,z}=destino
        if(pedra(x,y,z)||mundo.obstaculo(x,z)||paredeGruta(x,z))break
      }
      if(i>n){
        lente.position.copy(destino)
        lente.lookAt(alvo)
        return
      }
      olho.x*=.45;olho.z*=.45
    }
  }
  // Algumas trilhas recortam o piso dentro da própria malha. Nelas não há
  // segmento livre a partir do alvo. O material já abre a linha de visão.
  function sairDaMalha(comprimento){
    const alvo=orbita.target
    for(let d=comprimento;d>=1.8;d-=.2){
      destino.copy(alvo).addScaledVector(olho,d/comprimento)
      if(!pedra(destino.x,destino.y,destino.z)&&!mundo.obstaculo(destino.x,destino.z)){
        lente.position.copy(destino)
        // Em uma trilha coberta, o arco da gruta pode ficar entre o
        // exterior da rocha e o menino. Deixar o arco fora do primeiro plano.
        if(gruta(destino.x,destino.z)){
          lente.near=max(lente.near,d-2.4)
          lente.updateProjectionMatrix()
        }
        return
      }
    }
    // Procurar a borda superior sem trocar o azimute.
    for(let y=.2;y<9.5;y+=.2){
      destino.copy(camera.position)
      destino.y+=y
      if(!pedra(destino.x,destino.y,destino.z)){
        lente.position.copy(destino)
        lente.lookAt(alvo)
        return
      }
    }
  }
  function desviar(voando,dt,aPe){
    const {x,z}=mov.pos
    const naAgua=mov.nadando||mov.saidaRocha
    lente.copy(camera)
    olho.subVectors(camera.position,orbita.target)
    const comprimento=olho.length()
    let livre=comprimento
    const interior=gruta(x,z)
    recorte=aPe&&!interior&&mundo.rocha?.(x,z,orbita.target.y-.1,orbita.target.y+.1)
    if(recorte){
      sairDaMalha(comprimento)
      lente.updateMatrixWorld()
      return
    }
    for(let d=.42,i=0;d<comprimento;d+=.15,i++){
      destino.copy(orbita.target).addScaledVector(olho,d/comprimento)
      const {x:a,y:b,z:c}=destino
      if(naAgua ? obstaculoNaAgua(destino) :
         mov.galeria ? mov.galeria.camera(a,b,c) :
         voando ? b<max(teto(a,c),mundo.copa(a,c))+.31 :
         (aPe?pedra(a,b,c):b<(mov.piso(a,c)??0)+.31) ||
         // A copa é mais larga que o tronco. Só aparar a parte externa
         // do braço, pois por baixo dos galhos há espaço para a câmera.
         (aPe && i%3===0 && d>3.6 && b>altura+2.25 && mundo.copa?.(a,c)>b+.1) ||
         (interior&&(d>1.82||paredeGruta(a,c))) || (mundo.obstaculo(a,c)&&b<(mov.piso(a,c)??0)+3)){
        livre=max(.5,d-(naAgua?.16:.14))
        break
      }
    }
    // Recolher de imediato e reabrir sem um salto ao passar por um tronco.
    if(aPe){
      if(distanciaLivre<livre)livre=lerp(distanciaLivre,livre,1-exp(-dt*10))
      distanciaLivre=livre
    }else {distanciaLivre=Infinity;subidaLivre=0}
    if(livre<comprimento)lente.position.copy(orbita.target).addScaledVector(olho,livre/comprimento)
    if(aPe&&!interior&&!foco)levantar(livre,dt)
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
    vista,
    liberarVisao(pes){
      if(recorte)pes.addScaledVector(lente.getWorldDirection(v),.85)
    },
    entrada(e,dt,livre){
      vista.ler(e,mov,dt,livre,reduzir)
      if(vista.sairDoFoco){foco=null;vista.sairDoFoco=false}
    },
    get altura(){return altura},
    focar(nome){foco=nome},
    chegar(interior){
      inicial=true;distanciaLivre=Infinity;subidaLivre=0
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
      // Filtrar o deslocamento lateral, sem acumular atraso em trocas de área.
      const k=aPe&&!inicial&&Math.hypot(x-ant.x,z-ant.z)<1 ? 1-exp(-dt*22) : 1
      agora.set(lerp(ant.x,x,k),altura,lerp(ant.z,z,k))
      v.subVectors(agora,ant);ant.copy(agora)
      camera.position.add(v);orbita.target.add(v)
      // O enquadramento panorâmico de chegada converge para o de caminhada.
      if(foco||voo.ativo||aPe) recuoInicial=0
      if(foco||!aPe)inicial=false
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
        if(aPe&&!foco)acompanhar(dt,suave,heroi)
        else if(automatico && !foco){
          const atual=Math.atan2(camera.position.x-x,camera.position.z-z)
          const delta=mov.angulo+Math.PI-atual
          const ang=atual+Math.atan2(sin(delta),cos(delta))*(1-exp(-dt*6.8))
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
      const abertura=voo.ativo?53+voo.velocidade*1.1:
        aPe&&!foco?44+(suave?0:mov.velocidade*1.25):51+mov.velocidade*1.25
      camera.fov+=(abertura-camera.fov)*(1-exp(-dt*5))
      camera.updateProjectionMatrix()
      desviar(voo.ativo&&!voo.chao,dt,aPe)
    }
  }
}

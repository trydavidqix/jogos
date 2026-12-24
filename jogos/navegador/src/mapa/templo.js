import {arcoBosque,galeria as g,juntoAoArco,eixo,portas,partidas} from './lugares.js'
import {pisoGaleria} from './relevo.js'

const distancia=(x,z)=>Math.hypot(x-g.roda.x,z-g.roda.z)
export class Mecanismo {
  giro=0
  ligado=false
  get aberta(){return this.giro===1}
  get descida(){
    const t=Math.max(0,(this.giro-.18)/.82)
    return t*t*(3-2*t)
  }
  passo(dt){
    if(this.ligado)this.giro=Math.min(1,this.giro+dt/2.5)
  }
  pertoDaRoda({x,z}){return distancia(x,z)<=2.25}
  acionar(x,z){
    if(!this.pertoDaRoda({x,z}) || this.ligado)return false
    this.ligado=true
    return true
  }
  piso(x,z){return pisoGaleria(x,z,this.aberta)}
  bloqueado(x,z){
    return Math.abs(x)>g.largura-.22 || z>g.inicio-.25 || z<g.mirante+.3 ||
      (Math.abs(x-g.roda.x)<1.17 && Math.abs(z-g.roda.z)<.65)
  }
  camera(x,y,z){
    return y<g.piso+.18 || y>7.5 || Math.abs(x)>3.7 || z>4.8 ||
      z<g.mirante-4 || (y<g.piso+2.35 && Math.abs(x-g.roda.x)<1 && Math.abs(z-g.roda.z)<.48)
  }
  retorno(z){
    if(z>g.margem+.25)return {x:0,z:g.margem+1.6}
    if(z<g.outra-.25)return {x:0,z:g.outra-1.6}
  }
  dica({x,z}){
    if(z>1.15)return 'F para voltar à Gruta das Correntes'
    if(!this.ligado)return this.pertoDaRoda({x,z})?'F para girar a roda':'A roda de madeira controla a ponte'
    if(!this.aberta)return 'A ponte está descendo…'
    if(z<g.mirante+2.6)return 'F para mergulhar na Catedral de Nácar'
    if(z<g.outra)return 'Mirante das Marés  ·  Siga em frente até o arco'
    return 'Atravesse a ponte ou retorne pelo arco da entrada'
  }
}

// O cenário de origem continua disponível até a primeira renderização do destino.
export function criarPassagem({mov,mapas,cena,seguimento,preparar,atravessou=()=>{},importar=()=>import('./galeria.js')}){
  const mecanismo=new Mecanismo()
  const nevoa=document.createElement('div')
  nevoa.id='nevoa'
  nevoa.hidden=true
  document.body.append(nevoa)
  let galeria,carregando,fase='',tempo=0,tentou=false,falhou=false
  function carregar(){
    if(!carregando && !galeria){
      carregando=importar().then(({criarGaleria})=>{
        galeria=criarGaleria(mapas,cena.environment)
      }).catch(erro=>{
        console.warn('Não foi possível preparar a galeria.',erro)
      }).finally(()=>{carregando=null})
    }
    return carregando
  }
  function iniciar(){
    if(fase || !mov.noChao)return
    falhou=false
    if(!mov.galeria)carregar()
    preparar()
    fase='cobrir';tempo=0
    nevoa.style.opacity='0'
    nevoa.hidden=false
  }
  function trocar(){
    if(mov.galeria && mov.pos.z<g.mirante+2.6 && mecanismo.aberta){
      mov.mergulharEm(portas[0],partidas.get('recife'))
      atravessou()
    }else if(mov.galeria){
      const z=arcoBosque.z
      mov.mudarArea(null,{x:eixo(-1,z),z},Math.PI)
    }else if(galeria){
      mov.mudarArea(mecanismo,g.entrada,Math.PI)
    }else{
      falhou=true
    }
    seguimento.chegar(!!mov.galeria)
    fase='revelar';tempo=0
  }
  return {
    carregar,
    get ocupada(){return !!fase},
    get interior(){return galeria},
    iniciar,
    passo(dt,e,voando){
      const {x,z}=mov.pos
      if(!tentou && !mov.galeria && !voando && Math.hypot(x-arcoBosque.x,z-arcoBosque.z)<5 && !fase){
        tentou=true;carregar()
      }
      if(!voando && e.pescar && mov.noChao && !fase){
        if(mov.galeria){
          if(z>1.15 || (z<g.mirante+2.6 && mecanismo.aberta))iniciar()
          else mecanismo.acionar(x,z)
        }else if(juntoAoArco(x,z))iniciar()
      }
      if(!fase){
        if(mov.galeria)mecanismo.passo(dt)
        return
      }
      tempo+=dt
      const t=Math.min(1,tempo/.68)
      nevoa.style.opacity=String(fase==='revelar'?1-t:t)
      if(t<1)return
      if(fase==='revelar'){fase='';nevoa.hidden=true}
      else if(!carregando || tempo>8)trocar()
    },
    dica(){
      if(fase)return ''
      if(mov.galeria)return mecanismo.dica(mov.pos)
      if(juntoAoArco(mov.pos.x,mov.pos.z))return falhou?'A passagem não abriu. F para tentar novamente':'F para entrar no Templo das Marés'
    }
  }
}

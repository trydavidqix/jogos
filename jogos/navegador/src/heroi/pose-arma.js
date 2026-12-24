import {MathUtils} from 'three'
import {criarArticulacao} from './articula.js'

const {PI,sin}=Math
const {smoothstep}=MathUtils
// Direções em metros do corpo: x para a direita dele, y para cima, z em frente.
// armar: puxar atrás. bater: o fim do golpe. Cada linha: braço, antebraço, arma.
const GOLPES={
  estocada:{armar:[[.6,-.55,-.7],[.2,-.05,1],[0,.06,1]],bater:[[.2,-.02,1],[-.05,.02,1],[-.04,.02,1]],torce:.55,curva:.16},
  varrer:{armar:[[.95,.1,-.35],[.7,.6,-.4],[.8,.55,-.35]],bater:[[-.35,-.1,1],[-.7,-.05,.8],[-.85,.02,.6]],torce:.75,curva:.1},
  martelo:{armar:[[.35,1,-.15],[.05,.8,-.7],[.05,.45,-1]],bater:[[.1,-.45,1],[-.1,-.6,1],[0,-.45,1]],torce:.3,curva:.42},
  atirar:{armar:[[.6,.75,-.45],[.25,.9,-.5],[.1,.75,-.8]],bater:[[.15,.12,1],[0,.05,1],[0,.12,1]],torce:.5,curva:.2},
  mirar:{armar:[[.35,-.2,1],[.05,.1,1],[0,.04,1]],bater:[[.4,-.1,.85],[.1,.28,1],[0,.16,1]],torce:.18,curva:-.04},
  fisga:{armar:[[.3,-.05,1],[.05,.05,1],[0,1,.12]],bater:[[.3,-.05,1],[.05,.02,1],[0,1,.2]],torce:.35,curva:0},
  escudar:{armar:[[.5,-.5,.35],[-.3,.1,1],[0,1,.1]],bater:[[.15,-.2,1],[-.45,.15,1],[0,1,.1]],torce:.2,curva:.12},
  girar:{armar:[[.8,.1,.2],[.7,.1,.5],[.6,.1,.8]],bater:[[.9,.1,.4],[.9,.1,.4],[.9,.1,.4]],torce:0,curva:.05},
}
const estilo=(tipo,modo,nivel)=>({
  cana:modo==='forte'?'atirar':'varrer',arpao:'mirar',lanca:modo==='forte'?'atirar':'estocada',
  tridente:'estocada',rede:modo==='forte'?'atirar':'varrer',
  ancora:modo==='forte'&&nivel>1?'girar':'martelo',estilingue:'fisga',
  bolhas:'mirar',lanca_agua:'mirar',baiacu:'atirar',gancho:'atirar',remo:'varrer',escudo:'escudar',
})[tipo]??'estocada'

// Golpes das armas, somados à animação do herói. `golpe` vem de `criarArmas`.
export function criarPoseArma(heroi,eixo){
  const corpo=criarArticulacao(heroi,30)
  const {tronco,peito,pescoco,lados,inclinar,apontar}=corpo
  const esquerdo=lados[0],direito=lados[1]
  const mao=corpo.junta('maoD')
  let peso=0,ultimo=null,batida=0
  function animar(golpe,dt){
    if(golpe)ultimo=golpe
    peso+=((golpe?1:0)-peso)*(1-Math.exp(-dt*(golpe?30:11)))
    if(peso<.01){peso=0;batida=0;corpo.esquecer();return}
    const {tipo,modo,nivel,fase,progresso}=ultimo
    const nome=estilo(tipo,modo,nivel),g=GOLPES[nome]
    corpo.guardar()
    // 0 armado, 1 batido. As fases vindas das regras mandam no tempo.
    if(golpe)batida=fase==='preparacao'?0:fase==='acerto'||fase==='voo'&&progresso<1?Math.max(batida,smoothstep(progresso,0,.7)):1
    const b=batida,puxa=golpe&&(fase==='puxando'||fase==='retorno')?1:0
    const arma=(i,k)=>g.armar[i][k]+(g.bater[i][k]-g.armar[i][k])*b
    const torce=g.torce*(1-2*b)*peso
    inclinar(tronco,(g.curva*(2*b-1)-.22*puxa)*peso,-torce*.5)
    inclinar(peito,(g.curva*(2*b-1)*.6-.12*puxa)*peso,-torce*.6)
    inclinar(pescoco,-g.curva*(2*b-1)*peso,torce*.9)
    // O golpe passa por fora do corpo, não através dele.
    const arco=nome==='varrer'?sin(PI*b)*.9:0
    const {braco,manga,cotovelo}=direito
    apontar(braco,-arma(0,0)-arco*.2,arma(0,1),arma(0,2)+arco-.5*puxa,peso,manga)
    apontar(cotovelo,-arma(1,0)-arco*.2,arma(1,1)+.3*puxa,arma(1,2)+arco,peso)
    apontar(mao,-arma(2,0)-arco*.3,arma(2,1),arma(2,2)+arco,peso,null,eixo)
    if(nome==='fisga'){
      // A mão esquerda estica o elástico até à cara e larga.
      const estica=1-b
      apontar(esquerdo.braco,.75-.4*estica,-.25,.35+.55*b,peso,esquerdo.manga)
      apontar(esquerdo.cotovelo,-.75,.35,.45+.3*b,peso)
    }else if(nome==='mirar'||nome==='martelo'){
      // As duas mãos seguram o peso.
      apontar(esquerdo.braco,.1,arma(0,1)-.12,Math.max(.25,arma(0,2)),peso,esquerdo.manga)
      apontar(esquerdo.cotovelo,-.5,arma(1,1),Math.max(.3,arma(1,2)),peso)
    }else{
      apontar(esquerdo.braco,.8,-.5,.5-1.1*b,.75*peso,esquerdo.manga)
      apontar(esquerdo.cotovelo,.25,-.1,.9-.6*b,.6*peso)
    }
    corpo.limitar(dt)
    if(nome==='girar'&&golpe&&fase==='girando')heroi.modelo.rotation.y+=2*PI*progresso
  }
  return {animar,restaurar:corpo.restaurar}
}

import {Euler,MathUtils,Quaternion,Vector3} from 'three'
import {suave} from '../mapa/relevo.js'

const {cos,exp,min,PI}=Math
const {clamp}=MathUtils
const pulso=(t,pico,fim)=>suave(0,pico,t)*(1-suave(pico,fim,t))

// Sobrepõe a pose depois do mixer. Nunca grava o ajuste no próximo quadro,
// nem na posição usada para colisões, som ou câmera.
export function criarPoseForte(heroi){
  const modelo=heroi.modelo,lista=[]
  const pai=new Quaternion(),giro=new Quaternion(),angulos=new Euler()
  const atual=new Vector3(),alvo=new Vector3()
  function junta(nome){
    const osso=heroi.ossos(nome)
    const limite=/^(tronco|peito|pescoco)/.test(nome)?9:/^(coxa|perna|pe)/.test(nome)?19:14
    lista.push({osso,antes:new Quaternion(),anterior:new Quaternion(),limite})
    return osso
  }
  const tronco=junta('tronco'),peito=junta('peito'),pescoco=junta('pescoco')
  const lados=['E','D'].map((l,i)=>({
    s:i?-1:1,braco:junta('braco'+l),manga:junta('giro'+l),cotovelo:junta('antebraco'+l),
    coxa:junta('coxa'+l),joelho:junta('perna'+l),pe:junta('pe'+l)
  }))
  let ativo=false,ultimo,ritmo=0,curva=0,partida=0,lado=1,forca=0,pouso=-Infinity
  let anterior=false,alturaOriginal=0
  function restaurar(){
    if(!ativo)return
    modelo.position.y=alturaOriginal
    for(const {osso,antes} of lista)osso.quaternion.copy(antes)
    ativo=false
  }
  function base(osso){
    pai.identity()
    for(let o=osso.parent;o&&o!==modelo;o=o.parent)pai.premultiply(o.quaternion)
    return pai
  }
  function inclinar(osso,x,y=0,z=0){
    base(osso)
    giro.setFromEuler(angulos.set(x,y,z,'YXZ')).multiply(pai).premultiply(pai.invert())
    osso.quaternion.premultiply(giro)
  }
  // O eixo Y local aponta para a articulação seguinte. Só muda sua direção,
  // mantendo a torção do clipe e o comprimento dos membros em cada idade.
  function apontar(osso,x,y,z,peso,manga){
    if(peso<=0)return
    alvo.set(x,y,z).normalize().applyQuaternion(base(osso).invert())
    atual.set(0,1,0).applyQuaternion(osso.quaternion)
    giro.setFromUnitVectors(atual,alvo)
    giro.slerp(pai.identity(),1-peso)
    osso.quaternion.premultiply(giro)
    if(manga)manga.quaternion.premultiply(giro)
  }
  function alturaPe(pe){
    atual.set(0,0,0)
    for(let o=pe;o&&o!==modelo;o=o.parent)atual.applyQuaternion(o.quaternion).add(o.position)
    return atual.y
  }
  function apoio(){return min(alturaPe(lados[0].pe),alturaPe(lados[1].pe))}
  function animar(m,dt,virada,nome,aterrou){
    const forte=m.galeria.forte,t=m.tempo
    if(ultimo!==forte){
      ultimo=forte
      anterior=false
      ritmo=curva=partida=forca=0;pouso=-Infinity
    }
    const corrida=nome==='correr'?suave(m.andar,m.correr*1.15,m.velocidade):0
    const k=1-exp(-dt*14)
    ritmo+=(corrida-ritmo)*k
    curva+=(clamp(virada*.036,-.32,.32)*corrida-curva)*k
    partida+=(clamp(m.acelera/(m.correr*8),-1,1)*corrida-partida)*k
    const fase=heroi.acoes.correr.time/heroi.duracao('correr')
    const passo=cos(2*PI*(fase+.055))
    const tempoQ=t-forte.inicioArrancada
    if(tempoQ<=dt+.0001)lado=passo>=0?1:-1
    const arranque=suave(0,.065,tempoQ)*(1-suave(.13,.29,tempoQ))
    const voo=nome==='saltar'&&!m.emRecuo
    const arco=voo?m.fracaoSalto:0
    const ar=suave(0,.19,arco)*(1-suave(.69,.98,arco))
    const duplo=voo&&!forte.duplo?ar:0
    if(aterrou>0){
      pouso=t
      forca=suave(2,10,aterrou)
    }
    const impacto=m.noChao?forca*pulso(t-pouso,.066,.235):0
    if(ritmo<.001&&!ar&&!arranque&&!impacto&&Math.abs(curva)<.001){
      anterior=false
      return
    }
    alturaOriginal=modelo.position.y
    for(const {osso,antes} of lista)antes.copy(osso.quaternion)
    ativo=true

    const correr=ritmo*(1-arranque)*(1-ar)
    const inclina=.105*correr+.075*partida+.43*arranque+.18*impacto+.12*ar+.16*duplo
    const torcao=.086*correr*passo+.15*lado*arranque+.16*ar-.32*duplo
    inclinar(tronco,.56*inclina,.55*torcao,-.32*curva)
    inclinar(peito,.44*inclina,.45*torcao,-.19*curva)
    inclinar(pescoco,-.78*inclina,-.79*torcao,.46*curva)
    const plantar=m.noChao
    const antes=plantar?apoio():0
    for(const {s,braco,manga,cotovelo,coxa,joelho,pe} of lados){
      // Braço oposto ao joelho. Abrir os cotovelos ao preparar a aterrissagem.
      const balanco=s*passo
      apontar(braco,s*.38,-.86,-.92*balanco,.36*correr,manga)
      apontar(cotovelo,s*.05,.03-.72*balanco,1,.46*correr)
      if(ar){
        const frente=forte.duplo?s:-s
        const abre=suave(.36,.8,arco)
        apontar(braco,s*(.42+.54*abre),-.54+.35*abre,-.93*frente,.82*ar,manga)
        apontar(cotovelo,s*.28,-.04-.62*frente,.85,.85*ar)
        apontar(coxa,s*.18,frente>0?-.3:-.92,frente>0?1:-.28,.82*ar)
        apontar(joelho,s*.12,frente>0?-.9:-.34,frente>0?-.45:-1,.8*ar)
        apontar(pe,s*.08,-.88,frente>0?.92:.36,.6*ar)
      }
      if(arranque){
        const frente=s*lado
        apontar(braco,s*.39,-.62,-1.15*frente,arranque,manga)
        apontar(cotovelo,s*.14,frente>0?-.72:.65,frente>0?-.48:.86,arranque)
        apontar(coxa,s*.16,frente>0?-.47:-.92,frente>0?1:-.55,arranque)
        apontar(joelho,s*.09,frente>0?-.88:-.38,frente>0?-.46:-1,arranque)
        apontar(pe,s*.1,-.82,frente>0?.92:.36,arranque)
      }
      if(impacto){
        inclinar(coxa,-.21*impacto)
        inclinar(joelho,.39*impacto)
        inclinar(pe,-.18*impacto)
      }
    }
    // O segundo impulso reinicia o clipe de salto. A pose atravessa a troca
    // de perna sem teletransportar os braços, independentemente do FPS.
    for(const elo of lista){
      const q=elo.osso.quaternion
      if(anterior){
        const distancia=elo.anterior.angleTo(q)
        const limite=elo.limite*dt
        if(distancia>limite)q.slerp(elo.anterior,1-limite/distancia)
      }
      elo.anterior.copy(q)
    }
    anterior=true
    if(plantar)modelo.position.y+=antes-apoio()
  }
  return {animar,restaurar}
}

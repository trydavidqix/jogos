import {Euler,Quaternion,Vector3} from 'three'

// Ferramentas das poses que se somam ao mixer. Guardam a pose limpa e devolvem-na
// antes do quadro seguinte: nada aqui passa para a animação, a física ou a câmera.
export function criarArticulacao(heroi,rapidez=14){
  const modelo=heroi.modelo,lista=[]
  const pai=new Quaternion(),giro=new Quaternion(),angulos=new Euler()
  const atual=new Vector3(),alvo=new Vector3()
  function junta(nome){
    const osso=heroi.ossos(nome)
    const perna=/^(coxa|perna|pe[DE])/.test(nome)
    const limite=/^(tronco|peito|pescoco)/.test(nome)?9:perna?19:rapidez
    lista.push({osso,antes:new Quaternion(),anterior:new Quaternion(),perna,limite})
    return osso
  }
  const coluna={tronco:junta('tronco'),peito:junta('peito'),pescoco:junta('pescoco')}
  const lados=['E','D'].map((l,i)=>({
    s:i?-1:1,braco:junta('braco'+l),manga:junta('giro'+l),cotovelo:junta('antebraco'+l),
    coxa:junta('coxa'+l),joelho:junta('perna'+l),pe:junta('pe'+l)
  }))
  function base(osso){
    pai.identity()
    for(let o=osso.parent;o&&o!==modelo;o=o.parent)pai.premultiply(o.quaternion)
    return pai
  }
  let ativo=false,anterior=false,alturaOriginal=0
  return {
    ...coluna,lados,junta,
    guardar(){
      alturaOriginal=modelo.position.y
      for(const {osso,antes} of lista)antes.copy(osso.quaternion)
      ativo=true
    },
    restaurar(){
      if(!ativo)return
      modelo.position.y=alturaOriginal
      for(const {osso,antes} of lista)osso.quaternion.copy(antes)
      ativo=false
    },
    inclinar(osso,x,y=0,z=0){
      base(osso)
      giro.setFromEuler(angulos.set(x,y,z,'YXZ')).multiply(pai).premultiply(pai.invert())
      osso.quaternion.premultiply(giro)
    },
    // O eixo Y local (ou `eixo`) aponta para a articulação seguinte. Só muda sua direção,
    // mantendo a torção do clipe e o comprimento dos membros em cada idade.
    apontar(osso,x,y,z,peso,manga,eixo){
      if(peso<=0)return
      alvo.set(x,y,z).normalize().applyQuaternion(base(osso).invert())
      if(eixo)atual.copy(eixo)
      else atual.set(0,1,0)
      atual.applyQuaternion(osso.quaternion)
      giro.setFromUnitVectors(atual,alvo)
      giro.slerp(pai.identity(),1-peso)
      osso.quaternion.premultiply(giro)
      if(manga)manga.quaternion.premultiply(giro)
    },
    // Altura de um osso em relação aos pés do modelo.
    altura(osso){
      atual.set(0,0,0)
      for(let o=osso;o&&o!==modelo;o=o.parent)atual.applyQuaternion(o.quaternion).add(o.position)
      return atual.y
    },
    // A troca de pose nunca teletransporta os membros, seja qual for o FPS.
    limitar(dt, pesApoiados=false){
      for(const elo of lista){
        const q=elo.osso.quaternion
        // O apoio já foi resolvido no chão. Filtrar de novo arrasta os pés.
        if(anterior && !(pesApoiados && elo.perna)){
          const distancia=elo.anterior.angleTo(q),limite=elo.limite*dt
          if(distancia>limite)q.slerp(elo.anterior,1-limite/distancia)
        }
        elo.anterior.copy(q)
      }
      anterior=true
    },
    esquecer(){anterior=false},
  }
}

import {Quaternion,Vector3} from 'three'
import {criarArticulacao} from './articula.js'

// Sentado com as mãos ao volante. O quadril fica no banco e o corpo segue a inclinação dele.
export function criarPoseSentado(heroi){
  const modelo=heroi.modelo,corpo=criarArticulacao(heroi)
  const {tronco,peito,pescoco,lados,inclinar,apontar}=corpo
  const lugar=new Vector3(),giro=new Quaternion(),desce=new Vector3()
  let vira=0
  return {
    restaurar:corpo.restaurar,
    // `curva` de -1 (direita) a 1 (esquerda).
    animar(assento,dt,curva=0){
      if(!assento){corpo.esquecer();vira=0;return}
      vira+=(curva-vira)*(1-Math.exp(-dt*9))
      corpo.guardar()
      inclinar(tronco,-.06,.05*vira,-.1*vira)
      inclinar(peito,.12,.08*vira)
      inclinar(pescoco,-.05,.28*vira)
      for(const {s,braco,manga,cotovelo,coxa,joelho,pe} of lados){
        apontar(coxa,s*.2,.1,1,1)
        apontar(joelho,s*.06,-.95,.5,1)
        apontar(pe,s*.06,-.35,1,.9)
        apontar(braco,s*.34,-.72,.72+.12*s*vira,1,manga)
        apontar(cotovelo,-s*.12,.22-.22*s*vira,1,1)
      }
      corpo.limitar(dt)
      assento.updateWorldMatrix(true,false)
      assento.matrixWorld.decompose(lugar,giro,desce)
      modelo.quaternion.copy(giro)
      modelo.position.copy(lugar).addScaledVector(desce.set(0,1,0).applyQuaternion(giro),-corpo.altura(lados[0].coxa)*modelo.scale.y)
    },
  }
}

import {MathUtils} from 'three'
import {criarArticulacao} from './articula.js'

const {cos,exp,PI,sin}=Math
const {lerp,smoothstep}=MathUtils

// Arrancada, deslize e rolamento do mapa aberto, somados às animações do herói.
export function criarPoseAgil(heroi){
  const modelo=heroi.modelo,corpo=criarArticulacao(heroi)
  const {tronco,peito,pescoco,lados,inclinar,apontar}=corpo
  const quadril=lados[0].coxa
  const apoio=()=>Math.min(corpo.altura(lados[0].pe),corpo.altura(lados[1].pe))
  let corrida=0,deslize=0
  function animar(m,dt){
    const {modo,correndo,progresso,lado}=m.agil
    const k=1-exp(-dt*15)
    corrida+=(+(correndo&&m.noChao)-corrida)*k
    deslize+=(+(modo==='deslizar')-deslize)*(1-exp(-dt*(modo?20:13)))
    const rolo=modo==='rolar'?smoothstep(progresso,0,.2)*(1-smoothstep(progresso,.72,1)):0
    if(corrida<.002&&deslize<.002&&modo!=='rolar'){
      corpo.esquecer()
      return
    }
    corpo.guardar()
    const passo=cos(2*PI*(heroi.acoes.correr.time/heroi.duracao('correr')+.055))
    const c=corrida*(1-deslize),d=deslize*(1-rolo)
    // Em corrida o tronco vai à frente; a deslizar, reclina e a cabeça olha em frente.
    inclinar(tronco,.2*c-.42*d+.62*rolo,.06*c*passo+.2*d*lado)
    inclinar(peito,.13*c-.2*d+.55*rolo,.05*c*passo+.12*d*lado)
    inclinar(pescoco,-.24*c+.46*d+.5*rolo,-.09*c*passo-.28*d*lado)
    const antes=corpo.altura(quadril),solo=apoio()
    for(const {s,braco,manga,cotovelo,coxa,joelho,pe} of lados){
      const b=s*passo
      apontar(braco,s*.42,-.8,-1.15*b,.55*c,manga)
      apontar(cotovelo,s*.02,.12-.85*b,1,.6*c)
      if(d>0){
        // Uma perna esticada à frente, a outra dobrada; um braço atrás a equilibrar.
        const guia=s===lado
        apontar(coxa,s*.2,guia?-.16:.12,1,d)
        apontar(joelho,s*(guia?.08:-.25),guia?-.2:-1,guia?1:-.35,d)
        apontar(pe,s*.1,guia?.35:-.5,1,.8*d)
        apontar(braco,s*(guia?.75:.95),guia?-.25:-.35,guia?.75:-.8,d,manga)
        apontar(cotovelo,s*(guia?.15:.7),guia?.35:-.6,guia?1:-.45,d)
      }
      if(rolo>0){
        apontar(coxa,s*.16,.42,1,rolo)
        apontar(joelho,s*.1,-1,-.12,rolo)
        apontar(pe,s*.08,-.7,.7,rolo)
        apontar(braco,s*.45,-.55,.85,rolo,manga)
        apontar(cotovelo,-s*.5,-.35,.8,rolo)
      }
    }
    corpo.limitar(dt)
    if(d>0)modelo.position.y-=d*(antes-heroi.alturaOlhos*.17)
    if(modo==='rolar'){
      // Volta completa à volta do meio do corpo encolhido, e não dos pés.
      const a=2*PI*smoothstep(progresso,0,.94)
      // De pé, os pés tocam o chão; de lado o corpo encolhido é mais fino; de cabeça
      // para baixo o chapéu pede mais altura.
      const olhos=heroi.alturaOlhos,meio=olhos*.56,vira=cos(a)
      const raio=vira>0?lerp(olhos*.37,meio+solo-apoio(),vira):olhos*lerp(.37,.74,vira*vira)
      modelo.position.y+=raio-meio*cos(a)
      modelo.position.x-=sin(m.angulo)*meio*sin(a)
      modelo.position.z-=cos(m.angulo)*meio*sin(a)
      modelo.rotation.set(a,m.angulo,0,'YXZ')
    }
  }
  return {animar,restaurar:corpo.restaurar}
}

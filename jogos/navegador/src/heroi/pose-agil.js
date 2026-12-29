import {MathUtils} from 'three'
import {criarArticulacao} from './articula.js'

const {cos,exp,PI,sin}=Math
const {lerp,smoothstep}=MathUtils

// Arrancada, deslize, rolamento, escalada e golfinho do mapa aberto, somados às animações do herói.
export function criarPoseAgil(heroi){
  const modelo=heroi.modelo,corpo=criarArticulacao(heroi)
  const {tronco,peito,pescoco,lados,inclinar,apontar}=corpo
  const quadril=lados[0].coxa
  const apoio=()=>Math.min(corpo.altura(lados[0].pe),corpo.altura(lados[1].pe))
  let corrida=0,deslize=0,mergulho=0
  function animar(m,dt){
    const {modo,correndo,progresso,lado}=m.agil
    const k=1-exp(-dt*15)
    corrida+=(+(correndo&&m.noChao)-corrida)*k
    deslize+=(+(modo==='deslizar')-deslize)*(1-exp(-dt*(modo?20:13)))
    const rolo=modo==='rolar'?smoothstep(progresso,0,.2)*(1-smoothstep(progresso,.72,1)):0
    const sobe=modo==='trepar',passa=modo==='passar',peixe=modo==='golfinho'
    mergulho=peixe?Math.min(1,mergulho+dt/.09):0
    const tempo=m.agil.impulso?m.tempo-m.agil.impulso.inicio:1
    const parede=!modo?smoothstep(tempo,0,.045)*(1-smoothstep(tempo,.21,.42)):0
    if(corrida<.002&&deslize<.002&&!modo&&!parede){
      corpo.esquecer()
      return
    }
    corpo.guardar()
    const passo=cos(2*PI*(heroi.acoes.correr.time/heroi.duracao('correr')+.055))
    const c=corrida*(1-deslize),d=deslize*(1-rolo)
    // Em corrida o tronco vai à frente; a deslizar, reclina e a cabeça olha em frente.
    inclinar(tronco,.2*c-.42*d+.62*rolo,.06*c*passo+.2*d*lado)
    if(sobe)inclinar(tronco,.5*smoothstep(progresso,.3,.62)*(1-smoothstep(progresso,.75,1)))
    if(passa)inclinar(tronco,.3*sin(PI*progresso),0,-.28*lado*sin(PI*progresso))
    inclinar(peito,.13*c-.2*d+.55*rolo,.05*c*passo+.12*d*lado)
    inclinar(pescoco,-.24*c+.46*d+.5*rolo,-.09*c*passo-.28*d*lado)
    const sai=smoothstep(tempo,.045,.19)
    if(parede)inclinar(tronco,lerp(-.22,.25,sai)*parede,0,.21*parede)
    const antes=corpo.altura(quadril),solo=apoio()
    for(const {s,braco,manga,cotovelo,coxa,joelho,pe} of lados){
      if(parede){
        // Um pé empurra e estende para trás no giro. O joelho oposto conduz a saída.
        const empurra=s<0
        apontar(coxa,s*.22,empurra?lerp(.05,-1,sai):-.26,empurra?1-1.6*sai:1,parede)
        apontar(joelho,s*.12,-1,empurra?.18-.7*sai:-.7,parede)
        apontar(pe,s*.08,empurra?-.6:-.15,1,parede)
        apontar(braco,s*.8,empurra?.28:-.3,empurra?.68:-.72,parede,manga)
        apontar(cotovelo,s*.15,empurra?.65:-.3,.75,parede)
      }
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
      if(sobe){
        // Pendurado pelas mãos, depois empurra o topo e passa um joelho.
        const puxa=smoothstep(progresso,.25,.7),fim=1-smoothstep(progresso,.86,1),guia=s===lado
        apontar(braco,s*lerp(.3,.55,puxa),lerp(1,-.55,puxa),lerp(.55,.6,puxa),fim,manga)
        apontar(cotovelo,s*.05,lerp(1,-1,puxa),lerp(.5,.35,puxa),fim)
        apontar(coxa,s*.2,lerp(-1,guia?.15:-.8,puxa),lerp(.15,guia?1:-.3,puxa),fim)
        apontar(joelho,s*.08,-1,lerp(-.45,guia?-.25:-.7,puxa),fim)
      }
      if(passa){
        // Uma mão apoia no obstáculo e as pernas recolhem para o lado.
        const w=smoothstep(progresso,0,.25)*(1-smoothstep(progresso,.72,1)),apoia=s===lado
        apontar(braco,s*(apoia?.45:.95),apoia?-1:.1,apoia?.35:-.35,w,manga)
        apontar(cotovelo,s*(apoia?.1:.7),apoia?-1:.3,apoia?.2:.6,w)
        apontar(coxa,s*.2-lado*.45,-.05,1,w)
        apontar(joelho,s*.1-lado*.5,-.7,apoia?.5:-.35,w)
      }
      if(peixe){
        apontar(braco,s*.22,1,.12,mergulho,manga)
        apontar(cotovelo,-s*.08,1,.05,mergulho)
        apontar(coxa,s*.1,-1,-.06,mergulho)
        apontar(joelho,s*.05,-1,-.22,mergulho)
        apontar(pe,s*.04,-1,-.1,mergulho)
      }
      if(rolo>0){
        apontar(coxa,s*.16,.42,1,rolo)
        apontar(joelho,s*.1,-1,-.12,rolo)
        apontar(pe,s*.08,-.7,.7,rolo)
        apontar(braco,s*.45,-.55,.85,rolo,manga)
        apontar(cotovelo,-s*.5,-.35,.8,rolo)
      }
    }
    corpo.limitar(dt,m.noChao&&!modo&&!parede&&d<.002)
    if(d>0)modelo.position.y-=d*(antes-heroi.alturaOlhos*.17)
    if(peixe){
      // O corpo segue o arco do salto, a rodar pelo meio.
      const a=PI/2-Math.atan2(m.vy,Math.max(1,m.velocidade)),meio=heroi.alturaOlhos*.6
      modelo.position.y+=.32-meio*cos(a)
      modelo.position.x-=sin(m.angulo)*meio*(sin(a)-1)
      modelo.position.z-=cos(m.angulo)*meio*(sin(a)-1)
      modelo.rotation.set(a,m.angulo,0,'YXZ')
    }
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

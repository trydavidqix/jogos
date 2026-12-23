import {Vector3,Quaternion,MathUtils} from 'three'

const {sin,cos,exp,abs,PI}=Math
const {lerp,smoothstep,clamp}=MathUtils
const eixoX=new Vector3(1,0,0)

// Camada temporária do mapa. Devolve a pose original antes de o mixer calcular
// o próximo quadro, até quando a saída da água ocorre no meio de uma braçada.
export function criarNado(heroi){
  const lista=[],pele=[]
  const direcao=new Vector3(),alvo=new Vector3(),giro=new Quaternion(),pai=new Quaternion()
  const modelo=heroi.modelo
  modelo.traverse(o=>{
    if(o.morphTargetDictionary?.ombroLadoE!=null)pele.push(o)
  })
  function junta(nome){
    const osso=heroi.ossos(nome)
    const elo={osso,antes:new Quaternion()}
    lista.push(elo)
    return elo
  }
  const lados=['E','D'].map((l,i)=>({
    l,s:i?-1:1,braco:junta('braco'+l),giro:junta('giro'+l),cotovelo:junta('antebraco'+l),
    mao:junta('mao'+l),coxa:junta('coxa'+l),joelho:junta('perna'+l),pe:junta('pe'+l)
  }))
  const pescoco=junta('pescoco'),cabeca=junta('cabeca')
  let ativo=false,peso=0,ritmo=0,inclinacao=0,rolagem=0
  function restaurar(){
    if(!ativo)return
    for(const {osso,antes} of lista)osso.quaternion.copy(antes)
    ativo=false
  }
  function base(osso){
    pai.identity()
    for(let o=osso.parent;o && o!==modelo;o=o.parent)pai.premultiply(o.quaternion)
    return pai.invert()
  }
  // Nos GLB as articulações se estendem pelo eixo Y local. Alinhar a partir
  // da pose de descanso conserva a torção original e os comprimentos de cada idade.
  function apontar({osso,antes},x,y,z){
    alvo.set(x,y,z).normalize().applyQuaternion(base(osso))
    direcao.set(0,1,0).applyQuaternion(antes)
    giro.setFromUnitVectors(direcao,alvo).multiply(antes)
    osso.quaternion.slerp(giro,peso)
  }
  function erguer({osso,antes},a){
    direcao.copy(eixoX).applyQuaternion(base(osso))
    osso.quaternion.setFromAxisAngle(direcao,a*peso).multiply(antes)
  }
  function animar(m,dt,curva){
    if(!m.nadando){peso=ritmo=inclinacao=rolagem=0;return}
    for(const {osso,antes} of lista)antes.copy(osso.quaternion)
    ativo=true
    const f=m.faseNado,prof=smoothstep(m.imersao,.08,.72)
    const vai=smoothstep(m.velocidade,.08,1.96)
    const vertical=smoothstep(abs(m.vy),.15,2.2)
    const pulso=cos(f),k=1-exp(-dt*9)
    peso+=(1-peso)*(1-exp(-dt*13))
    ritmo+=(Math.max(vai,vertical)-ritmo)*k
    // O corpo gira ao redor do quadril. A cabeça fica perto da linha de água
    // mesmo quando a criança passa de flutuar na vertical a nadar deitada.
    const angulo=m.pertoRocha?.06:lerp(.18+.82*vai,1.33+.14*vai,prof)
      -Math.atan2(m.vy,1.65+m.velocidade)*(.48+.48*prof)
    inclinacao+=(angulo-inclinacao)*k
    rolagem+=((.24*ritmo*(1-prof)*sin(f)+clamp(-curva*.052,-.32,.32))-rolagem)*k
    const altura=heroi.alturaOlhos
    const linha=.45+.16-altura*cos(inclinacao)
    modelo.position.y+=lerp(linha,.18,prof)+.021*sin(f*2)*ritmo
    modelo.rotation.set(inclinacao,m.angulo,rolagem,'YXZ')
    erguer(pescoco,-.32*inclinacao)
    erguer(cabeca,-Math.min(.57,.48*inclinacao)+.044*pulso)
    for(const {s,l,braco,giro:g,cotovelo,mao,coxa,joelho,pe} of lados){
      const a=f+(s<0?PI:0),p=sin(a),c=cos(a)
      // Crawl alternado: extensão, apoio, tração e recuperação fora da água.
      // Em profundidade os braços varrem juntos para fora e voltam sob o peito.
      const recolhe=Math.max(0,-p)
      const abre=(1-pulso)*.5
      const x=lerp(.47+.17*cos(2*f),lerp(.69+.56*recolhe,.77+.74*abre,prof),ritmo)
      const y=lerp(-.57+.17*sin(2*f),lerp(c,pulso,prof),ritmo)
      const z=lerp(.45+.34*p,lerp(.85*p,.17-.53*sin(f),prof),ritmo)
      apontar(braco,s*x,y,z)
      g.osso.quaternion.copy(braco.osso.quaternion)
      for(const o of pele){
        const d=o.morphTargetDictionary,v=o.morphTargetInfluences
        v[d['ombroLado'+l]]=smoothstep(x,.5,1.2)*(1-abs(y)*.6)
        v[d['ombroCima'+l]]=smoothstep(y,.1,.92)
        v[d['ombroFrente'+l]]=smoothstep(z,.25,.9)
      }
      const anteX=lerp(.24,-.41*abre,prof)
      const anteY=lerp(.12,lerp(c-.48*p,pulso-.18,prof),ritmo)
      const anteZ=lerp(.86+.1*p,lerp(.3+.59*p,.12+.5*abre,prof),ritmo)
      apontar(cotovelo,s*anteX,anteY,anteZ)
      apontar(mao,s*anteX,anteY+.12,anteZ-.05)
      const batida=sin(a+2*f),flexao=Math.max(0,cos(a+2*f))
      apontar(coxa,s*lerp(.37,.13,ritmo),-1,lerp(.44+.25*p,.31*batida,ritmo))
      apontar(joelho,s*.12,-1,lerp(-.54+.28*p,.33*batida-.52*flexao,ritmo))
      apontar(pe,s*.07,-.81,.42-.29*flexao)
    }
  }
  return {animar,restaurar}
}

import {ilhas,arcoBosque,entradaCripta,perolas,portas,santuario,vigilia,lanternas,aros,travessiaFlutuante,lancamento,praiaLua,trilhaLua} from '../mapa/lugares.js'

export const provas=['Pesca de precisão','Caça às lanternas','Travessia flutuante','Corrida aérea','Arremesso ao alvo']
const chave='ambar-fase-1-v1'
const distancia=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const alcance=(p,q,r)=>distancia(p,q)<r && Math.abs(p.y-q.y)<1.86
const pontos=['cristal0','cristal1','cristal2','templo','perola0','perola1','guardia','farol']
export class Fase{
  feitos=new Set()
  pulsos=0
  limite=0
  lanterna=0
  aereo=0
  saltos=0
  mira=false
  tiro=null
  constructor(armazenamento){
    try{
      this.dados=armazenamento??globalThis.localStorage
      const lista=JSON.parse(this.dados?.getItem(chave)??'[]')
      if(Array.isArray(lista))this.feitos=new Set(lista.filter(s=>typeof s==='string'))
    }catch{this.feitos.clear()}
  }
  tem(id){return this.feitos.has(id)}
  marcar(id){
    if(this.tem(id))return false
    this.feitos.add(id)
    try{this.dados?.setItem(chave,JSON.stringify([...this.feitos]))}catch{this.dados=null}
    return true
  }
  get completa(){return this.tem('farol')}
  get selos(){return pontos.filter(p=>this.tem(p)).length}
  get medalhas(){return provas.filter((_,i)=>this.tem('prova'+i)).length}
  get pronta(){return pontos.slice(0,-1).every(p=>this.tem(p))}
  // O terceiro campo identifica a mesma pista no papel e na legenda do mapa.
  objetivo(m,vitorias=0){
    const p=m.pos
    if(m.galeria){
      const g=m.galeria
      return g.aberta?['Atravesse o mirante',{x:0,z:-14.8}]:['Baixe a ponte do templo',{x:-1.95,z:-3.75}]
    }
    const leste=p.x>30 && p.z<23
    const oeste=p.x< -37 && p.z< -17
    if(this.completa && vitorias===8)return ['Volte ao Porto das Velas',{x:0,z:0},'porto']
    if(oeste && m.nadando && !this.tem('perola2'))return ['Pérola secreta',perolas[2],'perola2']
    if(leste||this.tem('templo')&&!this.tem('guardia')){
      for(let i=0;i<2;i++)if(!this.tem('perola'+i)){
        if(Math.abs(p.x-42)>4.4 || p.y> -4.5)return ['Mergulhe pela boca sul',portas[i],'perola'+i]
        return [i?'Pérola de fogo':'Pérola de nácar',perolas[i],'perola'+i]
      }
      if(!this.tem('guardia'))return ['Sintonize os três pulsos',santuario,'guardia']
      if(m.nadando && alcance(p,santuario,3.8))return ['Passagem para a Enseada',santuario,'saida']
    }
    if(this.tem('guardia')&&!this.tem('cristal2')&&p.z< -34&&p.x>trilhaLua.x+1){
      if(m.nadando)return ['Suba à superfície e nade até a praia',praiaLua,'cristal2']
      if(p.z< -46)return ['Trilha da Enseada',trilhaLua,'cristal2']
    }
    for(const i of [1,0,2]){
      if(i===2&&!this.tem('templo'))return ['Atrás da cachoeira do Bosque',arcoBosque,'templo']
      const [x,z,,,nome]=ilhas[[1,2,4][i]]
      if(!this.tem('cristal'+i))return [(i===2?'Cristal da ':'Cristal do ')+nome,{x,z},'cristal'+i]
    }
    if(!this.completa)return ['Acenda o farol',vigilia,'farol']
    return ['Farol aceso · B para abrir a campanha',null,'rotas']
  }
  acao(m,voo){
    const p=m.pos
    if(voo||m.galeria)return
    if(m.nadando){
      if(alcance(p,santuario,3.8)&&this.tem('perola0')&&this.tem('perola1'))return this.tem('guardia')?'saida':'pulso'
      if(this.tem('perola2')&&alcance(p,perolas[2],2.65))return 'atalho'
    }else if(m.noChao){
      if(distancia(p,vigilia)<1.72&&this.pronta&&!this.completa)return 'farol'
      if(distancia(p,entradaCripta)<1.73)return 'cripta'
      if(distancia(p,lancamento)<1.36&&!this.tiro)return 'alvo'
    }
  }
  sinal(t){return Math.sin(t*(this.mira?2.45:1.75+this.pulsos*.42))}
  usar(acao,m){
    const t=m.tempo
    if(acao==='farol'&&this.pronta)this.marcar('farol')
    if(acao==='pulso'){
      if(Math.abs(this.sinal(t))<.42 && t>this.limite){
        this.pulsos++;this.limite=t+.59
        if(this.pulsos>=3)this.marcar('guardia')
      }else if(t>this.limite)this.pulsos=0
    }
    if(acao==='alvo'){
      if(this.mira){
        this.tiro={inicio:t,erro:this.sinal(t)*1.8}
        this.mira=false
      }else this.mira=true
    }
  }
  passo(m,voo){
    const p=m.pos,t=m.tempo
    if(m.galeria)return
    if(this.tiro && t-this.tiro.inicio>.79){
      if(Math.abs(this.tiro.erro)<.75)this.marcar('prova4')
      this.tiro=null
    }
    if(distancia(p,lancamento)>1.36||!m.noChao)this.mira=false
    if(m.submerso){
      perolas.forEach((v,i)=>{if(alcance(p,v,1.68))this.marcar('perola'+i)})
    }
    if(!this.tem('guardia')&&!alcance(p,santuario,4.7))this.pulsos=0
    if(this.lanterna && t>this.ateLanterna)this.lanterna=0
    if(m.noChao && this.lanterna<3){
      const [x,z]=lanternas[this.lanterna]
      if(Math.hypot(x-p.x,z-p.z)<1.18){
        if(!this.lanterna)this.ateLanterna=t+18
        if(++this.lanterna===3)this.marcar('prova1')
      }
    }
    if(m.nadando||voo)this.saltos=0
    if(m.plataforma&&m.plataforma===travessiaFlutuante[this.saltos]){
      if(++this.saltos===travessiaFlutuante.length)this.marcar('prova2')
    }
    if(!voo||t>this.ateVoo)this.aereo=0
    if(voo && this.aereo<aros.length){
      const a=aros[this.aereo]
      if(Math.abs(a.z-p.z)<1.2 && Math.hypot(a.x-p.x,a.y-p.y)<3.15){
        if(!this.aereo)this.ateVoo=t+12
        if(++this.aereo===aros.length)this.marcar('prova3')
      }
    }
  }
}

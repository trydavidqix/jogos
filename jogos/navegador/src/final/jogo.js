import { Movimento } from '../heroi/controlo.js'
import { INICIO, ILHAS, LANTERNAS, OBSTACULOS, CAIS, ESTACAS, PRAIA, PESCA, RAPOSA, MAR,
  limitar, suave, distancia, meia, piso } from './plano.js'

const { min, max, abs, hypot, PI } = Math
const zonas = { praca:[CAIS.z0,26], cais:[CAIS.z1,CAIS.z0], farol:[-86,-65], rede:[-66,CAIS.z0] }
export function sorteio(seed) {
  let s=seed>>>0
  return () => { s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296 }
}

// O salto é local. Só a posição publicada inclui a areia abaixo de y=0.
class Passos extends Movimento {
  constructor(){super({raio:Infinity,andar:2.35,correr:5.35,altura:1.29})}
  colocar({x,z,rumo=PI}){
    Object.assign(this,new Passos())
    this.angulo=rumo
    this.limitar(x,z)
  }
  limitar(x,z){
    for(const p of [this.pos,this.fisica,this.publicada])Object.assign(p,{x,z})
    this.pos.y=this.publicada.y+piso(x,z)
  }
  afastar(){
    const p=this.pos
    for(const o of OBSTACULOS){
      const d=distancia(p,o),r=o.r+.35
      if(d>=r)continue
      // Se a retomada cair bem no centro, saia pelo lado de +x.
      const nx=d?(p.x-o.x)/d:1,nz=d?(p.z-o.z)/d:0
      this.limitar(o.x+nx*r,o.z+nz*r)
    }
  }
  passo(dt,e){
    this.pos.y=this.publicada.y
    super.passo(dt,{...e,segurarSalto:true},0)
    this.pos.y+=piso(this.pos.x,this.pos.z)
  }
}

// Intervalos em segundos, inclusive a preparação antes da primeira resposta.
const cadencias=[
  [.81,.81,.81],[.78,.78,1.58],[1.14,1.14,1.14],[.59,.59,.59],
  [.8,.88,1.76],[1.2,.88,.57],[.96,1.06,1.16],[1.56,1.6,1.72]
]
export class JogoFinal {
  constructor(seed=0){
    this.mov=new Passos()
    this.mov.colocar(INICIO)
    this.eventos=[]
    this.modo='praca'
    this.largar=false
    this.tempo=this.etapa=this.dica=this.aviso=0
    this.ritmo={vel:1,janela:5.7}
    this.terminada=this.emCombate=this.naArena=false
    this.batalha={foco:false}
    this.luzes=ILHAS.map(()=>false)
    this.ultima=-1;this.errada=null
    this.escorrega=0
    this.acendeu=this.no=false;this.facho=0
    this.rede={i:0,fase:'livre',t:0,puxao:0,pulso:0,janela:false,feitos:ESTACAS.map(()=>false)}
    this.eco=0
    this.quieto=0;this.sentada=false
    this.raposa={...RAPOSA,sentada:false}
    this.escolha=null;this.pesca={fase:'livre',t:0,tentativas:0}
    this.veio=false;this.juntos=0
    this.preparar(seed)
  }
  preparar(seed){
    this.seed=seed
    const azar=sorteio(seed)
    this.ordem=ILHAS.map((_,i)=>i)
    for(let i=this.ordem.length-1;i>0;i--){
      const k=Math.floor(azar()*(i+1))
      ;[this.ordem[i],this.ordem[k]]=[this.ordem[k],this.ordem[i]]
    }
    const n=5+Math.floor(azar()*3)
    this.ondas=Array.from({length:n},(_,i)=>({
      z:CAIS.z0-7.5-i*(CAIS.z0-CAIS.z1-11)/(n-1)-azar()*.5,
      lado:azar()<.5?-1:1,t:0,fase:'aviso'
    }))
  }
  get mao(){return this.ordem.find(i=>!this.luzes[i])??-1}
  get aponta(){return this.dica>=3?this.mao:-1}
  get janela(){return (this.ritmo.janela*.17+(this.rede.i===7 ? .65:0))*(this.dica>=3||this.ritmo.passeio?2:1)}
  mudar(modo,z){
    this.modo=modo;this.etapa=0
    this.eventos.push(modo==='farol'?'ilhota':modo)
    if(modo==='fim'){this.eventos.push('final');return}
    if(modo==='gesto')return
    const entrada={praca:INICIO.z,cais:CAIS.z0,farol:CAIS.z1,rede:-65,volta:PRAIA.z}
    this.mov.colocar({x:modo==='volta'?PRAIA.x+4:0,z:z??entrada[modo],rumo:modo==='rede'?0:PI})
  }
  fechado(){
    if(this.tempo>=this.aviso){this.eventos.push('fechado');this.aviso=this.tempo+3}
  }
  praca(dt,e){
    if(this.errada&&(this.errada.t+=dt)>=1)this.errada=null
    const p=this.mov.pos
    if(e.agir){
      const a=LANTERNAS.find(a=>!this.luzes[a.i]&&distancia(a,p)<2)
      if(a){
        if(a.i===this.mao){
          this.luzes[a.i]=true;this.ultima=a.i;this.errada=null
          this.eventos.push('acende')
          if(this.mao===-1)this.eventos.push('todas')
        }else{
          this.errada={i:a.i,t:0};this.eventos.push('pisca')
        }
      }
    }
    if(this.mao!==-1&&p.z< -18){this.mov.limitar(p.x,-18);this.fechado()}
    else if(this.mao===-1&&p.z<CAIS.z0)this.mudar('cais')
  }
  cais(dt){
    const m=this.mov,p=m.pos
    if(this.escorrega>0){
      const passo=min(dt*8,this.escorrega)
      m.limitar(p.x,min(CAIS.z0,p.z+passo))
      this.escorrega-=passo
    }
    const lento=this.ritmo.passeio, aviso=lento?1.95:1.16, passa=lento?1.1:.7
    for(const o of this.ondas){
      const d=p.z-o.z
      if(!o.t&&d>7.5)continue
      if((this.ritmo.calmo||this.dica>=3)&&abs(d)<3.2)continue
      if(!o.t&&o.fase==='aviso')this.eventos.push('onda')
      o.t+=dt
      if(o.fase==='aviso'&&o.t>=aviso){
        o.fase='passa';o.t=0;this.eventos.push('varre')
      }
      if(o.fase==='passa'&&o.t<passa&&abs(d)<=1.2&&p.y-piso(p.x,p.z)<.24&&!o.molhou&&!this.escorrega){
        m.vx=m.vz=m.velocidade=0
        this.escorrega=3;o.molhou=true;this.eventos.push('molhou')
      }
    }
    this.ondas=this.ondas.filter(o=>o.fase==='aviso'||o.t<passa)
    if(p.z<CAIS.z1)this.mudar('farol')
  }
  // Uma tentativa usa a mesma cadência do começo ao fim, inclusive se o menu abrir.
  puxar(dt,segura){
    const r=this.rede,p=this.mov.pos
    if(this.eco>0&&(this.eco-=dt)<=0)this.eventos.push('eco')
    if(r.i===8){
      if(p.z>CAIS.z0)this.mudar('volta')
      return
    }
    const a=ESTACAS[r.i]
    if(p.z>a.z){this.mov.limitar(p.x,a.z);this.fechado()}
    if(r.fase==='escapa'||r.fase==='solto'){
      r.t+=dt
      if(!segura)this.largar=false
      if(this.largar||r.t<.35&&!segura)return
      Object.assign(r,{fase:'livre',t:0,puxao:0,pulso:0})
    }
    if(r.fase==='livre'){
      if(!segura||distancia(a,p)>=2.2)return
      const [x,y,z]=cadencias[r.i].map(d=>d/this.ritmo.vel)
      this.batidas=[x,x+y,x+y+z]
      this.limite=this.batidas[2]+this.janela
      r.fase='segura';r.t=0
    }
    const antes=r.t
    r.t+=dt
    const [um,dois,tres]=this.batidas
    const falso=(dois+tres)/2
    if(r.i===4&&antes<falso&&r.t>=falso)this.eventos.push('falso')
    if(r.puxao<3&&r.t>=this.batidas[r.puxao]){
      this.eventos.push('puxao'+(++r.puxao))
      if(r.i===6)this.eco=.27
    }
    // O repique é curto e fraco. Só os três pulsos inteiros contam.
    const tempos=r.i===4?[um,dois,falso,tres]:this.batidas
    r.pulso=0
    for(const t of tempos){
      const peso=t===falso&&r.i===4 ? .42:1
      r.pulso=max(r.pulso,peso*suave(1-abs(r.t-t)/(r.t<t ? .45:.24)))
    }
    if(r.i===6&&this.eco>0)r.pulso=max(r.pulso,.26*suave(1-this.eco/.21))
    const soltou=!segura&&r.janela
    r.janela=r.t>=tres&&r.t<=this.limite
    if(soltou||r.janela&&(!segura||this.ritmo.passeio&&r.t>=tres+.32)){
      r.feitos[r.i++]=true
      r.fase='solto';r.janela=false;r.t=r.pulso=0
      this.eventos.push('solta')
      if(r.i===8)this.eventos.push('linha')
    }else if(!segura||r.t>this.limite){
      this.largar=!!segura
      this.eventos.push(segura?'tarde':'cedo')
      Object.assign(r,{fase:'escapa',t:0,pulso:0,puxao:0,janela:false})
    }
  }

  praia(dt,e){
    const p=this.mov.pos,m=this.mov
    if(this.modo==='volta'){
      if(!this.sentada){
        const parado=m.noChao&&m.velocidade<.05&&!e.x&&!e.z
        this.quieto=limitar(this.quieto+(parado?dt/2.2:-dt*.26),0,1)
        if(this.quieto>=1-1e-9){
          this.quieto=1
          this.sentada=this.raposa.sentada=true;this.eventos.push('senta')
        }
      }else if(distancia(p,RAPOSA)<2.4)this.mudar('gesto')
      return
    }
    const f=this.pesca
    if(!this.escolha){
      if(e.acenar)this.escolher('aceno')
      else if(f.fase==='livre'){
        if(e.agir&&distancia(p,PESCA)<2){
          f.fase='espera';f.t=1.5+1.5*sorteio(this.seed+7919*++f.tentativas)()
          this.eventos.push('lanca')
        }
      }else if(distancia(p,PESCA)>=2||e.agir&&f.fase==='espera'){
        f.fase='livre';this.eventos.push('escapou')
      }else if(f.fase==='morde'&&e.agir)this.escolher('pesca')
      else if((f.t-=dt)<=0){
        if(f.fase==='espera'){
          f.fase='morde';f.t=this.ritmo.passeio||this.dica>=3?7:3.5
          this.eventos.push('morde')
        }else{f.fase='livre';this.eventos.push('escapou')}
      }
    }else if(!this.veio){
      if(distancia(p,this.origem)>=4){
        this.veio=true;this.raposa.sentada=false;this.eventos.push('veio')
      }
    }else if((this.juntos+=dt)>=3-1e-9)this.mudar('fim')
  }
  escolher(escolha){
    this.escolha=escolha;this.origem={x:this.mov.pos.x,z:this.mov.pos.z}
    this.pesca.fase='livre';this.eventos.push(escolha==='aceno'?'aceno':'peixe')
  }
  voltar(){
    const r=this.rede
    if(this.modo==='rede'){
      this.mov.colocar({x:0,z:r.i===8?-23:ESTACAS[r.i].z-1,rumo:0})
      Object.assign(r,{fase:'livre',t:0,puxao:0,pulso:0,janela:false})
      this.eco=0
    }else if(this.modo==='volta'||this.modo==='gesto'){
      this.pesca.fase='livre'
      this.mov.colocar(this.origem??PRAIA)
    }else{
      const z={praca:INICIO.z,cais:CAIS.z0,farol:CAIS.z1}[this.modo]
      this.escorrega=0;this.mov.colocar({x:0,z})
    }
    this.eventos.push('voltar')
  }
  passo(dt,e={}){
    dt=limitar(dt,0,.05)
    this.eventos.length=0
    if(this.terminada||!(dt>0))return
    this.tempo+=dt;this.etapa+=dt
    if(this.modo==='fim'){
      if(this.etapa>=26-1e-9)this.terminada=true
      return
    }
    if(this.modo==='farol'&&this.acendeu&&!this.no&&(this.facho+=dt)>=4-1e-9){
      this.no=true;this.eventos.push('no')
    }
    if(e.repor){this.voltar();return}
    const m=this.mov,p=m.pos,antes=m.saltos
    const parado=this.escorrega>0||this.rede.fase==='segura'
    m.passo(dt,parado?{}:e)
    if(antes!==m.saltos)this.eventos.push('pulo')
    if(this.modo==='volta'||this.modo==='gesto'){
      // A praia fica fora da largura do cais. Recorte a parte submersa do círculo.
      const k=min(1,PRAIA.raio/(distancia(p,PRAIA)||1))
      const x=PRAIA.x+(p.x-PRAIA.x)*k
      let z=PRAIA.z+(p.z-PRAIA.z)*k
      if(piso(x,z)<MAR+.05){
        let terra=PRAIA.z
        for(let i=0;i<10;i++){
          const meio=(terra+z)/2
          if(piso(x,meio)<MAR+.05)z=meio
          else terra=meio
        }
        z=terra
      }
      m.limitar(x,z)
      if(this.modo==='volta')m.afastar()
      this.praia(dt,e)
      if(this.veio){
        const r=this.raposa,d=distancia(r,p),f=limitar((d-1.15)/(d||1),0,dt*3)
        r.x+=(p.x-r.x)*f;r.z+=(p.z-r.z)*f
      }
      return
    }
    const [de,ate]=zonas[this.modo]
    const sai=(this.modo==='praca'&&this.mao===-1)||this.modo==='cais'
    const z=limitar(p.z,de-(sai ? .4:0),ate+(this.modo==='rede' ? .4:0))
    const r=meia(z)
    m.limitar(limitar(p.x,-r,r),z)
    if(this.modo==='praca'||this.modo==='cais')m.afastar()
    if(this.modo==='praca')this.praca(dt,e)
    else if(this.modo==='cais')this.cais(dt)
    else if(this.modo==='rede')this.puxar(dt,e.segura||e.agir)
  }
}

import { audioDaPagina } from '../conforto/audio.js'
import { ESTACAS, LANTERNAS } from './plano.js'

// Efeitos locais, sem arquivos ou rede. A madeira, as cordas e o vento voltam
// ao porto à medida que a rede se solta. Cada fonte tem sua própria distância.
const {sin,PI,min,abs,exp}=Math
const ambientes=['mar','grilos']
const porto=[
  ['madeira',4.2,-.57],['vela',6.3,.73],['agua',3.4,-.78],['brisa',4.7,.45],
  ['gota',3.8,.53],['corda',5.7,-.64],['gaivota',8.4,.8],['sino',7.9,-.47]
]
const vidro=LANTERNAS.map(a=>'vidro'+a.i)
const duracoes={
  passo:.2,madeira:.33,areia:.28,corda:.41,solta:.68,vela:.93,agua:.78,brisa:1.75,
  sino:1.65,farol:3.5,gaivota:1.1,gota:.26,onda:1.1,varre:.76,papel:.45,
  erro:.24,respingo:.48,linha:1.2,...Object.fromEntries(vidro.map(n=>[n,.95]))
}
const evento={
  pisca:'erro',pulo:'vela',onda:'onda',varre:'varre',molhou:'respingo',
  no:'corda',solta:'solta',linha:'linha',falso:'corda',eco:'madeira',cedo:'erro',tarde:'erro',
  senta:'areia',aceno:'vela',lanca:'linha',morde:'gota',peixe:'respingo',escapou:'agua',
  veio:'areia',final:'papel'
}
export const catalogo=[...ambientes,...Object.keys(duracoes)]

function textura(ctx,nome){
  const hz=24000,longo=ambientes.includes(nome),n=Math.ceil((longo?3.7:duracoes[nome])*hz)
  const buffer=ctx.createBuffer(1,n,hz),dados=buffer.getChannelData(0),junta=longo?2400:0
  let s=17+catalogo.indexOf(nome)*379,grave=0,medio=0,ar=0,fase=0
  const tau=2*PI
  // Ressonâncias inarmônicas do objeto atingido.
  const lanterna=vidro.indexOf(nome)
  const corpo=lanterna<0?418:790+340*Math.cos(2.84*lanterna)
  for(let i=0;i<n+junta;i++){
    s=(Math.imul(s,1664525)+1013904223)>>>0
    const t=i/hz,u=i/n,r=s/2147483648-1
    grave+=(r-grave)*.022;medio+=(r-medio)*.15;ar+=(r-ar)*.58
    const baixo=grave*4,vento=(medio-grave)*2,fibra=ar-medio
    let x=0
    switch(nome){
      case 'mar':{
        const espuma=.5+.36*sin(u*tau)+.12*sin(3*u*tau)
        x=.4*baixo+espuma*(.54*vento+.16*fibra)
        break
      }
      case 'grilos':{
        const chamada=sin(PI*3*u)**8*abs(sin(t*42))**6
        x=chamada*(.37*sin(tau*3810*t+sin(93*t))+.15*fibra)
        break
      }
      case 'farol':
        x=(.47*sin(tau*84*t+.33*sin(8*t))+.16*sin(tau*173*t)+.21*baixo)*sin(PI*u)**2
        break
      case 'gaivota':
        fase+=tau*(893+449*sin(4*u)+54*sin(13*u))/hz
        x=(.28*sin(fase)+.11*sin(fase*2)+.07*fibra)*sin(PI*u)**3
        break
      case 'sino':
      case 'vidro0':case 'vidro1':case 'vidro2':case 'vidro3':
      case 'vidro4':case 'vidro5':case 'vidro6':case 'vidro7':{
        const p=tau*t*corpo
        x=(.4*sin(p)+.21*sin(p*1.013)+.16*sin(p*2.71)*exp(-9*t))*exp(-5*u)+.27*fibra*exp(-90*t)
        break
      }
      case 'madeira':case 'passo':case 'erro':{
        const f=nome==='madeira'?331:nome==='erro'?151:104
        x=(.72*baixo+.24*vento+.4*sin(tau*f*t*(1-.15*u)))*exp(-7*u)
        if(nome==='madeira')x+=.19*sin(tau*667*t)*exp(-11*u)
        break
      }
      case 'corda':case 'solta':case 'linha':{
        const atrito=abs(sin(t*(64+87*u)))
        fase+=tau*(nome==='corda'?154+120*u:310-187*u)/hz
        x=(.22*sin(fase+.38*vento)+(.52*vento+.19*fibra)*atrito)*sin(PI*u)
        if(nome==='solta')x+=.34*baixo*exp(-18*u)
        break
      }
      case 'areia':x=(.5*fibra+.37*vento)*exp(-6*u);break
      case 'papel':case 'vela':
        x=(.52*vento+.31*fibra)*abs(sin(9*u+sin(7*u)))*sin(PI*u);break
      case 'gota':
        fase+=tau*(435+618*u)/hz;x=(.55*sin(fase)+.11*vento)*exp(-4*u);break
      case 'onda':case 'brisa':x=(.55*vento+.43*baixo+.17*fibra)*sin(PI*u)**2;break
      case 'agua':case 'varre':case 'respingo':
        x=(.4*baixo+.66*vento+.24*fibra)*(nome==='varre'?sin(PI*u):exp(-3*u)*abs(sin(12*u+2)))
        break
    }
    if(!longo)x*=min(1,t/.006,(1-u)*16)
    if(i<n)dados[i]=x
    else{
      const k=i-n
      dados[k]=dados[k]*(k/junta)+x*(1-k/junta)
    }
  }
  return buffer
}

export function criarSons(v){
  const audio=audioDaPagina(v.p,(_, {ctx,nivel})=>{
    const banco=new Map()
    const obter=nome=>{
      if(!banco.has(nome))banco.set(nome,textura(ctx,nome))
      return banco.get(nome)
    }
    function ganho(saida){
      const g=ctx.createGain()
      g.gain.value=0;g.connect(saida)
      return g
    }
    const fundo=ganho(ctx.destination),fx=ganho(ctx.destination)
    function fonte(nome,saida,loop=false){
      const f=ctx.createBufferSource()
      f.buffer=obter(nome);f.loop=loop;f.connect(saida)
      return f
    }
    const camadas=ambientes.map(nome=>{
      const g=ganho(fundo),f=fonte(nome,g,true)
      f.start()
      return {nome,g,f}
    })
    function ajustar(param,x,t){
      if(param.alvo===x)return
      param.alvo=x;param.setTargetAtTime(x,ctx.currentTime,t)
    }
    function tocar(nome,volume=.31,taxa=1,lado=0,ambiente=false){
      if(!duracoes[nome])return
      const g=ganho(ambiente?fundo:fx),pan=ctx.createStereoPanner()
      pan.pan.value=lado;pan.connect(g)
      const f=fonte(nome,pan)
      f.playbackRate.value=taxa;g.gain.value=volume
      f.onended=()=>{f.disconnect();pan.disconnect();g.disconnect()}
      f.start()
    }
    let passos=0,sino=3,vez=0
    const tempos=porto.map((_,i)=>.65+i*.23)
    return {
      desligar(){for(const a of camadas)a.f.stop()},
      atualizar({j,som,pausa},dt){
        const cais=j.modo==='rede'||j.modo==='cais',fim=j.modo==='fim'
        const calmo=v.p.calmo
        ajustar(fundo.gain,nivel('ambiente')*(pausa ? .32 : fim ? .63 : 1),.16)
        ajustar(fx.gain,nivel('efeitos'),.055)
        ajustar(camadas[0].g.gain,cais ? .31 : .21,.62)
        ajustar(camadas[1].g.gain,cais||calmo ? .045 : .13,.62)
        if(som)tocar(som==='poca'||som==='perola'?'gota':som,som==='farol' ? .42 : .26)
        if(pausa)return
        if((sino-=dt)<=0){tocar('sino',.14,.92,.6,true);sino=10.6+sin(vez++)*2.6}
        porto.forEach(([nome,intervalo,lado],i)=>{
          if(!j.rede.feitos[i]||(tempos[i]-=dt)>0)return
          tocar(nome,.108,.91+.08*sin(vez++),lado,true)
          tempos[i]=intervalo*(1+.16*sin(1.7*vez))
        })
        for(const ev of j.eventos){
          if(ev==='acende')tocar(vidro[j.ultima],.36,1,LANTERNAS[j.ultima].x/17)
          else if(ev.startsWith('puxao')){
            const lado=(ESTACAS[j.rede.i]?.x??0)*.17,terceiro=ev==='puxao3'
            tocar('corda',terceiro ? .44 : .33,terceiro ? .77 : 1,lado)
            tocar('madeira',.34,terceiro ? 1.23 : .88,lado)
          }else if(evento[ev]&&som!==evento[ev]){
            const fraco=ev==='falso'||ev==='eco'
            tocar(evento[ev],fraco ? .13 : .31,fraco ? .72 : 1,ev==='eco'?-.57:0)
          }
        }
        if(j.mov.noChao&&!fim&&(passos+=dt*j.mov.velocidade)>.97){
          tocar(cais?'madeira':j.modo==='praca'?'passo':'areia',.17,.92+.04*sin(j.tempo*11))
          passos=0
        }
      }
    }
  },[],[])
  return {
    atualizar(j,dt,pausa=false){audio.atualizar({j,pausa,som:v.som},dt);v.som=''},
    desligar:audio.desligar
  }
}

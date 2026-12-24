import { audioDaPagina } from '../conforto/audio.js'
import { limitar } from './plano.js'

// Efeitos originais em memória. Os nomes do catálogo identificam timbres, não arquivos.
const {sin, exp, PI, abs, min, max} = Math
const mundos=['abismo','pincel','gravura','quadradinhos','lousa']
const ambientes=[...mundos,'feltro']
const eventos={
  giz:'giz', quadro:'papel', fechado:'madeira', partida:'risco', pulo:'salto',
  desenho:'risco', quebrou:'quebra', caiu:'queda', apagado:'apagar', mola:'mola',
  apoio:'giz', voltar:'papel', dobra:'papel', batalha:'sopro', vigia:'asa',
  golpe0:'sopro', golpe1:'apagar', golpe2:'salto', golpe3:'asa', folhas:'papel',
  florada:'apagar', infera:'asa', aviso:'brasa', engana:'brasa', agora:'metal',
  trava:'corrente', solta:'corrente', fim:'asa'
}
const duracoes={
  giz:.16,risco:.49,quebra:.23,apagar:.68,passo:.19,queda:.34,salto:.26,
  papel:.39,asa:1.04,sopro:.36,mola:.36,madeira:.33,brasa:.72,corrente:.78,
  metal:.46,erro:.21,gota:.22,ave:.42,bolha:.21
}
export const catalogo=[...ambientes,...Object.keys(duracoes)]

// Faixas de ruído obtidas por diferenças de filtros. Cada camada tem uma textura
// própria. O fim dos ambientes cruza com o início antes de fechar o laço.
function textura(ctx,nome){
  const hz=24000, longo=ambientes.includes(nome)
  const n=Math.ceil((longo?2.8:duracoes[nome])*hz),fade=longo?2400:0
  const buffer=ctx.createBuffer(1,n,hz),dados=buffer.getChannelData(0)
  let s=13275+catalogo.indexOf(nome)*4171,grave=0,medio=0,ar=0,fase=0
  const tau=2*PI
  function aleatorio(){
    s=(Math.imul(s,1664525)+1013904223)>>>0
    return s/2147483648-1
  }
  for(let i=0;i<n+fade;i++){
    const t=i/hz,u=i/n,r=aleatorio()
    grave+=(r-grave)*.022;medio+=(r-medio)*.15;ar+=(r-ar)*.58
    const baixo=grave*4, vento=(medio-grave)*2, fibra=ar-medio, ponta=r-ar
    const pulso=sin(tau*u)
    let v
    switch(nome){
      case 'abismo':v=baixo*(.68+.12*pulso)+.07*vento;break
      case 'pincel':v=(.47*vento+.1*fibra)*(.8+.19*pulso);break
      case 'gravura':v=.28*vento+.23*fibra+.12*baixo;break
      case 'quadradinhos':v=(.29*vento+.1*fibra)*(.74+.24*sin(tau*5*u));break
      case 'lousa':v=.26*baixo+.09*vento+.025*ponta;break
      case 'feltro':v=(.6*vento+.19*fibra)*(.66+.26*sin(tau*8*u)+.07*sin(tau*13*u));break
      case 'giz':case 'risco':{
        const traco=abs(sin(tau*u*(nome==='giz' ? .5:1.5)))
        fase+=tau*(1640+traco*620+55*vento)/hz
        v=(.39*fibra+.52*ponta+.09*sin(fase))*(.21+.76*traco)*(.84+.15*sin(t*199))
        break
      }
      case 'apagar':v=(.74*vento+.2*fibra)*abs(sin(tau*u));break
      case 'papel':v=(.24*vento+.42*fibra+.13*ponta)*abs(sin(9*u+sin(7*u)));break
      case 'asa':v=(.85*baixo+.37*vento+.07*fibra)*abs(sin(tau*u))**3;break
      case 'sopro':case 'salto':v=(.55*vento+.26*fibra*u)*sin(PI*u)**2;break
      case 'brasa':v=(.51*vento+.48*fibra+.24*ponta*(r>.9?1:0))*sin(PI*u);break
      case 'quebra':v=(.6*fibra+.4*vento)*exp(-12*(u%.29));break
      case 'passo':case 'queda':case 'madeira':case 'erro':{
        const f=nome==='madeira'?314:nome==='erro'?164:103
        v=(.76*baixo+.22*vento+.28*sin(tau*f*t*(1-.18*u)))*exp(-7*u)
        if(nome==='madeira')v+=.18*sin(tau*683*t)*exp(-11*u)
        break
      }
      case 'corrente':case 'metal':{
        const a=nome==='metal'?t:t%.148
        const elo=nome==='metal'?1.24:1-.065*Math.floor(t/.148)
        v=(.31*sin(tau*762*a*elo)+.23*sin(tau*1865*a*elo)+.17*sin(tau*2710*a*elo)
          +.42*fibra*exp(-120*a))*exp(-a*(nome==='metal'?12:29))
        break
      }
      case 'ave':
        fase+=tau*(2430+740*sin(PI*u)+240*sin(13*u))/hz
        v=.47*sin(fase)*abs(sin(tau*u))**3;break
      case 'gota':case 'bolha':case 'mola':{
        const f=nome==='mola'?166+420*u+54*sin(24*u):480+590*u
        fase+=tau*f/hz;v=(.53*sin(fase)+.11*vento)*exp(-4*u);break
      }
    }
    if(!longo)v*=min(1,t/.005,(1-u)*16)
    if(i<n)dados[i]=limitar(v,-1,1)
    else{
      const k=i-n
      dados[k]=dados[k]*(k/fade)+v*(1-k/fade)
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
    const ajustar=(param,x,t)=>param.setTargetAtTime(x,ctx.currentTime,t)
    function tocar(nome,volume=.31,taxa=1,lado=0,ambiente=false){
      if(!duracoes[nome])return
      const g=ganho(ambiente?fundo:fx),pan=ctx.createStereoPanner()
      pan.pan.value=lado;pan.connect(g)
      const f=fonte(nome,pan)
      f.playbackRate.value=taxa;g.gain.value=volume
      f.onended=()=>{f.disconnect();pan.disconnect();g.disconnect()}
      f.start()
    }
    let passos=0,tempo=0,asas=0,anterior,vez=0
    return {
      desligar(){for(const a of camadas)a.f.stop()},
      atualizar({j,som,pausa},dt){
        const giz=j.modo==='giz',g=j.giz,lago=v.tela==='lago'
        const mundo=lago?'gravura':giz?'lousa':j.modo==='galeria'?mundos[j.estilo]:'abismo'
        const perto=limitar(1-(g.s-g.apagador)/17,0,1)
        ajustar(fundo.gain,nivel('ambiente')*(pausa&&!lago ? .24:1),.065)
        ajustar(fx.gain,nivel('efeitos'),.04)
        for(const {nome,g:canal,f} of camadas){
          if(nome==='feltro'){
            ajustar(canal.gain,giz&&g.fase==='corre' ? .037+.26*perto*perto:0,.14)
            ajustar(f.playbackRate,.82+.62*perto,.26)
          }else ajustar(canal.gain,nome===mundo ? .22:0,.42)
        }
        if(som) tocar(som==='poca'||som==='perola'?'gota':som,.27)
        if(pausa&&!lago)return
        if(mundo!==anterior){tempo=.72;anterior=mundo}
        tempo-=dt
        if(tempo<=0){
          const lado=vez++%2 ? .54:-.54
          if(mundo==='pincel')tocar('ave',.115,1+lado*.19,lado,true)
          if(mundo==='gravura')tocar(vez%3?'gota':'madeira',.13,.77+lado*.35,lado,true)
          if(mundo==='quadradinhos')tocar('bolha',.11,.84+lado*.37,lado,true)
          tempo=(mundo==='quadradinhos' ? .82:2.86)+.39*sin(vez*3.7)
        }
        if(pausa)return
        if(j.modo==='infera'&&(asas-=dt)<=0){tocar('asa',.22,.81,0,true);asas=2.56}
        for(const ev of j.eventos){
          const nome=eventos[ev]
          if(!nome||nome===som||ev==='giz'&&giz)continue
          if(ev==='solta')tocar('asa',.23,.7)
          tocar(nome,ev==='folhas' ? .15:.34,ev==='engana'?1.43:ev==='solta' ? .7:1)
        }
        if(j.mov.noChao&&!j.terminada&&(passos+=dt*j.mov.velocidade)>.99){
          tocar(giz?'giz':mundo==='gravura'?'madeira':'passo',giz ? .075:.21,.86+.05*sin(j.tempo*11))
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

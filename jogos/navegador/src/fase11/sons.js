// Gravações originais do jogo (CREDITOS.md): /mapa/sons e /mapa/acoes.
// A hélice dá o giro do motor. O vento passa pelo lado da janela virada para o funil.
import { audioDaPagina } from '../conforto/audio.js'
import { distancia, limitar } from './plano.js'

const eventos = {
  caca:'vehicle-start', partida:'corrida', 'aviso-vento':'asa', sonda:'disco', longe:'poca',
  levado:'movement-dash', pousou:'movement-land', ultrapassou:'aro', rodada:'concha',
  medalha:'medal-award', 'salto-duna':'corrida', derrapa:'cascalho',
  pulo:'pulo', caiu:'fall-return', voltar:'fall-return', eco:'passo-gruta', apoio:'madeira',
  vigia:'espirito', golpe0:'weapon-swing', golpe1:'weapon-net', golpe2:'fishing-cast',
  golpe3:'espirito', folhas:'folhas', florada:'resina', aviso:'mandibula', passo:'pedra',
  agora:'bronze', trava:'trampolim', solta:'farol', fim:'expedition-complete'
}
const acoes = [...new Set(Object.values(eventos).filter(nome=>nome.includes('-') && nome!=='passo-gruta'))]
export const catalogo = [...new Set([...Object.values(eventos),'vespa','ceu','deserto','helice',
  'areia','riacho','patas','lanterna','mapa','perola','cristal','mandibula'])]

// Os dois canais passam pelo mesmo limitador da página. A mudança de ganho, posição
// e rotação fica no relógio do áudio mesmo se um quadro demorar.
function canal(mix, {ctx,nivel}, nome) {
  const fonte=ctx.createBufferSource(), pan=ctx.createStereoPanner(), ganho=ctx.createGain()
  ganho.gain.value=0
  fonte.connect(pan).connect(ganho).connect(ctx.destination)
  let ligado=false, encerrado=false
  mix.carregar(nome).then(buffer=>{
    if(!buffer||encerrado)return
    fonte.buffer=buffer;fonte.loop=true;fonte.start();ligado=true
  })
  function suave(param,valor,t) {
    if(Math.abs(param.value-valor)>.001 || !valor&&param.value!==0)param.setTargetAtTime(valor,ctx.currentTime,t)
  }
  return {
    ajustar(volume, giro, lado=0) {
      suave(ganho.gain,volume*nivel('ambiente'),volume ? .15:.06)
      suave(fonte.playbackRate,giro,.13)
      suave(pan.pan,lado,.18)
    },
    desligar(){encerrado=true;if(ligado)fonte.stop();ganho.disconnect()}
  }
}

export function criarSons(v) {
  let passos=0, anterior, areia=0, ecos=[]
  const audio=audioDaPagina(v.p,(mix,saida)=>{
    const motor=canal(mix,saida,'helice'),vento=canal(mix,saida,'ceu')
    return {
      desligar(){motor.desligar();vento.desligar()},
      atualizar({j,pausa,som},dt){
        const lago=v.tela==='lago', c=j.caca, t=c.tornado
        const pista=!pausa&&j.modo==='caca'&&c.fase!=='placar'
        const vel=limitar(c.v/24,0,1), forte=limitar(1-distancia(c,t)/86,0,1)
        const lado=Math.sin(c.ang-Math.atan2(t.x-c.x,t.z-c.z))
        const calmo=v.p.calmo
        mix.ajustar({deserto:lago?0:pausa ? .055:.24,riacho:lago ? .21:j.modo==='oasis'&&!pausa ? .1:0})
        motor.ajustar(pista&&c.fase!=='levado'?(.085+vel*.12)*(c.ar ? .6:1):0,.76+vel*.89)
        vento.ajustar(pista ? .07+forte*.3+t.forca*.14:0,.74+forte*.35,lado*(calmo ? .28:.8))
        if(som)mix.tocar(som,.3)
        if(pausa){ecos=[];return}
        if(j.modo==='batalha'&&anterior!==j.modo)mix.tocar('vespa',.36)
        anterior=j.modo
        for(const eco of ecos)if((eco.t-=dt)<=0)mix.tocar(eco.nome,eco.volume,.82,eco.lado)
        ecos=ecos.filter(a=>a.t>0)
        for(const ev of j.eventos){
          const nome=eventos[ev]
          if(!nome)continue
          if(ev==='passo'||ev==='eco'){
            const ponte=ev==='eco'
            mix.tocar(nome,.44,ponte?1.12:.64)
            if(!ponte)mix.tocar('patas',.34,.62)
            ecos.push({nome,t:.19,volume:.22,lado:-.46},{nome,t:.38,volume:.11,lado:.47})
          }else mix.tocar(nome,ev==='folhas'||ev==='derrapa' ? .19:.36,ev==='derrapa' ? .7:1)
        }
        areia-=dt
        if(pista&&c.derrapando&&!c.ar&&areia<=0){
          mix.tocar('areia',.12,.64+vel*.28,c.vira*.35);areia=.13
        }
        if(j.modo!=='caca'&&j.mov.noChao&&!j.terminada){
          passos+=dt*j.mov.velocidade
          if(passos>.96){mix.tocar(j.modo==='ponte'?'madeira':'areia',.19);passos=0}
        }
      }
    }
  },catalogo,acoes)
  return {
    atualizar(j,dt,pausa=false){audio.atualizar({j,pausa,som:v.som},dt);v.som=''},
    desligar:audio.desligar
  }
}

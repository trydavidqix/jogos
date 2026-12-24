import { audioDaPagina } from '../conforto/audio.js'
const eventos={
  vara:'asa',pulo:'pulo',pouso:'madeira',rasante:'saltoMar',voo:'gaivota',argola:'aro',luzinha:'cristal',
  impulso:'serpe',apoio:'disco',caiu:'fall-return',voltar:'fall-return',vigia:'espirito',
  golpe0:'weapon-swing',golpe1:'weapon-net',golpe2:'fishing-cast',golpe3:'espirito',
  folhas:'folhas',florada:'resina',aviso:'serpe',agora:'bronze',trava:'trampolim',solta:'farol',
  fim:'expedition-complete'
}
const acoes=['weapon-swing','weapon-net','fishing-cast','fall-return','expedition-complete']
export const catalogo=[...new Set([...Object.values(eventos),'vespa','ceu','riacho','cachoeira','roda-corrente','lanterna','mapa','perola','poca','concha','grama'])]
export function criarSons(v){
  let passo=0,anterior
  const audio=audioDaPagina(v.p,mix=>({atualizar({j,pausa,som},dt){
    const lago=v.tela==='lago',voo=j.modo==='voo',vara=j.modo==='vara'
    mix.ajustar({ceu:lago?0:pausa?.06:voo?.28:.18,riacho:lago||vara?.22:0,
      cachoeira:voo&&!pausa?.14+.08*Math.sin(j.voo.s*.07):0,
      'roda-corrente':j.modo==='roda'&&!pausa?j.roda.v*.05:0})
    if(som)mix.tocar(som,.34)
    if(pausa)return
    if(j.modo==='batalha'&&anterior!==j.modo)mix.tocar('vespa',.41)
    anterior=j.modo
    for(const ev of j.eventos)if(eventos[ev])mix.tocar(eventos[ev],ev==='folhas'?.2:.43)
    if(j.mov.noChao&&!vara&&j.modo!=='voo'&&!j.terminada){
      passo+=dt*j.mov.velocidade
      if(passo>.96){mix.tocar('grama',.22);passo=0}
    }
  }}),catalogo,acoes)
  return {atualizar(j,dt,pausa=false){
    audio.atualizar({j,pausa,som:v.som},dt);v.som=''
  }}
}

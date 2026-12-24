import { audioDaPagina } from '../conforto/audio.js'
const eventos={
  mini:'cristal',pulo:'pulo',tropeco:'rolha',desvio:'disco',sinos:'raposa',gelo:'aro',
  selar:'ponte',escorregou:'fall-return',voltar:'fall-return',batalha:'nevePasso',
  golpe0:'weapon-swing',golpe1:'weapon-net',golpe2:'fishing-cast',golpe3:'espirito',
  folhas:'folhas',florada:'resina',aviso:'lobo',pata:'cascalho',pisada:'trampolim',solta:'farol',
  fim:'expedition-complete'
}
const acoes=['weapon-swing','weapon-net','fishing-cast','fall-return','expedition-complete']
export const catalogo=[...new Set([...Object.values(eventos),'neve','riacho','helice','trem','bronze','lanterna','madeira','mapa','asa','perola','poca','concha'])]
export function criarSons(v){
  let passo=0
  const audio=audioDaPagina(v.p,mix=>({atualizar({j,pausa,som},dt){
    const mini=j.modo==='mini'
    const lago=v.tela==='lago'
    mix.ajustar({neve:lago||mini?0:pausa?.06:.22,riacho:lago?.22:0,
      helice:!pausa&&j.modo==='voo'?.24:0,trem:mini&&!pausa&&!j.aguarda?j.patim.v*.036:0})
    if(som.startsWith('sino'))mix.tocar('bronze',.45,.64+.19*Number(som.at(-1)))
    else if(som)mix.tocar(som,.34)
    if(pausa)return
    for(const ev of j.eventos)if(eventos[ev])mix.tocar(eventos[ev],ev==='folhas'?.2:.43)
    if(j.mov.noChao&&!mini&&j.modo!=='voo'&&!j.terminada){
      passo+=dt*j.mov.velocidade
      if(passo>.96){mix.tocar('nevePasso',.22);passo=0}
    }
  }}),catalogo,acoes)
  return {atualizar(j,dt,pausa=false){
    audio.atualizar({j,pausa,som:v.som},dt);v.som=''
  }}
}

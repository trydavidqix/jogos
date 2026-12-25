// audioDaPagina aplica os volumes, o limitador e o modo calmo.
export const acoes = ['ui-click','progression-growth','lighthouse-activate','expedition-complete']
const colheita = {
  madeira:['madeira',.29,.87], pedra:['pedra',.23,.94], fruta:['rolha',.22,1.08],
  peixe:['bolhas',.24,.96], trigo:['reino-trigo',.25,1],
  brasa:['pavio',.2,.89], cristal:['cristal',.23,.86],
}
const efeitos = {
  guardou:['reino-guardar',.23,1], por:['madeira',.21,1], mudou:['rolha',.16,.85],
  tirou:['cava',.17,.86], nao:['ui-click',.12,.68], cheio:['ui-click',.12,.72],
  acordou:['reino-acordar',.31,1], adormeceu:['concha',.13,.72],
  errada:['rolha',.17,.67], abriu:['reino-abrir',.31,1],
  melhorou:['progression-growth',.24,.91], etapa:['lighthouse-activate',.27,.91],
  festa:['expedition-complete',.32,.97], chegou:['patas',.13,1.06],
}
export const preparar = [...new Set(['porto', ...[...Object.values(colheita),...Object.values(efeitos)].map(v=>v[0])])]
const prioridade = ['chegou','adormeceu','acordou','melhorou','abriu','etapa','festa']

export function criarSonsReino(mix) {
  let ultimo, fundo=0, equipe=0, gesto=0, especial=0
  return {
    atualizar(j,dt=0) {
      equipe-=dt; gesto-=dt; especial-=dt
      if ((fundo-=dt)<=0) { mix.ajustar({porto:.12}); fundo=.2 }
      const fila=j.eventos
      let aviso, mao, longe
      for (let k=fila.length-1;k>=0 && fila[k]!==ultimo;k--) {
        const e=fila[k], tipo=e.tipo
        if (tipo==='apanhou' || tipo==='guardou') {
          if (e.quem==null) mao??=e
          else longe??=e
        } else if (prioridade.includes(tipo)) {
          if (!aviso || prioridade.indexOf(tipo)>prioridade.indexOf(aviso.tipo)) aviso=e
        } else if (Object.hasOwn(efeitos,tipo)) mao??=e
      }
      ultimo=fila.at(-1)
      if (aviso && (especial<=0 || ['abriu','melhorou','etapa','festa'].includes(aviso.tipo))) {
        mix.tocar(...efeitos[aviso.tipo])
        especial=.36
      }
      if (mao && gesto<=0) {
        const s=mao.tipo==='apanhou'?colheita[mao.recurso]:efeitos[mao.tipo]
        if (s) mix.tocar(...s)
        gesto=['nao','cheio','errada'].includes(mao.tipo) ? .25 : .055
      } else if (longe && equipe<=0 && especial<=0 && gesto<=0) {
        const [nome,volume,taxa]=longe.tipo==='guardou'?efeitos.guardou:colheita[longe.recurso]
        mix.tocar(nome,volume*.34,taxa,Math.max(-.55,Math.min(.55,(longe.x||0)/40)))
        equipe=.56
      }
    },
    desligar() {
      mix.ajustar({})
      ultimo=null
      fundo=equipe=gesto=especial=0
    },
  }
}


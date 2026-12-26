// "arquivo" é o nome usado pela mistura e pelo catálogo, sem extensão.
export const SONS = [
  ['virar','Virar bicho','Ao assumir uma forma.',.25],
  ['voltar','Voltar a ser menino','Ao deixar a forma.',.23],
  ['patada','Patada','Quando o urso bate na pedra.',.32],
  ['partir','Pedra rachando','Na terceira patada.',.21],
  ['cavar','Cavar','Quando a raposa procura uma pista na terra.',.24],
  ['arco','Salto no arco','Ao cruzar a luz com o golfinho.',.21],
  ['pena','Pena de luz','A cada pena, um som mais alto na escala.',.24],
  ['rasante','Vento sobre a água','Enquanto o falcão voa rente à água.',.28],
  ['marca','Pegada de luz','Ao achar uma nova marca.',.16],
  ['festa','Quatro pegadas de ouro','Ao completar as doze marcas.',.23],
].map(([id,nome,quando,volume])=>({id,arquivo:'forma-'+id,nome,quando,volume}))

const porTipo={virou:'virar',voltou:'voltar',patada:'patada',partiu:'partir',cavou:'cavar',
  arco:'arco',pena:'pena',marca:'marca',festa:'festa'}
const limitar=v=>Number.isFinite(v)?Math.min(1,Math.max(0,v)):0

export function criarSonsFormas(criar=url=>new Audio(url)) {
  const faixas=new Map()
  let pausa=false, volume=1, vento=0, tocando=false
  function obter(id) {
    if (!faixas.has(id)) {
      const som=SONS.find(s=>s.id===id)
      const audio=criar('/mapa/sons/'+som.arquivo+'.mp3')
      audio.loop=id==='rasante'
      audio.preservesPitch=false
      faixas.set(id,{som,audio})
    }
    return faixas.get(id)
  }
  function tocar(a) {
    try { a.play()?.catch(()=>{}) } catch { /* O navegador ainda não liberou o som. */ }
  }
  function parar() {
    for (const {audio} of faixas.values()) audio.pause()
    tocando=false
    vento=0
  }
  return {
    eventos(lista, nivel=volume) {
      const anterior=volume
      volume=limitar(nivel)
      if (!volume) { if (anterior) parar(); return }
      if (pausa || !lista.length) return
      const festa=lista.some(e=>e.tipo==='festa')
      for (const e of lista) {
        const id=porTipo[e.tipo]
        if (!id || id==='marca' && festa) continue
        const {som,audio}=obter(id)
        audio.volume=som.volume*volume*(lista.length>1 ? .8 : 1)
        audio.playbackRate=id==='pena' ? .82*2**(limitar(((e.n??1)-1)/7)*.75):
          id==='patada' ? .9+.05*(e.n||1):1
        audio.currentTime=0
        tocar(audio)
      }
    },
    passo(dt,{forma,velocidade=0,rasante}) {
      if (pausa) return
      const alvo=forma==='falcao' && rasante?volume*(.3+.7*limitar(velocidade/16)):0
      if (!tocando && !alvo) return
      const {som,audio}=obter('rasante')
      vento+=(alvo-vento)*(1-Math.exp(-9*Math.max(0,dt)))
      audio.volume=som.volume*vento
      audio.playbackRate=.85+.23*limitar(velocidade/16)
      if (!alvo && vento<.003) { audio.pause(); vento=0; tocando=false }
      else if (!tocando) { tocando=true; tocar(audio) }
    },
    definirPausa(b) {
      pausa=!!b
      if (pausa) parar()
    },
  }
}


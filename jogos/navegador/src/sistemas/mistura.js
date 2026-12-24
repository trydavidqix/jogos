// Os ambientes são trechos já emendados em amostras. As rampas rodam no
// relógio do áudio, sem depender de quantos quadros o navegador desenha.
export function criarMistura(contexto, buscar = fetch) {
  const buffers = new Map(), canais = new Map(), pendentes = new Set()
  const falhas = new Set(), prontos = new Map()
  const fundo = contexto.createGain(), efeitos = contexto.createGain()
  fundo.connect(contexto.destination)
  efeitos.connect(contexto.destination)
  let alvos = {}, pausa = false, perigo = false, versao = 0

  function carregar(nome) {
    if (!buffers.has(nome)) {
      const tarefa = buscar('/mapa/sons/' + nome + '.mp3').then(res => {
        if (!res.ok) throw new Error(String(res.status))
        return res.arrayBuffer()
      }).then(dados => contexto.decodeAudioData(dados)).then(buffer => {
        prontos.set(nome,buffer)
        return buffer
      }).catch(erro => {
        console.warn('Som indisponível', nome, erro)
        falhas.add(nome)
        return null
      })
      buffers.set(nome, tarefa)
    }
    return buffers.get(nome)
  }

  function ligar(nome, buffer) {
    if (!buffer || !(alvos[nome]>=.003) || canais.has(nome)) return
    const fonte = contexto.createBufferSource(), ganho = contexto.createGain()
    fonte.buffer = buffer
    fonte.loop = true
    ganho.gain.value = 0
    fonte.connect(ganho).connect(fundo)
    fonte.start()
    const nivel = alvos[nome]
    ganho.gain.setTargetAtTime(nivel, contexto.currentTime, .36)
    canais.set(nome, {fonte, ganho, nivel})
  }

  function ajustar(volumes, rapido = false) {
    alvos = volumes
    const agora = contexto.currentTime
    for (const nome in alvos) {
      if (alvos[nome] < .003 || canais.has(nome) || pendentes.has(nome) || falhas.has(nome)) continue
      pendentes.add(nome)
      carregar(nome).then(buffer => {
        // A página pode ter mudado de fase durante o download.
        pendentes.delete(nome)
        ligar(nome, buffer)
      })
    }
    for (const [nome, canal] of canais) {
      const nivel = alvos[nome] >= .003 ? alvos[nome] : 0
      if (Math.abs(nivel - canal.nivel) > .002 || (!nivel && canal.nivel)) {
        canal.ganho.gain.setTargetAtTime(nivel, agora, rapido ? .085 : .36)
        canal.nivel = nivel
        canal.fim = agora + (rapido ? .8 : 2.8)
      }
      if (!nivel && agora >= (canal.fim ?? 0)) {
        canal.fonte.stop()
        canal.ganho.disconnect()
        canais.delete(nome)
      }
    }
  }

  function tocar(nome, volume, velocidade = 1, lado = 0, animal = false) {
    if (pausa || (animal && perigo)) return
    const pedido = versao, inicio = contexto.currentTime
    function iniciar(buffer) {
      if (!buffer || pausa || pedido !== versao || (animal && perigo) ||
          contexto.currentTime - inicio > .35 || contexto.state !== 'running') return
      const fonte = contexto.createBufferSource(), ganho = contexto.createGain()
      fonte.buffer = buffer
      fonte.playbackRate.value = velocidade
      ganho.gain.value = volume
      fonte.connect(ganho)
      if (lado && contexto.createStereoPanner) {
        const pan = contexto.createStereoPanner()
        pan.pan.value = Math.max(-1, Math.min(1, lado))
        ganho.connect(pan).connect(efeitos)
      } else ganho.connect(efeitos)
      fonte.start()
    }
    // O primeiro desenho da ponte pode ocupar a thread por vários quadros.
    // Para um som pronto, agendar antes de desenhar, sem esperar a microtarefa.
    if (prontos.has(nome)) iniciar(prontos.get(nome))
    else carregar(nome).then(iniciar)
  }
  function prioridade(menu, alerta) {
    if (pausa === menu && perigo === alerta) return
    if (menu) versao++
    pausa = menu
    perigo = alerta
    const t = contexto.currentTime
    fundo.gain.setTargetAtTime(menu ? .16 : alerta ? .33 : 1, t, menu || alerta ? .05 : .25)
    efeitos.gain.setTargetAtTime(menu ? 0 : alerta ? .25 : 1, t, .035)
  }
  return {ajustar, tocar, prioridade, carregar, disponivel:nome=>!falhas.has(nome)}
}

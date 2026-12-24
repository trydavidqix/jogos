// Uma partida, uma aposta. Só o cartão atual é entregue à interface.
const aposta = { tipo: 'raposa', titulo: 'A aposta',
  texto: 'Duvido você fazer essa raposa sentar sem dizer nada.' }
const dica = { ...aposta, dica: 'WASD para andar. E se você parar?' }
const menino = (texto, segundos) => ({ tipo: 'menino', titulo: 'O menino', texto, segundos })
const papel = { tipo: 'papel', titulo: 'Bilhete molhado',
  texto: 'Quem pescou o filhote tem que soltar a linha.', segundos: 6 }
const ganhou = [menino('Ganhei!', 2.5), papel, menino('Eu nem usei isca!', 3.5),
  menino('Se eu soltar, você vai embora?', 5)]
const atalho = [papel, menino('Mas ela vem porque quer. Quer, né?', 5)]
const cristais = ['cristal0', 'cristal1', 'cristal2']
const ameaca = o => o.vida > 0 && (o.fase === 'aviso' || o.fase === 'ataque')

export class Aposta {
  tempo = 0
  indice = 0
  sequencia = null

  constructor(fase) {
    this.fase = fase
    // Os cristais recolhidos numa visita anterior já estão no diário.
    this.pendentes = cristais.filter(id => !fase.tem(id))
  }

  encontrar(sequencia = atalho) {
    if (this.sequencia) return
    this.sequencia = sequencia
    this.tempo = 0
  }

  get terminou() {
    return this.sequencia?.length === this.indice
  }

  passo(dt, { raposa, andando, noChao, campanha, oculto, pescando, inimigos }) {
    if (this.terminou) return null
    const pausa = oculto || pescando || inimigos?.some(ameaca)
    if (!this.sequencia) {
      if (campanha || (!raposa && andando) || this.pendentes.some(id => this.fase.tem(id))) {
        this.encontrar()
      } else if (!pausa && noChao && !andando &&
          raposa?.modelo.visible && raposa.guia.estado === 'sentar') {
        this.encontrar(ganhou)
      }
    }
    if (pausa) return null
    if (!this.sequencia) {
      if (!raposa?.modelo.visible) return null
      this.tempo += dt
      return this.tempo < 2 ? aposta : dica
    }
    this.tempo += dt
    if (this.tempo >= this.sequencia[this.indice].segundos) {
      this.tempo = 0
      this.indice++
    }
    return this.sequencia[this.indice] ?? null
  }
}

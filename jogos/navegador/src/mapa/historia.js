import {Final, falaSubstituta} from './verso.js'
import {Desvios} from './desvios.js'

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

// A folha guarda apenas a leitura. Selos, medalhas e nós continuam em Fase e Jornada.
export const selos = [
  ['cristal1', 'Jardim', 'boia', 'Jardim das Marés'],
  ['cristal0', 'Bosque', 'remo', 'Bosque de Âmbar'],
  ['templo', 'Templo', 'porta', 'Bosque de Âmbar'],
  ['perola0', 'Nácar', 'risco1', 'Catedral de Nácar'],
  ['perola1', 'Fenda', 'risco2', 'Fenda das Medusas'],
  ['guardia', 'Guardiã', 'risco3', 'Guardiã'],
  ['cristal2', 'Enseada', 'unha', 'Enseada da Lua'],
  ['farol', 'Farol', 'farol', 'Enseada da Lua']
]

const chave = 'ambar-bilhete-v1'
const antigas = {
  cristal1: ['boia'], cristal0: ['remo'], cristal2: ['unha'],
  templo: ['sinal', 'arco', 'roda', 'travessia'], perola0: ['nacar'], perola1: ['fogo'],
  guardia: ['ritmo', 'erro', 'tres', 'resposta', 'saida'], farol: ['luz', 'rotas']
}
const textos = {
  boia: 'Se era um peixe, por que mordeu a parte que ficou na areia?',
  remo: 'Guarde o desenho do remo. Falta a boia do Jardim.',
  par: 'A ponta do remo bate bem onde a cachoeira cai.',
  sinal: 'Um puxão diz que estou aqui. Dois dizem que estou segurando.',
  arco: 'E o terceiro?',
  roda: 'Ponte de serviço. Passe com cuidado. A madeira já navegou.',
  travessia: 'Travessia feita. Veja no mapa o que falta pro farol.',
  nacar: 'Um. Tô aqui.',
  fogo: 'Dois. Tô segurando.',
  raia: 'Procure a raia no Santuário da Guardiã.',
  ritmo: 'F na faixa dourada. Espere a próxima volta.',
  erro: 'Tudo bem. Eu começo de novo.',
  tres: 'Três. Pode soltar.',
  resposta: 'Foi isso que eu esqueci de dizer.',
  saida: 'F para subir à Enseada da Lua. Ou nade até a praia.',
  unha: 'Uma unha torta. Onde eu já vi isso?',
  luz: 'O sinal chegou até a dobra!',
  rotas: 'B abre as Rotas de Âmbar. Solte os nós que faltam.',
  lembrar: 'A luz já está no fio. B para buscar os nós que faltam.'
}
const depois = {
  boia: 'p1', remo: 'p2', arco: 'arcoBosque', unha: 'p7'
}
const guias = new Set(['remo','travessia','raia','ritmo','saida','rotas','lembrar'])
const inscricoes = new Set(['sinal','roda','tres'])

export class Folha {
  lidas = new Set()
  fila = []
  atual = null
  tempo = 0

  constructor(fase, vitorias, armazenamento) {
    this.fase = fase
    this.vitorias = vitorias
    this.total = fase.feitos.size
    this.pulsos = fase.pulsos
    this.aposta = new Aposta(fase)
    this.atravessou = fase.tem('templo')
    let dados
    try {
      this.storage = armazenamento ?? globalThis.localStorage
      dados = JSON.parse(this.storage?.getItem(chave) ?? 'null')
    } catch { dados = null }
    if (Array.isArray(dados?.lidas)) {
      for (const id of dados.lidas) if (Object.hasOwn(textos, id) || ['livre','porto','enseada','voltar'].includes(id)) this.lidas.add(id)
    }
    this.abertura = dados?.abertura === true || fase.selos > 0 || vitorias > 0
    // Só há dúvida sobre a ordem se as duas metades ainda estão no save.
    // Com uma só, ordem() reconstrói o fundo pela Fase e pela Jornada.
    this.primeiro = this.completa && ['luz','nos'].includes(dados?.primeiro) ? dados.primeiro : null
    this.desvios = new Desvios(dados?.desvios)
    // Jornada e Fase autorizam cada metade. Um bilhete órfão não libera a cena.
    this.final = new Final({
      primeiraConclusao: this.completa ? (this.primeiro === 'luz' ? 'farol' : this.primeiro ?? dados?.primeiraConclusao) : null,
      versoVisto: vitorias === 8 && dados?.versoVisto === true,
      gestos: this.completa && dados?.gestos,
      segundaPata: this.completa && dados?.segundaPata === true
    })
    // Restaurar o papel pelo save, sem recitar tudo o que já aconteceu.
    for (const [id, ids] of Object.entries(antigas)) {
      if (fase.tem(id)) for (const pista of ids) this.lidas.add(pista)
    }
    if (this.par) this.lidas.add('par')
    if (this.perolas) this.lidas.add('raia')
    this.visita = false
    this.ordem()
  }

  get par() { return this.fase.tem('cristal0') && this.fase.tem('cristal1') }
  get perolas() { return this.fase.tem('perola0') && this.fase.tem('perola1') }
  get completa() { return this.fase.completa && this.vitorias === 8 }

  salvar() {
    try {
      this.storage?.setItem(chave, JSON.stringify({
        abertura: this.abertura, lidas: [...this.lidas], primeiro: this.primeiro,
        ...this.final.estado(), desvios:this.desvios.estado()
      }))
    } catch { this.storage = null }
  }

  ordem() {
    if (this.primeiro || this.completa) return
    if (this.fase.completa || this.vitorias === 8) {
      this.primeiro = this.fase.completa ? 'luz' : 'nos'
      this.final.primeiraConclusao = this.primeiro === 'luz' ? 'farol' : 'nos'
      this.salvar()
    }
  }

  // Mesmo sem espaço para outra fala, registrar o que aconteceu neste quadro.
  observar(dt, resumo, principal) {
    const d = this.desvios, antes = d.revisao
    // O carregamento da raposa pode deixar a aposta sem cartão por alguns quadros.
    // Com o encontro final por fazer, os desvios também esperam no Porto.
    const { pos } = resumo
    const encontro = this.completa && !this.final.segundaPata && !!pos && Math.hypot(pos.x, pos.z) < 15
    resumo.oculto ||= !!principal || !this.abertura || encontro
    const extra = d.passo(dt, resumo)
    if (antes !== d.revisao) this.salvar()
    return principal ?? extra
  }

  incluir(...ids) {
    for (const id of ids) {
      if (!this.lidas.has(id) && !this.fila.includes(id)) this.fila.push(id)
    }
  }

  descobrir(vitorias) {
    const f = this.fase
    const venceu = vitorias === 8 && this.vitorias < 8
    this.vitorias = vitorias
    this.total = f.feitos.size
    if (venceu) {
      this.abertura = true
      this.aposta = this.atual = null
      this.fila.length = 0
      // Jornada já gravou a vitória. A leitura ainda está pendente, mesmo com H.
      if (this.primeiro) this.salvar()
    }
    this.ordem()
    if (f.tem('cristal1')) this.incluir('boia')
    if (f.tem('cristal0')) this.incluir('remo')
    if (this.par && !f.tem('templo')) this.incluir('par')
    if (f.tem('templo') && !this.atravessou) {
      this.atravessou = true
      if (f.tem('guardia')) this.incluir('travessia')
    }
    if (f.tem('perola0')) this.incluir('nacar')
    if (f.tem('perola1')) this.incluir('fogo')
    if (this.perolas && !f.tem('guardia')) this.incluir('raia')
    if (f.tem('guardia') && !this.lidas.has('tres')) this.incluir('tres','resposta','saida')
    if (f.tem('cristal2')) this.incluir('unha')
    if (f.completa) {
      this.incluir('luz')
      if (!this.lidas.has('lembrar')) this.incluir('rotas')
    }
    // O que acabou de acontecer à vista tem prioridade sobre falas antigas.
    if (f.completa) this.priorizar('luz','rotas')
    else if (this.fila.includes('tres')) this.priorizar('tres','resposta','saida')
  }

  priorizar(...ids) {
    const inicio = ids.filter(id => this.fila.includes(id))
    if (!inicio.length) return
    this.fila = [...inicio, ...this.fila.filter(id => !ids.includes(id))]
    if (this.atual && !ids.includes(this.atual.id)) this.atual = null
  }

  // Revalidar também o cartão corrente. A criança pode chegar antes da fala.
  vale(id, contexto) {
    const f = this.fase
    // Quem chega rápido ao farol já passou pelos pulsos, pelo cristal e pelo altar.
    // Essas pistas não devem reaparecer no Porto, entre os gestos do final.
    if (f.completa && !['luz','rotas','lembrar'].includes(id)) return false
    switch (id) {
      case 'remo': return this.vitorias === 8 || !this.par
      case 'sinal': return !f.tem('templo') && !f.tem('guardia') && this.vitorias < 8
      case 'par': case 'arco': case 'roda': return !f.tem('templo')
      case 'raia': return !f.tem('guardia') && contexto.acao !== 'pulso'
      case 'ritmo': case 'erro': return contexto.acao === 'pulso'
      case 'saida': return contexto.acao === 'saida'
      case 'rotas': return this.vitorias < 8 && !this.fila.includes('lembrar')
      case 'lembrar': return this.vitorias < 8
      default: return true
    }
  }

  ler(id) {
    const alternativo = falaSubstituta(depois[id], {vitorias:this.vitorias, p6:this.fase.tem('guardia')})?.texto
    const texto = alternativo || textos[id]
    const titulo = inscricoes.has(id) ? 'Inscrição'
      : guias.has(id) && !alternativo ? 'Guia' : 'O menino'
    this.lidas.add(id)
    this.salvar()
    return { id, titulo, texto, tipo: titulo === 'O menino' ? 'menino' : 'papel',
      segundos: texto.length > 44 ? 6 : 3.8 }
  }

  passo(dt, c) {
    const f = this.fase
    if (this.total !== f.feitos.size || this.vitorias !== c.vitorias) this.descobrir(c.vitorias)
    if (this.vitorias === 8) {
      const final = this.final
      const antes = final.versoVisto, gestos = final.gestos.size, pata = final.segundaPata
      const luz = final.versoVisto && (this.atual?.id === 'luz' || this.fila.includes('luz'))
      this.falaFinal = final.passo(dt, {
        ...c, p6:f.tem('guardia'), p8:f.completa,
        oculto:c.oculto || luz || (c.campanha && !c.revelar)
      })
      if (antes !== final.versoVisto || pata !== final.segundaPata || gestos !== final.gestos.size) this.salvar()
      if (c.pescaRecompensa && !f.completa) this.incluir('boia')
      if (this.falaFinal) return this.falaFinal
    }
    if (this.visita && !c.campanha && f.completa && this.vitorias < 8) this.incluir('lembrar')
    this.visita = c.campanha
    if (!this.atravessou && c.arco) this.incluir('sinal','arco')
    if (!this.atravessou && c.roda) this.incluir('roda')
    if (c.acao === 'pulso') {
      this.incluir('ritmo')
      if (this.pulsos && !f.pulsos) this.incluir('erro')
      if (this.fila.length) this.priorizar('ritmo','erro')
    }
    this.pulsos = f.pulsos
    if (!this.abertura) {
      if (this.fila.length) this.aposta.encontrar()
      const cartao = this.aposta.passo(dt, { ...c, oculto: c.oculto || (c.foraDeTerra && !this.aposta.sequencia) })
      if (cartao === papel || this.aposta.terminou) {
        this.abertura = true
        this.salvar()
      }
      return cartao
    }
    if (this.aposta) {
      if (this.aposta.sequencia && !this.aposta.terminou && c.acao !== 'pulso' && !f.completa) {
        return this.aposta.passo(dt, c)
      }
      this.aposta = null
    }
    if (!this.atual && !this.fila.length) return null
    if (c.oculto || c.pescando || c.campanha || c.inimigos?.some(ameaca)) return null
    this.tempo += dt
    if (this.atual && (!this.vale(this.atual.id, c) || this.tempo >= this.atual.segundos)) {
      this.atual = null
    }
    while (!this.atual && this.fila.length) {
      const id = this.fila.shift()
      if (this.vale(id, c)) {
        this.atual = this.ler(id)
        this.tempo = 0
      }
    }
    return this.atual
  }
}

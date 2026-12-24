// Etapa 4 da história ("O verso e a volta"): revelação de Ínfera (R8), cena final P9,
// duas ordens de conclusão (farol ou oito nós primeiro) e falas substitutas pós-R8.
// Módulo puro: sem DOM, sem Three.js e sem acesso direto a localStorage.
//
// Nada da revelação (quem pescou quem, a porta com o menino, o título completo)
// sai deste módulo antes de R8 estar vencida (`r8 === true` ou `vitorias >= 8`).
//
// Como ligar `Final` em cada quadro (`mundo.js`):
//   const final = new Final(estadoSalvo)
//   const cartao = final.passo(dt, resumo)
//   // Para salvar em localStorage['ambar-bilhete-v1']: final.estado()
//
// Campos esperados em `resumo` e origem no código atual:
// - r8 (ou vitorias): progresso.completa ou progresso.vitorias >= 8 (`Jornada` em src/campanha/confronto.js;
//     hoje `progresso` é local a `criarExpedicao` em src/campanha/expedicao.js e precisa ser exposto)
// - p6 (ou guardia): marcos.fase.tem('guardia') (`Fase` em src/campanha/fase.js)
// - p8 (ou farol): marcos.fase.completa (`Fase` em src/campanha/fase.js)
// - pos: mov.pos (`Travessia` em src/sistemas/travessia.js)
// - noChao: mov.noChao (`Travessia`)
// - andando: Boolean(e.x || e.z) ou mov.velocidade > 0.1 (`src/mundo.js`)
// - naPonte: Boolean(ponteEm(mov.pos.x, mov.pos.z)) (`ponteEm` em src/mapa/relevo.js)
// - emPlataforma: Boolean(mov.plataforma) (`Travessia`)
// - nadando: mov.nadando (`Travessia`)
// - voo: voo.ativo (`Voo` em src/sistemas/asa.js)
// - veiculo: conduz.ativo (`Conducao` em src/sistemas/conduzir.js)
// - galeria: Boolean(mov.galeria) (`Travessia` — templo ou rota)
// - campanha: expedicao.ativo (`src/campanha/expedicao.js`)
// - raposa: objeto `{ modelo: { visible }, guia: { estado } }` (`src/companheiro/raposa.js` / `companheiro.js`) ou null
// - acenar: mov.estado === 'acenar' (ou gesto === 'acenar' em src/mundo.js, fora de menus e veículos)
// - pescaRecompensa: evento === 'recompensa' retornado por `pesca.passo` (`src/sistemas/pesca.js`)
// - pescando: Boolean(pesca.fase) (`Pesca` em src/sistemas/pesca.js)
// - inimigos: (expedicao.jogo ?? noturnos)?.todos (`Confronto` / `Noturnos`)
// - perigo: Boolean(jogo?.queimadura > 0 || mov.emRecuo) (opcional)
// - menu: !menuRotas.hidden || vista.aberta || passagem.ocupada || expedicao.transicao (`src/mundo.js`)
// - oculto: document.body.classList.contains('limpo') (`src/mundo.js`, tecla H)
//
// Estado a gravar em `ambar-bilhete-v1` (devolvido por `final.estado()`):
// - primeiraConclusao: 'farol' | 'nos' | null
// - versoVisto: boolean
// - gestos: Array<'aceno' | 'pesca'>
// - segundaPata: boolean

import { falas } from '../campanha/falas.js'

const { hypot } = Math

// HISTORIA.md 9.2: 3 s para frases curtas (até 44 caracteres) e até 6 s acima disso.
const duracao = texto => texto.length <= 44 ? 3 : texto.length <= 54 ? 5 : 6

const cartao = (tipo, titulo, texto, extra) => Object.freeze({
  tipo,
  titulo,
  texto,
  segundos: duracao(texto),
  ...extra,
})

const menino = (texto, extra) => cartao('menino', 'O menino', texto, extra)
const guia = (texto, extra) => cartao('papel', 'Guia', texto, extra)
const infera = (texto, extra) => cartao('papel', falas[7].guardiao, texto, extra)

export const TITULO_INICIAL = 'O bilhete molhado'
const TITULO_FINAL = 'A raposa que pescou um menino'

// Textos internos da revelação: nunca exportados diretamente; só saem após R8 vencida.
const QUADROS_BASE = Object.freeze([
  infera('Idade do filhote no dia da pesca… três anos.', { desenho: 'verso1' }),
  menino('Então o filhote era eu?', { desenho: 'verso2' }),
  infera('Foi ela que pescou você.', { desenho: 'verso3' }),
  infera('Você largou a vara pra abraçar sua amiga. Foi aí que faltou o terceiro puxão.', { desenho: falas[7].desenho }),
])

const SEGUINTE_SEM_P6 = menino('Já sei o que preciso dizer lá embaixo.')
const SEGUINTE_COM_P6 = menino('Já dei o terceiro. Falta mandar pelo farol.')
const SEGUINTE_COM_P8 = menino('Será que meu recado chegou à praia?')

const RESUMO_SEM_P8 = guia('Esc para voltar às ilhas e acender o farol.', { desenho: 'farolApagado' })
const RESUMO_COM_P8 = guia('Esc para voltar às ilhas. Encontre sua amiga no Porto.', { desenho: falas[7].desenho })

const P8_ANTES_DE_R8 = guia('B abre as Rotas de Âmbar. Solte os nós que faltam.', { desenho: 'farol' })
const R8_ANTES_DE_P8 = Object.freeze([
  infera('Sua resposta precisa da luz da Enseada.', { desenho: 'farolApagado' }),
  guia('Volte ao arquipélago e siga a seta.'),
])
const DUAS_PARTES_COMPLETAS = Object.freeze([
  menino('A linha tá solta. Quero ver o que ela vai fazer.', { desenho: 'noAberto' }),
  guia('Volte ao Porto das Velas.'),
])
const RETORNO_TUDO_SALVO = cartao(
  'papel',
  'Bilhete molhado',
  'Uma raposa pescou um menino. Hoje ele pode voltar por conta própria.',
  { desenho: falas[7].desenho },
)

const P9_ABERTURA = Object.freeze([
  menino('Pode soltar. Eu já sei voltar.', { desenho: 'boia' }),
  guia('Espere um pouquinho. Veja o que ela faz.'),
])
const P9_SENTOU = Object.freeze([
  menino('Ah. Agora é a minha vez de ir até você.'),
  guia('Pare e use E para acenar. Ou pesque com F na margem.'),
])
const P9_EM_TERRA = guia('Pare e use E para acenar. Ou vá pescar na margem.')
const P9_ACENO = menino('Vem comigo? Vou bem devagar.', { desenho: 'maoEPata' })
const P9_PESCA = menino('Guardei o melhor lugar pra você.', { desenho: 'boia' })
const P9_VOCE_VEIO = menino('Você veio!', { desenho: 'maoEPata' })
const NOTA_BISCOITO = cartao(
  'papel',
  'Nota do menino',
  'Quatro puxões querem dizer biscoito. Posso pedir dois?',
  { desenho: 'biscoito' },
)

const SUBSTITUTAS_POS_R8 = Object.freeze({
  p0: menino('Aqui! As duas marquinhas dos dentes dela!', { desenho: 'boia' }),
  p1: menino('Aqui! As duas marquinhas dos dentes dela!', { desenho: 'boia' }),
  primeiraPesca: menino('Aqui! As duas marquinhas dos dentes dela!', { desenho: 'boia' }),
  p2: menino('Será que o remo veio da nossa escuna?', { desenho: 'remo' }),
  arcoSemP6: menino('Dessa vez eu vou até três.'),
  p7: menino('A unha torta dela!', { desenho: 'unha' }),
})
const ARCO_COM_P6 = menino('Um, dois, três. Agora eu sei.')
const P3_DEPOIS_DE_P6 = guia('Travessia feita. Veja no mapa o que falta pro farol.')
const P8_ANTES_DE_R8_RETORNO = guia('A luz já está no fio. B para buscar os nós que faltam.', { desenho: 'farol' })

const ameaca = o => o && o.vida > 0 && (o.fase === 'aviso' || o.fase === 'ataque')
const temR8 = d => Boolean(d?.r8 || (Number.isFinite(d?.vitorias) && d.vitorias >= 8))
const temP8 = d => Boolean(d?.p8 || d?.farol)
const temP6 = d => Boolean(d?.p6 || d?.guardia)

export function noPortoSeco({
  pos,
  noChao = false,
  naPonte = false,
  emPlataforma = false,
  nadando = false,
  voo = false,
  veiculo = false,
  galeria = false,
  campanha = false,
} = {}) {
  if (!pos || !noChao || naPonte || emPlataforma || nadando || voo || veiculo || galeria || campanha) {
    return false
  }
  return hypot(pos.x, pos.z) < 15
}

export function sugerirPescaP9({ margem = false, interacaoPrioritaria = false } = {}) {
  return Boolean(margem && !interacaoPrioritaria)
}

export function tituloHistoria(estado = {}) {
  return temR8(estado) && Boolean(estado.segundaPata) ? TITULO_FINAL : TITULO_INICIAL
}

export function fundoFinal(estado = {}) {
  if (!temR8(estado) || !temP8(estado)) return null
  if (estado.primeiraConclusao === 'farol') return 'lente'
  if (estado.primeiraConclusao === 'nos') return 'asa'
  return 'liso'
}

export function quadrosDoVerso(estado = {}) {
  if (!temR8(estado)) return Object.freeze([])
  const p6 = temP6(estado)
  const p8 = temP8(estado)
  const seguinte = p8 ? SEGUINTE_COM_P8 : p6 ? SEGUINTE_COM_P6 : SEGUINTE_SEM_P6
  return Object.freeze([...QUADROS_BASE, seguinte])
}

export function resumoOitoLuzes(estado = {}) {
  if (!temR8(estado)) return null
  return temP8(estado) ? RESUMO_COM_P8 : RESUMO_SEM_P8
}

export function notaDoBiscoito(estado = {}) {
  return temR8(estado) && Boolean(estado.segundaPata) ? NOTA_BISCOITO : null
}

export function falaSubstituta(situacao, estado = {}) {
  const r8 = temR8(estado)
  const p6 = temP6(estado)
  const p8 = temP8(estado)
  if (situacao === 'p3') return p6 && !p8 ? P3_DEPOIS_DE_P6 : null
  if (situacao === 'areaVisitada') return p8 && !r8 ? P8_ANTES_DE_R8_RETORNO : null
  if (situacao === 'arcoBosque') {
    if (p6) return ARCO_COM_P6
    return r8 ? SUBSTITUTAS_POS_R8.arcoSemP6 : null
  }
  if (!r8) return null
  return SUBSTITUTAS_POS_R8[situacao] ?? null
}

function normalizarSalvo(salvo) {
  const s = salvo && typeof salvo === 'object' ? salvo : {}
  const primeiraConclusao = s.primeiraConclusao === 'farol' || s.primeiraConclusao === 'nos'
    ? s.primeiraConclusao
    : null
  const gestos = new Set()
  if (Array.isArray(s.gestos)) {
    for (const g of s.gestos) if (g === 'aceno' || g === 'pesca') gestos.add(g)
  }
  return {
    primeiraConclusao,
    versoVisto: Boolean(s.versoVisto),
    gestos,
    segundaPata: Boolean(s.segundaPata),
  }
}

export class Final {
  sequencia = null
  indice = 0
  tempo = 0
  origem = null

  constructor(salvo) {
    const base = normalizarSalvo(salvo)
    this.primeiraConclusao = base.primeiraConclusao
    this.versoVisto = base.versoVisto
    this.gestos = base.gestos
    this.segundaPata = base.segundaPata
    this._r8 = false
    this._p8 = false
    this._iniciado = false
    this._abriuComTudo = false
    this._acenoAnterior = false
    this._caminhou = false
    this._etapaP9 = 'inicio'
    this._avisouP8AntesR8 = false
    this._avisouR8AntesP8 = false
    this._avisouDuasPartes = false
    this._avisouRetorno = false
  }

  get titulo() {
    return tituloHistoria({ r8: this._r8, segundaPata: this.segundaPata })
  }

  get fundo() {
    return fundoFinal({ r8: this._r8, p8: this._p8, primeiraConclusao: this.primeiraConclusao })
  }

  get concluido() {
    return Boolean(this._r8 && this._p8 && this.segundaPata)
  }

  estado() {
    return {
      primeiraConclusao: this.primeiraConclusao,
      versoVisto: this.versoVisto,
      gestos: [...this.gestos],
      segundaPata: this.segundaPata,
    }
  }

  _tocar(origem, lista) {
    this.origem = origem
    this.sequencia = lista
    this.indice = 0
    this.tempo = 0
  }

  _avancar(dt) {
    if (!this.sequencia) return null
    this.tempo += dt
    const atual = this.sequencia[this.indice]
    if (this.tempo >= atual.segundos) {
      this.tempo = 0
      this.indice++
      if (this.indice >= this.sequencia.length) {
        const terminou = this.origem
        this.sequencia = null
        this.indice = 0
        this.origem = null
        return { terminou, cartao: null }
      }
    }
    return { terminou: null, cartao: this.sequencia[this.indice] }
  }

  passo(dt, resumo = {}) {
    const passoDt = Number.isFinite(dt) && dt > 0 ? dt : 0
    const r8 = temR8(resumo)
    const p8 = temP8(resumo)
    const p6 = temP6(resumo)
    const {
      raposa,
      andando = false,
      noChao = false,
      acenar = false,
      pescaRecompensa = false,
      pescando = false,
      inimigos,
      perigo = false,
      menu = false,
      oculto = false,
    } = resumo

    this._r8 = r8
    this._p8 = p8
    if (!this._iniciado) {
      this._iniciado = true
      this._abriuComTudo = r8 && p8 && this.versoVisto && !this.segundaPata
    }

    // Registra qual lado terminou primeiro; se ambos já vieram completos, mantém null (fundo liso).
    if (!this.primeiraConclusao) {
      if (p8 && !r8) this.primeiraConclusao = 'farol'
      else if (r8 && !p8) this.primeiraConclusao = 'nos'
    }

    const emPorto = noPortoSeco(resumo)
    const livre = !menu && !resumo.campanha && !resumo.galeria && !resumo.voo && !resumo.veiculo && !resumo.nadando
    const fezAceno = livre && emPorto && Boolean(acenar) && !this._acenoAnterior
    this._acenoAnterior = Boolean(acenar)
    const fezPesca = livre && emPorto && Boolean(pescaRecompensa)

    // Antes de R8 vencida, nada da revelação pode sair.
    if (!r8) {
      if (p8 && !this._avisouP8AntesR8 && !this.sequencia) {
        this._avisouP8AntesR8 = true
        this._tocar('p8AntesR8', [P8_ANTES_DE_R8])
      }
      const pausado = !!(oculto || menu || pescando || perigo || inimigos?.some(ameaca))
      if (pausado) return null
      return this._avancar(passoDt)?.cartao ?? null
    }

    // 1. Revelação do verso (R8), inclusive se o jogo abriu com R8 salvo e verso ainda não visto.
    if (!this.versoVisto && this.origem !== 'verso') {
      this._tocar('verso', quadrosDoVerso({ r8, p6, p8 }))
    }
    if (p8 && this.origem === 'r8AntesP8') this.origem = this.sequencia = null
    if (!emPorto && this.origem?.startsWith('p9') && !menu) {
      if (!this.gestos.size) this._etapaP9 = 'inicio'
      this.origem = this.sequencia = null
    }

    // 2. Retorno com tudo salvo antes de concluir P9.
    if (this._abriuComTudo && !this._avisouRetorno && this.versoVisto && !this.sequencia && !emPorto) {
      this._avisouRetorno = true
      this._tocar('retorno', [RETORNO_TUDO_SALVO])
    }

    // 3. Aviso pós-verso quando falta o farol, ou quando os dois lados fecham fora do Porto.
    if (this.versoVisto && !this.segundaPata) {
      if (!p8 && !this._avisouR8AntesP8 && !this.sequencia) {
        this._avisouR8AntesP8 = true
        this._tocar('r8AntesP8', R8_ANTES_DE_P8)
      } else if (p8 && !this._abriuComTudo && !this._avisouDuasPartes && !emPorto && !this.sequencia) {
        this._avisouDuasPartes = true
        this._tocar('duasPartes', DUAS_PARTES_COMPLETAS)
      }
    }

    // 4. P9 no Porto das Velas (com os dois lados completos e verso visto).
    if (p8 && this.versoVisto && emPorto && livre) {
      if (this.origem === 'duasPartes' && this.indice === 1) this.origem = this.sequencia = null
      if (!this.segundaPata) {
        if ((fezAceno || fezPesca) && !this.gestos.size) {
          const escolhido = fezAceno ? 'aceno' : 'pesca'
          this.gestos.add(escolhido)
          this._etapaP9 = 'gesto'
          this._caminhou = false
          this._tocar('p9Gesto', [escolhido === 'aceno' ? P9_ACENO : P9_PESCA])
        } else if (this.gestos.size > 0) {
          if (andando) this._caminhou = true
          const raposaAndando = Boolean(
            raposa?.modelo?.visible && (raposa.guia?.estado === 'andar' || raposa.guia?.estado === 'correr'),
          )
          const semRaposaAndando = !raposa && andando && noChao
          if (this._caminhou && (raposaAndando || semRaposaAndando)) {
            this.segundaPata = true
            this._etapaP9 = 'fim'
            this._tocar('p9Fim', [P9_VOCE_VEIO, NOTA_BISCOITO])
          }
        } else {
          const raposaSentou = Boolean(raposa?.modelo?.visible && raposa.guia?.estado === 'sentar')
          const semRaposaPausa = !raposa && noChao && !andando
          if (this._etapaP9 === 'inicio' && !this.sequencia) {
            if (this._abriuComTudo && !this._avisouRetorno) {
              this._avisouRetorno = true
              this._tocar('retorno', [RETORNO_TUDO_SALVO])
            } else {
              this._etapaP9 = 'abertura'
              this._jaSentada = raposaSentou
              this._tocar('p9Abertura', P9_ABERTURA)
            }
          }
          if (
            (this._etapaP9 === 'inicio' || this._etapaP9 === 'abertura') &&
            this.origem !== 'retorno' && this.origem !== 'duasPartes' &&
            !(this._jaSentada && this.origem === 'p9Abertura' && this.indice === 0) &&
            (raposaSentou || semRaposaPausa)
          ) {
            this._etapaP9 = 'sentou'
            this._tocar('p9Sentou', P9_SENTOU)
          }
        }
      } else if (fezAceno && !this.gestos.has('aceno')) {
        // Depois do fim, fazer o outro gesto no Porto acrescenta o segundo desenho.
        this.gestos.add('aceno')
        this._tocar('p9OutroGesto', [P9_ACENO])
      } else if (fezPesca && !this.gestos.has('pesca')) {
        this.gestos.add('pesca')
        this._tocar('p9OutroGesto', [P9_PESCA])
      }
    }

    const pausado = !!(oculto || menu || pescando || perigo || inimigos?.some(ameaca))
    if (pausado) return null

    const res = this._avancar(passoDt)
    if (this.origem === 'verso' && this.indice === 4) {
      // O jogador pode acender a luz ou terminar o altar durante a leitura.
      return p8 ? SEGUINTE_COM_P8 : p6 ? SEGUINTE_COM_P6 : SEGUINTE_SEM_P6
    }
    if (res?.terminou === 'verso') {
      this.versoVisto = true
      if (!p8 && !this._avisouR8AntesP8) {
        this._avisouR8AntesP8 = true
        this._tocar('r8AntesP8', R8_ANTES_DE_P8)
        return this.sequencia[0]
      }
      if (p8 && !emPorto && !this._avisouDuasPartes) {
        this._avisouDuasPartes = true
        this._tocar('duasPartes', DUAS_PARTES_COMPLETAS)
        return this.sequencia[0]
      }
      if (p8 && emPorto && !this.segundaPata && this._etapaP9 === 'inicio') {
        this._avisouDuasPartes = true
        this._tocar('duasPartes', [DUAS_PARTES_COMPLETAS[0]])
        return this.sequencia[0]
      }
    }
    if (res?.terminou === 'retorno' && p8 && emPorto && livre && !this.segundaPata && this._etapaP9 === 'inicio') {
      const raposaSentou = Boolean(raposa?.modelo?.visible && raposa.guia?.estado === 'sentar')
      const semRaposaPausa = !raposa && noChao && !andando
      if (raposaSentou || semRaposaPausa) {
        this._etapaP9 = 'sentou'
        this._tocar('p9Sentou', P9_SENTOU)
      } else {
        this._etapaP9 = 'abertura'
        this._tocar('p9Abertura', P9_ABERTURA)
      }
      return this.sequencia[0]
    }
    if (res?.cartao === P9_SENTOU[1] && resumo.margem !== undefined && !sugerirPescaP9(resumo)) {
      return P9_EM_TERRA
    }
    return res?.cartao ?? null
  }
}

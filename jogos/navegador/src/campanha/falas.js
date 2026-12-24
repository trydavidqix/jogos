// Etapa 3 da história ("Oito nós"): falas das oito Rotas de Âmbar, de Mira,
// das oito relíquias e do aviso do Forte da Ressaca. Sem DOM e sem Three.js.
//
// Como ligar `Conversa` em cada quadro da rota (`expedicao.js` / `mundo.js`):
//   const conversa = new Conversa(jogo.r.i, jogo)
//   const cartao = conversa.passo(dt, resumo)
//
// Campos esperados em `resumo` e origem no código atual:
// - estado: jogo.estado (0 início, 1 após 1º disco, 2 após 2º disco, 3 chefe vencido)
//     -> src/campanha/confronto.js
// - naArena: jogo.estado === 2 && dist(mov.pos, jogo.r.arena) < 13
//     -> hoje é a variável local `chefe` em src/campanha/expedicao.js (quando o nome
//        do chefe aparece no HUD; `jogo.naArena(pos)` usa raio 6.65 só para o combate)
// - noArco: jogo.estado === 3 && dist(mov.pos, jogo.r.marco) < 2.6
//     -> hoje calculado inline em src/campanha/confronto.js e src/campanha/expedicao.js
// - mercador: jogo.mercador (vira true ao falar com Mira em R2)
//     -> src/campanha/confronto.js
// - reliquia: jogo.reliquia (vira true ao recolher o ◆ da rota)
//     -> src/campanha/confronto.js
// - inimigos: jogo.todos (pausa se algum vivo está em fase 'aviso' ou 'ataque';
//     em R1 com estado 0, também detecta sentinela em 'persegue' para o aviso do Forte)
//     -> src/campanha/confronto.js
// - pertoPrimeiraSentinela (opcional, boolean): alternativa explícita em R1 antes da
//     primeira vespa (ex.: jogo.guardas[0].vida > 0 && dist(mov.pos, jogo.guardas[0]) < 8)
// - oculto: document.body.classList.contains('limpo') || !menu.hidden || expedicao.transicao
//     -> src/mundo.js e src/campanha/expedicao.js (tecla H, menu de rotas ou transição)
// - perigo (opcional, boolean): jogo.queimadura > 0 || jogo.lentidao > 0 || mov.emRecuo
//     (também aceita `queimadura` e `emRecuo` diretamente se passados no resumo)
//     -> src/campanha/confronto.js e src/sistemas/travessia.js
//
// Retorno de `passo`: cartão no formato da etapa 1 ({ tipo, titulo, texto, segundos },
// com `desenho` opcional indicando a chave de `src/mapa/desenhos.js`) ou null.

// HISTORIA.md 9.2: 3 s para frases curtas (até 44 caracteres) e até 6 s acima disso.
const duracao = texto => texto.length <= 44 ? 3 : texto.length <= 54 ? 5 : 6

const cartao = (tipo, titulo, texto, extra) => Object.freeze({
  tipo,
  titulo,
  texto,
  segundos: duracao(texto),
  ...extra,
})

const menino = texto => cartao('menino', 'O menino', texto)

export const avisoForte = cartao(
  'papel',
  'Forte da Ressaca',
  'Caia por cima. Encostar de lado machuca!',
  { pisada: true },
)

function rota(i, regiao, guardiao, desenho, textos) {
  const fala = (texto, extra) => cartao('papel', guardiao, texto, { no: 'noApertado', ...extra })
  return Object.freeze({
    rota: i,
    id: `R${i + 1}`,
    regiao,
    guardiao,
    desenho,
    no: 'noAberto',
    chegada: fala(textos.chegada),
    disco1: fala(textos.disco1),
    apresentacao: fala(textos.apresentacao),
    queda: fala(textos.queda, { desenho, no: 'noAberto' }),
    arco: textos.arco ? menino(textos.arco) : null,
  })
}

export const falas = Object.freeze([
  rota(0, 'Forte da Ressaca', 'Tenaz, senhor das marés', 'ficha', {
    chegada: 'Pés no convés! Pinças, firmes!',
    disco1: 'Molinete livre! Ô, pinça, parou de apertar? Não?',
    apresentacao: 'Se aguenta a ressaca, pule! Quero ver as solas!',
    queda: 'Direita, abra! Esquerda… ah, era você que tava presa.',
    arco: 'Uma ficha de feira dentro da pinça?',
  }),
  rota(1, 'Reino de Valdora', 'O cavaleiro de bronze', 'botas', {
    chegada: 'A feira só abre depois da chamada.',
    disco1: 'Ao toque do sino, declarem quantos voltaram.',
    apresentacao: 'Ordem da guarda! Ninguém passa enquanto faltar um passageiro.',
    queda: 'Registrei duas botas no cais. Não conferi se tinha menino dentro.',
    arco: 'Esse galhinho no recibo é igual à minha vara.',
  }),
  rota(2, 'Floresta dos Antigos', 'Cervo das raízes', 'maos', {
    chegada: 'Pise de leve. O salgueiro anda sonhando com chuva.',
    disco1: 'Ele acordou. Leve um pouco de manhã à mãe dele.',
    apresentacao: 'Segure a vara. Quero ver onde seus dedos encontram os meus galhos.',
    queda: 'Duas mãos pequenas. Lá se vai meu último galho de inverno.',
    arco: 'Tem um prego queimado preso na casca.',
  }),
  rota(3, 'Coração Vulcânico', 'Brasa, o devorador', 'porta', {
    chegada: 'Sinto cheiro de ferro. E de pão. Trouxe pão?',
    disco1: 'Destampou a panela! Agora esfria a forja!',
    apresentacao: 'Ô, faísca! Se derrubar a forja, quem conserta a porta?',
    queda: 'Essa dobradiça é minha. A porta saiu boiando, com gente em cima.',
    arco: 'Naquela noite, quem seguiu as pegadas?',
  }),
  rota(4, 'Cordilheira de Cristal', 'Lobo da geada', 'pegadas', {
    chegada: 'Cheiro de sal. Passo curto. Você de novo.',
    disco1: 'Sino ouvido. Braseiro à frente. Gelo sob os pés.',
    apresentacao: 'Dois pés saíram da água. Quatro patas… Pera. Pulei uma linha.',
    queda: 'Rastro revisto. As patas já estavam na areia.',
    arco: 'Será que alguém viu lá do céu?',
  }),
  rota(5, 'Arquipélago Celestial', 'Serpe da tempestade', 'astrolabio', {
    chegada: 'Pela esquerda do vento! Depressa, que ele muda!',
    disco1: 'Mais leve! Agora trave o céu antes que ele gire!',
    apresentacao: 'Daqui eu vi o farol no fundo do mar. Vai dizer que errei?',
    queda: 'Era o reflexo! Meu céu estava de ponta-cabeça!',
    arco: 'Um espelho. Preciso ver o bilhete num espelho.',
  }),
  rota(6, 'Deserto dos Ecos', 'Mandíbula, o crocodilo das dunas', 'espelho', {
    chegada: 'Poente… ente… Gente? Quem chegou?',
    disco1: 'Vire o outro espelho. Devagar. Meu focinho tá no meio.',
    apresentacao: 'Soltar, tar, tar… Foi só o que ouvi. Soltar quem?',
    queda: 'Pescou… cou… Quem foi que assinou?',
    arco: 'Ínfera guardou o papel de verdade.',
  }),
  // Em R8 fica só a fala de soltura de Ínfera; a revelação do verso é da etapa 4.
  rota(7, 'Abismo Esquecido', 'Ínfera, a última dragonesa', 'pata', {
    chegada: 'Pegue a corrente pelas partes frias. Eu seguro o resto.',
    disco1: 'Deixe a luz sair. Eu já consigo ver a dobra.',
    apresentacao: 'Se eu abrir a asa, você lê a última linha comigo?',
    queda: 'Eu largo a ponta. Abra comigo.',
    arco: null,
  }),
])

const miraPrimeira = cartao(
  'papel',
  'Mira, a feirante',
  'Aqui está o troco do frete. Um amuleto. Aguenta uma pancada.',
)

export const mira = Object.freeze({
  rota: 1,
  chamada: 'F · Falar com Mira, a feirante',
  primeira: miraPrimeira,
  recibo: Object.freeze([
    miraPrimeira,
    menino('Mas eu nunca paguei frete!'),
    cartao('papel', 'Mira, a feirante', 'Pagou com um dente de leite. Fiquei anos procurando troco pra isso.'),
    menino('Então esse dente…'),
    cartao('papel', 'Mira, a feirante', 'Tá na gaveta, mordendo os recibos. Tem uma pontinha tão fina…'),
  ]),
  posR8: cartao(
    'papel',
    'Mira, a feirante',
    'Achamos a dona do dente. Vou cobrar os recibos que ela roeu!',
    { desenho: 'boia' },
  ),
})

export const reliquias = Object.freeze([
  cartao('papel', 'Bússola de madrepérola', 'Apontou pra praia mesmo quando todo mundo procurava no mar.'),
  cartao('papel', 'Coroa de cobre', 'Coube numa cabeça bem pequena. Sobrou espaço para duas orelhas.'),
  cartao('papel', 'Semente do tempo', 'Guarda o verão em que a vara ainda dava folhas.'),
  cartao('papel', 'Obsidiana viva', 'Brasa soprou até ver, no vidro, uma porta em vez de uma jangada.'),
  cartao('papel', 'Flor das neves', 'Brotou onde duas botas ficaram esperando.'),
  cartao('papel', 'Pena do vendaval', 'Foi a primeira a avisar que o vento tinha virado. Voou de ré.'),
  cartao('papel', 'Olho de âmbar', 'Lê pelo avesso. Tente com a palavra OVO.'),
  cartao('papel', 'Coração da aurora', 'Ficou quentinho de tanto dormir debaixo de uma asa.'),
])

const ameaca = o => o && o.vida > 0 && (o.fase === 'aviso' || o.fase === 'ataque')
const perseguindo = o => o && !o.chefe && o.vida > 0 && o.fase === 'persegue'

export class Conversa {
  atual = null
  deixa = null
  tempo = 0
  guardadas = []

  constructor(indice, inicio) {
    if (!Number.isInteger(indice) || !falas[indice]) {
      throw new RangeError(`Rota desconhecida: ${indice}`)
    }
    this.rota = indice
    this.roteiro = falas[indice]
    this.vistas = new Set()
    this._iniciada = false
    this._tinhaReliquia = false
    this._tinhaMercador = false
    if (inicio && typeof inicio === 'object' && inicio.estado !== undefined) {
      this._iniciar(inicio)
    }
  }

  _iniciar(resumo) {
    this._iniciada = true
    const estado = resumo.estado ?? 0
    this._tinhaReliquia = !!resumo.reliquia
    this._tinhaMercador = !!resumo.mercador
    if (estado >= 1) {
      this.vistas.add('chegada')
      this.vistas.add('avisoForte')
      this.vistas.add('disco1')
    }
    if (estado >= 3) {
      this.vistas.add('apresentacao')
      this.vistas.add('queda')
      if (resumo.noArco) this.vistas.add('arco')
    }
  }

  _guardar(item) {
    if (item && !this.guardadas.includes(item)) this.guardadas.push(item)
  }

  _disparar(chave, item) {
    if (!item || this.vistas.has(chave)) return false
    this.vistas.add(chave)
    if (this.atual && this.atual !== item) this._guardar(this.atual)
    this.atual = item
    this.deixa = chave
    this.tempo = 0
    return true
  }

  passo(dt, resumo = {}) {
    const passoDt = Number.isFinite(dt) && dt > 0 ? dt : 0
    if (!this._iniciada) this._iniciar(resumo)

    const estado = resumo.estado ?? 0
    const {
      naArena = false,
      noArco = false,
      mercador = false,
      reliquia = false,
      inimigos,
      pertoPrimeiraSentinela = false,
      oculto = false,
      perigo = false,
      queimadura = 0,
      emRecuo = false,
    } = resumo

    const r = this.roteiro

    // Deixas de etapas já ultrapassadas não entram em fila.
    if (estado >= 1) {
      this.vistas.add('chegada')
      this.vistas.add('avisoForte')
    }
    if (estado >= 2) this.vistas.add('disco1')
    if (estado >= 3) this.vistas.add('apresentacao')

    if (estado === 0 && !this.vistas.has('chegada')) {
      this._disparar('chegada', r.chegada)
    }
    if (this.rota === 0 && estado === 0 && !this.vistas.has('avisoForte')) {
      if (pertoPrimeiraSentinela || inimigos?.some(perseguindo)) {
        this._disparar('avisoForte', avisoForte)
      }
    }
    if (this.rota === 1 && mercador && !this._tinhaMercador && !this.vistas.has('mira')) {
      this._disparar('mira', mira.primeira)
    }
    if (reliquia && !this._tinhaReliquia && !this.vistas.has('reliquia')) {
      this._disparar('reliquia', reliquias[this.rota])
    }
    if (estado === 1 && !this.vistas.has('disco1')) {
      this._disparar('disco1', r.disco1)
    }
    if (estado === 2 && naArena && !this.vistas.has('apresentacao')) {
      this._disparar('apresentacao', r.apresentacao)
    }
    if (estado === 3 && !this.vistas.has('queda')) {
      this._disparar('queda', r.queda)
    }
    if (estado === 3 && noArco && r.arco && !this.vistas.has('arco')) {
      this.vistas.add('arco')
      this._guardar(r.arco)
    }

    const pausado = !!(oculto || perigo || queimadura > 0 || emRecuo || inimigos?.some(ameaca))
    if (pausado) return null

    if (this.atual) {
      this.tempo += passoDt
      if (this.tempo >= this.atual.segundos) {
        const acabou = this.deixa
        this.atual = null
        this.deixa = null
        this.tempo = 0
        if (acabou === 'queda' && estado === 3 && r.arco && !this.vistas.has('arco')) {
          if (noArco) {
            this.vistas.add('arco')
            this._guardar(r.arco)
          } else {
            this._disparar('arco', r.arco)
          }
        }
      }
    } else if (estado === 3 && this.vistas.has('queda') && r.arco && !this.vistas.has('arco')) {
      if (noArco) {
        this.vistas.add('arco')
        this._guardar(r.arco)
      } else {
        this._disparar('arco', r.arco)
      }
    }

    return this.atual
  }
}

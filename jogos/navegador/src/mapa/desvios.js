// Etapa 5 da história ("Os desvios"): histórias secundárias S1 a S12, oito lendas
// (frente e verso), quatro frases de idade, cinco falas das roupas, fala de recomeço
// e observadores puros da tabela 9.3. Sem DOM, sem Three.js e sem localStorage.
//
// Nada da revelação (quem pescou quem, a porta com o menino, o título completo)
// sai deste módulo antes de R8 vencida (`r8 === true` ou `vitorias >= 8`).
//
// Como ligar `Desvios` em cada quadro (`mundo.js`):
//   const desvios = new Desvios(estadoSalvo)
//   const cartao = desvios.passo(dt, resumo)
//   // Para salvar em localStorage['ambar-bilhete-v1']: desvios.estado()
//
// Campos esperados em `resumo` e origem no código atual:
// - fase: instância de `Fase` (src/campanha/fase.js) ou objeto `{ tem(id) }` para
//     `prova0`..`prova4`, `perola2`, `farol`, `templo`
// - salto: armas.porte.salto (`Porte` em src/sistemas/armas.js — contém `.g`, a argola)
// - armaTipo: armas.porte.arma.tipo (`Porte` em src/sistemas/armas.js)
// - veiculoId: conduz.id (`Conducao` em src/sistemas/conduzir.js: 'kart'|'barco'|'nave'|null)
// - navePousada: garagem.frota.ativo?.pousada (`Frota` em src/veiculos/frota.js — ler ANTES de F)
// - reposicao: boolean no quadro em que R repôs o veículo (tecla KeyR em src/mundo.js;
//     hoje não há flag persistida, precisa passar true no quadro de KeyR)
// - mercador: expedicao.jogo?.mercador (`Confronto` em src/campanha/confronto.js)
// - inventario: armas.porte.inv (`InventarioArmas` em src/armas/inventario.js, expõe `nivelDe`)
// - idade: evo.idade (`Evolucao` em src/heroi/evolucao.js: 1..4)
// - roupa: heroi.roupa (`src/heroi/heroi.js`: 'circo'|'explorador'|'treinador'|'palhaco'|'original')
// - pos: mov.pos (`Travessia` em src/sistemas/travessia.js)
// - noChao: mov.noChao (`Travessia`)
// - andando: Boolean(e.x || e.z) (`src/mundo.js`)
// - naPonte: Boolean(ponteEm(mov.pos.x, mov.pos.z)) (`ponteEm` em src/mapa/relevo.js)
// - emPlataforma: Boolean(mov.plataforma) (`Travessia`)
// - nadando: mov.nadando (`Travessia`)
// - submerso: mov.submerso (`Travessia`)
// - imersao: mov.imersao (`Travessia`)
// - voo: voo.ativo (`Voo` em src/sistemas/asa.js)
// - galeria: Boolean(mov.galeria) (`Travessia`)
// - campanha: expedicao.ativo (`src/campanha/expedicao.js`)
// - entradaTemplo: boolean opcional quando junto ao arco da cachoeira (ou usa `juntoAoArco(pos)`)
// - noite: ambiente.relogio.fase === 'noite' (`src/mapa/noturnos.js` / `src/mundo.js`)
// - noturnos: noturnos?.todos (`Noturnos` em src/mapa/noturnos.js)
// - pertoClareira: boolean opcional junto a uma clareira à noite
// - falhou: boolean no quadro de falha (peixe fugiu, queda, derrota ou prova perdida)
// - terceiroGolpeNoite: boolean no quadro do 3º golpe seguido dos lobos (hoje `Noturnos.impacto`
//     zera `seguidos` na hora; precisa expor um sinal ou contador para a ligação)
// - inimigos: (expedicao.jogo ?? noturnos)?.todos
// - pescando: Boolean(pesca.fase)
// - perigo: Boolean(jogo?.queimadura > 0 || mov.emRecuo)
// - menu: !menuRotas.hidden || vista.aberta || passagem.ocupada || expedicao.transicao
// - oculto: document.body.classList.contains('limpo')
//
// Estado a gravar em `ambar-bilhete-v1` (devolvido por `desvios.estado()`):
// - feitos: Array<'s1'..'s12'>
// - pousos: Array<0..5>
// - casco: boolean
// - lendas: Array<id>
// - idades: Array<1..4>
// - roupa: boolean
// - recomeco: boolean
// - terceiroGolpe: boolean

import { mira } from '../campanha/falas.js'
import { TIPOS_ARMA } from '../armas/catalogo.js'
import { argolas, moinho, naufragio, recife, juntoAoArco } from './lugares.js'

const { abs, hypot } = Math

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
const folha = (titulo, texto, extra) => cartao('papel', titulo, texto, extra)

// Falas literais de desvios (HISTORIA.md 5, 6 e 8).
export const falaPescaPrecisao = menino('A boia voltou mordida dos dois lados!', { desenho: 'boia' })
export const falaKart = menino('Você pegou um atalho debaixo do meu banco?')
export const falaRecomeco = menino('A gente tenta de novo. Dessa vez eu seguro.')
export const falaTerceiroGolpe = menino('Acho que ele queria me tirar dali.')

// As oito lendas da seção 7.4 (primeiro contato grava a folha e mostra só a frente em hora segura).
export const lendas = Object.freeze([
  Object.freeze({
    id: 'meias',
    titulo: 'Garrafa das meias',
    frente: 'No dia da chuva, penduraram as meias nos ferros da rede.',
    verso: 'As meias encolheram na chuva. Só as esquerdas. O Porto dança de lado.',
    cartao: folha('Garrafa das meias', 'No dia da chuva, penduraram as meias nos ferros da rede.'),
  }),
  Object.freeze({
    id: 'moinho',
    titulo: 'Inscrição do Moinho',
    frente: 'Se as pás pararem, conte as pontes.',
    verso: 'Oito caminhos por cima da água. O desenho da rede que havia por baixo.',
    cartao: folha('Inscrição do Moinho', 'Se as pás pararem, conte as pontes.'),
  }),
  Object.freeze({
    id: 'recife',
    titulo: 'Garrafa do Recife',
    frente: 'Para Mira, feirante. Entregar em mãos.',
    verso: 'Mira, não esqueça de almoçar. Assinado, Mira.',
    cartao: folha('Garrafa do Recife', 'Para Mira, feirante. Entregar em mãos.'),
  }),
  Object.freeze({
    id: 'cachoeira',
    titulo: 'Tábua atrás da cachoeira',
    frente: 'Ninguém ouviu o terceiro puxão naquela noite.',
    verso: 'Quem esperou aqui fez um banco com o cabo do remo.',
    cartao: folha('Tábua atrás da cachoeira', 'Ninguém ouviu o terceiro puxão naquela noite.'),
  }),
  Object.freeze({
    id: 'escuna',
    titulo: 'Risco na escuna',
    frente: 'Achados na praia. Uma porta. Duas botas. Um pacote de biscoitos.',
    verso: 'A porta recebeu licença pra navegar. As botas ainda estão de castigo.',
    cartao: folha('Risco na escuna', 'Achados na praia. Uma porta. Duas botas. Um pacote de biscoitos.'),
  }),
  Object.freeze({
    id: 'cripta',
    titulo: 'Pérola da Cripta das Estrelas',
    frente: 'Uma estrela caiu no buraco do casco. Ficou esperando o céu vir buscar.',
    verso: 'A maré encheu. Naquela noite o céu inteiro veio.',
    cartao: folha('Pérola da Cripta das Estrelas', 'Uma estrela caiu no buraco do casco. Ficou esperando o céu vir buscar.'),
  }),
  Object.freeze({
    id: 'ronda',
    titulo: 'Marca de ronda',
    frente: 'Um lobo ficou de guarda onde a criança tinha escorregado.',
    verso: 'O sol levou o lobo. A lua encontrou as pegadas e trouxe mais cinco.',
    cartao: folha('Marca de ronda', 'Um lobo ficou de guarda onde a criança tinha escorregado.'),
  }),
  Object.freeze({
    id: 'torre',
    titulo: 'Amassado na torre',
    frente: 'A luz foi trabalhar debaixo d’água. Deixou um bilhete na escada.',
    verso: 'Volto assim que todo mundo puder voltar.',
    cartao: folha('Amassado na torre', 'A luz foi trabalhar debaixo d’água. Deixou um bilhete na escada.'),
  }),
])

const lendaPorId = Object.freeze(Object.fromEntries(lendas.map(l => [l.id, l])))

// Quatro frases de idade (HISTORIA.md 4 — chaves 1..4 iguais a IDADES em evolucao.js).
export const frasesIdade = Object.freeze({
  1: menino('Eu precisava das duas mãos só pra segurar a vara.'),
  2: menino('Hoje eu seguro com uma. A outra é pra fazer carinho.'),
  3: menino('Já alcanço a outra borda sem tirar o pé do chão.'),
  4: menino('Agora cabe outra mão aqui. Quer aprender?'),
})

// Cinco falas das roupas aos 7 anos (chaves iguais a ROUPAS[2] em heroi.js).
export const falasRoupas = Object.freeze({
  circo: menino('Respeitável público de uma raposa só!'),
  explorador: menino('Achei uma pegada! Pera. É a minha.'),
  treinador: menino('Treino de hoje. Quem ficar quieto primeiro ganha.'),
  palhaco: menino('Ela riu. Vi o bigode mexer.'),
  original: menino('Se eu deitar no azul, viro mar?'),
})

// Catálogo das doze histórias de desvio (sem inventar fala onde HISTORIA.md não tem).
export const catalogoDesvios = Object.freeze([
  Object.freeze({ id: 's1', nome: 'Pesca de precisão', lugar: 'Porto das Velas', cartao: falaPescaPrecisao }),
  Object.freeze({ id: 's2', nome: 'Caça às lanternas', lugar: 'Bosque de Âmbar', cartao: null }),
  Object.freeze({ id: 's3', nome: 'Travessia flutuante', lugar: 'Jardim das Marés', cartao: null }),
  Object.freeze({ id: 's4', nome: 'Corrida aérea', lugar: 'Alto do Moinho', cartao: null }),
  Object.freeze({ id: 's5', nome: 'Arremesso ao alvo', lugar: 'Enseada da Lua', cartao: null }),
  Object.freeze({ id: 's6', nome: 'Seis cabides de maré', lugar: 'Porto das Velas', cartao: null }),
  Object.freeze({ id: 's7', nome: 'Corrida de quatro patas', lugar: 'Porto das Velas', cartao: falaKart }),
  Object.freeze({ id: 's8', nome: 'Correio de garrafa', lugar: 'Recife do Coral', cartao: lendaPorId.recife.cartao }),
  Object.freeze({ id: 's9', nome: 'Contagem pelo alto', lugar: 'Alto do Moinho', cartao: null }),
  Object.freeze({ id: 's10', nome: 'A porta que falta', lugar: 'Costa oeste', cartao: null }),
  Object.freeze({ id: 's11', nome: 'O troco de Mira', lugar: 'Reino de Valdora', cartao: mira.primeira }),
  Object.freeze({ id: 's12', nome: 'Remendo de luar', lugar: 'Porto das Velas', cartao: null }),
])

const IDS_DESVIOS = new Set(catalogoDesvios.map(d => d.id))
const ameaca = o => o && o.vida > 0 && (o.fase === 'aviso' || o.fase === 'ataque')
const temR8 = d => Boolean(d?.r8 || (Number.isFinite(d?.vitorias) && d.vitorias >= 8))

// Recibo de Mira no diário: reaproveita `mira` de falas.js; posR8 só após R8 vencida.
export function reciboDeMira(estado = {}) {
  if (!estado.mercador) return null
  return Object.freeze({
    linhas: mira.recibo,
    posR8: temR8(estado) ? mira.posR8 : null,
  })
}

// S12: reconhece qualquer dos 13 tipos acima do nível 1, inclusive melhoria anterior.
export function temMelhoriaArma(inventario) {
  if (!inventario) return false
  for (const tipo of TIPOS_ARMA) {
    const nivel = typeof inventario.nivelDe === 'function'
      ? inventario.nivelDe(tipo)
      : inventario.niveis?.[tipo] ?? inventario[tipo] ?? 1
    if (nivel > 1) return true
  }
  return false
}

// ================= Observadores puros da tabela 9.3 =================

const indiceArgola = (g, lista = argolas) => {
  if (!g) return -1
  return lista.findIndex(a => a === g || (abs(a.x - g.x) < 0.05 && abs(a.z - g.z) < 0.05))
}

// S6: retém `Porte.salto.g` antes de virar null; confirma pouso em `noChao` junto ao destino.
export function observarGancho(anterior, quadro = {}) {
  const {
    salto = null,
    armaTipo = 'gancho',
    pos,
    noChao = false,
    galeria = false,
    campanha = false,
    voo = false,
    veiculo = false,
    nadando = false,
    argolas: lista = argolas,
  } = quadro

  if (galeria || campanha || voo || veiculo || nadando) {
    return { estado: null, pouso: null }
  }

  if (salto?.g) {
    const usa = !armaTipo || armaTipo === 'gancho' || armaTipo === 'arpao'
    if (!usa) return { estado: null, pouso: null }
    const idx = indiceArgola(salto.g, lista)
    if (idx < 0) return { estado: null, pouso: null }
    return {
      estado: { idx, destino: salto.g.destino ?? lista[idx].destino, noAr: true },
      pouso: null,
    }
  }

  if (!anterior) return { estado: null, pouso: null }
  if (!pos || !anterior.destino) return { estado: null, pouso: null }

  const d = hypot(pos.x - anterior.destino.x, pos.z - anterior.destino.z)
  if (d > 2.5) return { estado: null, pouso: null }
  if (noChao) return { estado: null, pouso: anterior.idx }
  return { estado: anterior, pouso: null }
}

// S7: soma 5 m de condução do Kart no chão; descarta troca de veículo, R e trecho incompleto.
export function observarKart(anterior, quadro = {}) {
  const {
    veiculoId = null,
    pos,
    noChao = true,
    nadando = false,
    reposicao = false,
    galeria = false,
    campanha = false,
  } = quadro

  if (reposicao || galeria || campanha) return { estado: null, concluiu: false }

  if (veiculoId === 'kart') {
    if (!pos) return { estado: anterior, concluiu: false }
    if (!anterior) {
      return { estado: { x: pos.x, z: pos.z, distancia: 0 }, concluiu: false }
    }
    const passo = noChao ? hypot(pos.x - anterior.x, pos.z - anterior.z) : 0
    return {
      estado: { x: pos.x, z: pos.z, distancia: anterior.distancia + passo },
      concluiu: false,
    }
  }

  if (anterior && veiculoId === null && noChao && !nadando && anterior.distancia >= 5) {
    return { estado: null, concluiu: true }
  }
  return { estado: null, concluiu: false }
}

// S8: travessia de Barco com desembarque em terra a até 9 m do Recife (22, 20).
export function observarBarco(anterior, quadro = {}) {
  const {
    veiculoId = null,
    pos,
    noChao = false,
    nadando = false,
    reposicao = false,
    galeria = false,
    campanha = false,
  } = quadro

  if (reposicao || galeria || campanha) return { estado: null, concluiu: false }

  if (veiculoId === 'barco') {
    return { estado: { ativo: true }, concluiu: false }
  }

  if (anterior && veiculoId === null && noChao && !nadando && pos) {
    const pertoRecife = hypot(pos.x - recife.x, pos.z - recife.z) <= 9
    return { estado: null, concluiu: pertoRecife }
  }
  return { estado: null, concluiu: false }
}

// Meio do vão entre Alto do Moinho (z = -32) e Enseada da Lua (z = -57).
export const MEIO_VAO_ENSEADA = -44.5

// S9: Nave cruza o meio do vão em voo rumo à Enseada e sai em terra após pousar.
export function observarNave(anterior, quadro = {}) {
  const {
    veiculoId = null,
    pos,
    pousada = false,
    noChao = false,
    nadando = false,
    reposicao = false,
    galeria = false,
    campanha = false,
  } = quadro

  if (reposicao || galeria || campanha) return { estado: null, concluiu: false }

  if (veiculoId === 'nave') {
    const base = anterior ?? { voou: false, cruzou: false, estavaPousada: Boolean(pousada) }
    const voou = base.voou || !pousada
    const cruzou = base.cruzou || (!pousada && Boolean(pos) && pos.z <= MEIO_VAO_ENSEADA)
    return {
      estado: { voou, cruzou, estavaPousada: Boolean(pousada) },
      concluiu: false,
    }
  }

  if (anterior && veiculoId === null && !nadando && noChao) {
    const ok = anterior.voou && anterior.cruzou && anterior.estavaPousada
    return { estado: null, concluiu: ok }
  }
  return { estado: null, concluiu: false }
}

// S10: casco da escuna a até 6 m horizontais, submerso abaixo de 4 m.
export function observarNaufragio(quadro = {}) {
  const {
    pos,
    submerso = false,
    imersao,
    galeria = false,
    campanha = false,
  } = quadro
  if (galeria || campanha || !submerso || !pos) return false
  const fundoOk = Number.isFinite(imersao) ? imersao >= 4 : pos.y <= -4
  if (!fundoOk) return false
  return hypot(pos.x - naufragio.x, pos.z - naufragio.z) <= 6
}

function normalizarSalvo(salvo) {
  const s = salvo && typeof salvo === 'object' ? salvo : {}
  const feitos = new Set()
  if (Array.isArray(s.feitos)) {
    for (const id of s.feitos) if (IDS_DESVIOS.has(id)) feitos.add(id)
  }
  const pousos = new Set()
  if (Array.isArray(s.pousos)) {
    for (const i of s.pousos) if (Number.isInteger(i) && i >= 0 && i < argolas.length) pousos.add(i)
  }
  const lendasSalvas = new Set()
  if (Array.isArray(s.lendas)) {
    for (const id of s.lendas) if (typeof id === 'string' && Object.hasOwn(lendaPorId,id)) lendasSalvas.add(id)
  }
  const idades = new Set()
  if (Array.isArray(s.idades)) {
    for (const n of s.idades) if (Number.isInteger(n) && frasesIdade[n]) idades.add(n)
  }
  return {
    feitos,
    pousos,
    casco: Boolean(s.casco),
    lendas: lendasSalvas,
    idades,
    roupa: Boolean(s.roupa),
    recomeco: Boolean(s.recomeco),
    terceiroGolpe: Boolean(s.terceiroGolpe),
  }
}

export class Desvios {
  atual = null
  tempo = 0

  constructor(salvo) {
    const base = normalizarSalvo(salvo)
    this.feitos = base.feitos
    this.pousos = base.pousos
    this.casco = base.casco
    this.lendas = base.lendas
    this.idades = base.idades
    this.roupa = base.roupa
    this.recomeco = base.recomeco
    this.terceiroGolpe = base.terceiroGolpe
    this._gancho = null
    this._kart = null
    this._barco = null
    this._nave = null
    this._provaInicial = null
  }

  tem(id) {
    return this.feitos.has(id)
  }

  // Todas essas coleções só crescem. Evita serializar o diário a cada quadro.
  get revisao() {
    return this.feitos.size + this.pousos.size + this.lendas.size + this.idades.size +
      Number(this.casco) + Number(this.roupa) + Number(this.recomeco) + Number(this.terceiroGolpe)
  }

  temLenda(id) {
    return this.lendas.has(id)
  }

  lendasDescobertas() {
    return lendas.filter(l => this.lendas.has(l.id))
  }

  estado() {
    return {
      feitos: [...this.feitos],
      pousos: [...this.pousos].sort((a, b) => a - b),
      casco: this.casco,
      lendas: [...this.lendas],
      idades: [...this.idades].sort((a, b) => a - b),
      roupa: this.roupa,
      recomeco: this.recomeco,
      terceiroGolpe: this.terceiroGolpe,
    }
  }

  _mostrar(item) {
    if (!item) return
    if (this.atual) {
      this.pendentes.push(item)
      return
    }
    this.atual = item
    this.tempo = 0
  }

  pendentes = []

  _marcarDesvio(id, item = null) {
    if (this.feitos.has(id)) return false
    this.feitos.add(id)
    if (item) this._mostrar(item)
    return true
  }

  _marcarLenda(id, mostrar = true) {
    if (!lendaPorId[id] || this.lendas.has(id)) return false
    this.lendas.add(id)
    if (mostrar) this._mostrar(lendaPorId[id].cartao)
    return true
  }

  passo(dt, resumo = {}) {
    const passoDt = Number.isFinite(dt) && dt > 0 ? dt : 0
    const {
      fase,
      salto = null,
      armaTipo,
      veiculoId = null,
      navePousada = false,
      reposicao = false,
      mercador = false,
      inventario = null,
      idade = null,
      roupa = null,
      pos = null,
      noChao = false,
      andando = false,
      naPonte = false,
      emPlataforma = false,
      nadando = false,
      submerso = false,
      imersao,
      voo = false,
      galeria = false,
      campanha = false,
      entradaTemplo = false,
      noite = false,
      noturnos = null,
      pertoClareira = false,
      falhou = false,
      terceiroGolpeNoite = false,
      inimigos = null,
      pescando = false,
      perigo = false,
      menu = false,
      oculto = false,
    } = resumo

    const temFase = id => Boolean(typeof fase?.tem === 'function' ? fase.tem(id) : fase?.[id])

    // 1. S1 a S5 vindos de Fase.feitos (nunca dá prêmio duas vezes).
    if (this._provaInicial === null) {
      this._provaInicial = new Set(['prova0', 'prova1', 'prova2', 'prova3', 'prova4'].filter(temFase))
      // Provas já salvas antes desta sessão marcam o desvio sem disparar fala repetida.
      for (let i = 0; i < 5; i++) {
        if (this._provaInicial.has(`prova${i}`)) this.feitos.add(`s${i + 1}`)
      }
    }
    if (temFase('prova0')) this._marcarDesvio('s1', falaPescaPrecisao)
    if (temFase('prova1')) this._marcarDesvio('s2')
    if (temFase('prova2')) this._marcarDesvio('s3')
    if (temFase('prova3')) this._marcarDesvio('s4')
    if (temFase('prova4')) this._marcarDesvio('s5')

    // 2. S6: seis pousos com gancho ou arpão + lenda Garrafa das meias no primeiro pouso.
    if (salto || this._gancho) {
      const gancho = observarGancho(this._gancho, {
        salto, armaTipo, pos, noChao, galeria, campanha, voo, veiculo: Boolean(veiculoId), nadando,
      })
      this._gancho = gancho.estado
      if (gancho.pouso !== null && !this.pousos.has(gancho.pouso)) {
        this.pousos.add(gancho.pouso)
        if (this.pousos.size === 1) this._marcarLenda('meias')
        if (this.pousos.size === argolas.length) this._marcarDesvio('s6')
      }
    }

    // 3. Só acompanhar o veículo em uso e o que acabou de ser deixado.
    if (veiculoId === 'kart' || this._kart) {
      const kart = observarKart(this._kart, resumo)
      this._kart = kart.estado
      if (kart.concluiu) this._marcarDesvio('s7', falaKart)
    }
    if (veiculoId === 'barco' || this._barco) {
      const barco = observarBarco(this._barco, resumo)
      this._barco = barco.estado
      if (barco.concluiu) {
        const novaLenda = this._marcarLenda('recife')
        this._marcarDesvio('s8', novaLenda ? null : lendaPorId.recife.cartao)
      }
    }
    if (veiculoId === 'nave' || this._nave) {
      const nave = observarNave(this._nave, {
        veiculoId, pos, pousada: navePousada, noChao, nadando, reposicao, galeria, campanha,
      })
      this._nave = nave.estado
      if (nave.concluiu) this._marcarDesvio('s9')
    }

    // 4. S10: casco da escuna + pérola secreta (em qualquer ordem) e lendas escuna / cripta.
    if (submerso && !this.casco && observarNaufragio({ pos, submerso, imersao, galeria, campanha })) {
      this.casco = true
      this._marcarLenda('escuna')
    }
    if (temFase('perola2')) {
      this._marcarLenda('cripta')
    }
    if (this.casco && temFase('perola2')) {
      this._marcarDesvio('s10')
    }

    // 5. S11: Mira em Valdora (guarda o recibo sem conceder novo escudo).
    if (mercador) {
      this._marcarDesvio('s11')
    }

    // 6. S12: melhoria de qualquer das 13 armas (reconhece melhoria anterior sem pedir gasto novo).
    if (!this.tem('s12') && temMelhoriaArma(inventario)) {
      this._marcarDesvio('s12')
    }

    // 7. Demais lendas: Moinho, Cachoeira, Ronda noturna e Torre (P8).
    const livreNoChao = !campanha && !galeria && !voo && !veiculoId && !nadando && noChao
    if (livreNoChao && pos && hypot(pos.x - moinho.x, pos.z - moinho.z) < 6) {
      this._marcarLenda('moinho')
    }
    if (!campanha && !galeria && ((pos && juntoAoArco(pos.x, pos.z)) || entradaTemplo)) {
      this._marcarLenda('cachoeira')
    }
    const sobAtaque = Boolean(inimigos?.some(ameaca) || noturnos?.some(ameaca))
    if (noite && !campanha && !galeria && !sobAtaque) {
      const perto = pertoClareira || Boolean(
        pos && noturnos?.some(o => hypot(pos.x - (o.base?.x ?? o.x), pos.z - (o.base?.z ?? o.z)) < 6),
      )
      if (perto) this._marcarLenda('ronda')
    }
    if (temFase('farol')) {
      this._marcarLenda('torre')
    }

    // 8. Quatro frases de idade (ao ver cada faixa pela primeira vez, inclusive progresso antigo).
    if (frasesIdade[idade] && !this.idades.has(idade)) {
      this.idades.add(idade)
      this._mostrar(frasesIdade[idade])
    }

    // 9. Fala única da roupa aos 7 anos na primeira parada no Porto seco.
    if (idade === 2 && !this.roupa && livreNoChao && !naPonte && !emPlataforma && !andando && pos && hypot(pos.x, pos.z) < 15) {
      const fala = falasRoupas[roupa]
      if (fala) {
        this.roupa = true
        this._mostrar(fala)
      }
    }

    // 10. Seção 8: fala única de recomeço e terceiro golpe na clareira.
    if (falhou && !this.recomeco) {
      this.recomeco = true
      this._mostrar(falaRecomeco)
    }
    if (terceiroGolpeNoite && !this.terceiroGolpe) {
      this.terceiroGolpe = true
      this._mostrar(falaTerceiroGolpe)
    }

    const pausado = !!(oculto || menu || pescando || perigo || sobAtaque)
    if (pausado) return null

    if (this.atual) {
      this.tempo += passoDt
      if (this.tempo >= this.atual.segundos) {
        this.atual = this.pendentes.shift() ?? null
        this.tempo = 0
      }
    }
    return this.atual
  }
}

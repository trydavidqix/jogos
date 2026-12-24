// Preparação segura de partidas de revisão (sem DOM e sem Three.js).
// Guarda uma cópia exata de todas as chaves do jogo antes de aplicar uma
// partida de teste, nunca sobrescreve essa cópia com dados de teste e repõe
// tudo (inclusive removendo chaves que não existiam) ao voltar à partida da família.

export const CHAVE_COPIA = 'ambar-revisao-copia-v1'

// Todas as chaves gravadas pelo jogo em localStorage:
// - ambar-fase-1-v1: src/campanha/fase.js
// - ambar-expedicoes-v1: src/campanha/confronto.js
// - ambar-bilhete-v1: src/mapa/historia.js (inclui Final e Desvios)
// - heroi-xp-v1: src/heroi/evolucao.js
// - armas-v1: src/armas/inventario.js
// - heroi-roupa-v1-idade1..4: src/heroi/heroi.js
// - heroi-cores-v3-idade1..4 e heroi-cores-v2: src/mundo.js, src/main.js, src/sistemas/painel.js
export const CHAVES_JOGO = Object.freeze([
  'ambar-fase-1-v1',
  'ambar-expedicoes-v1',
  'ambar-bilhete-v1',
  'heroi-xp-v1',
  'armas-v1',
  'heroi-roupa-v1-idade1',
  'heroi-roupa-v1-idade2',
  'heroi-roupa-v1-idade3',
  'heroi-roupa-v1-idade4',
  'heroi-cores-v3-idade1',
  'heroi-cores-v3-idade2',
  'heroi-cores-v3-idade3',
  'heroi-cores-v3-idade4',
  'heroi-cores-v2',
])

// Selos exatos de `pontos` em src/campanha/fase.js.
const SELOS_COMPLETOS = Object.freeze([
  'cristal0', 'cristal1', 'cristal2', 'templo',
  'perola0', 'perola1', 'guardia', 'farol',
])

// Pistas das ilhas já lidas quando o farol está aceso (chaves de `textos` em src/mapa/historia.js).
// `lembrar` fica livre para avisar se o jogador sair da última rota antes de terminar.
const LIDAS_FAROL = Object.freeze([
  'boia', 'remo', 'par', 'sinal', 'arco', 'roda', 'travessia',
  'nacar', 'fogo', 'raia', 'ritmo', 'erro', 'tres', 'resposta',
  'saida', 'unha', 'luz', 'rotas',
])

const DESVIOS_VAZIOS = Object.freeze({
  feitos: Object.freeze([]),
  pousos: Object.freeze([]),
  casco: false,
  lendas: Object.freeze([]),
  idades: Object.freeze([]),
  roupa: false,
  recomeco: false,
  terceiroGolpe: false,
})

function bilheteJson({ abertura, lidas, primeiro, primeiraConclusao }) {
  return JSON.stringify({
    abertura,
    lidas,
    primeiro,
    primeiraConclusao,
    versoVisto: false,
    gestos: [],
    segundaPata: false,
    desvios: DESVIOS_VAZIOS,
  })
}

export const PARTIDAS = Object.freeze([
  Object.freeze({
    id: 'comeco',
    sessao: 'Sessão 1',
    nome: 'Do começo',
    descricao: 'Partida vazia, do zero no Porto das Velas.',
    dados: Object.freeze({}),
  }),
  Object.freeze({
    id: 'rotas',
    sessao: 'Sessão 2',
    nome: 'As rotas',
    descricao: 'História aberta e pronta para a primeira rota (aperte B no jogo).',
    dados: Object.freeze({
      'ambar-expedicoes-v1': JSON.stringify({ vitorias: 0, tesouros: 0, check: 0 }),
      'ambar-bilhete-v1': bilheteJson({
        abertura: true,
        lidas: [],
        primeiro: null,
        primeiraConclusao: null,
      }),
    }),
  }),
  Object.freeze({
    id: 'fim',
    sessao: 'Sessão 3',
    nome: 'Perto do fim',
    descricao: 'Farol aceso e sete guardiões vencidos. Falta só Ínfera, a última guardiã.',
    dados: Object.freeze({
      'ambar-fase-1-v1': JSON.stringify(SELOS_COMPLETOS),
      'ambar-expedicoes-v1': JSON.stringify({ vitorias: 7, tesouros: 0, check: 0 }),
      'ambar-bilhete-v1': bilheteJson({
        abertura: true,
        lidas: LIDAS_FAROL,
        primeiro: 'luz',
        primeiraConclusao: 'farol',
      }),
    }),
  }),
])

const POR_ID = new Map(PARTIDAS.map(p => [p.id, p]))

function storagePadrao() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function resolverStorage(armazenamento) {
  const s = armazenamento === undefined ? storagePadrao() : armazenamento
  if (!s || typeof s.getItem !== 'function' || typeof s.setItem !== 'function' || typeof s.removeItem !== 'function') {
    return null
  }
  return s
}

function validarCopia(texto) {
  if (typeof texto !== 'string') return null
  let dados
  try {
    dados = JSON.parse(texto)
  } catch {
    return null
  }
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return null
  if (dados.versao !== 1) return null
  if (dados.partida !== null && !POR_ID.has(dados.partida)) return null
  if (!dados.chaves || typeof dados.chaves !== 'object' || Array.isArray(dados.chaves)) return null
  const chaves = {}
  for (const chave of CHAVES_JOGO) {
    if (!Object.hasOwn(dados.chaves, chave)) return null
    const valor = dados.chaves[chave]
    if (valor !== null && typeof valor !== 'string') return null
    chaves[chave] = valor
  }
  return { versao: 1, partida: dados.partida, chaves }
}

function lerChavesJogo(storage) {
  const mapa = {}
  for (const chave of CHAVES_JOGO) {
    const valor = storage.getItem(chave)
    mapa[chave] = valor === null || valor === undefined ? null : String(valor)
  }
  return mapa
}

function escreverCopia(storage, copia) {
  const texto = JSON.stringify(copia)
  storage.setItem(CHAVE_COPIA, texto)
  if (storage.getItem(CHAVE_COPIA) !== texto) {
    throw new Error('Falha ao confirmar a cópia gravada')
  }
}

function aplicarChavesJogo(storage, mapa) {
  // Remove primeiro o que deve ficar ausente para liberar espaço antes de gravar.
  for (const chave of CHAVES_JOGO) {
    if (mapa[chave] === null || mapa[chave] === undefined) {
      storage.removeItem(chave)
      if (storage.getItem(chave) !== null) {
        throw new Error(`Falha ao limpar ${chave}`)
      }
    }
  }
  for (const chave of CHAVES_JOGO) {
    const valor = mapa[chave]
    if (typeof valor === 'string') {
      storage.setItem(chave, valor)
      if (storage.getItem(chave) !== valor) {
        throw new Error(`Falha ao gravar ${chave}`)
      }
    }
  }
}

function mapaDaPartida(preset) {
  const mapa = {}
  for (const chave of CHAVES_JOGO) {
    mapa[chave] = Object.hasOwn(preset.dados, chave) ? preset.dados[chave] : null
  }
  return mapa
}

function lerCopiaExistente(storage) {
  const bruto = storage.getItem(CHAVE_COPIA)
  if (bruto === null || bruto === undefined) return { existe: false, copia: null }
  const copia = validarCopia(bruto)
  return { existe: true, copia }
}

/**
 * Lê o estado atual sem alterar nada no armazenamento.
 */
export function estadoPartidas(armazenamento) {
  const storage = resolverStorage(armazenamento)
  if (!storage) {
    return {
      disponivel: false,
      emTeste: false,
      partidaAtiva: null,
      nomeAtiva: 'Nossa partida',
      temCopia: false,
      copiaEstragada: false,
      temProgressoFamilia: false,
    }
  }
  try {
    const { existe, copia } = lerCopiaExistente(storage)
    if (existe && !copia) {
      return {
        disponivel: true,
        emTeste: false,
        partidaAtiva: null,
        nomeAtiva: 'Nossa partida',
        temCopia: false,
        copiaEstragada: true,
        temProgressoFamilia: false,
      }
    }
    if (copia) {
      const preset = copia.partida ? POR_ID.get(copia.partida) : null
      const temProgressoFamilia = CHAVES_JOGO.some(k => copia.chaves[k] !== null)
      return {
        disponivel: true,
        emTeste: Boolean(preset),
        partidaAtiva: preset?.id ?? null,
        nomeAtiva: preset?.nome ?? 'Nossa partida',
        temCopia: true,
        copiaEstragada: false,
        temProgressoFamilia,
      }
    }
    const vivas = lerChavesJogo(storage)
    const temProgressoFamilia = CHAVES_JOGO.some(k => vivas[k] !== null)
    return {
      disponivel: true,
      emTeste: false,
      partidaAtiva: null,
      nomeAtiva: 'Nossa partida',
      temCopia: false,
      copiaEstragada: false,
      temProgressoFamilia,
    }
  } catch {
    return {
      disponivel: false,
      emTeste: false,
      partidaAtiva: null,
      nomeAtiva: 'Nossa partida',
      temCopia: false,
      copiaEstragada: false,
      temProgressoFamilia: false,
    }
  }
}

/**
 * Guarda uma cópia de todas as chaves do jogo.
 * Se já existir uma cópia válida, mantém a original intacta e não a sobrescreve.
 */
export function guardarCopia(armazenamento) {
  const storage = resolverStorage(armazenamento)
  if (!storage) return { ok: false, erro: 'armazenamento' }
  try {
    const { existe, copia } = lerCopiaExistente(storage)
    if (existe) {
      if (!copia) return { ok: false, erro: 'copia_estragada' }
      return { ok: true, jaExistia: true }
    }
    const chaves = lerChavesJogo(storage)
    escreverCopia(storage, { versao: 1, partida: null, chaves })
    return { ok: true, jaExistia: false }
  } catch {
    return { ok: false, erro: 'armazenamento' }
  }
}

/**
 * Prepara uma das partidas de teste ('comeco', 'rotas' ou 'fim').
 * Garante que a cópia da família está gravada antes de tocar nas chaves do jogo.
 * Se já houver uma cópia da família, ela é preservada intacta.
 */
export function comecarPartida(armazenamento, id) {
  const preset = POR_ID.get(id)
  if (!preset) return { ok: false, erro: 'partida_desconhecida' }
  const storage = resolverStorage(armazenamento)
  if (!storage) return { ok: false, erro: 'armazenamento' }

  let copiaAnterior = null
  let vivasAntes = null
  try {
    const { existe, copia } = lerCopiaExistente(storage)
    if (existe && !copia) return { ok: false, erro: 'copia_estragada' }
    copiaAnterior = copia
    vivasAntes = lerChavesJogo(storage)

    // Grava ou atualiza a cópia ANTES de alterar qualquer chave do jogo.
    const chavesFamilia = copiaAnterior ? copiaAnterior.chaves : vivasAntes
    escreverCopia(storage, { versao: 1, partida: preset.id, chaves: chavesFamilia })
  } catch {
    return { ok: false, erro: 'armazenamento' }
  }

  try {
    aplicarChavesJogo(storage, mapaDaPartida(preset))
    return { ok: true, partida: preset.id, nome: preset.nome, manteveCopia: Boolean(copiaAnterior) }
  } catch {
    // Tenta desfazer alterações parciais sem nunca destruir a cópia da família.
    let desfeito = false
    try {
      aplicarChavesJogo(storage, vivasAntes)
      desfeito = true
    } catch {
      desfeito = false
    }
    if (desfeito) {
      try {
        if (copiaAnterior) escreverCopia(storage, copiaAnterior)
        else storage.removeItem(CHAVE_COPIA)
      } catch {
        // Mantém a cópia intacta se não foi possível reverter o marcador.
      }
    }
    return { ok: false, erro: 'armazenamento' }
  }
}

/**
 * Restaura exatamente as chaves do jogo a partir da cópia da família e apaga a cópia.
 * Se a cópia estiver estragada ou a reposição falhar, nada da cópia é apagado.
 */
export function reporCopia(armazenamento) {
  const storage = resolverStorage(armazenamento)
  if (!storage) return { ok: false, erro: 'armazenamento' }

  let copia
  try {
    const lida = lerCopiaExistente(storage)
    if (!lida.existe) return { ok: false, erro: 'sem_copia' }
    if (!lida.copia) return { ok: false, erro: 'copia_estragada' }
    copia = lida.copia
  } catch {
    return { ok: false, erro: 'armazenamento' }
  }

  try {
    aplicarChavesJogo(storage, copia.chaves)
    storage.removeItem(CHAVE_COPIA)
    if (storage.getItem(CHAVE_COPIA) !== null) {
      throw new Error('Falha ao concluir a reposição')
    }
    return { ok: true }
  } catch {
    return { ok: false, erro: 'armazenamento' }
  }
}

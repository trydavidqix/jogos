// Dados das cinco formas e regra pura de transformação (sem Three.js e sem DOM).
// Menino: menino, urso, golfinho (só na água; volta a menino na margem).
// Raposa: raposa, falcao (voo curto com energia; sobe em correntes de ar; sopra velas).

export const TEMPO_TROCA = 1 / 3 // cerca de um terço de segundo

export const FORMAS = Object.freeze({
  menino: Object.freeze({
    id: 'menino',
    dono: 'menino',
    nome: 'Menino',
    raio: 0.36,
    altura: 1.15,
    vel: 4.6,
    salto: 1.10,
    gravidade: 18,
    poder: 'Alavancas e manivelas',
    aquatica: false,
    voa: false,
    pesada: false,
  }),
  urso: Object.freeze({
    id: 'urso',
    dono: 'menino',
    nome: 'Urso',
    raio: 0.68,
    altura: 1.50,
    vel: 2.8,
    salto: 0.45,
    gravidade: 22,
    poder: 'Empurrar, segurar e quebrar',
    aquatica: false,
    voa: false,
    pesada: true,
  }),
  golfinho: Object.freeze({
    id: 'golfinho',
    dono: 'menino',
    nome: 'Golfinho',
    raio: 0.38,
    altura: 0.65,
    vel: 5.6,
    salto: 0,
    gravidade: 0,
    poder: 'Nadar no túnel e abrir grade',
    aquatica: true,
    voa: false,
    pesada: false,
  }),
  raposa: Object.freeze({
    id: 'raposa',
    dono: 'raposa',
    nome: 'Raposa',
    raio: 0.30,
    altura: 0.70,
    vel: 5.4,
    salto: 1.15,
    gravidade: 18,
    poder: 'Passar em tocas e cavar',
    aquatica: false,
    voa: false,
    pesada: false,
  }),
  falcao: Object.freeze({
    id: 'falcao',
    dono: 'raposa',
    nome: 'Falcão',
    raio: 0.34,
    altura: 0.65,
    vel: 5.2,
    velAr: 6.2,
    // Baixos de propósito: da pedra da sala 2 não chega ao degrau sem o urso.
    salto: 0.70,
    alturaSemCorrente: 0.70,
    gravidade: 13,
    energiaDuracao: 1.8,
    recargaChao: 1.35,
    poder: 'Voar e soprar velas',
    aquatica: false,
    voa: true,
    pesada: false,
  }),
})

export const LISTA_FORMAS = Object.freeze(Object.keys(FORMAS))

export const FORMAS_DO_DONO = Object.freeze({
  menino: Object.freeze(['menino', 'urso', 'golfinho']),
  raposa: Object.freeze(['raposa', 'falcao']),
})

export function dadosForma(id) {
  return FORMAS[id] ?? FORMAS.menino
}

/**
 * Escolhe a próxima forma natural ao apertar a tecla de trocar forma (Q / Backspace).
 * Na água, o menino alterna entre menino e golfinho; em terra, entre menino e urso.
 * A raposa alterna sempre entre raposa e falcão.
 */
export function proximaForma(dono, formaAtual, { naAgua = false } = {}) {
  if (dono === 'raposa') {
    return formaAtual === 'raposa' ? 'falcao' : 'raposa'
  }
  if (naAgua) {
    return formaAtual === 'golfinho' ? 'menino' : 'golfinho'
  }
  return formaAtual === 'urso' ? 'menino' : 'urso'
}

/**
 * Regra pura de validação de troca de forma.
 * `cabe(formaId)`: função opcional que testa se a nova forma cabe sem encostar em paredes/teto.
 */
export function podeMudarForma({
  dono,
  formaAtual,
  destino,
  naAgua = false,
  noChao = true,
  trocando = 0,
  cabe = () => true,
}) {
  if (trocando > 1e-6) {
    return { ok: false, motivo: 'em_troca', dica: '' }
  }
  const alvo = destino ?? proximaForma(dono, formaAtual, { naAgua })
  const info = FORMAS[alvo]
  if (!info || info.dono !== dono) {
    return { ok: false, motivo: 'invalida', dica: '' }
  }
  if (alvo === formaAtual) {
    return { ok: false, motivo: 'mesma', dica: '' }
  }

  if (alvo === 'golfinho' && !naAgua) {
    return { ok: false, motivo: 'fora_agua', dica: 'O golfinho só existe na água!' }
  }
  if (alvo === 'urso' && naAgua) {
    return { ok: false, motivo: 'na_agua', dica: 'O urso precisa de chão firme!' }
  }
  if (alvo === 'urso' && !noChao) {
    return { ok: false, motivo: 'no_ar', dica: 'O urso precisa estar no chão!' }
  }
  if (alvo === 'falcao' && naAgua) {
    return { ok: false, motivo: 'na_agua', dica: 'O falcão precisa sair da água!' }
  }
  if (alvo === 'raposa' && naAgua) {
    return { ok: false, motivo: 'na_agua', dica: 'Volte para a margem primeiro!' }
  }

  if (!cabe(alvo)) {
    const dicas = {
      urso: 'Sem espaço para o urso aqui!',
      falcao: 'Sem espaço para abrir as asas!',
      menino: 'Teto baixo demais para levantar!',
      raposa: 'Sem espaço aqui!',
      golfinho: 'Sem espaço para nadar aqui!',
    }
    return { ok: false, motivo: 'sem_espaco', dica: dicas[alvo] ?? 'Sem espaço aqui!' }
  }

  return { ok: true, forma: alvo, tempo: TEMPO_TROCA, motivo: null, dica: '' }
}

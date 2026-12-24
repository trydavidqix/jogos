// Fase 3 — Catedral de Nácar → Fenda das Medusas → Santuário da Guardiã.
// API do contrato: criarLugares(T, mats, pecas) -> { grupo, colisores, luzes, atualizar(t, dt, jogo) }
import { construirCatedral } from './lugares/catedral.js'
import { construirMedusas } from './lugares/medusas.js'
import { construirPortaoEMiudas } from './lugares/portao.js'
import { construirSalaEBomba } from './lugares/sala.js'
import { construirAltarERaia } from './lugares/altar.js'

/** Constrói todos os lugares, criaturas e mecanismos interativos da Fase 3. */
export function criarLugares(T, mats = {}, pecas = {}) {
  const grupo = new T.Group()
  grupo.name = 'fase3-lugares'

  const colisores = []
  const luzes = []
  const ctx = { T, mats, pecas: pecas || {}, grupo, colisores, luzes }

  // 1. Constrói cada grande região da fase 3
  const atConcha = construirCatedral(ctx)
  const atMedusas = construirMedusas(ctx)
  const atPortaoEMiudas = construirPortaoEMiudas(ctx)
  const atBomba = construirSalaEBomba(ctx)
  const atAltarERaia = construirAltarERaia(ctx)

  // 2. Loop de atualização (jogo pode vir undefined: mostra tudo no estado inicial)
  function atualizar(t = 0, dt = 0, jogo = undefined) {
    atConcha(t, jogo)
    atMedusas(t, dt, jogo)
    atPortaoEMiudas(t, jogo)
    atBomba(t, dt, jogo)
    atAltarERaia(t, dt, jogo)
  }

  // Inicializa o estado no quadro 0
  atualizar(0, 0, undefined)

  return { grupo, colisores, luzes, atualizar }
}

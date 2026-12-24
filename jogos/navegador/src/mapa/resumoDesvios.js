// Ponte pura entre os objetos reais do jogo e o `resumo` esperado por `Desvios.passo`.
// Sem DOM, sem Three.js e sem localStorage.
//
// Objetos reais esperados em `resumoDesvios.ler(fontes)`:
// - mov: Travessia (src/sistemas/travessia.js) -> pos, noChao, plataforma, nadando,
//     submerso, imersao, galeria, emRecuo, quedas
// - fase: Fase (src/campanha/fase.js) -> tem(), lanterna, saltos, aereo, tiro
// - jogo: Confronto | null (src/campanha/confronto.js) -> mercador, todos,
//     queimadura, lentidao, imunidade, vida, expedicao
// - conduz: Conducao (src/sistemas/conduzir.js) -> id, frota.ativo.pousada, frota.ativo.velocidade
// - voo: Voo (src/sistemas/asa.js) -> ativo
// - porte (ou armas.porte): Porte (src/sistemas/armas.js) -> salto, arma.tipo, inv
// - inventario: InventarioArmas opcional (fallback se `porte` não for passado)
// - evo: Evolucao (src/heroi/evolucao.js) -> idade
// - heroi: { idade, roupa } (src/heroi/heroi.js)
// - pesca: Pesca (src/sistemas/pesca.js) -> fase
// - noturnos: Noturnos | null (src/mapa/noturnos.js) -> todos, imunidade
// - relogio: { fase } (ambiente.relogio em src/mundo.js) ou `noite` boolean
// - campanha, andando, menu, oculto: booleans do quadro em src/mundo.js
//
// Como resolve os quatro sinais da etapa 5:
// 1. `navePousada` antes de F: lido de `conduz.frota.ativo.pousada` em cada quadro;
//    como `subirOuDescer()` roda antes de `conduz.passo`, `observarNave` já guarda
//    o valor do quadro imediatamente anterior a F, sem mudar `mundo.js`.
// 2. `terceiroGolpeNoite`: detectado pela subida de `noturnos.imunidade` acima de 1.5
//    (1º e 2º golpes usam 1.5; só o 3º golpe seguido define 3 em Noturnos.impacto),
//    sem mudar `noturnos.js`.
// 3. `falhou`: detecta quedas (`mov.quedas`), derrota em rota (`jogo.imunidade > 1.1`
//    em Confronto.dano) e provas perdidas em `Fase` (`lanterna`, `saltos`, `aereo`, `tiro`).
//    Para fisgada perdida (`pesca.puxar` devolvendo `'fuga'`), chamar `marcarFalha()`
//    em `mundo.js` (caminhar para longe também zera `pesca.fase`, então não basta olhar `fase`).
// 4. `reposicao` com R: detecta teleporte à origem do veículo ativo (`ORIGENS[id]`) quando
//    já estava a > 1.8 m, e expõe `marcarReposicao()` para reposições a curta distância
//    (1 chamada na linha de `KeyR` em `mundo.js`).

import { ponteEm } from './relevo.js'
import { ORIGENS } from '../veiculos/frota.js'

const { abs, hypot } = Math

export class ResumoDesvios {
  constructor() {
    this.reiniciar()
  }

  reiniciar() {
    this._iniciado = false
    this._quedas = 0
    this._lanterna = 0
    this._saltos = 0
    this._aereo = 0
    this._tiro = false
    this._jogo = null
    this._jogoImunidade = 0
    this._noturnos = null
    this._noturnoImunidade = 0
    this._veiculoId = null
    this._veiculoPos = null
    this._reposicaoPendente = false
    this._falhaPendente = false
  }

  /** Chamar no quadro em que KeyR repôs o veículo em mundo.js. */
  marcarReposicao() {
    this._reposicaoPendente = true
  }

  /** Chamar no quadro em que pesca.puxar(cana) devolveu 'fuga' em mundo.js. */
  marcarFalha() {
    this._falhaPendente = true
  }

  ler(fontes = {}) {
    const {
      mov = null,
      fase = null,
      jogo = null,
      conduz = null,
      voo = null,
      armas = null,
      porte = armas?.porte ?? null,
      inventario = porte?.inv ?? null,
      evo = null,
      heroi = null,
      pesca = null,
      noturnos = null,
      relogio = null,
      campanha = Boolean(jogo?.expedicao),
      andando = false,
      noite = relogio?.fase === 'noite',
      menu = false,
      oculto = false,
    } = fontes

    const pos = mov?.pos ?? null
    const veiculoId = conduz?.id ?? null
    const ativo = conduz?.frota?.ativo ?? null
    const navePousada = veiculoId === 'nave' ? Boolean(ativo?.pousada) : false

    // Inicializa contadores no primeiro quadro sem gerar falso positivo de falha.
    if (!this._iniciado) {
      this._iniciado = true
      this._quedas = mov?.quedas ?? 0
      this._lanterna = fase?.lanterna ?? 0
      this._saltos = fase?.saltos ?? 0
      this._aereo = fase?.aereo ?? 0
      this._tiro = Boolean(fase?.tiro)
      this._jogo = jogo
      this._jogoImunidade = jogo?.imunidade ?? 0
      this._noturnos = noturnos
      this._noturnoImunidade = noturnos?.imunidade ?? 0
    }

    // 1. Reposição com R: flag explícita ou teleporte súbito para ORIGENS[id] parado.
    let reposicao = this._reposicaoPendente
    this._reposicaoPendente = false
    if (!reposicao && veiculoId && veiculoId === this._veiculoId && pos && this._veiculoPos) {
      const origem = ORIGENS[veiculoId]
      const saltoDist = hypot(pos.x - this._veiculoPos.x, pos.z - this._veiculoPos.z)
      const vel = abs(ativo?.velocidade ?? 0)
      if (origem && saltoDist > 1.8 && hypot(pos.x - origem.x, pos.z - origem.z) < 0.3 && vel < 0.1) {
        reposicao = true
      }
    }
    this._veiculoId = veiculoId
    this._veiculoPos = veiculoId && pos ? { x: pos.x, z: pos.z } : null

    // 2. Terceiro golpe seguido dos lobos noturnos (imunidade sobe para 3, única acima de 1.5).
    let terceiroGolpeNoite = false
    if (noturnos !== this._noturnos) {
      this._noturnos = noturnos
      this._noturnoImunidade = noturnos?.imunidade ?? 0
    } else if (noturnos) {
      const imu = noturnos.imunidade ?? 0
      if (imu > 1.5 && this._noturnoImunidade <= 1.5) terceiroGolpeNoite = true
      this._noturnoImunidade = imu
    }

    // 3. Falha (recomeço da seção 8): queda, derrota em rota, prova perdida ou fisgada perdida.
    let falhou = this._falhaPendente
    this._falhaPendente = false

    const quedas = mov?.quedas ?? this._quedas
    if (quedas > this._quedas) falhou = true
    this._quedas = quedas

    if (jogo !== this._jogo) {
      this._jogo = jogo
      this._jogoImunidade = jogo?.imunidade ?? 0
    } else if (jogo) {
      const imu = jogo.imunidade ?? 0
      if (imu > 1.1 && this._jogoImunidade <= 1.1) falhou = true
      this._jogoImunidade = imu
    }

    if (fase) {
      const tem = id => typeof fase.tem === 'function' && fase.tem(id)
      const lanterna = fase.lanterna ?? 0
      const saltos = fase.saltos ?? 0
      const aereo = fase.aereo ?? 0
      const tiro = Boolean(fase.tiro)
      if (this._lanterna > 0 && lanterna === 0 && !tem('prova1')) falhou = true
      if (this._saltos > 0 && saltos === 0 && !tem('prova2')) falhou = true
      if (this._aereo > 0 && aereo === 0 && !tem('prova3')) falhou = true
      if (this._tiro && !tiro && !tem('prova4')) falhou = true
      this._lanterna = lanterna
      this._saltos = saltos
      this._aereo = aereo
      this._tiro = tiro
    }

    const galeria = Boolean(mov?.galeria)
    const naPonte = Boolean(pos && !galeria && ponteEm(pos.x, pos.z))

    return {
      fase,
      salto: porte?.salto ?? null,
      armaTipo: porte?.arma?.tipo ?? null,
      veiculoId,
      navePousada,
      reposicao,
      mercador: Boolean(jogo?.mercador),
      inventario,
      idade: evo?.idade ?? heroi?.idade ?? null,
      roupa: heroi?.roupa ?? null,
      pos,
      noChao: Boolean(mov?.noChao),
      andando: Boolean(andando),
      naPonte,
      emPlataforma: Boolean(mov?.plataforma),
      nadando: Boolean(mov?.nadando),
      submerso: Boolean(mov?.submerso),
      imersao: mov?.imersao,
      voo: Boolean(voo?.ativo),
      galeria,
      campanha: Boolean(campanha),
      noite: Boolean(noite),
      noturnos: noturnos?.todos ?? null,
      falhou,
      terceiroGolpeNoite,
      inimigos: (jogo ?? noturnos)?.todos ?? null,
      pescando: Boolean(pesca?.fase),
      perigo: Boolean(jogo?.queimadura > 0 || jogo?.lentidao > 0 || mov?.emRecuo),
      menu: Boolean(menu),
      oculto: Boolean(oculto),
    }
  }
}

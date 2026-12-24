/**
 * Regras puras de combate das armas de pescador (sem Three.js, passo fixo de 1/120 s).
 * Suporta grupo 1 (cana, arpão, lança), grupo 2 (tridente, rede, âncora, estilingue),
 * grupo 3 (bolhas, lança-água, baiacu, remo, escudo, gancho) e iscas elementais.
 *
 * Interface para o jogo (herói + mapa + efeitos + som):
 *   const combate = new CombateArmas({ arma: 'cana_1', isca: 'isca_minhoca' });
 *   combate.equipar(armaOuId, iscaId);        // troca arma ou isca (cancela corda/ação ativa)
 *   combate.atacar('normal' | 'forte');       // inicia ataque direto (ou guarda em buffer curto)
 *   combate.segurar(true | false);            // clique curto = normal, segurar >= 0.28 s = forte (no escudo bloqueia)
 *   combate.receberDano(dano);                // para defesa com escudo: { danoFinal, bloqueou }
 *   const { eventos, deslocamentoHeroi, estado } = combate.passo(dt, heroi, alvos);
 *
 *   heroi: { x, y?, z, angulo }  (angulo 0 = virado para +Z, igual a controlo.js)
 *   alvos: [{ id, x, y?, z, raio?, peso: 'leve'|'pesado'|'argola', vivo?, preso?, bolha?, atordoado? }]
 *   eventos (consumidos a cada passo por efeitos.js e audio.js):
 *     - { tipo: 'iniciou' | 'disparou' | 'acertou' | 'prendeu' | 'puxou' | 'puxou_heroi' |
 *               'onda' | 'explosao_bolhas' | 'impacto_pesado' | 'apagou_fogo' | 'bloqueou' |
 *               'efeito_elemental' | 'dano_continuo' | 'retornou' | 'errou' |
 *               'atraiu' | 'distraiu' | 'sem_folego' | 'cancelou' | 'isca_fim', ... }
 */

import { porId } from './catalogo.js';
import { aplicarIsca, criarIscaNoMundo, obterIsca, passoIscaNoMundo } from './iscas.js';

export const PASSO = 1 / 120;
export const TEMPO_CARGA_FORTE = 0.28;
export const JANELA_COMBO = 0.58;
const JANELA_BUFFER = 0.14;
const TEMPO_MAX_RETORNO = 1.6;
const MULT_COMBO = [1.0, 1.15, 1.50];

const { sin, cos, hypot, atan2, min, max, abs } = Math;

const normalizarAngulo = (a) => atan2(sin(a), cos(a));
const numSeguro = (v, padrao = 0) => (Number.isFinite(v) ? v : padrao);

export class CombateArmas {
  constructor({
    arma = 'cana_1',
    isca = 'isca_minhoca',
    folegoMax = 100,
    regenFolego = 26,
    moverAlvos = true,
    moverHeroi = true,
  } = {}) {
    this.folegoMax = folegoMax;
    this.folego = folegoMax;
    this.regenFolego = regenFolego;
    this.moverAlvos = moverAlvos;
    this.moverHeroi = moverHeroi;

    this.arma = typeof arma === 'string' ? (porId(arma) ?? porId('cana_1')) : arma;
    this.iscaId = isca;

    this._acum = 0;
    this._pausaRegen = 0;
    this._carregando = false;
    this._tempoCarga = 0;
    this._buffer = null;
    this._tempoBuffer = 0;

    // Combinação de 3 golpes da lança
    this._combo = 0;
    this._tempoCombo = 0;

    // Estado da ação em curso + projéteis livres + redes caindo/presas + bolhas presas + iscas ativas
    this._acao = null;
    this._projeteis = [];
    this._redesAtivas = [];
    this._bolhasPresas = [];
    this._iscasAtivas = [];
    this._eventos = [];
    this._bloqueandoSegurado = false;
  }

  get fase() { return this._acao ? this._acao.fase : (this._bloqueandoSegurado ? 'bloqueando' : 'livre'); }
  get ocupada() { return this._acao !== null; }
  get bloqueando() { return this._bloqueandoSegurado || this._acao?.fase === 'bloqueando'; }
  get carregando() { return this._carregando; }
  get fracaoCarga() { return min(1, this._tempoCarga / TEMPO_CARGA_FORTE); }
  get combo() { return this._combo; }
  get eventos() { return this._eventos; }
  get iscasAtivas() { return this._iscasAtivas; }
  get projeteis() { return this._projeteis; }

  equipar(armaOuId, iscaId = this.iscaId) {
    const nova = typeof armaOuId === 'string' ? porId(armaOuId) : armaOuId;
    if (nova && nova.tipo !== 'isca') {
      if (nova.id !== this.arma?.id) {
        const antiga = this._acao?.armaId ?? null;
        this.arma = nova;
        this._acao = null;
        this._buffer = null;
        this._tempoBuffer = 0;
        this._combo = 0;
        this._tempoCombo = 0;
        this._carregando = false;
        this._tempoCarga = 0;
        this._bloqueandoSegurado = false;
        if (antiga) this._emitir({ tipo: 'cancelou', arma: antiga });
      }
    }
    if (iscaId) this.iscaId = iscaId;
    return this.arma;
  }

  /** Dispara ataque 'normal' ou 'forte'. Se estiver perto do fim de um golpe, guarda no buffer. */
  atacar(modo = 'normal') {
    const m = modo === 'forte' ? 'forte' : 'normal';
    this._bloqueandoSegurado = false;
    if (!this._acao) {
      return this._tentarIniciar(m);
    }
    this._buffer = m;
    this._tempoBuffer = JANELA_BUFFER;
    return false;
  }

  /** Segurar botão de ataque: toque curto dispara 'normal', segurar >= 0.28 s dispara 'forte'.
   *  Com o escudo equipado, segurar ativa defesa/bloqueio contínuo até soltar. */
  segurar(ativo) {
    if (this.arma?.tipo === 'escudo') {
      if (ativo) {
        if (!this._carregando) {
          this._carregando = true;
          this._tempoCarga = 0;
          if (!this._acao && this.folego >= (this.arma.forte?.folego ?? 4)) {
            this._bloqueandoSegurado = true;
          }
        }
        return this._bloqueandoSegurado;
      }
      const eraCurto = this._carregando && this._tempoCarga < TEMPO_CARGA_FORTE;
      this._carregando = false;
      this._tempoCarga = 0;
      this._bloqueandoSegurado = false;
      if (eraCurto) return this.atacar('normal');
      return false;
    }

    if (ativo) {
      if (!this._carregando) {
        this._carregando = true;
        this._tempoCarga = 0;
      }
      return false;
    }
    if (!this._carregando) return false;
    const modo = this._tempoCarga >= TEMPO_CARGA_FORTE ? 'forte' : 'normal';
    this._carregando = false;
    this._tempoCarga = 0;
    return this.atacar(modo);
  }

  /** Aplica defesa do escudo quando um ataque inimigo atinge o herói. */
  receberDano(dano) {
    const d = max(0, numSeguro(dano, 0));
    if (this.bloqueando && this.arma?.tipo === 'escudo') {
      const custo = min(this.folego, max(4, Math.round(d * 0.35)));
      this.folego = max(0, this.folego - custo);
      this._pausaRegen = 0.5;
      if (this.folego <= 0) this._bloqueandoSegurado = false;
      this._emitir({ tipo: 'bloqueou', arma: this.arma.id, danoBloqueado: d, custoFolego: custo });
      return { danoFinal: 0, bloqueou: true };
    }
    return { danoFinal: d, bloqueou: false };
  }

  repor() {
    this.folego = this.folegoMax;
    this._acum = 0;
    this._pausaRegen = 0;
    this._carregando = false;
    this._tempoCarga = 0;
    this._bloqueandoSegurado = false;
    this._buffer = null;
    this._tempoBuffer = 0;
    this._combo = 0;
    this._tempoCombo = 0;
    this._acao = null;
    this._projeteis = [];
    this._redesAtivas = [];
    this._bolhasPresas = [];
    this._iscasAtivas = [];
    this._eventos = [];
  }

  _emitir(ev) {
    this._eventos.push(ev);
  }

  _tentarIniciar(modo) {
    const base = this.arma?.[modo];
    if (!base) return false;
    const cfg = aplicarIsca(this.iscaId, this.arma.tipo, base);
    if (this.folego < cfg.folego) {
      this._emitir({ tipo: 'sem_folego', modo, arma: this.arma.id, custo: cfg.folego, folego: this.folego });
      return false;
    }

    this.folego = max(0, this.folego - cfg.folego);
    this._pausaRegen = 0.45;

    let golpe = 1;
    if (this.arma.tipo === 'lanca' && modo === 'normal') {
      golpe = this._tempoCombo > 0 ? ((this._combo % 3) + 1) : 1;
      this._combo = golpe;
      this._tempoCombo = JANELA_COMBO;
    } else {
      this._combo = 0;
      this._tempoCombo = 0;
    }

    this._acao = {
      tipoArma: this.arma.tipo,
      armaId: this.arma.id,
      nivel: this.arma.nivel,
      cor: this.arma.cor ?? '#5ce6de',
      modo,
      golpe,
      cfg,
      fase: 'preparacao',
      tempo: 0,
      acertados: new Set(),
      acertadosVolta: new Set(),
      presosQtd: 0,
      acertouAlgo: false,
      angulo: 0,
      anguloTravado: false,
      // Projétil / corda / giro
      px: 0, py: 0.9, pz: 0,
      dist: 0,
      preso: null,
      emitiuPuxou: false,
      ondaDisparada: false,
    };
    this._emitir({ tipo: 'iniciou', arma: this.arma.id, tipoArma: this.arma.tipo, modo, golpe });
    return true;
  }

  /** Avança simulação em passo fixo 1/120 s. */
  passo(dt, heroi, alvos = []) {
    const dtLim = Number.isFinite(dt) && dt > 0 ? min(dt, 0.05) : 0;
    this._eventos = [];
    const deslocHeroi = { dx: 0, dy: 0, dz: 0 };
    if (!heroi) return { eventos: this._eventos, deslocamentoHeroi: deslocHeroi, estado: this.estado(heroi) };

    heroi.x = numSeguro(heroi.x, 0);
    heroi.z = numSeguro(heroi.z, 0);
    if (heroi.y !== undefined) heroi.y = numSeguro(heroi.y, 0);
    heroi.angulo = numSeguro(heroi.angulo, 0);

    this._acum += dtLim;
    while (this._acum >= PASSO - 1e-12) {
      this._acum -= PASSO;
      this._passoFixo(PASSO, heroi, alvos, deslocHeroi);
    }
    return {
      eventos: this._eventos,
      deslocamentoHeroi: deslocHeroi,
      estado: this.estado(heroi),
    };
  }

  _passoFixo(dt, heroi, alvos, deslocHeroi) {
    // Regeneração de fôlego (bloqueio segurado mantém pausa suave)
    if (this._pausaRegen > 0) {
      this._pausaRegen = max(0, this._pausaRegen - dt);
    } else if (!this._acao && !this._bloqueandoSegurado && this.folego < this.folegoMax) {
      this.folego = min(this.folegoMax, this.folego + this.regenFolego * dt);
    }

    // Temporizador de carga por segurar botão (exceto escudo, que fica bloqueando)
    if (this._carregando) {
      this._tempoCarga += dt;
      if (this.arma?.tipo === 'escudo') {
        if (!this._acao && this.folego > 0) this._bloqueandoSegurado = true;
      } else if (this._tempoCarga >= TEMPO_CARGA_FORTE && !this._acao) {
        this._carregando = false;
        this._tempoCarga = 0;
        this._tentarIniciar('forte');
      }
    }

    // Janela de combinação da lança (só conta depois de livre)
    if (!this._acao && this._tempoCombo > 0) {
      this._tempoCombo = max(0, this._tempoCombo - dt);
      if (this._tempoCombo === 0) this._combo = 0;
    }

    // Buffer de clique
    if (this._buffer) {
      this._tempoBuffer -= dt;
      if (this._tempoBuffer <= 0) {
        this._buffer = null;
      } else if (!this._acao) {
        const b = this._buffer;
        this._buffer = null;
        this._tentarIniciar(b);
      }
    }

    // Estados residuais nos alvos (atordoado, distraído, preso na rede, bolha flutuando, fogo/gelo/veneno)
    for (const a of alvos) {
      if (!a) continue;
      if (a.atordoado > 0) a.atordoado = max(0, a.atordoado - dt);
      if (a.distraido > 0) a.distraido = max(0, a.distraido - dt);
      if (a.preso > 0) a.preso = max(0, a.preso - dt);
      if (a.congelado > 0) a.congelado = max(0, a.congelado - dt);
      if (a.bolha > 0) {
        a.bolha = max(0, a.bolha - dt);
        a._bolhaT = (a._bolhaT ?? 0) + dt;
        a.y = a.bolha > 0 ? 0.62 + sin(a._bolhaT * 4.5) * 0.12 : 0;
      }
      if (a.queimando > 0) {
        a.queimando = max(0, a.queimando - dt);
        a._tickFogo = (a._tickFogo ?? 0) + dt;
        if (a._tickFogo >= 0.75) {
          a._tickFogo -= 0.75;
          this._emitir({ tipo: 'dano_continuo', elemento: 'fogo', alvoId: a.id, dano: 4, x: a.x, y: (a.y ?? 0) + 0.8, z: a.z, cor: '#ff5a26' });
        }
      }
      if (a.envenenado > 0) {
        a.envenenado = max(0, a.envenenado - dt);
        a._tickVeneno = (a._tickVeneno ?? 0) + dt;
        if (a._tickVeneno >= 0.8) {
          a._tickVeneno -= 0.8;
          this._emitir({ tipo: 'dano_continuo', elemento: 'veneno', alvoId: a.id, dano: 3, x: a.x, y: (a.y ?? 0) + 0.8, z: a.z, cor: '#7de832' });
        }
      }
    }

    // Bolhas prendendo inimigos no ar (desenhadas em efeitos.js sem chamada extra)
    if (this._bolhasPresas.length) {
      for (const b of this._bolhasPresas) {
        if (b.alvo && b.alvo.vivo !== false && b.alvo.bolha > 0) {
          b.x = b.alvo.x;
          b.y = (b.alvo.y ?? 0.62) + 0.65;
          b.z = b.alvo.z;
        } else {
          b.viva = false;
        }
      }
      this._bolhasPresas = this._bolhasPresas.filter((b) => b.viva);
    }

    // Redes abertas caídas sobre alvos presos
    if (this._redesAtivas.length) {
      for (const r of this._redesAtivas) {
        r.tempo += dt;
        if (r.alvo && r.alvo.vivo !== false && r.alvo.preso > 0) {
          r.x = r.alvo.x;
          r.z = r.alvo.z;
          r.y = max(0.08, r.y - 2.6 * dt);
          r.abertura = min(1, r.abertura + 3.0 * dt);
        } else {
          r.viva = false;
        }
      }
      this._redesAtivas = this._redesAtivas.filter((r) => r.viva);
    }

    // Iscas ativas no mundo (colher brilhando ou articulada nadando em ziguezague)
    for (const at of this._iscasAtivas) {
      const evs = passoIscaNoMundo(at, dt, alvos, { moverAlvos: this.moverAlvos });
      for (const e of evs) this._emitir(e);
    }
    if (this._iscasAtivas.length) {
      this._iscasAtivas = this._iscasAtivas.filter((i) => i.viva);
    }

    // Projéteis livres (onda do tridente, rede lançada, tiros do estilingue)
    if (this._projeteis.length) {
      this._passoProjeteis(dt, heroi, alvos);
    }

    const ac = this._acao;
    if (!ac) return;

    if (!ac.anguloTravado) {
      ac.angulo = heroi.angulo ?? 0;
      ac.anguloTravado = true;
    }

    ac.tempo += dt;
    if (ac.tipoArma === 'cana') this._passoCana(ac, dt, heroi, alvos);
    else if (ac.tipoArma === 'arpao') this._passoArpao(ac, dt, heroi, alvos, deslocHeroi);
    else if (ac.tipoArma === 'lanca') this._passoLanca(ac, dt, heroi, alvos);
    else if (ac.tipoArma === 'tridente') this._passoTridente(ac, dt, heroi, alvos);
    else if (ac.tipoArma === 'rede') this._passoRede(ac, dt, heroi, alvos);
    else if (ac.tipoArma === 'ancora') this._passoAncora(ac, dt, heroi, alvos);
    else if (ac.tipoArma === 'estilingue') this._passoEstilingue(ac, dt, heroi);
    else if (ac.tipoArma === 'bolhas') this._passoBolhas(ac, dt, heroi);
    else if (ac.tipoArma === 'lanca_agua') this._passoLancaAgua(ac, dt, heroi);
    else if (ac.tipoArma === 'baiacu') this._passoBaiacu(ac, dt, heroi);
    else if (ac.tipoArma === 'remo') this._passoRemo(ac, dt, heroi, alvos);
    else if (ac.tipoArma === 'escudo') this._passoEscudo(ac, dt, heroi, alvos);
    else if (ac.tipoArma === 'gancho') this._passoGancho(ac, dt, heroi, alvos, deslocHeroi);
  }

  _soltarIscaAtiva(ac, x, z) {
    if (ac.cfg.efeitoIsca !== 'atrair' && ac.cfg.efeitoIsca !== 'distrair') return;
    const nova = criarIscaNoMundo(ac.cfg.iscaId, { x, y: 0.25, z, angulo: ac.angulo });
    if (nova) {
      if (this._iscasAtivas.length >= 2) this._iscasAtivas.shift();
      this._iscasAtivas.push(nova);
    }
  }

  _aplicarElemento(ac, alvo, heroi, alvos) {
    const elem = ac?.cfg?.elementoIsca;
    if (!elem || !alvo || alvo.peso === 'argola') return;
    const isca = obterIsca(ac.cfg.iscaId);
    if (elem === 'fogo') {
      alvo.queimando = max(alvo.queimando ?? 0, isca.duracaoElemento);
      alvo._tickFogo = 0;
      this._emitir({ tipo: 'efeito_elemental', elemento: 'fogo', alvoId: alvo.id, x: alvo.x, y: (alvo.y ?? 0) + 0.8, z: alvo.z, cor: isca.cor });
    } else if (elem === 'gelo') {
      alvo.congelado = max(alvo.congelado ?? 0, isca.duracaoElemento);
      alvo.atordoado = max(alvo.atordoado ?? 0, isca.duracaoElemento);
      this._emitir({ tipo: 'efeito_elemental', elemento: 'gelo', alvoId: alvo.id, x: alvo.x, y: (alvo.y ?? 0) + 0.8, z: alvo.z, cor: isca.cor });
    } else if (elem === 'veneno') {
      alvo.envenenado = max(alvo.envenenado ?? 0, isca.duracaoElemento);
      alvo._tickVeneno = 0;
      this._emitir({ tipo: 'efeito_elemental', elemento: 'veneno', alvoId: alvo.id, x: alvo.x, y: (alvo.y ?? 0) + 0.8, z: alvo.z, cor: isca.cor });
    } else if (elem === 'raio' && Array.isArray(alvos)) {
      this._emitir({ tipo: 'efeito_elemental', elemento: 'raio', alvoId: alvo.id, x: alvo.x, y: (alvo.y ?? 0) + 0.8, z: alvo.z, cor: isca.cor });
      const vizinhos = alvos
        .filter((v) => v && v.vivo !== false && v.peso !== 'argola' && v.id !== alvo.id)
        .map((v) => ({ v, d: hypot(v.x - alvo.x, v.z - alvo.z) }))
        .filter((it) => it.d <= (isca.raioCadeia ?? 3.8))
        .sort((u, v) => u.d - v.d)
        .slice(0, isca.maxSaltos ?? 2);
      const danoSalto = Math.max(4, Math.round((ac.cfg.dano ?? 12) * (isca.fatorCadeia ?? 0.6)));
      for (const { v } of vizinhos) {
        v.atordoado = max(v.atordoado ?? 0, 0.35);
        this._emitir({
          tipo: 'acertou', alvoId: v.id, dano: danoSalto, arma: ac.armaId, tipoArma: ac.tipoArma,
          modo: ac.modo, golpe: ac.golpe, atordoa: 0.35, cadeia: true, elemento: 'raio',
          x: v.x, y: (v.y ?? 0) + 0.75, z: v.z, cor: isca.cor,
        });
      }
    }
  }

  _aplicarAcerto(ac, alvo, dano, { empurrao = 0, atordoa = 0, partePedra = false, apagaFogo = false, extra = {} } = {}, heroi, alvos = null) {
    if (ac) ac.acertouAlgo = true;
    if (atordoa > 0) alvo.atordoado = max(alvo.atordoado ?? 0, atordoa);
    if (apagaFogo) {
      if (alvo.queimando > 0) alvo.queimando = 0;
      this._emitir({ tipo: 'apagou_fogo', alvoId: alvo.id, x: alvo.x, y: (alvo.y ?? 0) + 0.6, z: alvo.z, cor: '#5ceeff' });
    }
    if (empurrao > 0 && this.moverAlvos && alvo.peso !== 'pesado' && alvo.peso !== 'argola' && !alvo.imovel) {
      const dx = alvo.x - heroi.x;
      const dz = alvo.z - heroi.z;
      const d = hypot(dx, dz);
      const angRef = ac?.angulo ?? heroi.angulo ?? 0;
      const nx = d > 1e-5 ? dx / d : sin(angRef);
      const nz = d > 1e-5 ? dz / d : cos(angRef);
      alvo.x += nx * empurrao * 0.22;
      alvo.z += nz * empurrao * 0.22;
    }
    this._emitir({
      tipo: 'acertou',
      alvoId: alvo.id,
      dano,
      arma: ac?.armaId ?? this.arma.id,
      tipoArma: ac?.tipoArma ?? this.arma.tipo,
      modo: ac?.modo ?? 'normal',
      golpe: ac?.golpe ?? 1,
      atordoa,
      partePedra: Boolean(partePedra),
      apagaFogo: Boolean(apagaFogo),
      elemento: ac?.cfg?.elementoIsca ?? null,
      x: alvo.x,
      y: (alvo.y ?? 0) + 0.75,
      z: alvo.z,
      cor: ac?.cfg?.corIsca ?? ac?.cor ?? this.arma.cor ?? '#5ce6de',
      ...extra,
    });
    if (ac?.cfg?.elementoIsca && !extra.area && !extra.fisga && !extra.onda) {
      this._aplicarElemento(ac, alvo, heroi, alvos);
    }
  }

  _explosaoBolhas(ac, cx, cz, raio, danoArea, atordoa, heroi, alvos, excluirId = null, partePedra = false, empurrao = 1.8) {
    this._emitir({
      tipo: 'explosao_bolhas',
      x: cx, y: 0.65, z: cz, raio,
      arma: ac?.armaId ?? this.arma.id,
      cor: ac?.cor ?? '#3de8df',
      partePedra: Boolean(partePedra),
    });
    for (const a of alvos) {
      if (!a || a.vivo === false || a.peso === 'argola' || a.id === excluirId) continue;
      if (hypot(a.x - cx, a.z - cz) <= raio + (a.raio ?? 0.5)) {
        this._aplicarAcerto(ac, a, Math.round(danoArea), { empurrao, atordoa, partePedra, extra: { area: true } }, heroi);
      }
    }
  }

  _prenderNaRede(meta, cx, cz, raio, duracao, maxPresos, dano, heroi, alvos, agrupar = false) {
    let presos = 0;
    let acertou = false;
    const candidatos = [];
    for (const a of alvos) {
      if (!a || a.vivo === false || a.peso === 'argola') continue;
      const d = hypot(a.x - cx, a.z - cz);
      if (d <= raio + (a.raio ?? 0.5)) candidatos.push({ a, d });
    }
    candidatos.sort((u, v) => u.d - v.d);
    for (const { a } of candidatos) {
      const pequeno = a.peso !== 'pesado';
      if (pequeno && presos < maxPresos) {
        a.preso = max(a.preso ?? 0, duracao);
        presos += 1;
        acertou = true;
        if (agrupar && this.moverAlvos && !a.imovel) {
          const dx = cx - a.x, dz = cz - a.z;
          const d = hypot(dx, dz);
          if (d > 0.3) {
            a.x += (dx / d) * min(d * 0.45, 0.7);
            a.z += (dz / d) * min(d * 0.45, 0.7);
          }
        }
        this._redesAtivas.push({
          alvo: a, x: a.x, y: 1.05, z: a.z, raio: max(0.75, (a.raio ?? 0.5) * 1.45),
          abertura: 0.75, tempo: 0, viva: true,
        });
        this._emitir({
          tipo: 'prendeu',
          alvoId: a.id,
          duracao,
          arma: meta.armaId,
          tipoArma: 'rede',
          x: a.x, y: (a.y ?? 0) + 0.65, z: a.z,
          cor: meta.cor,
        });
        this._aplicarAcerto(meta, a, dano, { atordoa: 0.2, extra: { rede: true } }, heroi);
      } else if (!pequeno) {
        // Inimigo pesado não fica preso na rede, mas sente o impacto leve
        acertou = true;
        this._aplicarAcerto(meta, a, Math.max(4, Math.round(dano * 0.5)), { atordoa: meta.nivel >= 2 ? 0.35 : 0, extra: { rede: true } }, heroi);
      }
    }
    return { presos, acertou };
  }

  _passoProjeteis(dt, heroi, alvos) {
    for (const p of this._projeteis) {
      if (!p.vivo) continue;
      const passo = p.vel * dt;
      p.dist += passo;
      p.x += sin(p.angulo) * passo;
      p.z += cos(p.angulo) * passo;

      if (p.tipo === 'onda_agua') {
        const fx = sin(p.angulo), fz = cos(p.angulo);
        const meiaLarg = p.largura * 0.5;
        for (const a of alvos) {
          if (!a || a.vivo === false || a.peso === 'argola' || p.acertados.has(a.id)) continue;
          const dx = a.x - p.x, dz = a.z - p.z;
          const prof = abs(dx * fx + dz * fz);
          const lat = abs(dx * fz - dz * fx);
          if (prof <= 0.75 + (a.raio ?? 0.5) && lat <= meiaLarg + (a.raio ?? 0.5)) {
            p.acertados.add(a.id);
            p.acertou = true;
            this._aplicarAcerto(p.meta, a, p.dano, { empurrao: p.empurrao, atordoa: p.atordoa, extra: { onda: true } }, heroi);
          }
        }
        if (p.dist >= p.alcance) {
          p.vivo = false;
          if (p.raioExplosao > 0) {
            this._explosaoBolhas(p.meta, p.x, p.z, p.raioExplosao, p.dano * 0.55, p.atordoa, heroi, alvos);
          } else if (!p.acertou) {
            this._emitir({ tipo: 'errou', arma: p.meta.armaId, tipoArma: 'tridente', modo: 'forte', x: p.x, y: p.y, z: p.z });
          }
        }
      } else if (p.tipo === 'rede') {
        p.abertura = min(1, 0.35 + (p.dist / max(0.2, p.alcance)) * 0.75);
        p.y = max(0.35, 0.85 + sin(min(1, p.dist / max(0.2, p.alcance)) * Math.PI) * 0.65);
        let bateu = false;
        for (const a of alvos) {
          if (!a || a.vivo === false || a.peso === 'argola') continue;
          if (hypot(a.x - p.x, a.z - p.z) <= (a.raio ?? 0.55) + 0.55) {
            bateu = true;
            break;
          }
        }
        if (bateu || p.dist >= p.alcance) {
          p.vivo = false;
          const { acertou } = this._prenderNaRede(
            p.meta, p.x, p.z, p.raioRede, p.duracaoPrisao, p.maxPresos, p.dano, heroi, alvos, p.meta.nivel >= 2,
          );
          if (!acertou) {
            this._emitir({ tipo: 'errou', arma: p.meta.armaId, tipoArma: 'rede', modo: 'forte', x: p.x, y: 0.35, z: p.z });
          }
        }
      } else if (p.tipo === 'pedra') {
        for (const a of alvos) {
          if (!a || a.vivo === false || a.peso === 'argola') continue;
          if (hypot(a.x - p.x, a.z - p.z) <= (a.raio ?? 0.55) + 0.28) {
            p.vivo = false;
            p.acertou = true;
            this._aplicarAcerto(p.meta, a, p.dano, { empurrao: p.empurrao, atordoa: p.atordoa, extra: { tiro: true } }, heroi);
            break;
          }
        }
        if (p.vivo && p.dist >= p.alcance) {
          p.vivo = false;
          this._emitir({ tipo: 'errou', arma: p.meta.armaId, tipoArma: 'estilingue', modo: p.meta.modo, x: p.x, y: p.y, z: p.z });
        }
      } else if (p.tipo === 'bolha') {
        p.y = 0.95 + sin(p.dist * 1.4) * 0.14;
        for (const a of alvos) {
          if (!a || a.vivo === false || a.peso === 'argola') continue;
          if (hypot(a.x - p.x, a.z - p.z) <= (a.raio ?? 0.55) + (p.raioBolha ?? 0.45)) {
            p.vivo = false;
            a.bolha = max(a.bolha ?? 0, p.duracaoBolha);
            a._bolhaT = 0;
            a.y = 0.62;
            if (!this._bolhasPresas.some((b) => b.alvo === a)) {
              this._bolhasPresas.push({
                alvo: a, x: a.x, y: 1.25, z: a.z, raio: max(0.72, (a.raio ?? 0.5) * 1.35),
                cor: p.cor, viva: true,
              });
            }
            this._emitir({
              tipo: 'prendeu', alvoId: a.id, duracao: p.duracaoBolha, flutuando: true,
              arma: p.meta.armaId, tipoArma: 'bolhas', x: a.x, y: 0.9, z: a.z, cor: p.cor,
            });
            this._aplicarAcerto(p.meta, a, p.dano, { atordoa: 0.25, extra: { bolha: true } }, heroi);
            break;
          }
        }
        if (p.vivo && p.dist >= p.alcance) {
          p.vivo = false;
          this._emitir({ tipo: 'errou', arma: p.meta.armaId, tipoArma: 'bolhas', modo: p.meta.modo, x: p.x, y: p.y, z: p.z });
        }
      } else if (p.tipo === 'jato_agua') {
        for (const a of alvos) {
          if (!a || a.vivo === false || a.peso === 'argola' || p.acertados.has(a.id)) continue;
          if (hypot(a.x - p.x, a.z - p.z) <= (a.raio ?? 0.55) + p.largura * 0.5) {
            p.acertados.add(a.id);
            p.acertou = true;
            this._aplicarAcerto(p.meta, a, p.dano, { empurrao: p.empurrao, atordoa: p.atordoa ?? 0, apagaFogo: true, extra: { jato: true } }, heroi);
            if (!p.perfura) { p.vivo = false; break; }
          }
        }
        if (p.vivo && p.dist >= p.alcance) {
          p.vivo = false;
          if (!p.acertou) {
            this._emitir({ tipo: 'apagou_fogo', x: p.x, y: 0.4, z: p.z, cor: p.cor });
            this._emitir({ tipo: 'errou', arma: p.meta.armaId, tipoArma: 'lanca_agua', modo: p.meta.modo, x: p.x, y: p.y, z: p.z });
          }
        }
      } else if (p.tipo === 'baiacu') {
        if (p.faseBaiacu === 'voo') {
          p.y = max(0.28, 0.9 + sin(min(1, p.dist / max(0.2, p.alcance)) * Math.PI) * 1.1);
          const bateu = alvos.some((a) => a && a.vivo !== false && a.peso !== 'argola' && hypot(a.x - p.x, a.z - p.z) <= (a.raio ?? 0.55) + 0.4);
          if (bateu || p.dist >= p.alcance) {
            p.faseBaiacu = 'inchando';
            p.vel = 0;
            p.y = 0.35;
            p.tempoInchar = 0;
          }
        } else {
          p.tempoInchar += dt;
          const base = p.escalaBase ?? 1.0;
          p.escala = base * (1.0 + min(1, p.tempoInchar / max(0.05, p.duracaoInchar)) * 1.6);
          if (p.tempoInchar >= p.duracaoInchar) {
            p.vivo = false;
            this._explosaoBolhas(p.meta, p.x, p.z, p.raioExplosao, p.dano, p.atordoa, heroi, alvos, null, false, p.empurrao ?? 3.0);
          }
        }
      }
    }
    this._projeteis = this._projeteis.filter((p) => p.vivo);
  }

  // ---------------------------------------------------------------- CANA (GRUPO 1)
  _passoCana(ac, dt, heroi, alvos) {
    const cfg = ac.cfg;
    const hy = (heroi.y ?? 0) + 0.9;

    if (ac.modo === 'normal') {
      if (ac.fase === 'preparacao') {
        if (ac.tempo >= cfg.prep) {
          ac.fase = 'acerto';
          ac.tempo = 0;
          this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'cana', modo: 'normal', x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
        }
        return;
      }
      if (ac.fase === 'acerto') {
        const meiaAbertura = cfg.arco * 0.5;
        for (const a of alvos) {
          if (!a || a.vivo === false || a.peso === 'argola' || ac.acertados.has(a.id)) continue;
          const dx = a.x - heroi.x;
          const dz = a.z - heroi.z;
          const d = hypot(dx, dz);
          if (d > cfg.alcance + (a.raio ?? 0.5)) continue;
          const angAlvo = atan2(dx, dz);
          if (abs(normalizarAngulo(angAlvo - ac.angulo)) <= meiaAbertura) {
            ac.acertados.add(a.id);
            this._aplicarAcerto(ac, a, cfg.dano, { empurrao: cfg.empurrao, atordoa: cfg.atordoa ?? 0 }, heroi, alvos);
          }
        }
        if (cfg.efeito === 'onda_turquesa' && !ac.ondaDisparada && ac.tempo >= cfg.acerto * 0.45) {
          ac.ondaDisparada = true;
          const fx = sin(ac.angulo), fz = cos(ac.angulo);
          const ox = heroi.x + fx * (cfg.alcance + cfg.ondaExtra * 0.6);
          const oz = heroi.z + fz * (cfg.alcance + cfg.ondaExtra * 0.6);
          this._emitir({ tipo: 'onda', arma: ac.armaId, x: ox, y: 0.45, z: oz, angulo: ac.angulo, raio: 1.5, cor: ac.cor });
          for (const a of alvos) {
            if (!a || a.vivo === false || a.peso === 'argola' || ac.acertados.has(a.id)) continue;
            const d = hypot(a.x - ox, a.z - oz);
            if (d <= 1.5 + (a.raio ?? 0.5)) {
              ac.acertados.add(a.id);
              this._aplicarAcerto(ac, a, Math.round(cfg.dano * 0.75), { empurrao: 2.0, atordoa: cfg.atordoa ?? 0.45, extra: { onda: true } }, heroi);
            }
          }
        }
        if (ac.tempo >= cfg.acerto) {
          if (!ac.acertouAlgo) {
            this._emitir({ tipo: 'errou', arma: ac.armaId, tipoArma: 'cana', modo: 'normal', x: heroi.x, y: hy, z: heroi.z });
          }
          ac.fase = 'recuperacao';
          ac.tempo = 0;
        }
        return;
      }
      if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) {
        this._acao = null;
      }
      return;
    }

    const fx = sin(ac.angulo), fz = cos(ac.angulo);
    if (ac.fase === 'preparacao') {
      ac.px = heroi.x; ac.py = hy; ac.pz = heroi.z;
      if (ac.tempo >= cfg.prep) {
        ac.fase = 'voo';
        ac.tempo = 0;
        ac.dist = 0;
        this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'cana', modo: 'forte', x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
      }
      return;
    }
    if (ac.fase === 'voo') {
      const alcance = max(0.05, cfg.alcance);
      ac.dist += cfg.velProj * dt;
      ac.px = heroi.x + fx * ac.dist;
      ac.py = hy + sin(min(1, ac.dist / alcance) * Math.PI) * 0.65;
      ac.pz = heroi.z + fz * ac.dist;

      for (const a of alvos) {
        if (!a || a.vivo === false || a.peso === 'argola') continue;
        if (hypot(a.x - ac.px, a.z - ac.pz) <= (a.raio ?? 0.55) + 0.35) {
          ac.preso = a;
          ac.emitiuPuxou = false;
          ac.fase = 'puxando';
          ac.tempo = 0;
          this._emitir({ tipo: 'prendeu', alvoId: a.id, arma: ac.armaId, tipoArma: 'cana', x: a.x, y: 0.7, z: a.z });
          this._aplicarAcerto(ac, a, cfg.dano, { atordoa: cfg.atordoa ?? 0 }, heroi, alvos);
          this._soltarIscaAtiva(ac, a.x, a.z);
          if (cfg.raioExtra > 0) {
            this._explosaoBolhas(ac, a.x, a.z, cfg.raioExtra, cfg.dano * 0.45, cfg.atordoa * 0.6, heroi, alvos, a.id);
            for (const v of alvos) {
              if (!v || v.vivo === false || v.id === a.id || v.peso === 'pesado' || v.peso === 'argola' || v.imovel) continue;
              const dv = hypot(v.x - a.x, v.z - a.z);
              if (dv <= cfg.raioExtra + (v.raio ?? 0.5) && dv > 0.2 && this.moverAlvos) {
                v.x += ((a.x - v.x) / dv) * min(dv * 0.5, 0.9);
                v.z += ((a.z - v.z) / dv) * min(dv * 0.5, 0.9);
              }
            }
          }
          return;
        }
      }

      if (ac.dist >= cfg.alcance) {
        this._soltarIscaAtiva(ac, ac.px, ac.pz);
        this._emitir({ tipo: 'errou', arma: ac.armaId, tipoArma: 'cana', modo: 'forte', x: ac.px, y: 0.3, z: ac.pz });
        ac.fase = 'retorno';
        ac.tempo = 0;
      }
      return;
    }
    if (ac.fase === 'puxando') {
      const a = ac.preso;
      const presente = a && a.vivo !== false && alvos.some((o) => o === a || (o && o.id === a.id && o.vivo !== false));
      if (!presente) {
        ac.preso = null;
        ac.fase = 'retorno';
        ac.tempo = 0;
        return;
      }
      const dx = heroi.x - a.x;
      const dz = heroi.z - a.z;
      const d = hypot(dx, dz);
      const distParada = 1.35;
      if (d > distParada && ac.tempo < 0.45) {
        if (this.moverAlvos && a.peso !== 'pesado' && !a.imovel) {
          const passo = min(d - distParada, cfg.puxao * dt);
          a.x += (dx / d) * passo;
          a.z += (dz / d) * passo;
        }
        ac.px = a.x; ac.py = 0.7; ac.pz = a.z;
        if (!ac.emitiuPuxou) {
          ac.emitiuPuxou = true;
          this._emitir({ tipo: 'puxou', alvoId: a.id, quem: 'alvo', arma: ac.armaId, x: a.x, y: 0.7, z: a.z });
        }
      } else {
        ac.preso = null;
        ac.fase = 'retorno';
        ac.tempo = 0;
      }
      return;
    }
    if (ac.fase === 'retorno') {
      const dx = heroi.x - ac.px;
      const dz = heroi.z - ac.pz;
      const d = hypot(dx, dz);
      const passo = (cfg.velVolta + ac.tempo * 24) * dt;
      if (d <= passo + 0.15 || d < 1e-6 || ac.tempo >= TEMPO_MAX_RETORNO) {
        ac.px = heroi.x; ac.py = hy; ac.pz = heroi.z;
        this._emitir({ tipo: 'retornou', arma: ac.armaId, tipoArma: 'cana', x: heroi.x, y: hy, z: heroi.z });
        ac.fase = 'recuperacao';
        ac.tempo = 0;
      } else {
        ac.px += (dx / d) * passo;
        ac.pz += (dz / d) * passo;
        ac.py = hy;
      }
      return;
    }
    if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) {
      this._acao = null;
    }
  }

  // ---------------------------------------------------------------- ARPÃO (GRUPO 1)
  _passoArpao(ac, dt, heroi, alvos, deslocHeroi) {
    const cfg = ac.cfg;
    const hy = (heroi.y ?? 0) + 0.95;
    const fx = sin(ac.angulo), fz = cos(ac.angulo);

    if (ac.fase === 'preparacao') {
      ac.px = heroi.x; ac.py = hy; ac.pz = heroi.z;
      if (ac.tempo >= cfg.prep) {
        ac.fase = 'voo';
        ac.tempo = 0;
        ac.dist = 0;
        this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'arpao', modo: ac.modo, x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
      }
      return;
    }

    if (ac.fase === 'voo') {
      ac.dist += cfg.velProj * dt;
      ac.px = heroi.x + fx * ac.dist;
      ac.py = hy;
      ac.pz = heroi.z + fz * ac.dist;

      for (const a of alvos) {
        if (!a || a.vivo === false || ac.acertados.has(a.id)) continue;
        if (hypot(a.x - ac.px, a.z - ac.pz) <= (a.raio ?? 0.55) + 0.30) {
          ac.acertados.add(a.id);
          if (a.peso !== 'argola') {
            this._aplicarAcerto(ac, a, cfg.dano, { atordoa: cfg.atordoa * 0.5 }, heroi, alvos);
          } else {
            ac.acertouAlgo = true;
          }

          const haOutroAtras = cfg.perfuraLeves && a.peso === 'leve' && alvos.some((o) =>
            o && o.vivo !== false && !ac.acertados.has(o.id) &&
            ((o.x - ac.px) * fx + (o.z - ac.pz) * fz) > 0.2 &&
            hypot(o.x - heroi.x, o.z - heroi.z) <= cfg.alcance + 0.4,
          );
          if (haOutroAtras) continue;

          ac.preso = a;
          ac.emitiuPuxou = false;
          ac.fase = 'puxando';
          ac.tempo = 0;
          this._emitir({ tipo: 'prendeu', alvoId: a.id, peso: a.peso ?? 'leve', arma: ac.armaId, tipoArma: 'arpao', x: a.x, y: hy, z: a.z });
          this._soltarIscaAtiva(ac, a.x, a.z);
          if (cfg.raioExplosao > 0) {
            this._explosaoBolhas(ac, a.x, a.z, cfg.raioExplosao, cfg.dano * 0.45, cfg.atordoa, heroi, alvos, a.id);
          }
          return;
        }
      }

      if (ac.dist >= cfg.alcance) {
        this._soltarIscaAtiva(ac, ac.px, ac.pz);
        this._emitir({ tipo: 'errou', arma: ac.armaId, tipoArma: 'arpao', modo: ac.modo, x: ac.px, y: hy, z: ac.pz });
        ac.fase = 'retorno';
        ac.tempo = 0;
      }
      return;
    }

    if (ac.fase === 'puxando') {
      const a = ac.preso;
      const presente = a && a.vivo !== false && alvos.some((o) => o === a || (o && o.id === a.id && o.vivo !== false));
      if (!presente) {
        ac.preso = null;
        ac.fase = 'retorno';
        ac.tempo = 0;
        return;
      }
      const puxaHeroi = a.peso === 'pesado' || a.peso === 'argola';
      const dx = a.x - heroi.x;
      const dz = a.z - heroi.z;
      const d = hypot(dx, dz);
      const distParada = puxaHeroi ? 1.45 : 1.25;

      if (!ac.emitiuPuxou) {
        ac.emitiuPuxou = true;
        this._emitir({
          tipo: 'puxou',
          alvoId: a.id,
          quem: puxaHeroi ? 'heroi' : 'alvo',
          arma: ac.armaId,
          x: a.x, y: hy, z: a.z,
        });
      }

      if (d > distParada && ac.tempo < 0.50) {
        const nx = dx / d, nz = dz / d;
        if (puxaHeroi) {
          const passo = min(d - distParada, cfg.puxaoHeroi * dt);
          deslocHeroi.dx += nx * passo;
          deslocHeroi.dz += nz * passo;
          if (this.moverHeroi) {
            heroi.x += nx * passo;
            heroi.z += nz * passo;
          }
          this._emitir({ tipo: 'puxou_heroi', alvoId: a.id, dx: nx * passo, dz: nz * passo, x: heroi.x, z: heroi.z });
        } else if (this.moverAlvos && !a.imovel) {
          const passo = min(d - distParada, cfg.puxao * dt);
          a.x -= nx * passo;
          a.z -= nz * passo;
        }
        ac.px = a.x; ac.py = hy; ac.pz = a.z;
      } else {
        if (!puxaHeroi && cfg.danoPuxao > 0) {
          this._aplicarAcerto(ac, a, cfg.danoPuxao, { atordoa: cfg.atordoa, extra: { fisga: true } }, heroi);
        } else if (cfg.atordoa > 0 && a.peso !== 'argola') {
          a.atordoado = max(a.atordoado ?? 0, cfg.atordoa);
        }
        ac.preso = null;
        ac.fase = 'retorno';
        ac.tempo = 0;
      }
      return;
    }

    if (ac.fase === 'retorno') {
      const dx = heroi.x - ac.px;
      const dz = heroi.z - ac.pz;
      const d = hypot(dx, dz);
      const passo = (cfg.velVolta + ac.tempo * 24) * dt;
      if (d <= passo + 0.15 || d < 1e-6 || ac.tempo >= TEMPO_MAX_RETORNO) {
        ac.px = heroi.x; ac.py = hy; ac.pz = heroi.z;
        this._emitir({ tipo: 'retornou', arma: ac.armaId, tipoArma: 'arpao', x: heroi.x, y: hy, z: heroi.z });
        ac.fase = 'recuperacao';
        ac.tempo = 0;
      } else {
        ac.px += (dx / d) * passo;
        ac.pz += (dz / d) * passo;
        ac.py = hy;
      }
      return;
    }

    if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) {
      this._acao = null;
    }
  }

  // ---------------------------------------------------------------- LANÇA (GRUPO 1)
  _passoLanca(ac, dt, heroi, alvos) {
    const cfg = ac.cfg;
    const hy = (heroi.y ?? 0) + 0.92;
    const fx = sin(ac.angulo), fz = cos(ac.angulo);

    if (ac.modo === 'normal') {
      const mult = MULT_COMBO[ac.golpe - 1] ?? 1.0;
      const alcanceReal = cfg.alcance * (ac.golpe === 3 ? 1.25 : 1.0);
      const bonusCristal = (ac.golpe === 3 && cfg.efeito === 'cristal_ressoante') ? 1.3 : 1.0;

      if (ac.fase === 'preparacao') {
        if (ac.tempo >= cfg.prep) {
          ac.fase = 'acerto';
          ac.tempo = 0;
          this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'lanca', modo: 'normal', golpe: ac.golpe, x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
        }
        return;
      }
      if (ac.fase === 'acerto') {
        const candidatos = [];
        for (const a of alvos) {
          if (!a || a.vivo === false || a.peso === 'argola' || ac.acertados.has(a.id)) continue;
          const dx = a.x - heroi.x;
          const dz = a.z - heroi.z;
          const frente = dx * fx + dz * fz;
          if (frente < -0.1 || frente > alcanceReal + (a.raio ?? 0.5)) continue;
          const lat = abs(dx * fz - dz * fx);
          if (lat <= cfg.largura * 0.5 + (a.raio ?? 0.5)) {
            candidatos.push({ a, frente });
          }
        }
        candidatos.sort((u, v) => u.frente - v.frente);
        const lista = cfg.perfura ? candidatos : candidatos.slice(0, 1);
        for (const { a } of lista) {
          ac.acertados.add(a.id);
          const dano = Math.round(cfg.dano * mult * bonusCristal);
          const atordoa = ac.golpe === 3 ? (cfg.atordoaFinal ?? 0) : 0;
          this._aplicarAcerto(ac, a, dano, { empurrao: cfg.empurrao * (ac.golpe === 3 ? 1.8 : 1.0), atordoa }, heroi);
        }
        if (ac.tempo >= cfg.acerto) {
          if (!ac.acertouAlgo) {
            this._emitir({ tipo: 'errou', arma: ac.armaId, tipoArma: 'lanca', modo: 'normal', golpe: ac.golpe, x: heroi.x, y: hy, z: heroi.z });
          }
          ac.fase = 'recuperacao';
          ac.tempo = 0;
        }
        return;
      }
      if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) {
        this._acao = null;
      }
      return;
    }

    if (ac.fase === 'preparacao') {
      ac.px = heroi.x; ac.py = hy; ac.pz = heroi.z;
      if (ac.tempo >= cfg.prep) {
        ac.fase = 'voo';
        ac.tempo = 0;
        ac.dist = 0;
        this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'lanca', modo: 'forte', x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
      }
      return;
    }
    if (ac.fase === 'voo') {
      ac.dist += cfg.velProj * dt;
      ac.px = heroi.x + fx * ac.dist;
      ac.py = hy;
      ac.pz = heroi.z + fz * ac.dist;

      for (const a of alvos) {
        if (!a || a.vivo === false || a.peso === 'argola' || ac.acertados.has(a.id)) continue;
        if (hypot(a.x - ac.px, a.z - ac.pz) <= (a.raio ?? 0.55) + cfg.largura * 0.5) {
          ac.acertados.add(a.id);
          this._aplicarAcerto(ac, a, cfg.dano, { empurrao: 1.8, atordoa: cfg.atordoa ?? 0 }, heroi);
          if (ac.nivel === 1) {
            ac.fase = 'retorno';
            ac.tempo = 0;
            return;
          }
        }
      }

      if (ac.dist >= cfg.alcance) {
        if (cfg.raioExplosao > 0) {
          this._explosaoBolhas(ac, ac.px, ac.pz, cfg.raioExplosao, cfg.dano * 0.55, cfg.atordoa, heroi, alvos);
        }
        ac.fase = 'retorno';
        ac.tempo = 0;
      }
      return;
    }
    if (ac.fase === 'retorno') {
      const dx = heroi.x - ac.px;
      const dz = heroi.z - ac.pz;
      const d = hypot(dx, dz);
      const passo = (cfg.velVolta + ac.tempo * 24) * dt;
      if (d <= passo + 0.18 || d < 1e-6 || ac.tempo >= TEMPO_MAX_RETORNO) {
        ac.px = heroi.x; ac.py = hy; ac.pz = heroi.z;
        if (!ac.acertouAlgo) {
          this._emitir({ tipo: 'errou', arma: ac.armaId, tipoArma: 'lanca', modo: 'forte', x: heroi.x, y: hy, z: heroi.z });
        }
        this._emitir({ tipo: 'retornou', arma: ac.armaId, tipoArma: 'lanca', x: heroi.x, y: hy, z: heroi.z });
        ac.fase = 'recuperacao';
        ac.tempo = 0;
        return;
      }
      ac.px += (dx / d) * passo;
      ac.pz += (dz / d) * passo;
      ac.py = hy;
      if (cfg.acertaVolta) {
        for (const a of alvos) {
          if (!a || a.vivo === false || a.peso === 'argola' || ac.acertadosVolta.has(a.id)) continue;
          if (hypot(a.x - ac.px, a.z - ac.pz) <= (a.raio ?? 0.55) + cfg.largura * 0.5) {
            ac.acertadosVolta.add(a.id);
            this._aplicarAcerto(ac, a, Math.round(cfg.dano * 0.75), { empurrao: 1.0, atordoa: 0.25, extra: { volta: true } }, heroi);
          }
        }
      }
      return;
    }
    if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) {
      this._acao = null;
    }
  }

  // ---------------------------------------------------------------- TRIDENTE (GRUPO 2)
  _passoTridente(ac, dt, heroi, alvos) {
    const cfg = ac.cfg;
    const hy = (heroi.y ?? 0) + 0.92;
    const fx = sin(ac.angulo), fz = cos(ac.angulo);

    if (ac.modo === 'normal') {
      if (ac.fase === 'preparacao') {
        if (ac.tempo >= cfg.prep) {
          ac.fase = 'acerto';
          ac.tempo = 0;
          this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'tridente', modo: 'normal', x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
        }
        return;
      }
      if (ac.fase === 'acerto') {
        for (const a of alvos) {
          if (!a || a.vivo === false || a.peso === 'argola' || ac.acertados.has(a.id)) continue;
          const dx = a.x - heroi.x, dz = a.z - heroi.z;
          const frente = dx * fx + dz * fz;
          if (frente < -0.1 || frente > cfg.alcance + (a.raio ?? 0.5)) continue;
          const lat = abs(dx * fz - dz * fx);
          if (lat <= cfg.largura * 0.5 + (a.raio ?? 0.5)) {
            ac.acertados.add(a.id);
            this._aplicarAcerto(ac, a, cfg.dano, { empurrao: cfg.empurrao, atordoa: cfg.atordoa ?? 0 }, heroi);
          }
        }
        if (ac.tempo >= cfg.acerto) {
          if (!ac.acertouAlgo) {
            this._emitir({ tipo: 'errou', arma: ac.armaId, tipoArma: 'tridente', modo: 'normal', x: heroi.x, y: hy, z: heroi.z });
          }
          ac.fase = 'recuperacao';
          ac.tempo = 0;
        }
        return;
      }
      if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) this._acao = null;
      return;
    }

    // Golpe forte do tridente: onda de água que corre à frente
    if (ac.fase === 'preparacao') {
      if (ac.tempo >= cfg.prep) {
        this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'tridente', modo: 'forte', x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
        this._emitir({ tipo: 'onda', arma: ac.armaId, x: heroi.x + fx * 0.8, y: 0.45, z: heroi.z + fz * 0.8, angulo: ac.angulo, raio: cfg.larguraOnda * 0.5, cor: ac.cor });
        this._projeteis.push({
          tipo: 'onda_agua',
          vivo: true,
          acertou: false,
          x: heroi.x + fx * 0.6,
          y: 0.45,
          z: heroi.z + fz * 0.6,
          angulo: ac.angulo,
          dist: 0,
          alcance: cfg.alcance,
          vel: cfg.velProj,
          largura: cfg.larguraOnda,
          dano: cfg.dano,
          empurrao: cfg.empurrao,
          atordoa: cfg.atordoa,
          raioExplosao: cfg.raioExplosao ?? 0,
          cor: ac.cor,
          acertados: new Set(),
          meta: { armaId: ac.armaId, tipoArma: 'tridente', modo: 'forte', nivel: ac.nivel, golpe: 1, angulo: ac.angulo, cor: ac.cor },
        });
        ac.fase = 'recuperacao';
        ac.tempo = 0;
      }
      return;
    }
    if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) this._acao = null;
  }

  // ---------------------------------------------------------------- REDE (GRUPO 2)
  _passoRede(ac, dt, heroi, alvos) {
    const cfg = ac.cfg;
    const hy = (heroi.y ?? 0) + 0.85;
    const fx = sin(ac.angulo), fz = cos(ac.angulo);

    if (ac.modo === 'normal') {
      if (ac.fase === 'preparacao') {
        if (ac.tempo >= cfg.prep) {
          ac.fase = 'acerto';
          ac.tempo = 0;
          this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'rede', modo: 'normal', x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
        }
        return;
      }
      if (ac.fase === 'acerto') {
        const meiaAbertura = cfg.arco * 0.5;
        for (const a of alvos) {
          if (!a || a.vivo === false || a.peso === 'argola' || ac.acertados.has(a.id)) continue;
          const dx = a.x - heroi.x, dz = a.z - heroi.z;
          const d = hypot(dx, dz);
          if (d > cfg.alcance + (a.raio ?? 0.5)) continue;
          if (abs(normalizarAngulo(atan2(dx, dz) - ac.angulo)) > meiaAbertura) continue;
          ac.acertados.add(a.id);
          if (a.peso !== 'pesado' && ac.presosQtd < cfg.maxPresos) {
            a.preso = max(a.preso ?? 0, cfg.duracaoPrisao);
            ac.presosQtd += 1;
            this._redesAtivas.push({
              alvo: a, x: a.x, y: 1.0, z: a.z, raio: max(0.75, (a.raio ?? 0.5) * 1.45),
              abertura: 0.85, tempo: 0, viva: true,
            });
            this._emitir({ tipo: 'prendeu', alvoId: a.id, duracao: cfg.duracaoPrisao, arma: ac.armaId, tipoArma: 'rede', x: a.x, y: 0.65, z: a.z, cor: ac.cor });
            this._aplicarAcerto(ac, a, cfg.dano, { atordoa: 0.15, extra: { rede: true } }, heroi);
          } else {
            this._aplicarAcerto(ac, a, Math.max(4, Math.round(cfg.dano * 0.6)), { extra: { rede: true } }, heroi);
          }
        }
        if (ac.tempo >= cfg.acerto) {
          if (!ac.acertouAlgo) {
            this._emitir({ tipo: 'errou', arma: ac.armaId, tipoArma: 'rede', modo: 'normal', x: heroi.x, y: hy, z: heroi.z });
          }
          ac.fase = 'recuperacao';
          ac.tempo = 0;
        }
        return;
      }
      if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) this._acao = null;
      return;
    }

    // Golpe forte da rede: lança a rede à frente e captura inimigos leves na área
    if (ac.fase === 'preparacao') {
      if (ac.tempo >= cfg.prep) {
        this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'rede', modo: 'forte', x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
        this._projeteis.push({
          tipo: 'rede',
          vivo: true,
          acertou: false,
          x: heroi.x + fx * 0.5,
          y: 0.75,
          z: heroi.z + fz * 0.5,
          angulo: ac.angulo,
          dist: 0,
          alcance: cfg.alcance,
          vel: cfg.velProj,
          raioRede: cfg.raioRede,
          duracaoPrisao: cfg.duracaoPrisao,
          maxPresos: cfg.maxPresos,
          dano: cfg.dano,
          cor: ac.cor,
          meta: { armaId: ac.armaId, tipoArma: 'rede', modo: 'forte', nivel: ac.nivel, golpe: 1, angulo: ac.angulo, cor: ac.cor },
        });
        ac.fase = 'recuperacao';
        ac.tempo = 0;
      }
      return;
    }
    if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) this._acao = null;
  }

  // ---------------------------------------------------------------- ÂNCORA (GRUPO 2)
  _passoAncora(ac, dt, heroi, alvos) {
    const cfg = ac.cfg;
    const hy = (heroi.y ?? 0) + 0.85;
    const fx = sin(ac.angulo), fz = cos(ac.angulo);

    // 1) Golpe normal: lento, pesado, atordoa e parte pedras
    if (ac.modo === 'normal') {
      if (ac.fase === 'preparacao') {
        if (ac.tempo >= cfg.prep) {
          ac.fase = 'acerto';
          ac.tempo = 0;
          this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'ancora', modo: 'normal', x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
          this._emitir({ tipo: 'impacto_pesado', arma: ac.armaId, partePedra: true, x: heroi.x + fx * (cfg.alcance * 0.7), y: 0.35, z: heroi.z + fz * (cfg.alcance * 0.7), cor: ac.cor });
        }
        return;
      }
      if (ac.fase === 'acerto') {
        const meiaAbertura = cfg.arco * 0.5;
        for (const a of alvos) {
          if (!a || a.vivo === false || a.peso === 'argola' || ac.acertados.has(a.id)) continue;
          const dx = a.x - heroi.x, dz = a.z - heroi.z;
          const d = hypot(dx, dz);
          if (d > cfg.alcance + (a.raio ?? 0.5)) continue;
          if (abs(normalizarAngulo(atan2(dx, dz) - ac.angulo)) <= meiaAbertura) {
            ac.acertados.add(a.id);
            this._aplicarAcerto(ac, a, cfg.dano, { empurrao: cfg.empurrao, atordoa: cfg.atordoa, partePedra: true }, heroi);
          }
        }
        if (ac.tempo >= cfg.acerto) {
          if (!ac.acertouAlgo) {
            this._emitir({ tipo: 'errou', arma: ac.armaId, tipoArma: 'ancora', modo: 'normal', x: heroi.x, y: hy, z: heroi.z });
          }
          ac.fase = 'recuperacao';
          ac.tempo = 0;
        }
        return;
      }
      if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) this._acao = null;
      return;
    }

    // 2) Golpe forte da Âncora nível 2 (com corrente): gira 360° à volta do herói!
    if (cfg.giraCorrente) {
      if (ac.fase === 'preparacao') {
        ac.px = heroi.x; ac.py = hy; ac.pz = heroi.z;
        if (ac.tempo >= cfg.prep) {
          ac.fase = 'girando';
          ac.tempo = 0;
          this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'ancora', modo: 'forte', x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
        }
        return;
      }
      if (ac.fase === 'girando') {
        const dur = max(0.1, cfg.duracaoGiro);
        const frac = min(1, ac.tempo / dur);
        const angGiro = ac.angulo + frac * (cfg.voltas ?? 2) * Math.PI * 2;
        const raio = cfg.alcance;
        ac.px = heroi.x + sin(angGiro) * raio;
        ac.py = hy;
        ac.pz = heroi.z + cos(angGiro) * raio;

        for (const a of alvos) {
          if (!a || a.vivo === false || a.peso === 'argola' || ac.acertados.has(a.id)) continue;
          const dHeroi = hypot(a.x - heroi.x, a.z - heroi.z);
          if (dHeroi <= raio + (a.raio ?? 0.55)) {
            const angAlvo = atan2(a.x - heroi.x, a.z - heroi.z);
            if (dHeroi < 0.9 || abs(normalizarAngulo(angAlvo - angGiro)) <= 0.65) {
              ac.acertados.add(a.id);
              this._aplicarAcerto(ac, a, cfg.dano, { empurrao: cfg.empurrao, atordoa: cfg.atordoa, partePedra: true, extra: { giro: true } }, heroi);
            }
          }
        }
        if (ac.tempo >= dur) {
          if (!ac.acertouAlgo) {
            this._emitir({ tipo: 'errou', arma: ac.armaId, tipoArma: 'ancora', modo: 'forte', x: heroi.x, y: hy, z: heroi.z });
          }
          this._emitir({ tipo: 'retornou', arma: ac.armaId, tipoArma: 'ancora', x: heroi.x, y: hy, z: heroi.z });
          ac.fase = 'recuperacao';
          ac.tempo = 0;
        }
        return;
      }
      if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) this._acao = null;
      return;
    }

    // 3) Golpe forte da Âncora nível 1: esmagamento frontal em área que parte pedras e atordoa
    if (ac.fase === 'preparacao') {
      if (ac.tempo >= cfg.prep) {
        ac.fase = 'acerto';
        ac.tempo = 0;
        const ix = heroi.x + fx * (cfg.alcance * 0.78);
        const iz = heroi.z + fz * (cfg.alcance * 0.78);
        this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'ancora', modo: 'forte', x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
        this._emitir({ tipo: 'impacto_pesado', arma: ac.armaId, partePedra: true, x: ix, y: 0.35, z: iz, raio: cfg.raioImpacto, cor: ac.cor });
        this._explosaoBolhas(ac, ix, iz, cfg.raioImpacto, cfg.dano, cfg.atordoa, heroi, alvos, null, true);
      }
      return;
    }
    if (ac.fase === 'acerto' && ac.tempo >= cfg.acerto) {
      if (!ac.acertouAlgo) {
        this._emitir({ tipo: 'errou', arma: ac.armaId, tipoArma: 'ancora', modo: 'forte', x: heroi.x, y: hy, z: heroi.z });
      }
      ac.fase = 'recuperacao';
      ac.tempo = 0;
      return;
    }
    if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) this._acao = null;
  }

  // ---------------------------------------------------------------- ESTILINGUE (GRUPO 2)
  _passoEstilingue(ac, dt, heroi) {
    const cfg = ac.cfg;
    const hy = (heroi.y ?? 0) + 1.0;

    if (ac.fase === 'preparacao') {
      if (ac.tempo >= cfg.prep) {
        const n = max(1, cfg.tiros ?? 1);
        const leque = cfg.leque ?? 0;
        this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'estilingue', modo: ac.modo, tiros: n, x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
        for (let k = 0; k < n; k++) {
          const offset = n === 1 ? 0 : (k / (n - 1) - 0.5) * leque;
          const ang = ac.angulo + offset;
          this._projeteis.push({
            tipo: 'pedra',
            vivo: true,
            acertou: false,
            x: heroi.x + sin(ang) * 0.45,
            y: hy,
            z: heroi.z + cos(ang) * 0.45,
            angulo: ang,
            dist: 0,
            alcance: cfg.alcance,
            vel: cfg.velProj,
            dano: cfg.dano,
            empurrao: cfg.empurrao ?? 1.0,
            atordoa: cfg.atordoa ?? 0,
            cor: ac.cor,
            meta: { armaId: ac.armaId, tipoArma: 'estilingue', modo: ac.modo, nivel: ac.nivel, golpe: 1, angulo: ang, cor: ac.cor },
          });
        }
        ac.fase = 'recuperacao';
        ac.tempo = 0;
      }
      return;
    }
    if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) this._acao = null;
  }

  // ---------------------------------------------------------------- BOLHAS (GRUPO 3)
  _passoBolhas(ac, dt, heroi) {
    const cfg = ac.cfg;
    const hy = (heroi.y ?? 0) + 0.98;
    if (ac.fase === 'preparacao') {
      if (ac.tempo >= cfg.prep) {
        const n = max(1, cfg.bolhas ?? 1);
        const leque = cfg.leque ?? 0;
        this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'bolhas', modo: ac.modo, bolhas: n, x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
        for (let k = 0; k < n; k++) {
          const offset = n === 1 ? 0 : (k / (n - 1) - 0.5) * leque;
          const ang = ac.angulo + offset;
          this._projeteis.push({
            tipo: 'bolha', vivo: true, acertou: false,
            x: heroi.x + sin(ang) * 0.55, y: hy, z: heroi.z + cos(ang) * 0.55,
            angulo: ang, dist: 0, alcance: cfg.alcance, vel: cfg.velProj,
            dano: cfg.dano, duracaoBolha: cfg.duracaoBolha, raioBolha: cfg.raioBolha ?? 0.55,
            cor: ac.cor,
            meta: { armaId: ac.armaId, tipoArma: 'bolhas', modo: ac.modo, nivel: ac.nivel, golpe: 1, angulo: ang, cor: ac.cor },
          });
        }
        ac.fase = 'recuperacao';
        ac.tempo = 0;
      }
      return;
    }
    if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) this._acao = null;
  }

  // ---------------------------------------------------------------- LANÇA-ÁGUA (GRUPO 3)
  _passoLancaAgua(ac, dt, heroi) {
    const cfg = ac.cfg;
    const hy = (heroi.y ?? 0) + 0.96;
    if (ac.fase === 'preparacao') {
      if (ac.tempo >= cfg.prep) {
        this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'lanca_agua', modo: ac.modo, apagaFogo: true, x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
        this._projeteis.push({
          tipo: 'jato_agua', vivo: true, acertou: false,
          x: heroi.x + sin(ac.angulo) * 0.55, y: hy, z: heroi.z + cos(ac.angulo) * 0.55,
          angulo: ac.angulo, dist: 0, alcance: cfg.alcance, vel: cfg.velProj,
          largura: cfg.largura, dano: cfg.dano, empurrao: cfg.empurrao,
          atordoa: cfg.atordoa ?? 0, perfura: Boolean(cfg.perfura),
          cor: ac.cor, acertados: new Set(),
          meta: { armaId: ac.armaId, tipoArma: 'lanca_agua', modo: ac.modo, nivel: ac.nivel, golpe: 1, angulo: ac.angulo, cor: ac.cor },
        });
        ac.fase = 'recuperacao';
        ac.tempo = 0;
      }
      return;
    }
    if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) this._acao = null;
  }

  // ---------------------------------------------------------------- BAIACU-BOMBA (GRUPO 3)
  _passoBaiacu(ac, dt, heroi) {
    const cfg = ac.cfg;
    const hy = (heroi.y ?? 0) + 0.95;
    if (ac.fase === 'preparacao') {
      if (ac.tempo >= cfg.prep) {
        this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'baiacu', modo: ac.modo, x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
        this._projeteis.push({
          tipo: 'baiacu', faseBaiacu: 'voo', vivo: true,
          x: heroi.x + sin(ac.angulo) * 0.5, y: hy, z: heroi.z + cos(ac.angulo) * 0.5,
          angulo: ac.angulo, dist: 0, alcance: cfg.alcance, vel: cfg.velProj,
          dano: cfg.dano, empurrao: cfg.empurrao, atordoa: cfg.atordoa,
          raioExplosao: cfg.raioExplosao, duracaoInchar: cfg.tempoInchar, tempoInchar: 0,
          escalaBase: ac.nivel >= 2 ? 1.35 : 1.0, escala: ac.nivel >= 2 ? 1.35 : 1.0, cor: ac.cor,
          meta: { armaId: ac.armaId, tipoArma: 'baiacu', modo: ac.modo, nivel: ac.nivel, golpe: 1, angulo: ac.angulo, cor: ac.cor },
        });
        ac.fase = 'recuperacao';
        ac.tempo = 0;
      }
      return;
    }
    if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) this._acao = null;
  }

  // ---------------------------------------------------------------- REMO (GRUPO 3 - GOLPE RÁPIDO)
  _passoRemo(ac, dt, heroi, alvos) {
    const cfg = ac.cfg;
    const hy = (heroi.y ?? 0) + 0.9;
    if (ac.fase === 'preparacao') {
      if (ac.tempo >= cfg.prep) {
        ac.fase = 'acerto';
        ac.tempo = 0;
        this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'remo', modo: ac.modo, x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
      }
      return;
    }
    if (ac.fase === 'acerto') {
      const meia = cfg.arco * 0.5;
      for (const a of alvos) {
        if (!a || a.vivo === false || a.peso === 'argola' || ac.acertados.has(a.id)) continue;
        const dx = a.x - heroi.x, dz = a.z - heroi.z;
        const d = hypot(dx, dz);
        if (d > cfg.alcance + (a.raio ?? 0.5)) continue;
        if (abs(normalizarAngulo(atan2(dx, dz) - ac.angulo)) <= meia) {
          ac.acertados.add(a.id);
          this._aplicarAcerto(ac, a, cfg.dano, { empurrao: cfg.empurrao, atordoa: cfg.atordoa ?? 0 }, heroi);
        }
      }
      if (ac.tempo >= cfg.acerto) {
        if (!ac.acertouAlgo) {
          this._emitir({ tipo: 'errou', arma: ac.armaId, tipoArma: 'remo', modo: ac.modo, x: heroi.x, y: hy, z: heroi.z });
        }
        ac.fase = 'recuperacao';
        ac.tempo = 0;
      }
      return;
    }
    if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) this._acao = null;
  }

  // ---------------------------------------------------------------- ESCUDO (GRUPO 3 - DEFESA / PANCADA)
  _passoEscudo(ac, dt, heroi, alvos) {
    const cfg = ac.cfg;
    const hy = (heroi.y ?? 0) + 0.9;
    if (ac.modo === 'forte') {
      if (ac.fase === 'preparacao') {
        if (ac.tempo >= cfg.prep) {
          ac.fase = 'bloqueando';
          ac.tempo = 0;
          this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'escudo', modo: 'forte', x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
        }
        return;
      }
      if (ac.fase === 'bloqueando') {
        if (ac.tempo >= (cfg.duracaoBloqueio ?? 0.9)) {
          ac.fase = 'recuperacao';
          ac.tempo = 0;
        }
        return;
      }
      if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) this._acao = null;
      return;
    }

    // Pancada curta de escudo (normal)
    if (ac.fase === 'preparacao') {
      if (ac.tempo >= cfg.prep) {
        ac.fase = 'acerto';
        ac.tempo = 0;
        this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'escudo', modo: 'normal', x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
      }
      return;
    }
    if (ac.fase === 'acerto') {
      const meia = cfg.arco * 0.5;
      for (const a of alvos) {
        if (!a || a.vivo === false || a.peso === 'argola' || ac.acertados.has(a.id)) continue;
        const dx = a.x - heroi.x, dz = a.z - heroi.z;
        if (hypot(dx, dz) > cfg.alcance + (a.raio ?? 0.5)) continue;
        if (abs(normalizarAngulo(atan2(dx, dz) - ac.angulo)) <= meia) {
          ac.acertados.add(a.id);
          this._aplicarAcerto(ac, a, cfg.dano, { empurrao: cfg.empurrao, atordoa: cfg.atordoa ?? 0.6 }, heroi);
        }
      }
      if (ac.tempo >= cfg.acerto) {
        if (!ac.acertouAlgo) {
          this._emitir({ tipo: 'errou', arma: ac.armaId, tipoArma: 'escudo', modo: 'normal', x: heroi.x, y: hy, z: heroi.z });
        }
        ac.fase = 'recuperacao';
        ac.tempo = 0;
      }
      return;
    }
    if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) this._acao = null;
  }

  // ---------------------------------------------------------------- GANCHO (GRUPO 3 - PRENDE ARGOLA E PUXA HERÓI)
  _passoGancho(ac, dt, heroi, alvos, deslocHeroi) {
    const cfg = ac.cfg;
    const hy = (heroi.y ?? 0) + 0.95;
    const fx = sin(ac.angulo), fz = cos(ac.angulo);

    if (ac.fase === 'preparacao') {
      ac.px = heroi.x; ac.py = hy; ac.pz = heroi.z;
      if (ac.tempo >= cfg.prep) {
        ac.fase = 'voo';
        ac.tempo = 0;
        ac.dist = 0;
        this._emitir({ tipo: 'disparou', arma: ac.armaId, tipoArma: 'gancho', modo: ac.modo, x: heroi.x, y: hy, z: heroi.z, angulo: ac.angulo });
      }
      return;
    }
    if (ac.fase === 'voo') {
      ac.dist += cfg.velProj * dt;
      ac.px = heroi.x + fx * ac.dist;
      ac.py = hy;
      ac.pz = heroi.z + fz * ac.dist;

      // Prioriza argolas e pontos pesados; no golpe forte prende em qualquer alvo
      for (const a of alvos) {
        if (!a || a.vivo === false) continue;
        const ehPonto = a.peso === 'argola' || a.peso === 'pesado' || ac.modo === 'forte';
        if (hypot(a.x - ac.px, a.z - ac.pz) <= (a.raio ?? 0.55) + 0.45) {
          if (a.peso !== 'argola' && !ac.acertados.has(a.id)) {
            ac.acertados.add(a.id);
            this._aplicarAcerto(ac, a, cfg.dano, {}, heroi);
          }
          if (!ehPonto) continue;
          ac.preso = a;
          ac.emitiuPuxou = false;
          ac.fase = 'puxando';
          ac.tempo = 0;
          this._emitir({ tipo: 'prendeu', alvoId: a.id, peso: a.peso ?? 'argola', arma: ac.armaId, tipoArma: 'gancho', x: a.x, y: hy, z: a.z });
          return;
        }
      }
      if (ac.dist >= cfg.alcance) {
        this._emitir({ tipo: 'errou', arma: ac.armaId, tipoArma: 'gancho', modo: ac.modo, x: ac.px, y: hy, z: ac.pz });
        ac.fase = 'retorno';
        ac.tempo = 0;
      }
      return;
    }
    if (ac.fase === 'puxando') {
      const a = ac.preso;
      const presente = a && a.vivo !== false && alvos.some((o) => o === a || (o && o.id === a.id && o.vivo !== false));
      if (!presente) {
        ac.preso = null;
        ac.fase = 'retorno';
        ac.tempo = 0;
        return;
      }
      const dx = a.x - heroi.x, dz = a.z - heroi.z;
      const d = hypot(dx, dz);
      const distParada = 1.25;
      if (!ac.emitiuPuxou) {
        ac.emitiuPuxou = true;
        this._emitir({ tipo: 'puxou', alvoId: a.id, quem: 'heroi', arma: ac.armaId, x: a.x, y: hy, z: a.z });
      }
      if (d > distParada && ac.tempo < 0.85) {
        const passo = min(d - distParada, cfg.puxaoHeroi * dt);
        const nx = dx / d, nz = dz / d;
        deslocHeroi.dx += nx * passo;
        deslocHeroi.dz += nz * passo;
        if (this.moverHeroi) {
          heroi.x += nx * passo;
          heroi.z += nz * passo;
        }
        this._emitir({ tipo: 'puxou_heroi', alvoId: a.id, dx: nx * passo, dz: nz * passo, x: heroi.x, z: heroi.z });
        ac.px = a.x; ac.py = hy; ac.pz = a.z;
      } else {
        ac.preso = null;
        ac.fase = 'retorno';
        ac.tempo = 0;
      }
      return;
    }
    if (ac.fase === 'retorno') {
      const dx = heroi.x - ac.px, dz = heroi.z - ac.pz;
      const d = hypot(dx, dz);
      const passo = (cfg.velVolta + ac.tempo * 24) * dt;
      if (d <= passo + 0.18 || d < 1e-6 || ac.tempo >= TEMPO_MAX_RETORNO) {
        ac.px = heroi.x; ac.py = hy; ac.pz = heroi.z;
        this._emitir({ tipo: 'retornou', arma: ac.armaId, tipoArma: 'gancho', x: heroi.x, y: hy, z: heroi.z });
        ac.fase = 'recuperacao';
        ac.tempo = 0;
      } else {
        ac.px += (dx / d) * passo;
        ac.pz += (dz / d) * passo;
        ac.py = hy;
      }
      return;
    }
    if (ac.fase === 'recuperacao' && ac.tempo >= cfg.rec) this._acao = null;
  }

  /** Instantâneo sem Three.js para efeitos.js, animação do herói e HUD. */
  estado(heroi = { x: 0, y: 0, z: 0, angulo: 0 }) {
    const ac = this._acao;
    const hy = (heroi?.y ?? 0) + 0.95;

    let corda = null;
    let projetil = null;
    let rasto = null;
    let semArmaNaMao = false;

    if (ac) {
      const temCorda = (ac.tipoArma === 'arpao' || ac.tipoArma === 'gancho' || (ac.tipoArma === 'cana' && ac.modo === 'forte'))
        && (ac.fase === 'voo' || ac.fase === 'puxando' || ac.fase === 'retorno');
      const temCorrente = ac.tipoArma === 'ancora' && ac.fase === 'girando';

      if (temCorda || temCorrente) {
        corda = {
          ativa: true,
          x0: heroi.x, y0: hy, z0: heroi.z,
          x1: ac.px, y1: ac.py, z1: ac.pz,
          tensao: temCorrente || ac.fase === 'puxando' ? 1 : 0.35,
          cor: temCorrente ? '#c2a46c' : (ac.tipoArma === 'gancho' ? '#b8d8e8' : (ac.tipoArma === 'arpao' ? '#f0d8a8' : '#e6f7ff')),
        };
        projetil = {
          ativo: true,
          tipo: temCorrente ? 'ancora' : (ac.tipoArma === 'gancho' ? 'gancho' : (ac.tipoArma === 'arpao' ? 'arpao' : 'isca')),
          x: ac.px, y: ac.py, z: ac.pz,
          angulo: temCorrente ? atan2(ac.px - heroi.x, ac.pz - heroi.z) : ac.angulo,
          voltando: ac.fase === 'retorno',
          cor: ac.cor,
        };
        if (temCorrente || ac.tipoArma === 'gancho') semArmaNaMao = true;
      }

      if (ac.tipoArma === 'lanca' && ac.modo === 'forte' && (ac.fase === 'voo' || ac.fase === 'retorno')) {
        semArmaNaMao = true;
        projetil = {
          ativo: true,
          tipo: 'lanca',
          x: ac.px, y: ac.py, z: ac.pz,
          angulo: ac.fase === 'retorno' ? atan2(heroi.x - ac.px, heroi.z - ac.pz) : ac.angulo,
          voltando: ac.fase === 'retorno',
          cor: ac.cor,
        };
      }

      if (ac.fase === 'acerto' && (ac.modo === 'normal' || ac.tipoArma === 'ancora' || ac.tipoArma === 'remo')) {
        const dur = ac.cfg.acerto || 0.1;
        const ehArco = ac.tipoArma === 'cana' || ac.tipoArma === 'rede' || ac.tipoArma === 'ancora' || ac.tipoArma === 'remo' || ac.tipoArma === 'escudo';
        rasto = {
          tipo: ehArco ? 'arco' : 'estocada',
          x: heroi.x, y: hy, z: heroi.z,
          angulo: ac.angulo,
          alcance: ac.cfg.alcance * (ac.tipoArma === 'lanca' && ac.golpe === 3 ? 1.25 : 1.0),
          arco: ac.cfg.arco ?? 1.5,
          largura: ac.cfg.largura ?? 0.65,
          progresso: min(1, ac.tempo / max(1e-4, dur)),
          cor: ac.cor,
        };
      } else if (temCorrente) {
        rasto = {
          tipo: 'arco',
          x: heroi.x, y: hy, z: heroi.z,
          angulo: atan2(ac.px - heroi.x, ac.pz - heroi.z),
          alcance: ac.cfg.alcance,
          arco: Math.PI * 1.6,
          largura: 0.9,
          progresso: min(1, ac.tempo / max(0.1, ac.cfg.duracaoGiro ?? 0.72)),
          cor: ac.cor,
        };
      }
    }

    if (!rasto && this.bloqueando) {
      rasto = {
        tipo: 'arco',
        x: heroi.x, y: hy, z: heroi.z,
        angulo: heroi.angulo ?? 0,
        alcance: 1.15,
        arco: 1.5,
        largura: 0.4,
        progresso: 0.5,
        cor: '#ffe08a',
      };
    }

    // Redes abertas (voando + caindo sobre alvos presos) para LineSegments em efeitos.js
    const redesAtivas = [];
    for (const p of this._projeteis) {
      if (p.tipo === 'rede') {
        redesAtivas.push({
          x: p.x, y: p.y, z: p.z, raio: p.raioRede * (0.45 + 0.55 * (p.abertura ?? 0.6)),
          abertura: p.abertura ?? 0.6, caindo: false,
        });
      }
    }
    for (const r of this._redesAtivas) {
      redesAtivas.push({
        x: r.x, y: r.y, z: r.z, raio: r.raio, abertura: r.abertura, caindo: true,
      });
    }

    return {
      fase: this.fase,
      modo: ac?.modo ?? null,
      armaId: this.arma.id,
      tipoArma: this.arma.tipo,
      nivel: this.arma.nivel,
      iscaId: this.iscaId,
      golpe: ac?.golpe ?? this._combo,
      folego: this.folego,
      folegoMax: this.folegoMax,
      bloqueando: this.bloqueando,
      carregando: this._carregando,
      fracaoCarga: this.fracaoCarga,
      semArmaNaMao,
      corda,
      projetil,
      projeteis: this._projeteis.map((p) => ({
        tipo: p.tipo, x: p.x, y: p.y, z: p.z, angulo: p.angulo,
        largura: p.largura ?? 0.4, escala: p.escala ?? 1.0,
        faseBaiacu: p.faseBaiacu ?? null, cor: p.cor,
      })),
      redesAtivas,
      bolhasPresas: this._bolhasPresas.map((b) => ({
        x: b.x, y: b.y, z: b.z, raio: b.raio, cor: b.cor,
      })),
      rasto,
      iscasAtivas: this._iscasAtivas.map((i) => ({
        uid: i.uid, id: i.id, efeito: i.efeito, cor: i.cor,
        x: i.x, y: i.y, z: i.z, angulo: i.angulo, tempo: i.tempo, raio: i.raio,
      })),
    };
  }
}

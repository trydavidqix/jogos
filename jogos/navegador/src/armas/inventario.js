// Inventário de armas e iscas do pescador (sem Three.js).
// - Três espaços fixos: 0 = cana, 1 = arpao, 2 = lanca (teclas 1, 2, 3 ou roda do rato).
// - Troca de isca (Minhoca, Colher, Peixinho, Articulada).
// - Melhoria com peixes, conchas e peças de chefe.
// - Persistência em localStorage['armas-v1'], tolerando dados estragados ou storage bloqueado.

import { CUSTO_MELHORIA, porTipoNivel } from './catalogo.js';
import { LISTA_ISCAS, obterIsca } from './iscas.js';

export const CHAVE_STORAGE = 'armas-v1';
export const ESPACOS = Object.freeze(['cana', 'arpao', 'lanca']);

const inteiro = (v, min, max, padrao) => {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n)) return padrao;
  return Math.max(min, Math.min(max, n));
};

function estadoPadrao() {
  return {
    espaco: 0,
    niveis: { cana: 1, arpao: 1, lanca: 1 },
    isca: 'isca_minhoca',
    recursos: { peixes: 0, conchas: 0, pecasChefe: 0 },
  };
}

function normalizar(raw) {
  const base = estadoPadrao();
  if (!raw || typeof raw !== 'object') return base;
  base.espaco = inteiro(raw.espaco, 0, ESPACOS.length - 1, 0);
  if (raw.niveis && typeof raw.niveis === 'object') {
    for (const t of ESPACOS) base.niveis[t] = inteiro(raw.niveis[t], 1, 3, 1);
  }
  if (typeof raw.isca === 'string' && LISTA_ISCAS.includes(raw.isca)) {
    base.isca = raw.isca;
  }
  if (raw.recursos && typeof raw.recursos === 'object') {
    base.recursos.peixes = inteiro(raw.recursos.peixes, 0, 999999, 0);
    base.recursos.conchas = inteiro(raw.recursos.conchas, 0, 999999, 0);
    base.recursos.pecasChefe = inteiro(raw.recursos.pecasChefe, 0, 999999, 0);
  }
  return base;
}

function storagePadrao() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export class InventarioArmas {
  constructor({ storage, chave = CHAVE_STORAGE } = {}) {
    this._storage = storage !== undefined ? storage : storagePadrao();
    this._chave = chave;
    this._dados = estadoPadrao();
    this.carregar();
  }

  get espaco() { return this._dados.espaco; }
  get tipoAtual() { return ESPACOS[this._dados.espaco]; }
  get iscaAtual() { return this._dados.isca; }
  get recursos() { return { ...this._dados.recursos }; }
  get niveis() { return { ...this._dados.niveis }; }

  armaAtual() {
    const tipo = this.tipoAtual;
    return porTipoNivel(tipo, this._dados.niveis[tipo]);
  }

  iscaInfo() {
    return obterIsca(this._dados.isca);
  }

  nivelDe(tipo) {
    return this._dados.niveis[tipo] ?? 1;
  }

  /** Seleciona espaço 0, 1 ou 2 (teclas 1, 2 e 3). */
  selecionarEspaco(indice) {
    const idx = inteiro(indice, 0, ESPACOS.length - 1, this._dados.espaco);
    const mudou = idx !== this._dados.espaco;
    this._dados.espaco = idx;
    if (mudou) this.salvar();
    return this.armaAtual();
  }

  /** Roda do rato: delta > 0 avança, delta < 0 recua. */
  rodarEspaco(delta) {
    const passo = delta >= 0 ? 1 : -1;
    const prox = (this._dados.espaco + passo + ESPACOS.length) % ESPACOS.length;
    return this.selecionarEspaco(prox);
  }

  selecionarTipo(tipo) {
    const idx = ESPACOS.indexOf(tipo);
    if (idx < 0) return this.armaAtual();
    return this.selecionarEspaco(idx);
  }

  selecionarIsca(id) {
    if (!LISTA_ISCAS.includes(id)) return this._dados.isca;
    if (this._dados.isca !== id) {
      this._dados.isca = id;
      this.salvar();
    }
    return this._dados.isca;
  }

  proximaIsca(delta = 1) {
    const i = LISTA_ISCAS.indexOf(this._dados.isca);
    const prox = (i + (delta >= 0 ? 1 : -1) + LISTA_ISCAS.length) % LISTA_ISCAS.length;
    return this.selecionarIsca(LISTA_ISCAS[prox]);
  }

  adicionarRecursos({ peixes = 0, conchas = 0, pecasChefe = 0 } = {}) {
    const r = this._dados.recursos;
    r.peixes = inteiro(r.peixes + inteiro(peixes, 0, 999999, 0), 0, 999999, r.peixes);
    r.conchas = inteiro(r.conchas + inteiro(conchas, 0, 999999, 0), 0, 999999, r.conchas);
    r.pecasChefe = inteiro(r.pecasChefe + inteiro(pecasChefe, 0, 999999, 0), 0, 999999, r.pecasChefe);
    this.salvar();
    return this.recursos;
  }

  custoMelhoria(tipo = this.tipoAtual) {
    if (!ESPACOS.includes(tipo)) return null;
    const atual = this._dados.niveis[tipo];
    if (atual >= 3) return null;
    return { ...CUSTO_MELHORIA[atual + 1] };
  }

  podeMelhorar(tipo = this.tipoAtual) {
    const custo = this.custoMelhoria(tipo);
    if (!custo) return false;
    const r = this._dados.recursos;
    return r.peixes >= custo.peixes && r.conchas >= custo.conchas && r.pecasChefe >= custo.pecasChefe;
  }

  melhorar(tipo = this.tipoAtual) {
    if (!ESPACOS.includes(tipo)) return { ok: false, motivo: 'tipo_invalido' };
    const custo = this.custoMelhoria(tipo);
    if (!custo) return { ok: false, motivo: 'nivel_maximo', nivel: 3, arma: porTipoNivel(tipo, 3) };
    if (!this.podeMelhorar(tipo)) return { ok: false, motivo: 'recursos_insuficientes', custo };

    const r = this._dados.recursos;
    r.peixes -= custo.peixes;
    r.conchas -= custo.conchas;
    r.pecasChefe -= custo.pecasChefe;
    this._dados.niveis[tipo] += 1;
    this.salvar();
    const nivel = this._dados.niveis[tipo];
    return { ok: true, nivel, arma: porTipoNivel(tipo, nivel), recursos: this.recursos };
  }

  /** Ajuste direto de nível (útil no campo de treino). */
  definirNivel(tipo, nivel) {
    if (!ESPACOS.includes(tipo)) return 1;
    this._dados.niveis[tipo] = inteiro(nivel, 1, 3, 1);
    this.salvar();
    return this._dados.niveis[tipo];
  }

  estado() {
    return {
      espaco: this._dados.espaco,
      niveis: { ...this._dados.niveis },
      isca: this._dados.isca,
      recursos: { ...this._dados.recursos },
    };
  }

  salvar() {
    if (!this._storage) return false;
    try {
      this._storage.setItem(this._chave, JSON.stringify(this._dados));
      return true;
    } catch {
      return false;
    }
  }

  carregar() {
    if (!this._storage) {
      this._dados = estadoPadrao();
      return this.estado();
    }
    try {
      const texto = this._storage.getItem(this._chave);
      if (!texto) {
        this._dados = estadoPadrao();
        return this.estado();
      }
      this._dados = normalizar(JSON.parse(texto));
    } catch {
      this._dados = estadoPadrao();
    }
    return this.estado();
  }

  repor() {
    this._dados = estadoPadrao();
    this.salvar();
    return this.estado();
  }
}

/** Liga teclas 1, 2, 3 e roda do rato para trocar as três armas. */
export function ligarTrocaArmas(inventario, alvo = globalThis, aoMudar = null) {
  const onKey = (e) => {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.code === 'Digit1') { inventario.selecionarEspaco(0); aoMudar?.(inventario.armaAtual()); }
    else if (e.code === 'Digit2') { inventario.selecionarEspaco(1); aoMudar?.(inventario.armaAtual()); }
    else if (e.code === 'Digit3') { inventario.selecionarEspaco(2); aoMudar?.(inventario.armaAtual()); }
  };
  const onWheel = (e) => {
    if (!e.deltaY) return;
    inventario.rodarEspaco(e.deltaY);
    aoMudar?.(inventario.armaAtual());
  };
  alvo?.addEventListener?.('keydown', onKey);
  alvo?.addEventListener?.('wheel', onWheel, { passive: true });
  return () => {
    alvo?.removeEventListener?.('keydown', onKey);
    alvo?.removeEventListener?.('wheel', onWheel);
  };
}

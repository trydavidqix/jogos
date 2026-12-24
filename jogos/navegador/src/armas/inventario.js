// Inventário de armas e iscas do pescador (sem Three.js).
// - Só TRÊS espaços equipados de cada vez (teclas 1, 2, 3 ou roda do rato), escolhidos entre
//   todas as armas disponíveis (cana, arpão, lança, tridente, rede, âncora, estilingue).
// - Troca de isca (Minhoca, Colher, Peixinho, Articulada).
// - Melhoria com peixes, conchas e peças de chefe.
// - Persistência em localStorage['armas-v1'], tolerando dados estragados ou storage bloqueado.

import { CUSTO_MELHORIA, TIPOS_ARMA, nivelMaximoDe, porTipoNivel } from './catalogo.js';
import { LISTA_ISCAS, obterIsca } from './iscas.js';

export const CHAVE_STORAGE = 'armas-v1';
export const ESPACOS_PADRAO = Object.freeze(['cana', 'arpao', 'lanca']);
export const ESPACOS = ESPACOS_PADRAO; // compatibilidade
export const MAX_ESPACOS = 3;

const inteiro = (v, min, max, padrao) => {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n)) return padrao;
  return Math.max(min, Math.min(max, n));
};

function niveisPadrao() {
  const out = {};
  for (const t of TIPOS_ARMA) out[t] = 1;
  return out;
}

function estadoPadrao() {
  return {
    espaco: 0,
    espacos: [...ESPACOS_PADRAO],
    niveis: niveisPadrao(),
    isca: 'isca_minhoca',
    recursos: { peixes: 0, conchas: 0, pecasChefe: 0 },
  };
}

function normalizarEspacos(rawEspacos) {
  const unicos = [];
  if (Array.isArray(rawEspacos)) {
    for (const t of rawEspacos) {
      if (typeof t === 'string' && TIPOS_ARMA.includes(t) && !unicos.includes(t)) {
        unicos.push(t);
        if (unicos.length === MAX_ESPACOS) break;
      }
    }
  }
  for (const fallback of ESPACOS_PADRAO) {
    if (unicos.length >= MAX_ESPACOS) break;
    if (!unicos.includes(fallback)) unicos.push(fallback);
  }
  for (const t of TIPOS_ARMA) {
    if (unicos.length >= MAX_ESPACOS) break;
    if (!unicos.includes(t)) unicos.push(t);
  }
  return unicos.slice(0, MAX_ESPACOS);
}

function normalizar(raw) {
  const base = estadoPadrao();
  if (!raw || typeof raw !== 'object') return base;
  base.espacos = normalizarEspacos(raw.espacos);
  base.espaco = inteiro(raw.espaco, 0, MAX_ESPACOS - 1, 0);
  if (raw.niveis && typeof raw.niveis === 'object') {
    for (const t of TIPOS_ARMA) {
      base.niveis[t] = inteiro(raw.niveis[t], 1, nivelMaximoDe(t), 1);
    }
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
  get espacos() { return [...this._dados.espacos]; }
  get tipoAtual() { return this._dados.espacos[this._dados.espaco]; }
  get iscaAtual() { return this._dados.isca; }
  get recursos() { return { ...this._dados.recursos }; }
  get niveis() { return { ...this._dados.niveis }; }

  armaAtual() {
    const tipo = this.tipoAtual;
    return porTipoNivel(tipo, this._dados.niveis[tipo]);
  }

  armaNoEspaco(indice) {
    const idx = inteiro(indice, 0, MAX_ESPACOS - 1, 0);
    const tipo = this._dados.espacos[idx];
    return porTipoNivel(tipo, this._dados.niveis[tipo]);
  }

  iscaInfo() {
    return obterIsca(this._dados.isca);
  }

  nivelDe(tipo) {
    return this._dados.niveis[tipo] ?? 1;
  }

  nivelMaximo(tipo = this.tipoAtual) {
    return nivelMaximoDe(tipo);
  }

  /** Seleciona espaço 0, 1 ou 2 (teclas 1, 2 e 3). */
  selecionarEspaco(indice) {
    const idx = inteiro(indice, 0, MAX_ESPACOS - 1, this._dados.espaco);
    const mudou = idx !== this._dados.espaco;
    this._dados.espaco = idx;
    if (mudou) this.salvar();
    return this.armaAtual();
  }

  /** Roda do rato: delta > 0 avança, delta < 0 recua entre os 3 espaços equipados. */
  rodarEspaco(delta) {
    const passo = delta >= 0 ? 1 : -1;
    const prox = (this._dados.espaco + passo + MAX_ESPACOS) % MAX_ESPACOS;
    return this.selecionarEspaco(prox);
  }

  /** Coloca qualquer arma disponível num dos 3 espaços (permutando se já estiver noutro espaço). */
  equiparNoEspaco(indice, tipo) {
    if (!TIPOS_ARMA.includes(tipo)) return this.armaAtual();
    const idx = inteiro(indice, 0, MAX_ESPACOS - 1, this._dados.espaco);
    const jaEm = this._dados.espacos.indexOf(tipo);
    if (jaEm === idx) return this.armaNoEspaco(idx);
    if (jaEm >= 0) {
      const anterior = this._dados.espacos[idx];
      this._dados.espacos[idx] = tipo;
      this._dados.espacos[jaEm] = anterior;
    } else {
      this._dados.espacos[idx] = tipo;
    }
    this.salvar();
    return this.armaNoEspaco(idx);
  }

  /** Seleciona um tipo de arma: se já estiver nos 3 espaços vai para ele; senão equipa no espaço atual. */
  selecionarTipo(tipo) {
    if (!TIPOS_ARMA.includes(tipo)) return this.armaAtual();
    const idx = this._dados.espacos.indexOf(tipo);
    if (idx >= 0) return this.selecionarEspaco(idx);
    this.equiparNoEspaco(this._dados.espaco, tipo);
    return this.armaAtual();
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

  /** Gasta um recurso fora das melhorias (peixe na cozinha da casa). */
  gastarRecurso(nome, n = 1) {
    const r = this._dados.recursos;
    if (!Object.hasOwn(r, nome) || r[nome] < n) return false;
    r[nome] -= n;
    this.salvar();
    return true;
  }

  custoMelhoria(tipo = this.tipoAtual) {
    if (!TIPOS_ARMA.includes(tipo)) return null;
    const atual = this._dados.niveis[tipo];
    const maxN = nivelMaximoDe(tipo);
    if (atual >= maxN) return null;
    return { ...CUSTO_MELHORIA[atual + 1] };
  }

  podeMelhorar(tipo = this.tipoAtual) {
    const custo = this.custoMelhoria(tipo);
    if (!custo) return false;
    const r = this._dados.recursos;
    return r.peixes >= custo.peixes && r.conchas >= custo.conchas && r.pecasChefe >= custo.pecasChefe;
  }

  melhorar(tipo = this.tipoAtual) {
    if (!TIPOS_ARMA.includes(tipo)) return { ok: false, motivo: 'tipo_invalido' };
    const maxN = nivelMaximoDe(tipo);
    const custo = this.custoMelhoria(tipo);
    if (!custo) return { ok: false, motivo: 'nivel_maximo', nivel: maxN, arma: porTipoNivel(tipo, maxN) };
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
    if (!TIPOS_ARMA.includes(tipo)) return 1;
    this._dados.niveis[tipo] = inteiro(nivel, 1, nivelMaximoDe(tipo), 1);
    this.salvar();
    return this._dados.niveis[tipo];
  }

  estado() {
    return {
      espaco: this._dados.espaco,
      espacos: [...this._dados.espacos],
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

/** Liga teclas 1, 2, 3 e roda do rato para trocar entre as três armas equipadas. */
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

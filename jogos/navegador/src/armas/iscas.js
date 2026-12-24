// Efeitos das iscas na cana e no arpão (regras puras, sem Three.js).
// - Minhoca: comum (sem bônus especial).
// - Colher: brilha e atrai inimigos próximos.
// - Peixinho: aumenta o dano da cana e do arpão.
// - Articulada: nada sozinha em ziguezague e distrai inimigos.

const { sin, cos, hypot, atan2, min } = Math;

export const ISCAS = Object.freeze({
  isca_minhoca: Object.freeze({
    id: 'isca_minhoca',
    nome: 'Minhoca',
    efeito: 'comum',
    cor: '#74d14c',
    multDano: 1.0,
    bonusDano: 0,
    bonusAlcance: 0,
    atraiRaio: 0,
    atraiForca: 0,
    distraiRaio: 0,
    duracao: 0,
  }),
  isca_colher: Object.freeze({
    id: 'isca_colher',
    nome: 'Colher',
    efeito: 'atrair',
    cor: '#f2be3a',
    multDano: 1.05,
    bonusDano: 0,
    bonusAlcance: 0.6,
    atraiRaio: 4.8,
    atraiForca: 2.4,
    distraiRaio: 0,
    duracao: 2.8,
  }),
  isca_peixinho: Object.freeze({
    id: 'isca_peixinho',
    nome: 'Peixinho',
    efeito: 'dano',
    cor: '#ff9e42',
    multDano: 1.35,
    bonusDano: 6,
    bonusAlcance: 0.3,
    atraiRaio: 0,
    atraiForca: 0,
    distraiRaio: 0,
    duracao: 0,
  }),
  isca_articulada: Object.freeze({
    id: 'isca_articulada',
    nome: 'Articulada',
    efeito: 'distrair',
    cor: '#4fe068',
    multDano: 1.08,
    bonusDano: 0,
    bonusAlcance: 0.8,
    atraiRaio: 0,
    atraiForca: 0,
    distraiRaio: 5.5,
    duracao: 4.2,
    velNado: 2.6,
    amplitudeZigue: 0.85,
    freqZigue: 5.2,
  }),
  // Quatro iscas elementais: mesma malha isca_articulada.glb, só material/cor e efeito próprios!
  isca_fogo: Object.freeze({
    id: 'isca_fogo',
    nome: 'Fogo',
    efeito: 'fogo',
    elemento: 'fogo',
    ficheiro: 'isca_articulada.glb',
    cor: '#ff5a26',
    emissiva: '#ff380a',
    intensidadeEmissiva: 0.55,
    multDano: 1.25,
    bonusDano: 4,
    bonusAlcance: 0.4,
    duracaoElemento: 3.0,
    danoTick: 4,
    intervaloTick: 0.75,
    atraiRaio: 0,
    atraiForca: 0,
    distraiRaio: 0,
    duracao: 0,
  }),
  isca_gelo: Object.freeze({
    id: 'isca_gelo',
    nome: 'Gelo',
    efeito: 'gelo',
    elemento: 'gelo',
    ficheiro: 'isca_articulada.glb',
    cor: '#5ceeff',
    emissiva: '#22c8ff',
    intensidadeEmissiva: 0.55,
    multDano: 1.12,
    bonusDano: 2,
    bonusAlcance: 0.5,
    duracaoElemento: 2.6,
    atraiRaio: 0,
    atraiForca: 0,
    distraiRaio: 0,
    duracao: 0,
  }),
  isca_raio: Object.freeze({
    id: 'isca_raio',
    nome: 'Raio',
    efeito: 'raio',
    elemento: 'raio',
    ficheiro: 'isca_articulada.glb',
    cor: '#ffe047',
    emissiva: '#ffca00',
    intensidadeEmissiva: 0.65,
    multDano: 1.18,
    bonusDano: 3,
    bonusAlcance: 0.6,
    raioCadeia: 3.8,
    maxSaltos: 2,
    fatorCadeia: 0.6,
    atraiRaio: 0,
    atraiForca: 0,
    distraiRaio: 0,
    duracao: 0,
  }),
  isca_veneno: Object.freeze({
    id: 'isca_veneno',
    nome: 'Veneno',
    efeito: 'veneno',
    elemento: 'veneno',
    ficheiro: 'isca_articulada.glb',
    cor: '#7de832',
    emissiva: '#48c912',
    intensidadeEmissiva: 0.50,
    multDano: 1.10,
    bonusDano: 2,
    bonusAlcance: 0.4,
    duracaoElemento: 4.0,
    danoTick: 3,
    intervaloTick: 0.8,
    atraiRaio: 0,
    atraiForca: 0,
    distraiRaio: 0,
    duracao: 0,
  }),
});

export const LISTA_ISCAS = Object.freeze(Object.keys(ISCAS));

export function obterIsca(id) {
  return ISCAS[id] ?? ISCAS.isca_minhoca;
}

/** Dados de material para tingir isca_articulada.glb sem precisar de GLB novo. */
export function materialIscaElemental(id) {
  const isca = obterIsca(id);
  if (!isca.elemento) return null;
  return {
    ficheiro: isca.ficheiro,
    elemento: isca.elemento,
    cor: isca.cor,
    emissiva: isca.emissiva,
    intensidade: isca.intensidadeEmissiva,
  };
}

/** Aplica bônus da isca apenas em cana e arpão (lança e demais ignoram isca). */
export function aplicarIsca(idIsca, tipoArma, ataque) {
  if (tipoArma !== 'cana' && tipoArma !== 'arpao') {
    return { ...ataque, iscaId: null, efeitoIsca: null, elementoIsca: null };
  }
  const isca = obterIsca(idIsca);
  return {
    ...ataque,
    dano: Math.round(ataque.dano * isca.multDano + isca.bonusDano),
    alcance: +(ataque.alcance + isca.bonusAlcance).toFixed(2),
    iscaId: isca.id,
    efeitoIsca: isca.efeito,
    elementoIsca: isca.elemento ?? null,
    corIsca: isca.cor,
  };
}

let seqIsca = 1;

/** Cria uma isca ativa no mundo (colher brilhante ou articulada que nada em ziguezague). */
export function criarIscaNoMundo(idIsca, { x = 0, y = 0.25, z = 0, angulo = 0 }) {
  const isca = obterIsca(idIsca);
  if (isca.duracao <= 0) return null;
  return {
    uid: seqIsca++,
    id: isca.id,
    efeito: isca.efeito,
    cor: isca.cor,
    origemX: x,
    origemZ: z,
    x,
    y,
    z,
    anguloBase: angulo,
    angulo,
    tempo: 0,
    duracao: isca.duracao,
    raio: isca.efeito === 'atrair' ? isca.atraiRaio : isca.distraiRaio,
    viva: true,
    notificados: new Set(),
  };
}

/**
 * Avança uma isca ativa no mundo:
 * - Colher: brilha parada e atrai inimigos móveis no raio.
 * - Articulada: nada sozinha em ziguezague e distrai inimigos no raio.
 * Retorna os acontecimentos gerados neste passo.
 */
export function passoIscaNoMundo(ativa, dt, alvos = [], { moverAlvos = true } = {}) {
  if (!ativa || !ativa.viva) return [];
  const cfg = obterIsca(ativa.id);
  const evs = [];
  ativa.tempo += dt;
  if (ativa.tempo >= ativa.duracao) {
    ativa.viva = false;
    evs.push({ tipo: 'isca_fim', isca: ativa.id, x: ativa.x, y: ativa.y, z: ativa.z });
    return evs;
  }

  // Movimento em ziguezague da isca articulada
  if (ativa.efeito === 'distrair') {
    const fx = sin(ativa.anguloBase);
    const fz = cos(ativa.anguloBase);
    const lx = cos(ativa.anguloBase);
    const lz = -sin(ativa.anguloBase);

    const avanco = ativa.tempo * cfg.velNado;
    const lateral = sin(ativa.tempo * cfg.freqZigue) * cfg.amplitudeZigue;
    const nx = ativa.origemX + fx * avanco + lx * lateral;
    const nz = ativa.origemZ + fz * avanco + lz * lateral;
    const dx = nx - ativa.x;
    const dz = nz - ativa.z;
    if (dx * dx + dz * dz > 1e-8) ativa.angulo = atan2(dx, dz);
    ativa.x = nx;
    ativa.z = nz;
  }

  const raio = ativa.raio;
  if (raio <= 0) return evs;

  for (const alvo of alvos) {
    if (!alvo || alvo.vivo === false || alvo.peso === 'argola') continue;
    const dx = ativa.x - alvo.x;
    const dz = ativa.z - alvo.z;
    const d = hypot(dx, dz);
    if (d > raio || d < 0.25) continue;

    const nx = dx / d;
    const nz = dz / d;

    if (ativa.efeito === 'atrair') {
      // Colher atrai inimigos leves/móveis para perto do brilho
      if (moverAlvos && alvo.peso !== 'pesado' && !alvo.imovel) {
        const passo = min(d - 0.25, cfg.atraiForca * dt);
        alvo.x += nx * passo;
        alvo.z += nz * passo;
      }
      alvo.focoIsca = { x: ativa.x, z: ativa.z, tipo: 'atrair', ate: ativa.duracao - ativa.tempo };
      if (!ativa.notificados.has(alvo.id)) {
        ativa.notificados.add(alvo.id);
        evs.push({ tipo: 'atraiu', alvoId: alvo.id, isca: ativa.id, x: alvo.x, y: alvo.y ?? 0.5, z: alvo.z });
      }
    } else if (ativa.efeito === 'distrair') {
      // Articulada distrai qualquer inimigo (faz olhar/seguir o peixinho em ziguezague)
      if (moverAlvos && alvo.peso !== 'pesado' && !alvo.imovel) {
        const passo = min(d - 0.35, 2.2 * dt);
        alvo.x += nx * passo;
        alvo.z += nz * passo;
      }
      alvo.distraido = Math.max(alvo.distraido ?? 0, 0.35);
      alvo.focoIsca = { x: ativa.x, z: ativa.z, tipo: 'distrair', ate: ativa.duracao - ativa.tempo };
      if (!ativa.notificados.has(alvo.id)) {
        ativa.notificados.add(alvo.id);
        evs.push({ tipo: 'distraiu', alvoId: alvo.id, isca: ativa.id, x: alvo.x, y: alvo.y ?? 0.5, z: alvo.z });
      }
    }
  }
  return evs;
}

// Catálogo do primeiro grupo de armas e iscas de pescador (sem Three.js).
// Cada ficheiro mora em public/armas/<ficheiro> com pega em (0, 0, 0) e ponta em +Y.

export const ORCAMENTO = Object.freeze({
  triangulos: 5000,
  textura: 1024,
});

export const TIPOS = Object.freeze([
  { id: 'cana', nome: 'Canas', altura: 1.3 },
  { id: 'arpao', nome: 'Arpões', altura: 1.2 },
  { id: 'lanca', nome: 'Lanças', altura: 1.2 },
  { id: 'isca', nome: 'Iscas', altura: 0.12 },
]);

export const CUSTO_MELHORIA = Object.freeze({
  2: Object.freeze({ peixes: 5, conchas: 3, pecasChefe: 0 }),
  3: Object.freeze({ peixes: 12, conchas: 8, pecasChefe: 1 }),
});

export const ARMAS = Object.freeze([
  // Canas (1,3 m · nós "ponta" e "linha")
  {
    id: 'cana_1',
    nome: 'Cana de Bambu',
    tipo: 'cana',
    nivel: 1,
    ficheiro: 'cana_1.glb',
    dano: 12,
    alcance: 5.5,
    altura: 1.3,
    nos: ['ponta', 'linha'],
    clipe: null,
    cor: '#86d96c',
    descricao: 'Cana simples de bambu com pequeno carreto, leve para começar.',
    normal: {
      dano: 12, alcance: 3.0, arco: 1.45,
      prep: 0.12, acerto: 0.10, rec: 0.18,
      folego: 8, empurrao: 1.4, efeito: null,
    },
    forte: {
      dano: 16, alcance: 5.5, velProj: 16, velVolta: 20,
      prep: 0.22, rec: 0.22, folego: 18, puxao: 4.2,
      atordoa: 0, raioExtra: 0, efeito: null,
    },
  },
  {
    id: 'cana_2',
    nome: 'Cana de Carreto',
    tipo: 'cana',
    nivel: 2,
    ficheiro: 'cana_2.glb',
    dano: 22,
    alcance: 7.2,
    altura: 1.3,
    nos: ['ponta', 'linha'],
    clipe: null,
    cor: '#43b8d6',
    descricao: 'Haste reforçada com carreto rápido: arco mais largo e puxão que atordoa.',
    normal: {
      dano: 22, alcance: 3.6, arco: 1.85,
      prep: 0.11, acerto: 0.10, rec: 0.17,
      folego: 9, empurrao: 2.0, efeito: 'arco_amplo',
    },
    forte: {
      dano: 28, alcance: 7.2, velProj: 19, velVolta: 25,
      prep: 0.20, rec: 0.20, folego: 20, puxao: 5.8,
      atordoa: 0.5, raioExtra: 0, efeito: 'carreto_rapido',
    },
  },
  {
    id: 'cana_3',
    nome: 'Cana Lendária',
    tipo: 'cana',
    nivel: 3,
    ficheiro: 'cana_3.glb',
    dano: 36,
    alcance: 9.5,
    altura: 1.3,
    nos: ['ponta', 'linha'],
    clipe: null,
    cor: '#3de8df',
    descricao: 'Madeira clara, ouro e cristal turquesa: solta onda d\'água e puxa em turbilhão.',
    normal: {
      dano: 36, alcance: 4.3, arco: 2.20,
      prep: 0.10, acerto: 0.11, rec: 0.16,
      folego: 10, empurrao: 2.8, ondaExtra: 1.6, atordoa: 0.45,
      efeito: 'onda_turquesa',
    },
    forte: {
      dano: 46, alcance: 9.5, velProj: 23, velVolta: 30,
      prep: 0.18, rec: 0.18, folego: 22, puxao: 7.5,
      atordoa: 0.7, raioExtra: 1.8, efeito: 'turbilhao',
    },
  },

  // Arpões (1,2 m · nó "ponta")
  {
    id: 'arpao_1',
    nome: 'Arpão de Mão',
    tipo: 'arpao',
    nivel: 1,
    ficheiro: 'arpao_1.glb',
    dano: 18,
    alcance: 6.5,
    altura: 1.2,
    nos: ['ponta'],
    clipe: null,
    cor: '#8ab8cf',
    descricao: 'Arpão farpado com corda: puxa inimigos leves ou puxa o herói até pesos e argolas.',
    normal: {
      dano: 18, danoPuxao: 0, alcance: 6.5, velProj: 18, velVolta: 22,
      prep: 0.16, rec: 0.22, folego: 12,
      puxao: 5.8, puxaoHeroi: 8.0, raioExplosao: 0, perfuraLeves: false,
      atordoa: 0, efeito: null,
    },
    forte: {
      dano: 26, danoPuxao: 4, alcance: 8.2, velProj: 22, velVolta: 26,
      prep: 0.28, rec: 0.24, folego: 22,
      puxao: 7.8, puxaoHeroi: 11.0, raioExplosao: 0, perfuraLeves: false,
      atordoa: 0.25, efeito: null,
    },
  },
  {
    id: 'arpao_2',
    nome: 'Arpão de Mergulho',
    tipo: 'arpao',
    nivel: 2,
    ficheiro: 'arpao_2.glb',
    dano: 30,
    alcance: 9.0,
    altura: 1.2,
    nos: ['ponta'],
    clipe: null,
    cor: '#ff7d47',
    descricao: 'Elásticos corais e fisga dupla: causa dano extra no puxão e atordoa ao chegar.',
    normal: {
      dano: 30, danoPuxao: 8, alcance: 9.0, velProj: 23, velVolta: 28,
      prep: 0.14, rec: 0.20, folego: 14,
      puxao: 7.2, puxaoHeroi: 10.0, raioExplosao: 0, perfuraLeves: false,
      atordoa: 0.35, efeito: 'fisga_dupla',
    },
    forte: {
      dano: 42, danoPuxao: 12, alcance: 11.2, velProj: 27, velVolta: 32,
      prep: 0.26, rec: 0.22, folego: 24,
      puxao: 9.5, puxaoHeroi: 13.5, raioExplosao: 0, perfuraLeves: false,
      atordoa: 0.65, efeito: 'trava_mergulho',
    },
  },
  {
    id: 'arpao_3',
    nome: 'Arpão de Pressão',
    tipo: 'arpao',
    nivel: 3,
    ficheiro: 'arpao_3.glb',
    dano: 46,
    alcance: 12.5,
    altura: 1.2,
    nos: ['ponta'],
    clipe: null,
    cor: '#47b0ff',
    descricao: 'Rifle-arpão a pressão: atravessa leves no caminho e estoura em bolhas no impacto.',
    normal: {
      dano: 46, danoPuxao: 10, alcance: 12.5, velProj: 29, velVolta: 34,
      prep: 0.13, rec: 0.19, folego: 16,
      puxao: 9.0, puxaoHeroi: 12.5, raioExplosao: 1.7, perfuraLeves: true,
      atordoa: 0.45, efeito: 'pressao_perfurante',
    },
    forte: {
      dano: 64, danoPuxao: 16, alcance: 15.0, velProj: 34, velVolta: 38,
      prep: 0.24, rec: 0.20, folego: 26,
      puxao: 11.5, puxaoHeroi: 16.0, raioExplosao: 2.3, perfuraLeves: true,
      atordoa: 0.85, efeito: 'pressao_maxima',
    },
  },

  // Lanças (1,2 m · nó "ponta")
  {
    id: 'lanca_1',
    nome: 'Lança Simples',
    tipo: 'lanca',
    nivel: 1,
    ficheiro: 'lanca_1.glb',
    dano: 16,
    alcance: 2.4,
    altura: 1.2,
    nos: ['ponta'],
    clipe: null,
    cor: '#e8c488',
    descricao: 'Estocada longa em sequência de três; o golpe forte atira a lança e ela volta à mão.',
    normal: {
      dano: 16, alcance: 2.4, largura: 0.58,
      prep: 0.10, acerto: 0.09, rec: 0.16,
      folego: 8, empurrao: 1.2, perfura: false, atordoaFinal: 0,
      efeito: null,
    },
    forte: {
      dano: 24, alcance: 7.5, largura: 0.55, velProj: 19, velVolta: 22,
      prep: 0.24, rec: 0.20, folego: 20,
      acertaVolta: false, raioExplosao: 0, atordoa: 0, efeito: null,
    },
  },
  {
    id: 'lanca_2',
    nome: 'Lança de Ferro',
    tipo: 'lanca',
    nivel: 2,
    ficheiro: 'lanca_2.glb',
    dano: 28,
    alcance: 2.8,
    altura: 1.2,
    nos: ['ponta'],
    clipe: null,
    cor: '#b6d2e8',
    descricao: 'Lâmina de ferro que atravessa vários inimigos na estocada e acerta também na volta.',
    normal: {
      dano: 28, alcance: 2.8, largura: 0.64,
      prep: 0.09, acerto: 0.09, rec: 0.15,
      folego: 9, empurrao: 1.6, perfura: true, atordoaFinal: 0.3,
      efeito: 'perfurante',
    },
    forte: {
      dano: 40, alcance: 9.5, largura: 0.62, velProj: 23, velVolta: 26,
      prep: 0.22, rec: 0.18, folego: 22,
      acertaVolta: true, raioExplosao: 0, atordoa: 0.35, efeito: 'retorno_cortante',
    },
  },
  {
    id: 'lanca_3',
    nome: 'Lança de Cristal',
    tipo: 'lanca',
    nivel: 3,
    ficheiro: 'lanca_3.glb',
    dano: 44,
    alcance: 3.4,
    altura: 1.2,
    nos: ['ponta'],
    clipe: null,
    cor: '#4cf5e9',
    descricao: 'Cristal turquesa ressoante: remate do combo atordoa e o arremesso explode em bolhas.',
    normal: {
      dano: 44, alcance: 3.4, largura: 0.72,
      prep: 0.08, acerto: 0.10, rec: 0.14,
      folego: 10, empurrao: 2.2, perfura: true, atordoaFinal: 0.7,
      efeito: 'cristal_ressoante',
    },
    forte: {
      dano: 62, alcance: 12.0, largura: 0.70, velProj: 27, velVolta: 31,
      prep: 0.20, rec: 0.17, folego: 24,
      acertaVolta: true, raioExplosao: 2.1, atordoa: 0.75, efeito: 'retorno_cristal',
    },
  },

  // Iscas (0,12 m · nó "ponta")
  {
    id: 'isca_minhoca',
    nome: 'Isca Minhoca',
    tipo: 'isca',
    nivel: 1,
    ficheiro: 'isca_minhoca.glb',
    dano: 2,
    alcance: 1.0,
    altura: 0.12,
    nos: ['ponta'],
    clipe: null,
    cor: '#74d14c',
    descricao: 'Isca comum e simpática, boa para peixes da beira.',
  },
  {
    id: 'isca_colher',
    nome: 'Isca Colher',
    tipo: 'isca',
    nivel: 2,
    ficheiro: 'isca_colher.glb',
    dano: 5,
    alcance: 3.0,
    altura: 0.12,
    nos: ['ponta'],
    clipe: null,
    cor: '#f2be3a',
    descricao: 'Colher dourada que brilha na água e atrai inimigos por perto.',
  },
  {
    id: 'isca_peixinho',
    nome: 'Isca Peixinho',
    tipo: 'isca',
    nivel: 3,
    ficheiro: 'isca_peixinho.glb',
    dano: 10,
    alcance: 1.8,
    altura: 0.12,
    nos: ['ponta'],
    clipe: null,
    cor: '#ff9e42',
    descricao: 'Isca rechonchuda pintada que aumenta o dano da cana e do arpão.',
  },
  {
    id: 'isca_articulada',
    nome: 'Isca Articulada',
    tipo: 'isca',
    nivel: 4,
    ficheiro: 'isca_articulada.glb',
    dano: 8,
    alcance: 4.0,
    altura: 0.12,
    nos: ['ponta'],
    clipe: 'nadar',
    cor: '#4fe068',
    descricao: 'Cortada em três partes com eixos; nada sozinha em ziguezague e distrai inimigos.',
  },
]);

export function porId(id) {
  return ARMAS.find((a) => a.id === id);
}

export function porTipo(tipo) {
  return ARMAS.filter((a) => a.tipo === tipo);
}

export function porTipoNivel(tipo, nivel) {
  const n = Math.max(1, Math.min(3, Math.floor(Number(nivel) || 1)));
  return ARMAS.find((a) => a.tipo === tipo && a.nivel === n);
}

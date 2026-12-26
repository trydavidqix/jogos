// Tudo o que se pode jogar, pela ordem da história. Sem Three.js nem DOM.
// x, z: sítio na ilha-maquete. A ordem deste array é a ordem das fases.
export const LUGARES = [
  { id: 'porto', pagina: 'fase1.html', save: 'porto-v1', nome: 'Porto das Velas', frase: 'Uma raposa espera no toco da praça.', x: 0, z: 18 },
  { id: 'bosque', pagina: 'fase2.html', save: 'bosque-v1', nome: 'Bosque de Âmbar', frase: 'A água sabe o caminho da gruta.', x: -11, z: 14.5 },
  { id: 'nacar', pagina: 'fase3.html', save: 'nacar-v1', nome: 'Catedral de Nácar', frase: 'Uma raia guarda três pérolas.', x: -18, z: 6 },
  { id: 'moinho', pagina: 'fase4.html', save: 'moinho-v1', nome: 'Alto do Moinho', frase: 'O farol da Enseada está apagado.', x: -18.5, z: -4.5 },
  { id: 'forte', pagina: 'fase5.html', save: 'forte-v1', nome: 'Forte da Ressaca', frase: 'O primeiro nó está preso na muralha.', x: -13, z: -13.5 },
  { id: 'valdora', pagina: 'fase6.html', save: 'valdora-v1', nome: 'Reino de Valdora', frase: 'Na feira, até o tabuleiro se mexe.', x: -2, z: -18 },
  { id: 'floresta', pagina: 'fase7.html', save: 'floresta-v1', nome: 'Floresta dos Antigos', frase: 'As árvores andam quando ninguém olha.', x: 8.5, z: -16 },
  { id: 'forja', pagina: 'fase8.html', save: 'forja-v1', nome: 'Coração Vulcânico', frase: 'Lá dentro, um fole respira.', x: 17, z: -8.5 },
  { id: 'geada', pagina: 'fase9.html', save: 'geada-v1', nome: 'Cordilheira de Cristal', frase: 'O gelo canta antes de quebrar.', x: 0, z: -2 },
  { id: 'celeste', pagina: 'fase10.html', save: 'celeste-v1', nome: 'Arquipélago Celestial', frase: 'Aqui em cima, o céu vira de lado.', x: 8.5, z: 6, alto: 11 },
  { id: 'ecos', pagina: 'fase11.html', save: 'ecos-v1', nome: 'Deserto dos Ecos', frase: 'O vento guarda um tornado.', x: 18.5, z: 3 },
  { id: 'abismo', pagina: 'fase12.html', save: 'abismo-v1', nome: 'Abismo Esquecido', frase: 'Cada quadro leva a um mundo.', x: 13, z: 13.5 },
  { id: 'volta', pagina: 'final.html', save: 'volta-v1', nome: 'A vez de voltar', frase: 'Oito lanternas esperam no cais.', x: 5.5, z: 19.5 },
]
/** Caminho que se joga entre duas aventuras. Não é uma fase nem conta para o total. */
export const TRAVESSIA = { id: 'brinquedo', pagina: 'brinquedo.html', save: 'brinquedo-v1', nome: 'Caminho de Brinquedo', de: 'valdora', para: 'floresta' }
/** O que se joga quando apetece, sem ordem. */
export const PASSEIOS = [
  { id: 'mapa', pagina: 'mundo.html', nome: 'Mapa aberto', desenho: 'trilha' },
  { id: 'mar', pagina: 'mar.html', nome: 'Mar Aberto', desenho: 'peixe' },
  { id: 'montarias', pagina: 'montarias.html', nome: 'Montarias', desenho: 'chifre' },
  { id: 'animais', pagina: 'animais.html', nome: 'Virar bicho', desenho: 'raposa' },
  { id: 'casa', pagina: 'casa.html', nome: 'A casa', desenho: 'arco' },
  { id: 'luta', pagina: 'luta.html', nome: 'Luta de legumes', desenho: 'fruto' },
  { id: 'olhos', pagina: 'olhos.html', nome: 'Olhos de bicho', desenho: 'flor' },
  { id: 'ilha', pagina: 'ilha.html', nome: 'A Minha Ilha', desenho: 'caixa' },
  { id: 'reino', pagina: 'reino.html', nome: 'O Reino', desenho: 'cog' },
  { id: TRAVESSIA.id, pagina: TRAVESSIA.pagina, nome: TRAVESSIA.nome, desenho: 'folha' },
]
/** Página da casa de cada ilha; null onde não há casa. */
const COM_CASA = ['porto', 'forte', 'valdora', 'floresta', 'forja', 'geada', 'celeste', 'ecos']
export const casaDe = (id) => !COM_CASA.includes(id) ? null : id === 'porto' ? 'casa.html' : `casa.html?ilha=${id}`
export const porPagina = (caminho) => {
  const nome = String(caminho).split('/').pop()
  return LUGARES.find((l) => l.pagina === nome || l.pagina === nome + '.html') ?? null
}

// Os índices identificam as coletas da partida. O terceiro objeto só
// aparece quando se chega ao lugar sugerido pela pista.
const pontos = (modo, ...lista) => lista.map(([tipo, x, z, pista, trecho, y], id) =>
  ({ id, tipo, x, z, pista, modo: trecho ?? modo, y }))

export const LUGARES = {
  1: pontos('pe',
    ['maca', 3, 49], ['madeira', -4.7, 37],
    ['banana', 4.6, 35, 'À direita do palco que já foi árvore.']),
  2: pontos('pe',
    ['cogumelo', -2, 48], ['tempero', -4, 32],
    ['amora', -12.7, 29, 'A luz à esquerda da clareira esconde uma fruta.']),
  3: pontos('nadar',
    ['alga', -3, 46, null, null, -6.5], ['peixe', 3, 35, null, null, -9],
    ['concha', -2.7, 23.6, 'Passe por dois arcos. Olhe à esquerda, lá embaixo.', null, -11.5]),
  4: pontos('pe',
    ['tempero', 3, 54], ['madeira', 10, 46],
    ['abacaxi', 8.3, 50.5, 'Qual cata-vento fica à direita da primeira curva?']),
  5: pontos('pe',
    ['alga', -4.5, 72], ['coco', 5.2, 61],
    ['concha', 2, 32, 'Onde a terra acaba, uma roda puxa o mar.']),
  6: pontos('rua',
    ['maca', -2.2, 21], ['melancia', 2.1, 17.8],
    ['queijo', 1.8, 9.5, 'Procure à direita de quem chama a feira sem voz.']),
  7: pontos('chegada',
    ['madeira', 1.9, 8.6], ['cogumelo', -2, 6],
    ['tempero', -1, 3.5, 'Que galhos andam? Espie perto dos cascos.']),
  8: pontos('chegada',
    ['carne', -1.7, 8.3], ['madeira', 1.8, 4.7],
    ['pimenta', 1.65, -7.6, 'Na oficina, o que tem dois pratos e nunca come?', 'oficina']),
  9: pontos('chegada',
    ['coco', -1.9, 17], ['maca', 2, 8],
    ['amora', 2.1, -7.2, 'Depois do voo, procure calor perto dos sinos.', 'sinos']),
  10: pontos('vila',
    ['banana', -1.16, 10.5], ['nuvem', 1.2, 6.7],
    ['abacaxi', -1.2, 3, 'À esquerda, entre as bandeiras perto da varinha.']),
  11: pontos('oasis',
    ['melancia', -3, 10], ['tamara', 3, 2],
    ['coco', 2.8, -371, 'Depois da corrida, quem marca as horas sem fazer tique-taque?', 'relogio']),
  12: pontos('galeria',
    ['madeira', 1.1, 6], ['queijo', -3.1, -8],
    ['tempero', -3.1, -47, 'Na pintura, quem segura um quadro sem ter mãos?']),
}

export function lugares(fase, plano) {
  const chao = plano.piso ?? plano.altura
  return LUGARES[fase].map(p => ({ ...p, y: p.y ?? chao(p.x, p.z) }))
}

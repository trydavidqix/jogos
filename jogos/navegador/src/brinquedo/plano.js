export const SAVE = 'brinquedo-v1'
export const CAMINHO = [[0, 6], [0, -12], [-3, -20], [0, -29], [0, -36], [3, -44], [3, -56], [-2, -66], [-2, -78], [0, -88], [0, -102]] // [x, z], avança para -z
export const LARGURA = 3.2 // do caminho
export const LADO = 13 // limite do tabuleiro em x, para cada lado
export const TROCA = { sobe: -10, desce: -86 } // z onde a câmera começa a mudar
export const RIOS = [{ z0: -35, z1: -30 }, { z0: -54, z1: -50 }, { z0: -76, z1: -70 }]
export const PONTES = [{ rio: 0, x: 0, largura: 2.6 }, { rio: 2, x: -2, largura: 2.6 }]
export const PORTAO = { x: 0, z: -28 }
export const PLACA = { x: -6, z: -22, r: 1.7, pede: 3 }
export const PASSADICO = { x: 3, z0: -50, z1: -54, largura: 2.4, pede: 3 }
export const ACORDAM = [{ z: -16, quantas: 5 }, { z: -44, quantas: 5 }, { z: -63, quantas: 8 }]
export const APOIOS = [{ x: 0, z: 4 }, { x: 0, z: -37 }, { x: 3, z: -57 }, { x: -2, z: -79 }]
export const FIM = { x: 0, z: -100 }
export const AGUA = -.55 // o tampo do tabuleiro está em y = 0
export const altura = () => 0

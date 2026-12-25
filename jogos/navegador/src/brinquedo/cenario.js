// Cenário completo de "O Caminho de Brinquedo" (O Segredo das Oito Ilhas).
// export async function criarCenario(T, cena, plano) -> { atualizar(dt, t, estado), liberar(), casas }
// casas = [{ x, z, r }] (tudo o que o menino não atravessa; garantido fora do caminho e dos pontos do plano).
import { criarColetor, criarMatsBrinquedo } from './cena-base.js'
import { montarTabuleiro } from './cena-tabuleiro.js'
import { montarMesa } from './cena-mesa.js'
import { montarEnfeites } from './cena-enfeites.js'
import { montarFloresta } from './cena-floresta.js'

// Um peixe laranja dá voltas no lago do Bairro 3 e salta de vez em quando.
export const LAGO = { x: 9, z: -45.2, r: 2.05 }
function criarPeixe(T, col) {
  const peixe = new T.Group(); peixe.name = 'peixe-do-lago'
  const laranja = col.m(new T.MeshStandardMaterial({ color: 0xff7a1f, roughness: 0.55 }))
  const corpo = new T.Mesh(col.g(new T.SphereGeometry(0.2, 14, 10).scale(0.62, 0.7, 1.5)), laranja)
  const cauda = new T.Mesh(col.g(new T.ConeGeometry(0.17, 0.26, 8).scale(0.4, 1, 1).rotateX(Math.PI / 2).translate(0, 0, -0.38)), laranja)
  corpo.castShadow = cauda.castShadow = true
  peixe.add(corpo, cauda)
  return { peixe, nadar(t) {
    const a = t * 0.7, u = (t % 6) / 1.1, salto = u < 1 ? Math.sin(u * Math.PI) : 0
    peixe.position.set(LAGO.x + Math.sin(a) * 0.95, 0.07 + salto * 0.7, LAGO.z + Math.cos(a) * 0.95)
    peixe.rotation.set(u < 1 ? (u - 0.5) * 1.6 : 0, a + Math.PI / 2, 0, 'YXZ')
    cauda.rotation.y = Math.sin(t * 9) * 0.4
  } }
}

/**
 * Monta a mesa de oficina, o tabuleiro de feltro com caminho por píxel e rios de resina,
 * os bairros de brinquedo, os 3 mecanismos dos enigmas e a entrada fechada da Floresta dos Antigos.
 */
export async function criarCenario(T, cena, plano) {
  const col = criarColetor()
  const raiz = new T.Group()
  raiz.name = 'caminho-de-brinquedo'

  const mats = criarMatsBrinquedo(T, col, plano)
  const mesa = montarMesa(T, col, mats)
  const tabuleiro = montarTabuleiro(T, col, mats, plano)
  const enfeites = montarEnfeites(T, col, mats, plano)
  const floresta = montarFloresta(T, col, mats, plano, enfeites.casas, enfeites.tentarPor)

  // As copas tapavam o sol todo: só parte das árvores faz sombra, e a luz chega ao caminho.
  for (const nome of ['floresta-copas-fundo', 'floresta-troncos-fundo', 'floresta-arco-fim', 'floresta-arco-folhas', 'salgueiro-tronco', 'salgueiro-copa', 'salgueiro-ramos']) {
    const o = floresta.grupo.getObjectByName(nome); if (o) o.castShadow = false
  }
  const lago = criarPeixe(T, col); enfeites.grupo.add(lago.peixe)

  raiz.add(mesa.grupo, tabuleiro.grupo, enfeites.grupo, floresta.grupo)
  if (cena?.add) cena.add(raiz)

  function atualizar(dt = 0, t = 0, estado = undefined) {
    const tt = Number.isFinite(t) ? t : 0
    const d = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0
    tabuleiro.atualizar(d, tt, estado)
    enfeites.atualizar(d, tt, estado)
    floresta.atualizar(d, tt, estado)
    lago.nadar(tt)
  }

  function liberar() {
    if (raiz.parent) raiz.parent.remove(raiz)
    col.desligar()
  }

  atualizar(0, 0, undefined)

  return {
    atualizar,
    liberar,
    casas: enfeites.casas,
  }
}

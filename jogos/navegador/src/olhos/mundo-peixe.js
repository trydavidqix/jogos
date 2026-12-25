// O mesmo recife da fase 3 visto de perto. Só a nave e a encosta entram na brincadeira.
import { criarLuz, COR_SOL } from '../fase3/luz3.js'
import { SOL } from '../fase1/luz.js'
import { carregarMateriais, uni } from '../fase1/materiais.js'
import { criarFundo } from '../fase3/fundo3.js'
import { criarLugares } from '../fase3/lugares.js'
import { criarAgua } from '../fase3/agua.js'
import { criarCriaturas } from '../fase3/criaturas3.js'
import { altura, suave } from '../fase3/plano.js'
import { alface, chifre, leque, vivo } from '../fase3/corais.js'
import { colisoresDaNave } from './peixe.js'
import { giro, sorte } from './base.js'

// Os lotes do fundo também incluem a fenda e o santuário. Compactar uma vez,
// mantendo a cor de cada instância. Os cardumes móveis têm matrizes próprias.
function recortar(T, grupo) {
  const matriz = new T.Matrix4(), cor = new T.Color()
  for (const o of grupo.children) {
    if (!o.isInstancedMesh || o.instanceMatrix.usage === T.DynamicDrawUsage) continue
    let n = 0
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, matriz)
      const x = matriz.elements[12], z = matriz.elements[14]
      if (z < -1 || Math.abs(x) > 18) continue
      o.setMatrixAt(n, matriz)
      if (o.instanceColor) { o.getColorAt(i, cor); o.setColorAt(n, cor) }
      n++
    }
    o.count = n
    o.visible = n > 0
    if (n) o.computeBoundingSphere()
    // A sombra dos arcos continua no chão. Evitar desenhar o recife inteiro duas vezes.
    o.castShadow = false
  }
}

function criarTufos(T, cena, jogo) {
  const R = sorte(926)
  const camadas = [
    [alface(R, .69, 8), 0x28a899, .02, vivo({ lado: T.DoubleSide, balanco: .04 })],
    [chifre(R, 1, 7), 0xff794a, 0, vivo({ grao: .035 })],
    [leque(R, 1.55), 0xffb548, -.28, vivo({ balanco: .05, alto: 1.55 })],
  ]
  const lotes = camadas.map(([geo, , , mat]) => {
    const o = new T.InstancedMesh(geo, mat, jogo.esconderijos.length)
    o.receiveShadow = true
    cena.add(o)
    return o
  })
  const forma = new T.Object3D()
  let lista
  return (j) => {
    if (lista === j.esconderijos) return
    lista = j.esconderijos
    for (const [k, lote] of lotes.entries()) {
      const [, cor, fundo] = camadas[k]
      for (const a of lista) {
        const rumo = Math.atan2(-a.x, 3)
        forma.position.set(a.x + fundo * Math.sin(rumo), altura(a.x, a.z), a.z + fundo * Math.cos(rumo))
        forma.rotation.y = rumo + (k === 1 ? a.z : 0)
        forma.updateMatrix()
        lote.setMatrixAt(a.i, forma.matrix)
        lote.setColorAt(a.i, new T.Color(cor).offsetHSL(.055 * Math.sin(a.z), 0, 0))
      }
      lote.instanceMatrix.needsUpdate = lote.instanceColor.needsUpdate = true
      lote.computeBoundingSphere()
    }
  }
}

export async function criarMundoPeixe({ T, cena, renderer, jogo, pecas, dizer }) {
  const luz = criarLuz(cena, renderer)
  dizer?.('Abrindo a Catedral de Nácar', 20)
  const mats = await carregarMateriais(renderer)
  const fundo = await criarFundo(cena, mats)
  recortar(T, fundo.grupo)
  dizer?.('Plantando os corais', 60)
  const lugares = criarLugares(T, mats)
  const agua = criarAgua(T, { sol: SOL, corSol: COR_SOL })
  const criaturas = criarCriaturas()
  // Só estes objetos pertencem à nave. Não exibir as tarefas da fase 3.
  for (const o of [...lugares.grupo.children]) {
    if (!o.name.startsWith('catedral-') && o.name !== 'perola-nacar') o.removeFromParent()
  }
  cena.add(lugares.grupo, agua.grupo, criaturas.grupo)
  const colisores = colisoresDaNave([...fundo.colisores, ...lugares.colisores])
  jogo.mov.lugar.colisores = colisores
  const atualizarTufos = criarTufos(T, cena, jogo)
  atualizarTufos(jogo)
  const por = p => { cena.add(p.grupo); return p }
  const lanterna = por(pecas.criarLanterna(T))
  const abrigos = jogo.anemonas.map(() => por(pecas.criarAnemona(T)))
  // Os nove espiam do mesmo jeito. A cor de cada amigo só aparece ao sair do coral.
  const espias = jogo.esconderijos.map(() => por(pecas.criarPeixinho(T, 0xf3cb84)))
  const amigos = new Map()
  const pesos = { recife: 1, catedral: 0 }
  const fase = { altar: { voltas: 0 }, concha: 0 }
  let sono = 0, rumo = jogo.lanterna.rumo
  return { colisores, luz, atualizar(t, dt, j, cam, alt) {
    const m = j.mov, p = m.pos, l = j.lanterna
    pesos.catedral = suave(39, 29, cam.position.z)
    pesos.recife = 1 - pesos.catedral
    uni.t.value = t
    uni.eu.value.copy(p)
    luz.atualizar(t, dt, uni.eu.value, cam, pesos)
    fundo.atualizar(t, dt, p, pesos, cam, alt)
    agua.atualizar(t, cam, m)
    fase.concha = j.concha
    lugares.atualizar(t, dt, fase)
    criaturas.atualizar(t, dt, fase, cam)
    atualizarTufos(j)
    for (const a of j.esconderijos) {
      const peixe = espias[a.i], g = peixe.grupo
      g.visible = !a.junto && !a.descanso
      if (!g.visible) continue
      const rumo = Math.atan2(-a.x, 3)
      g.position.set(a.x + .16 * Math.sin(rumo), a.y + .04 * Math.sin(t * 2 + a.x), a.z + .16 * Math.cos(rumo))
      g.rotation.y = rumo
      peixe.atualizar(t, dt, { vel: .12 })
    }
    for (const peixe of amigos.values()) peixe.grupo.visible = false
    for (const a of j.cardume) {
      if (!amigos.has(a.cor)) amigos.set(a.cor, por(pecas.criarPeixinho(T, a.cor)))
      const peixe = amigos.get(a.cor)
      peixe.grupo.visible = true
      peixe.grupo.position.copy(a)
      peixe.grupo.rotation.y = a.rumo
      peixe.atualizar(t, dt, { vel: Math.min(1, m.velocidade / m.maxima), medo: j.perigo })
    }
    j.anemonas.forEach((a, i) => {
      const dentro = Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z) <= a.r
      abrigos[i].grupo.position.set(a.x, altura(a.x, a.z), a.z)
      abrigos[i].atualizar(t, dt, { dentro: +dentro })
    })
    sono += (+l.sono - sono) * (1 - Math.exp(-dt * 1.6))
    lanterna.grupo.position.set(l.x, l.y - 1, l.z)
    rumo += giro(l.rumo - rumo) * (1 - Math.exp(-dt * 6))
    lanterna.grupo.rotation.y = rumo
    const bocejo = Math.sin(Math.PI * sono) ** 2
    lanterna.atualizar(t, dt, { nada: .47 * (1 - sono), procura: l.procura, zanga: l.zanga + bocejo * .72, sono })
  } }
}

// O Bosque de Âmbar visto por uma abelha: a mata da fase 2 com uma clareira maior, a colmeia e doze canteiros.
import { criarLuz, SOL, COR_SOL, COR_SOMBRA } from '../fase1/luz.js'
import { carregarMateriais, uni } from '../fase1/materiais.js'
import { criarChao } from '../fase1/chao.js'
import { criarMata2, pintaChao } from '../fase2/mata2.js'
import { criarAgua } from '../fase2/agua.js'
import * as P from '../fase2/plano.js'
import { COLMEIA, CENTRO, PALCO, CANTEIROS, danca } from './abelha.js'
import { criarColmeia } from './pecas/colmeia.js'
import { criarFlores, criarRelvaAlta } from './pecas/flores.js'
import { criarAbelha } from './pecas/abelha.js'
import { sorte } from './base.js'

const { sin, cos, PI, hypot, max, min, atan2 } = Math
// antes de plantar a mata: a clareira fica livre até aos canteiros mais longe
P.CLAREIRA.r = 15
export const altura = P.altura
export const colisores = P.GIGANTES.map((g) => ({ x: g.x, z: g.z, r: g.r }))
/** A abelha não sai da clareira: as plantas pequenas longe dela não se desenham. */
function aparar(T, grupo, raio) {
  const m = new T.Matrix4(), p = new T.Vector3(), feitas = new Set(); grupo.updateMatrixWorld(true)
  grupo.traverse((o) => {
    if (!o.isInstancedMesh || o.count < 90 || feitas.has(o.geometry)) return
    const proprios = Object.values(o.geometry.attributes).filter((a) => a.isInstancedBufferAttribute), fica = []
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld); if (hypot(p.x - CENTRO.x, p.z - CENTRO.z) < raio) fica.push(i) }
    if (fica.length === o.count) return
    if (proprios.length) feitas.add(o.geometry)
    for (const a of [o.instanceMatrix, o.instanceColor, ...proprios]) if (a) { fica.forEach((de, para) => { for (let k = 0; k < a.itemSize; k++) a.array[para * a.itemSize + k] = a.array[de * a.itemSize + k] }); a.needsUpdate = true }
    o.count = fica.length; o.visible = fica.length > 0; o.computeBoundingSphere()
  })
}
export async function criarMundoAbelha({ T, cena, renderer, jogo, dizer }) {
  const luz = criarLuz(cena, renderer); luz.sol.color.setRGB(1, .70, .38); luz.hemi.groundColor.set(0x8a6a30); cena.fog.density = .011
  const M = await carregarMateriais(renderer); dizer('Dourando as folhas', 30)
  const chao = criarChao(M, P, (x, z, h, n) => { const w = pintaChao(x, z, h, n), d = hypot(x - CENTRO.x, z - CENTRO.z); if (d < 20) { w[0] *= P.suave(12, 20, d) * .7 + P.suave(2.6, .8, d) * .6; w[3] = max(w[3], .75) } return w }); chao.material.color.setRGB(1.15, 1.02, .8); cena.add(chao)
  const mata = await criarMata2(cena, M); aparar(T, mata.grupo, 31); const agua = criarAgua(T, { sol: SOL, corSol: COR_SOL, corSombra: COR_SOMBRA }); cena.add(agua.grupo); dizer('Abrindo as flores', 65)
  const colmeia = criarColmeia(T); colmeia.grupo.position.set(COLMEIA.x, altura(COLMEIA.x, COLMEIA.z) - .05, COLMEIA.z); cena.add(colmeia.grupo)
  const flores = criarFlores(T, jogo.flores); cena.add(flores.grupo); jogo.flores.forEach((_, i) => { const p = flores.pouso(i); jogo.pousos[i] = { x: p.x, y: p.y, z: p.z } })
  const R = sorte(31), relva = []; for (let i = 0; i < 2600 && relva.length < 520; i++) { const a = R() * 2 * PI, d = Math.sqrt(R()) * 18, x = CENTRO.x + sin(a) * d, z = CENTRO.z + cos(a) * d; if (hypot(x - COLMEIA.x, z - COLMEIA.z) < 2 || (Math.abs(x) < 1.1 && z > 36 && z < 41)) continue; relva.push({ x, y: altura(x, z) - .02, z, rumo: R() * 2 * PI, escala: .6 + R() * .6 }) }
  const capim = criarRelvaAlta(T, relva); cena.add(capim.grupo)
  const mel = new T.PointLight(0xffb040, 5, 6, 1.6); mel.position.set(COLMEIA.x, altura(COLMEIA.x, COLMEIA.z) + 1.7, PALCO.z + .5); cena.add(mel)
  // a irmã que dança e as que andam por ali
  const base = altura(COLMEIA.x, COLMEIA.z) - .05, pista = colmeia.pista, centro = new T.Vector3(COLMEIA.x + pista.x, base + pista.y, COLMEIA.z + pista.z)
  const dancarina = criarAbelha(T), irmas = Array.from({ length: 11 }, () => criarAbelha(T)); dancarina.grupo.scale.setScalar(1.3); cena.add(dancarina.grupo); irmas.forEach((i) => cena.add(i.grupo))
  const eixoX = new T.Vector3(), eixoY = new T.Vector3(), eixoZ = new T.Vector3(0, 0, 1), m4 = new T.Matrix4(), estD = { voa: 0, abana: 0 }, estI = irmas.map(() => ({ voa: 1, abana: 0 }))
  /** Põe uma abelha no favo, de costas para quem vê, com a cabeça virada para o ângulo a (0 = cima, + = direita). */
  function noFavo(o, x, y, a) { eixoZ.set(sin(a), cos(a), 0); eixoY.set(0, 0, 1); eixoX.crossVectors(eixoY, eixoZ); m4.makeBasis(eixoX, eixoY, eixoZ); o.quaternion.setFromRotationMatrix(m4); o.position.set(centro.x + x, centro.y + y, centro.z + .09) }
  cena.traverse((o) => { if (o.isMesh && (o.parent === colmeia.grupo)) o.castShadow = o.receiveShadow = true })
  const cheias = { v: null, chave: '' }
  return {
    luz, colisores: [...mata.colisores], T, M, mata, flores, colmeia,
    atualizar(t, dt, j, cam) {
      const p = j.mov.pos; uni.t.value = t; uni.eu.value.set(p.x, p.y - .6, p.z); luz.atualizar(t, cam.position, cam); mata.atualizar(t, cam, 0); agua.atualizar(t, cam)
      const chave = j.certo + '|' + j.bebidas.size + '|' + j.feitos.size; if (chave !== cheias.chave) { cheias.chave = chave; cheias.v = j.cheias }
      flores.atualizar(t, dt, { uv: j.sentido, cheias: cheias.v }); capim.atualizar(t, dt, {}); colmeia.atualizar(t, dt, { mel: j.mel }); mel.intensity = 4 + 4 * j.mel
      const d = j.modo === 'ensinar' ? null : j.dancando; dancarina.grupo.visible = !!d || j.modo === 'ensinar'
      const q = d ? danca(d.k, d.n, j.relogio) : j.modo === 'ensinar' ? danca(j.minha.k, j.minha.n, j.relogio) : null
      if (q) { noFavo(dancarina.grupo, q.x * 1.5, q.y * 1.5, q.ang); dancarina.grupo.rotateY(q.abana ? .28 * sin(t * 34) : 0); estD.abana = q.abana; dancarina.atualizar(t, dt, estD) }
      const vao = j.resposta, c = vao && CANTEIROS.find((c) => c.k === vao.k && c.n === vao.n)
      irmas.forEach((irma, i) => {
        const o = irma.grupo, e = estI[i], f = i * 1.7
        if (i < 4 && !vao) { const a = f * 2 + .3 * sin(t * .5 + f); noFavo(o, .62 * cos(i * 1.571 + .8), .7 * sin(i * 1.571 + .8), a); e.voa = 0 } else {
          e.voa = 1; const w = .32 + i * .03, a = t * w + f * 2.4, r = 3 + (i % 5) * 2.4; let x = CENTRO.x + sin(a) * r, z = CENTRO.z + 1 + cos(a) * r, y = base + 2 + .7 * sin(t * .8 + f) + (i % 3) * .5
          if (vao) { const s = P.suave(.1, 2.2, vao.t - i * .05), alvoX = c?.x ?? CENTRO.x + sin(-vao.k * PI / 4 + atan2(-.74, -.36)) * [0, 6, 10, 14][vao.n], alvoZ = c?.z ?? CENTRO.z + cos(-vao.k * PI / 4 + atan2(-.74, -.36)) * [0, 6, 10, 14][vao.n]; x = centro.x + (alvoX - centro.x) * s + sin(f) * .5; z = centro.z + 1 + (alvoZ - centro.z - 1) * s + cos(f) * .5; y = base + 1.8 + sin(s * PI) * 2.6 }
          const dx = x - o.position.x, dz = z - o.position.z; if (hypot(dx, dz) > 1e-4) o.rotation.set(0, atan2(dx, dz), 0); o.position.set(x, y, z)
        }
        irma.atualizar(t + f, dt, e)
      })
    },
  }
}

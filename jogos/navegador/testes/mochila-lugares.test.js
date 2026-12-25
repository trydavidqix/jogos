import { expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { carregarMateriais } from '../src/fase1/materiais.js'
import { criarMata } from '../src/fase1/mata.js'
import { criarMata2 } from '../src/fase2/mata2.js'
import { criarFundo } from '../src/fase3/fundo3.js'
import { criarMata4 } from '../src/fase4/mata4.js'
import { criarMata5 } from '../src/fase5/mata5.js'
import { criarAldeia } from '../src/fase1/aldeia.js'
import { LUGARES, lugares } from '../src/mochila/lugares.js'
import { TIPOS } from '../src/casa/regras.js'

// As cinco primeiras páginas geram volumes junto com o cenário. Usamos as
// malhas e sementes das páginas, substituindo só a decodificação de imagens.
async function volumes(n) {
  if (n > 5) return []
  vi.stubGlobal('self', globalThis)
  vi.stubGlobal('createImageBitmap', async () => ({ width: 1, height: 1 }))
  vi.spyOn(T.TextureLoader.prototype, 'loadAsync').mockImplementation(async () => new T.Texture())
  vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockImplementation(function (url) {
    const bytes = readFileSync(new URL('../public/' + url, import.meta.url))
    return this.parseAsync(Uint8Array.from(bytes).buffer, '')
  })
  try {
    const M = await carregarMateriais({ capabilities: { getMaxAnisotropy: () => 1 } })
    const criar = [null, criarMata, criarMata2, criarFundo, criarMata4, criarMata5][n]
    const mata = await criar(new T.Scene(), M)
    const construir = n === 1 ? criarAldeia : (await import(`../src/fase${n}/lugares.js`)).criarLugares
    const local = construir(T, M, mata.pecas ?? {})
    expect(mata.colisores.length).toBeGreaterThan(0)
    expect(local.colisores.length).toBeGreaterThan(0)
    return [...mata.colisores, ...local.colisores]
  } finally {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  }
}

function andar(jogo, alvo) {
  const p = jogo.mov.pos
  for (let i = 0; i < 640; i++) {
    const x = alvo.x - p.x, z = p.z - alvo.z, d = Math.hypot(x, z)
    const y = jogo.mov.nadando ? alvo.y - p.y : 0
    if (d < .32 && Math.abs(y) < .55) return
    jogo.passo(1/30, { x: d < .18 ? 0 : x/d, z: d < .18 ? 0 : z/d,
      subir: y > .29, descer: y < -.29, correr: d > 2, golpe: -1 }, 0)
  }
  throw Error('Parou em ' + JSON.stringify(p) + ' a caminho de ' + JSON.stringify(alvo))
}

it.each(Object.keys(LUGARES).map(Number))('fase %i • três desvios livres por movimento real', async n => {
  const P = await import(`../src/fase${n}/plano.js`)
  const Jogo = (await import(`../src/fase${n}/jogo.js`))['JogoFase' + n]
  const colisores = await volumes(n), lista = lugares(n, P)
  expect(lista).toHaveLength(3)
  expect(lista.filter(p => p.pista)).toHaveLength(1)
  for (const p of lista) {
    const j = new Jogo({ colisores }), m = j.mov
    expect(TIPOS).toContain(p.tipo)
    if (p.modo === 'oficina') { j.mudar(p.modo); m.colocar(P.inicioDe(p.modo)) }
    if (p.modo === 'sinos') { j.mudar(p.modo); m.colocar({ x: 0, z: -3 }) }
    if (p.modo === 'relogio') j.mudar(p.modo)
    expect(j.modo).toBe(p.modo)
    for (const dx of [-.22,0,.22]) for (const dz of [-.22,0,.22]) {
      const x = p.x + dx, z = p.z + dz
      if (n === 3) {
        expect(p.y).toBeGreaterThan(P.altura(x, z) + .22)
        expect(m.volumes.some(c => p.y < c.y1 && p.y + .7 > c.y0 && m.toca(c, x, z).d < .28)).toBe(false)
      } else {
        expect(Math.abs((P.piso ?? P.altura)(x, z) - p.y)).toBeLessThan(.25)
        expect(m.bloqueado?.(x,z,p.y), p.tipo).not.toBe(true)
      }
    }
    andar(j, p)
    expect(j.modo).toBe(p.modo)
    expect(Math.abs(m.pos.y - p.y)).toBeLessThan(.6)
    andar(j, { x: p.x - Math.sign(p.x)*1.1, y: p.y, z: p.z })
  }
}, 30000)

// Planta das casas: vizinhas, portas e o que as peças especiais mudam. Sem Three.js.
import { N } from './relevo.js'
export const ANDAR = 2.2
const { sin, min, max, floor } = Math, az = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v) }
export const LADOS = [[0, 1], [1, 0], [0, -1], [-1, 0]]
export const viz = (c, dx, dz) => { const x = c % N + dx, z = floor(c / N) + dz; return x < 0 || z < 0 || x >= N || z >= N ? -1 : z * N + x }
export const vizinha = (c, r) => viz(c, ...LADOS[r & 3])

/** Lado da porta: virado para terra livre; numa palafita, para o barco ou para a água. */
export function porta(ilha, c) {
  if (!ilha.alto[c]) return -1; let melhor = -1, nota = -1
  for (let r = 0; r < 4; r++) { const v = vizinha(c, r); if (v < 0 || ilha.alto[v]) continue; const n = (ilha.terra[v] ? 4 : ilha.coisa[v] ? 2 : 0) + (ilha.terra[v] && !ilha.coisa[v] ? 2 : 0) + (r === 0 ? .6 : 0) + az(c * 3 + r); if (n > nota) { nota = n; melhor = r } }
  return melhor
}
/** O que as peças especiais mudam nas casas. */
export function papeis(ilha) {
  const raso = new Set(), escada = new Map(), passagem = new Map()
  for (const e of ilha.especiais) {
    if (['farol', 'moinho', 'jardim'].includes(e.id)) raso.add(e.celulas[0])
    if (e.id === 'castelo') for (const c of cantos(e.celulas)) raso.add(c)
    if (e.id === 'escadaria') { const l = [...e.celulas].sort((a, b) => ilha.alto[a] - ilha.alto[b]); l.forEach((c, i) => { raso.add(c); if (i < 3) escada.set(c, { rumo: e.rumo, y: ANDAR * (i + 1) }) }); const a = vizinha(l[0], e.rumo + 2); if (a >= 0 && ilha.terra[a] && !ilha.alto[a] && !ilha.coisa[a]) escada.set(a, { rumo: e.rumo, y: 0 }) }
    if (e.id === 'passagem') passagem.set(e.celulas[0], e)
  }
  return { raso, escada, passagem }
}
export function cantos(l) { const xs = l.map((c) => c % N), zs = l.map((c) => floor(c / N)), a = min(...xs), b = max(...xs), d = min(...zs), e = max(...zs); return [d * N + a, d * N + b, e * N + a, e * N + b] }


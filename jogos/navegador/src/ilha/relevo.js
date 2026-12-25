// Altura do chão de A Minha Ilha, a mesma para a malha e para os pés do menino. Sem Three.js.
export const N = 20, CELULA = 2.4, MEIO = N * CELULA / 2, TERRA = .5
const { abs, floor, max, min, sin, hypot } = Math
export const suave = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const cel = (x, z) => { const a = floor((x + MEIO) / CELULA), b = floor((z + MEIO) / CELULA); return a < 0 || b < 0 || a >= N || b >= N ? -1 : b * N + a }
export const centro = (c) => ({ x: (c % N + .5) * CELULA - MEIO, z: (floor(c / N) + .5) * CELULA - MEIO })
export const onda = (x, z) => sin(x * .9 + 1.3 * sin(z * .7)) * .5 + sin(z * 1.7 - x * .6) * .3 + sin(x * 3.1 + z * 2.3) * .2

/** Distância, até LONGE, ao quadrado mais próximo que satisfaz quer(c). Fora da grelha conta como mar (c = -1). */
export const LONGE = 2.4
export function distancia(x, z, quer) {
  const a = floor((x + MEIO) / CELULA), b = floor((z + MEIO) / CELULA); let d = LONGE
  for (let j = b - 1; j <= b + 1; j++) for (let i = a - 1; i <= a + 1; i++) {
    if (!quer(i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i)) continue
    const dx = max(0, abs(x - ((i + .5) * CELULA - MEIO)) - CELULA / 2), dz = max(0, abs(z - ((j + .5) * CELULA - MEIO)) - CELULA / 2)
    d = min(d, hypot(dx, dz))
  }
  return d
}
/** Distância à terra com a costa arredondada: as pontas comem-se um pouco e os degraus entre células enchem-se de areia. */
export function distTerra(terra, x, z) {
  const a = floor((x + MEIO) / CELULA), b = floor((z + MEIO) / CELULA), ha = (i, j) => i >= 0 && j >= 0 && i < N && j < N && !!terra[j * N + i], m = CELULA / 2, R = .95, K = .9; let d = LONGE
  for (let j = b - 1; j <= b + 1; j++) for (let i = a - 1; i <= a + 1; i++) {
    if (!ha(i, j)) continue; const dx = x - ((i + .5) * CELULA - MEIO), dz = z - ((j + .5) * CELULA - MEIO), sx = dx < 0 ? -1 : 1, sz = dz < 0 ? -1 : 1, ponta = !ha(i + sx, j) && !ha(i, j + sz) && !ha(i + sx, j + sz)
    const q = ponta ? max(0, hypot(max(0, abs(dx) - m + R), max(0, abs(dz) - m + R)) - R) : hypot(max(0, abs(dx) - m), max(0, abs(dz) - m))
    const h = max(0, K - abs(d - q)) / K; d = max(0, min(d, q) - (d < LONGE ? h * h * K * .25 : 0))
  }
  return d
}
/** dt: distância à terra (0 em cima dela); dm: distância ao mar. */
export function perfil(dt, dm, x, z) {
  const o = onda(x, z)
  if (dt <= 0) return TERRA - .26 * (1 - suave(0, 1.15, dm)) + .035 * o * suave(.4, 1.4, dm)
  const d = max(0, dt + o * .10 * suave(0, .3, dt))
  return max(-1.9 + .12 * o, .24 - d * 1.02 - d * d * .22)
}
export const altura = (ilha, x, z) => perfil(distTerra(ilha.terra, x, z), distancia(x, z, (c) => c < 0 || !ilha.terra[c]), x, z)

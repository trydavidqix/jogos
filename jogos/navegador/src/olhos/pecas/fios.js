// Pelo de perto: fios finos deitados sobre uma pata, com a luz da pele por baixo para não parecerem escovas.
const { sin, cos, PI, hypot, min, floor } = Math
/** pts: linha da pata (do cotovelo para a mão). raios: um por ponto. cores: [r,g,b] lineares sorteadas por fio. */
export function geoFios(T, pts, raios, { n = 900, comp = .012, larg = .0011, abre = .35, cores, sorte, de = 0, ate = 1, aberto = 0, cor: pinta }) {
  const pos = [], nor = [], cor = [], idx = [], m = pts.length - 1
  const em = (t) => { const f = min(m - 1e-4, t * m), i = floor(f), k = f - i, a = pts[i], b = pts[i + 1], ra = raios[i], rb = raios[i + 1], r = (Array.isArray(ra) ? ra[0] : ra) * (1 - k) + (Array.isArray(rb) ? rb[0] : rb) * k; return { p: [0, 1, 2].map((c) => a[c] + (b[c] - a[c]) * k), d: [0, 1, 2].map((c) => b[c] - a[c]), r } }
  for (let i = 0; i < n; i++) {
    const { p, d, r } = em(de + (ate - de) * sorte()), l = hypot(...d) || 1, D = d.map((v) => v / l), a = sorte() * 2 * PI
    // base ortogonal à linha da pata
    let ux = -D[1], uy = D[0], uz = 0; const ul = hypot(ux, uy) || 1; if (ul < 1e-3 || hypot(D[0], D[1]) < 1e-3) { ux = 1; uy = 0 } else { ux /= ul; uy /= ul }
    const vx = D[1] * uz - D[2] * uy, vy = D[2] * ux - D[0] * uz, vz = D[0] * uy - D[1] * ux
    const N = [ux * cos(a) + vx * sin(a), uy * cos(a) + vy * sin(a), uz * cos(a) + vz * sin(a)], S = [D[1] * N[2] - D[2] * N[1], D[2] * N[0] - D[0] * N[2], D[0] * N[1] - D[1] * N[0]]
    const c = comp * (.6 + sorte() * .7), w = larg * (.7 + sorte() * .7), g = abre * (.5 + sorte()) + aberto, torce = (sorte() - .5) * .5, base = pos.length / 3, tom = pinta ? pinta(p, N) : cores[floor(sorte() * cores.length)], brilho = .75 + sorte() * .4
    for (const [k, q, claro] of [[0, 1, .55], [.5, .8, .9], [1, 0, 1.2]]) for (const s of q ? [-1, 1] : [0]) {
      const alto = r * .94 + c * g * k * (1.35 - .35 * k)
      for (let e = 0; e < 3; e++) { pos.push(p[e] + N[e] * alto + D[e] * c * k * (1 - g * .4) + S[e] * (s * w * q + torce * c * k)); nor.push(N[e] * .85 + D[e] * .25) }
      cor.push(...tom.map((v) => min(1, v * claro * brilho)))
    }
    idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3, base + 2, base + 4, base + 3)
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); return g
}

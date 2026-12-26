// Folhas por cima das copas: pequenas, de ponta redonda, a seguir a forma da copa. Dão recorte às árvores vistas de perto.
import * as T from 'three'
const { sin, cos, PI, sqrt, floor } = Math
export function folhar(copa, quantas = 1500, tam = .16) {
  const g = copa.index ? copa.toNonIndexed() : copa, p = g.attributes.position, c = g.attributes.color, n = p.count / 3, area = [], a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), e = new T.Vector3(), f = new T.Vector3(), nor = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), P = [], N = [], C = [], I = []
  const cx = new T.Box3().setFromBufferAttribute(p), meio = cx.getCenter(new T.Vector3()), alto = cx.max.y - cx.min.y; let s = 0, k = 7; const az = () => { k = k * 16807 % 2147483647; return k / 2147483647 }
  for (let i = 0; i < n; i++) { a.fromBufferAttribute(p, i * 3); b.fromBufferAttribute(p, i * 3 + 1); d.fromBufferAttribute(p, i * 3 + 2); s += e.subVectors(b, a).cross(f.subVectors(d, a)).length(); area.push(s) }
  for (let q = 0; q < quantas; q++) {
    const alvo = az() * s; let lo = 0, hi = n - 1; while (lo < hi) { const m = floor((lo + hi) / 2); area[m] < alvo ? lo = m + 1 : hi = m } const i = lo * 3; let r1 = sqrt(az()), r2 = az(); a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); d.fromBufferAttribute(p, i + 2)
    nor.subVectors(b, a).cross(f.subVectors(d, a)).normalize(); e.copy(a).multiplyScalar(1 - r1).addScaledVector(b, r1 * (1 - r2)).addScaledVector(d, r1 * r2); f.subVectors(e, meio).normalize(); if (nor.dot(f) < 0) nor.negate()
    u.set(az() - .5, az() - .5, az() - .5).cross(nor).normalize(); v.crossVectors(nor, u); const t = tam * (.65 + .7 * az()), ab = .45 + .5 * az(), tom = (.62 + .55 * (e.y - cx.min.y) / alto) * (.85 + .28 * az()), base = P.length / 3; u.addScaledVector(nor, ab).normalize(); const luz = f.clone().lerp(nor, .45).normalize()
    // seis pontos: pé, dois bojos e ponta redonda
    for (const [x, y] of [[0, 0], [.42, .34], [.46, .68], [0, 1.02], [-.46, .68], [-.42, .34]]) { P.push(e.x + (v.x * x + u.x * y) * t, e.y + (v.y * x + u.y * y) * t - .12 * y * y * t, e.z + (v.z * x + u.z * y) * t); N.push(luz.x, luz.y, luz.z); const w = tom * (.72 + .36 * y); C.push(c.getX(i) * w, c.getY(i) * w, c.getZ(i) * w) }
    I.push(base, base + 1, base + 2, base, base + 2, base + 3, base, base + 3, base + 4, base, base + 4, base + 5)
  }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('color', new T.Float32BufferAttribute(C, 3)); o.setIndex(I)
  return { geo: o, mat: new T.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: T.DoubleSide }) }
}
/** Escurece o miolo: as folhas de cima ficam com a luz. */
export function miolo(copa) { const g = copa.clone(), c = g.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * .72, c.getY(i) * .72, c.getZ(i) * .72); return g }

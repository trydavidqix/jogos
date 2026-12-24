/** Do molho de coxas de carne.glb tira uma só: a maior peça de carne e o osso que lhe pertence. */
export function umaCoxa(T, raiz) {
  raiz.updateMatrixWorld(true); const pecas = []
  raiz.traverse((o) => {
    if (!o.isMesh) return
    const p = o.geometry.attributes.position, ix = o.geometry.index?.array ?? Array.from({ length: p.count }, (_, i) => i), pai = Array.from({ length: p.count }, (_, i) => i), f = (a) => { while (pai[a] !== a) a = pai[a] = pai[pai[a]]; return a }, iguais = new Map(), grupos = new Map(), v = new T.Vector3()
    for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((x) => x.toPrecision(5)).join(); if (iguais.has(k)) pai[f(i)] = f(iguais.get(k)); else iguais.set(k, i) }
    for (let i = 0; i < ix.length; i += 3) { pai[f(ix[i])] = f(ix[i + 1]); pai[f(ix[i + 1])] = f(ix[i + 2]) }
    for (let i = 0; i < ix.length; i += 3) { const k = f(ix[i]); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(ix[i], ix[i + 1], ix[i + 2]) }
    for (const l of grupos.values()) { const caixa = new T.Box3(); for (const i of l) caixa.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); pecas.push({ o, l, c: caixa.getCenter(new T.Vector3()), r: caixa.getSize(new T.Vector3()).length() / 2 }) }
  })
  if (!pecas.length) return raiz
  const maior = pecas.reduce((a, b) => b.r > a.r ? b : a), g = new T.Group()
  for (const q of pecas) {
    if (q !== maior && (q.o === maior.o || q.c.distanceTo(maior.c) > maior.r * 1.25)) continue
    const geo = q.o.geometry.clone(); geo.setIndex(q.l); const m = new T.Mesh(geo.toNonIndexed(), q.o.material); m.applyMatrix4(q.o.matrixWorld); g.add(m); geo.dispose()
  }
  return g
}

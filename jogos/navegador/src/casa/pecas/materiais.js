// Materiais foscos em estilo pintado à mão para combinar com casa.glb (O Segredo das Oito Ilhas).
// Cores quentes de madeira, azul e vermelho gastos, sem brilho metálico nem plástico.
// Leve emissão ambiente nos tons foscos mantém harmonia com a luz pintada na textura da casa.

function criarFosco(T, cor, opt = {}) {
  const emissiva = opt.emissiva ?? cor
  return new T.MeshStandardMaterial({
    color: cor,
    roughness: opt.roughness ?? 0.92,
    metalness: opt.metalness ?? 0.0,
    emissive: emissiva,
    emissiveIntensity: opt.emissiveIntensity ?? 0.16,
    side: opt.side ?? T.FrontSide,
    transparent: Boolean(opt.transparent),
    opacity: opt.opacity ?? 1,
    depthWrite: opt.depthWrite ?? !opt.transparent,
  })
}

/** Cria o conjunto partilhado de materiais da casa do Porto das Velas. */
export function criarMatsCasa(T) {
  const mats = {
    // Madeiras quentes e desgastadas pelo mar
    madeira: criarFosco(T, 0x7c5434, { roughness: 0.94 }),
    tabua: criarFosco(T, 0x986d46, { roughness: 0.92 }),
    madeiraEscura: criarFosco(T, 0x523824, { roughness: 0.95 }),
    corda: criarFosco(T, 0xb59a6c, { roughness: 0.96 }),

    // Panos gastos (azul marinheiro, vermelho desbotado, creme e ocre)
    azulGasto: criarFosco(T, 0x4c7184, { roughness: 0.94, side: T.DoubleSide }),
    vermelhoGasto: criarFosco(T, 0xa84b3c, { roughness: 0.94, side: T.DoubleSide }),
    creme: criarFosco(T, 0xd9cbb0, { roughness: 0.94, side: T.DoubleSide }),
    ocre: criarFosco(T, 0xc99648, { roughness: 0.92, side: T.DoubleSide }),
    panoInst: criarFosco(T, 0xffffff, { roughness: 0.94, side: T.DoubleSide, emissiveIntensity: 0.14 }),

    // Cerâmica/barro de frascos, boia, conchas e detalhes de ferro fosco
    barro: criarFosco(T, 0xa45d42, { roughness: 0.88 }),
    frascoAzul: criarFosco(T, 0x5a7e8a, { roughness: 0.84 }),
    frascoVerde: criarFosco(T, 0x5f7d52, { roughness: 0.84 }),
    frascoAmbar: criarFosco(T, 0xb67b36, { roughness: 0.82 }),
    ferroFosco: criarFosco(T, 0x3b3836, { roughness: 0.88, metalness: 0.06, emissiveIntensity: 0.08 }),

    // Gaivotas (penas creme/cinza-azulado e bico laranja gasto)
    penaBranca: criarFosco(T, 0xe4dccb, { roughness: 0.90 }),
    penaCinza: criarFosco(T, 0x7f8b94, { roughness: 0.90 }),
    bicoLaranja: criarFosco(T, 0xd47c34, { roughness: 0.86 }),
    olho: criarFosco(T, 0x1e1b18, { roughness: 0.72, emissiveIntensity: 0.04 }),

    // Concha costeira e folhagem de apoio
    concha: criarFosco(T, 0xdfd0ba, { roughness: 0.86 }),
    folha: criarFosco(T, 0x527a3d, { roughness: 0.92, side: T.DoubleSide }),

    // Efeitos de vida (sem clarões: calor suave e acolhedor)
    lanternaVidro: new T.MeshStandardMaterial({
      color: 0xf4d694,
      emissive: 0xffb84d,
      emissiveIntensity: 0.35,
      roughness: 0.85,
      metalness: 0.0,
    }),
    brilhoBau: new T.MeshBasicMaterial({
      color: 0xffcb6b,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    lume: new T.MeshBasicMaterial({
      color: 0xff9d3b,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
    vapor: new T.MeshBasicMaterial({
      color: 0xf0e8da,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    }),
    faisca: new T.MeshBasicMaterial({
      color: 0xffc65c,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    }),
  }

  return mats
}

/** Libera geometrias e materiais próprios de uma lista ou árvore sem falhar em recursos partilhados. */
export function liberarRecursos(objs = [], mats = null) {
  const geos = new Set()
  const materiais = new Set()
  for (const o of objs) {
    if (!o) continue
    if (o.isBufferGeometry) { geos.add(o); continue }
    if (o.isMaterial) { materiais.add(o); continue }
    if (typeof o.traverse === 'function') {
      o.traverse((n) => {
        if (n.geometry) geos.add(n.geometry)
        if (Array.isArray(n.material)) n.material.forEach((m) => m && materiais.add(m))
        else if (n.material) materiais.add(n.material)
      })
    }
  }
  if (mats) {
    for (const m of Object.values(mats)) {
      if (m && typeof m.dispose === 'function') materiais.add(m)
    }
  }
  for (const g of geos) g.dispose?.()
  for (const m of materiais) m.dispose?.()
}

// Baú da casa do Porto das Velas (altura 0,55 m): usa bau.glb (nó Top_01... como tampa),
// fallback para bau-aberto.glb ou baú de madeira irregular se ambos faltarem.
// Tampa abre suavemente pela dobradiça de trás com brilho quente saindo de dentro.
import { BancoMalhas, criarQuadro, quadroEm, addTabua, addTubo } from '../../fase1/aldeia/base.js'
import { normalizarModelo } from './carregador.js'

const { sin, max, min, PI } = Math

function procurarTampa(raiz) {
  let exato = null
  let parecido = null
  raiz.traverse((n) => {
    if (!n.name) return
    if (!exato && /^top_?0?1/i.test(n.name)) exato = n
    else if (!parecido && /(^top|tampa|lid|cover)/i.test(n.name)) parecido = n
  })
  return exato || parecido
}

/** Fallback manual em madeira irregular (caso bau.glb e bau-aberto.glb não carreguem). */
function criarBauReserva(T, mats) {
  const grupo = new T.Group()
  grupo.name = 'bau-reserva'
  const q0 = criarQuadro(0, 0, 0)
  const bCorpo = new BancoMalhas()
  const bTampa = new BancoMalhas()

  // Caixa de tábuas irregulares (0,78 x 0,36 x 0,48 m)
  addTabua(bCorpo, 'madeira', quadroEm(q0, 0, 0.04, 0), 0.78, 0.08, 0.48, { segX: 3, rug: 0.008, seed: 1.1 })
  for (let i = 0; i < 3; i++) {
    const y = 0.11 + i * 0.095
    addTabua(bCorpo, 'tabua', quadroEm(q0, 0, y, 0.22), 0.78, 0.088, 0.05, { segX: 3, arqueia: 0.004, rug: 0.007, seed: 2 + i })
    addTabua(bCorpo, 'tabua', quadroEm(q0, 0, y, -0.22), 0.78, 0.088, 0.05, { segX: 3, arqueia: -0.004, rug: 0.007, seed: 5 + i })
    addTabua(bCorpo, 'madeira', quadroEm(q0, -0.37, y, 0, PI * 0.5), 0.44, 0.088, 0.05, { segX: 2, rug: 0.006, seed: 8 + i })
    addTabua(bCorpo, 'madeira', quadroEm(q0, 0.37, y, 0, PI * 0.5), 0.44, 0.088, 0.05, { segX: 2, rug: 0.006, seed: 11 + i })
  }
  for (const sx of [-0.30, 0.30]) {
    addTubo(bCorpo, 'ferroFosco', q0, [[sx, 0.02, 0.25], [sx, 0.36, 0.25]], 0.022, 6)
    addTubo(bCorpo, 'ferroFosco', q0, [[sx, 0.02, -0.25], [sx, 0.36, -0.25]], 0.022, 6)
  }

  // Tampa abaulada de tábuas irregulares (pivô na dobradiça de trás: y = 0,36, z = -0,24)
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) / 4 - 0.5) * 1.1
    const ly = 0.09 + Math.cos(a) * 0.09
    const lz = 0.24 + sin(a) * 0.21
    addTabua(bTampa, 'tabua', quadroEm(q0, 0, ly, lz, 0, a * 0.7, 0), 0.80, 0.055, 0.125, { segX: 3, rug: 0.007, seed: 16 + i })
  }

  const resCorpo = bCorpo.finalizar(T, mats)
  const resTampa = bTampa.finalizar(T, mats)
  const dobradica = new T.Group()
  dobradica.name = 'bau-dobradica'
  dobradica.position.set(0, 0.36, -0.24)
  dobradica.add(resTampa.grupo)
  grupo.add(resCorpo.grupo, dobradica)

  return { grupo, dobradica, largura: 0.80, profundidade: 0.50, yTampa: 0.36 }
}

/**
 * Monta o baú na origem (base y = 0, frente em +z, altura 0,55 m) com dobradiça traseira
 * e brilho quente interno animado por `atualizar(t, dt, bauAberto)`.
 */
export function montarBau(T, glbs, mats) {
  const ALTURA_BAU = 0.55
  let grupo
  let dobradica = null
  let largura = 0.78
  let profundidade = 0.48
  let yTampa = 0.36

  const modelo = glbs.bau || glbs.bauAberto
  if (modelo) {
    const norm = normalizarModelo(T, modelo, ALTURA_BAU, { nome: 'casa-bau', larguraEmX: true })
    grupo = norm.grupo
    largura = max(0.45, norm.tamanho.x)
    profundidade = max(0.32, norm.tamanho.z)

    // Procura o nó da tampa (Top_01...) e reparenta numa dobradiça exata na borda de trás (-z)
    const tampa = procurarTampa(grupo)
    if (tampa) {
      grupo.updateMatrixWorld(true)
      const boxTampa = new T.Box3().setFromObject(tampa)
      yTampa = boxTampa.min.y
      const zDobradica = boxTampa.min.z
      dobradica = new T.Group()
      dobradica.name = 'bau-dobradica'
      dobradica.position.set(0, yTampa, zDobradica)
      grupo.add(dobradica)
      grupo.updateMatrixWorld(true)
      dobradica.attach(tampa)
    } else if (glbs.bauAberto && modelo !== glbs.bauAberto) {
      // Se bau.glb não tiver nó de tampa separável, tenta usar bau-aberto como reserva
      const normRes = normalizarModelo(T, glbs.bauAberto, ALTURA_BAU, { nome: 'casa-bau' })
      grupo = normRes.grupo
      largura = max(0.45, normRes.tamanho.x)
      profundidade = max(0.32, normRes.tamanho.z)
      yTampa = ALTURA_BAU * 0.62
    }
  } else {
    const res = criarBauReserva(T, mats)
    grupo = res.grupo
    dobradica = res.dobradica
    largura = res.largura
    profundidade = res.profundidade
    yTampa = res.yTampa
  }

  // Brilho quente interno (núcleo + 3 planos suaves de luz subindo quando abre, sem clarão)
  const brilhoGrupo = new T.Group()
  brilhoGrupo.name = 'bau-brilho-interno'
  brilhoGrupo.position.set(0, max(0.18, yTampa - 0.03), 0)

  const geoMiolo = new T.PlaneGeometry(largura * 0.72, profundidade * 0.62)
  geoMiolo.rotateX(-PI * 0.5)
  const matMiolo = mats.brilhoBau.clone()
  const miolo = new T.Mesh(geoMiolo, matMiolo)
  brilhoGrupo.add(miolo)

  const geoFeixe = new T.PlaneGeometry(largura * 0.64, 0.58)
  geoFeixe.translate(0, 0.29, 0)
  const matFeixe = mats.brilhoBau.clone()
  for (let i = 0; i < 3; i++) {
    const f = new T.Mesh(geoFeixe, matFeixe)
    f.rotation.y = (i / 3) * PI
    brilhoGrupo.add(f)
  }
  brilhoGrupo.visible = false
  grupo.add(brilhoGrupo)

  let aberturaAtual = 0

  function atualizar(t = 0, dt = 0, bauAberto = 0) {
    const alvo = min(1, max(0, Number.isFinite(bauAberto) ? bauAberto : 0))
    const passo = dt > 0 ? min(1, dt * 8.0) : 1
    aberturaAtual += (alvo - aberturaAtual) * passo
    const a = aberturaAtual

    if (dobradica) {
      // Abre para trás (-z) pela dobradiça traseira (rotação negativa em X)
      dobradica.rotation.x = -a * 1.18
    }

    const vis = a > 0.02
    brilhoGrupo.visible = vis
    if (vis) {
      const pulso = 0.92 + sin(t * 2.6) * 0.08
      matMiolo.opacity = a * 0.62 * pulso
      matFeixe.opacity = a * 0.24 * pulso
      brilhoGrupo.scale.set(0.82 + a * 0.22, 0.35 + a * 0.75, 0.82 + a * 0.22)
    }
  }

  atualizar(0, 0, 0)

  return {
    grupo,
    tamanho: { x: largura, y: ALTURA_BAU, z: profundidade },
    atualizar,
    recursos: [geoMiolo, geoFeixe, matMiolo, matFeixe],
  }
}

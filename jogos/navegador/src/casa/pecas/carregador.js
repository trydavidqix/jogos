// Carregamento em paralelo dos GLBs de public/casa/ com normalização por Box3 e amostragem de piso.
// Se um modelo opcional falhar, avisa na consola e segue sem travar a página.

const { abs, max, min, PI } = Math

/** Lista de modelos da casa do Porto das Velas (chave -> nome do ficheiro). */
export const ARQUIVOS_CASA = {
  casa: 'casa.glb',
  bau: 'bau.glb',
  bauAberto: 'bau-aberto.glb',
  bancada: 'bancada.glb',
  fogao: 'fogao.glb',
  panela: 'panela.glb',
  peixe: '../mapa/acervo/cardume.glb',
  frutas: 'frutas.glb',
  carne: 'carne.glb',
  utensilios: 'utensilios.glb',
  vaso: 'vaso.glb',
}

/** Carrega um único GLB via GLTFLoader.loadAsync (ou fallback com load). */
function carregarUm(loader, url) {
  if (typeof loader.loadAsync === 'function') return loader.loadAsync(url)
  return new Promise((resolve, reject) => loader.load(url, resolve, undefined, reject))
}

/** Carrega todos os modelos em paralelo. Opcionais que falharem retornam null com console.warn. */
export async function carregarGlbsCasa(GLTFLoader, base = '/casa/', sem = []) {
  const prefixo = base.endsWith('/') ? base : `${base}/`
  const loader = new GLTFLoader()
  const entradas = Object.entries(ARQUIVOS_CASA).filter(([chave]) => !sem.includes(chave))

  const resultados = await Promise.all(
    entradas.map(async ([chave, arquivo]) => {
      const url = `${prefixo}${arquivo}`
      try {
        const gltf = await carregarUm(loader, url)
        return [chave, gltf?.scene ?? null]
      } catch (erro) {
        if (chave === 'casa') {
          console.warn(`[casa] Falha ao carregar modelo principal ${url}:`, erro)
        } else {
          console.warn(`[casa] Modelo opcional indisponível (${url}), seguindo sem ele:`, erro)
        }
        return [chave, null]
      }
    }),
  )

  return Object.fromEntries(resultados)
}

/**
 * Mede o modelo com Box3 após atualizar matrizes, ajusta proporcionalmente para `alturaAlvo`
 * (ou maior dimensão se `porMaior` for true), centra em X/Z e assenta a base em y = 0.
 */
export function normalizarModelo(T, obj, alturaAlvo, opt = {}) {
  const grupo = new T.Group()
  grupo.name = opt.nome || obj.name || 'modelo-normalizado'
  const filho = opt.clonar ? obj.clone(true) : obj

  // Se o nó veio de dentro de um GLB multi-objeto (ex.: frutas/utensílios), preserva a orientação de mundo (Z-up -> Y-up)
  if (opt.clonar && obj.parent) {
    obj.updateWorldMatrix(true, false)
    const qW = new T.Quaternion()
    const sW = new T.Vector3()
    obj.getWorldQuaternion(qW)
    obj.getWorldScale(sW)
    filho.position.set(0, 0, 0)
    filho.quaternion.copy(qW)
    filho.scale.copy(sW)
  }

  if (opt.rotY) filho.rotation.y += opt.rotY
  if (opt.rotX) filho.rotation.x += opt.rotX
  if (opt.rotZ) filho.rotation.z += opt.rotZ

  grupo.add(filho)
  grupo.updateMatrixWorld(true)

  const box0 = new T.Box3().setFromObject(filho)
  const tam0 = new T.Vector3()
  const cen0 = new T.Vector3()
  box0.getSize(tam0)
  box0.getCenter(cen0)

  const ref = opt.porMaior ? max(tam0.x, tam0.y, tam0.z) : tam0.y
  const fator = ref > 1e-5 && Number.isFinite(alturaAlvo) && alturaAlvo > 0 ? alturaAlvo / ref : 1

  filho.scale.multiplyScalar(fator)
  grupo.updateMatrixWorld(true)

  const box1 = new T.Box3().setFromObject(filho)
  const cen1 = new T.Vector3()
  const tam1 = new T.Vector3()
  box1.getCenter(cen1)
  box1.getSize(tam1)

  // Se pedido `larguraEmX`, gira 90 graus para deixar o lado mais comprido alinhado em X (ex.: baú/bancada)
  if (opt.larguraEmX && tam1.z > tam1.x * 1.08) {
    filho.rotation.y += PI * 0.5
    grupo.updateMatrixWorld(true)
    box1.setFromObject(filho)
    box1.getCenter(cen1)
    box1.getSize(tam1)
  }

  filho.position.x -= cen1.x
  filho.position.z -= cen1.z
  filho.position.y -= box1.min.y
  grupo.updateMatrixWorld(true)

  const boxFinal = new T.Box3().setFromObject(grupo)
  const tamanho = new T.Vector3()
  boxFinal.getSize(tamanho)

  return { grupo, filho, box: boxFinal, tamanho }
}

/**
 * Amostra a altura real do piso de `casaRaiz` em (x, z) usando Raycaster de cima para baixo,
 * começando abaixo do teto (`yEsperado + folgaCima`). Se não acertar na faixa esperada, usa `yEsperado`.
 */
export function criarAmostradorPiso(T, casaRaiz) {
  const malhas = []
  if (casaRaiz) {
    casaRaiz.updateMatrixWorld(true)
    casaRaiz.traverse((n) => {
      if (n.isMesh && n.visible && n.name !== 'Object_6') malhas.push(n)
    })
  }
  const ray = new T.Raycaster()
  const orig = new T.Vector3()
  const dir = new T.Vector3(0, -1, 0)

  return function amostrarPiso(x, z, yEsperado, tol = 0.45, folgaCima = 1.35) {
    if (!malhas.length) return yEsperado
    orig.set(x, yEsperado + folgaCima, z)
    ray.set(orig, dir)
    ray.near = 0.05
    ray.far = folgaCima + tol + 0.6
    const hits = ray.intersectObjects(malhas, false)
    for (let i = 0; i < hits.length; i++) {
      const y = hits[i].point.y
      if (abs(y - yEsperado) <= tol) return y
    }
    return yEsperado
  }
}

/**
 * Amostra a superfície superior de um móvel/objeto (ex.: tampo do fogão para assentar a panela)
 * usando Raycaster local no espaço de mundo.
 */
export function amostrarTopoObjeto(T, obj, x, z, yMin, yMax, yFallback) {
  if (!obj) return yFallback
  obj.updateMatrixWorld(true)
  const ray = new T.Raycaster(new T.Vector3(x, yMax + 0.5, z), new T.Vector3(0, -1, 0), 0.01, (yMax - yMin) + 1.0)
  const hits = ray.intersectObject(obj, true)
  for (let i = 0; i < hits.length; i++) {
    const y = hits[i].point.y
    if (y >= yMin && y <= yMax) return y
  }
  return yFallback
}

/** Coleta os nós de primeiro nível com malha de um pacote multi-objeto (ex.: frutas.glb, utensilios.glb). */
export function extrairNosComMalha(raiz) {
  if (!raiz) return []
  const nos = []
  const temMalha = (n) => {
    if (n.isMesh) return true
    for (let i = 0; i < n.children.length; i++) {
      if (temMalha(n.children[i])) return true
    }
    return false
  }

  // Se a cena só tem um nó raiz embrulhando tudo (ex.: Sketchfab_model / RootNode), desce até achar vários filhos
  let atual = raiz
  for (let prof = 0; prof < 5; prof++) {
    const validos = atual.children.filter(temMalha)
    if (validos.length > 1) {
      nos.push(...validos)
      return nos
    }
    if (validos.length === 1 && !validos[0].isMesh) {
      atual = validos[0]
    } else {
      break
    }
  }

  // Fallback: coleta cada malha individual
  raiz.traverse((n) => {
    if (n.isMesh) nos.push(n)
  })
  return nos
}

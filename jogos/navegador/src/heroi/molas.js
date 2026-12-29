import { MathUtils, Quaternion, Vector3 } from 'three'

const PASSO = 1 / 120
const MAX_PASSOS = 12
const Y = new Vector3(0, 1, 0)
const NEUTRO = {}
const { clamp, degToRad } = MathUtils
const respostaX = 1 - Math.exp(-12 * PASSO)
const respostaZ = 1 - Math.exp(-11 * PASSO)

// Rigidez em s⁻² e amortecimento em s⁻¹ para uma partícula de massa unitária.
function parametros(graus, rigidez, amortecimento) {
  const limite = degToRad(graus)
  return { limite, rigidez, amortecimento, inicio: Math.cos(limite * 0.7) }
}

// O vento da corrida empurra o cabelo para tras: radianos de desvio por m/s.
const cabelo = { ...parametros(26, 210, 14), vento: 0.055, inercia: 0.4 }
const aba = parametros(7, 900, 32)
const roupa = parametros(12, 480, 21)
const orelha = parametros(5, 1500, 34)

function criarPendulo(osso) {
  const nome = osso.name
  // Colete, barra e eventuais molas sem grupo específico usam o ajuste de roupa.
  const grupo = nome.startsWith('mola_cabelo') ? cabelo : nome.startsWith('mola_aba') ? aba : nome.startsWith('mola_orelha') ? orelha : roupa
  const comprimento = osso.userData.comprimento
  return {
    osso, grupo,
    tamanho: 0,
    comprimento: Number.isFinite(comprimento) && comprimento > 0
      ? comprimento : osso.children[0]?.position.length() || 0.08,
    repouso: osso.quaternion.clone(),
    oscilacao: new Quaternion(),
    baseAnterior: new Quaternion(),
    pivoAnterior: new Vector3(),
    pivoSimulado: new Vector3(),
    cauda: new Vector3(),
    velocidade: new Vector3(),
    rajada: 0,
    fase: [...nome].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 97, 7) / 97,
  }
}

/** Aplicar após o mixer e o olhar. O chamador aplica as inclinações e escala Y por 1 + achata. */
export function criarMolas(modelo, { intensidade = 1 } = {}) {
  const ganho = Number.isFinite(intensidade) ? Math.max(0, intensidade) : 1
  const molas = []
  modelo.traverse(o => {
    if (o.isBone && o.name.startsWith('mola_')) molas.push(criarPendulo(o))
  })

  const corpo = { inclinaX: 0, inclinaZ: 0, achata: 0 }
  let ativo = true
  const estado = { sobra: 0, velocidadeMedia: 0, impulso: 0, impacto: 0, escalaAnterior: 1, razao: 1 }
  const fracoes = new Float64Array(MAX_PASSOS)
  const raiz = new Vector3(), raizAnterior = new Vector3(), escala = new Vector3()
  const pivo = new Vector3(), deslocamento = new Vector3(), ponta = new Vector3()
  const base = new Quaternion(), orientacao = new Quaternion(), inversa = new Quaternion()

  function lerRaiz() {
    modelo.updateWorldMatrix(true, false)
    raiz.setFromMatrixPosition(modelo.matrixWorld)
    return escala.setFromMatrixColumn(modelo.matrixWorld, 0).length() || 1
  }

  function lerPose(m) {
    // A travessia coloca os pais primeiro. Uma mola filha já vê a oscilação do pai.
    m.osso.quaternion.copy(m.repouso)
    m.osso.updateWorldMatrix(true, false)
    m.osso.matrixWorld.decompose(pivo, base, escala)
    base.normalize()
    m.tamanho = m.comprimento * escala.y
  }

  function reiniciar(m) {
    m.pivoAnterior.copy(pivo)
    m.pivoSimulado.copy(pivo)
    m.baseAnterior.copy(base)
    m.cauda.copy(Y).applyQuaternion(base).multiplyScalar(m.tamanho)
    m.velocidade.set(0, 0, 0)
    m.rajada = 0
    m.oscilacao.identity()
  }

  function repor() {
    if (!ativo) return
    estado.sobra = estado.velocidadeMedia = estado.impulso = estado.impacto = 0
    corpo.inclinaX = corpo.inclinaZ = corpo.achata = 0
    estado.escalaAnterior = lerRaiz()
    raizAnterior.copy(raiz)
    for (let i = 0; i < molas.length; i++) {
      const m = molas[i]
      lerPose(m)
      reiniciar(m)
    }
  }

  function interpolar(m, indice) {
    const fracao = fracoes[indice]
    orientacao.slerpQuaternions(m.baseAnterior, base, fracao)
    deslocamento.lerpVectors(m.pivoAnterior, pivo, fracao).sub(m.pivoSimulado)
    m.pivoSimulado.add(deslocamento)
  }

  function gravarOscilacao(m) {
    const q = m.oscilacao.setFromUnitVectors(Y, ponta)
    if (ganho === 1 || q.w >= 1) return
    // O ganho altera só a pose exibida, sem injetar energia no pêndulo.
    const metade = Math.acos(q.w)
    const ajustada = Math.min(metade * ganho, m.grupo.limite / 2)
    const fator = Math.sin(ajustada) / Math.sin(metade)
    q.set(q.x * fator, 0, q.z * fator, Math.cos(ajustada))
  }

  function simular(m, ultimo) {
    const { cauda, velocidade, grupo, tamanho } = m
    if (grupo.vento) {
      // Rajadas suaves, com fase propria em cada madeixa. Satura para o salto nao colar o cabelo ao limite.
      m.rajada += PASSO * (5 + m.fase)
      const rapidez = deslocamento.length() / PASSO, sopro = 1 + 0.45 * Math.sin(m.rajada * 2.3 + m.fase * 4) * Math.sin(m.rajada + m.fase)
      velocidade.addScaledVector(deslocamento, -grupo.vento * grupo.rigidez * tamanho * sopro / (1 + rapidez * 0.12))
      deslocamento.multiplyScalar(grupo.inercia) // madeixas curtas sentiam cada passo a dobrar
    }
    // Cauda relativa ao pivô, com eixos e velocidade absolutos no mundo.
    // Amortecer só a velocidade relativa evita arrasto ao andar em linha reta.
    ponta.copy(Y).applyQuaternion(orientacao).multiplyScalar(tamanho).sub(cauda)
    velocidade.multiplyScalar(1 - grupo.amortecimento * PASSO)
      .addScaledVector(deslocamento, grupo.amortecimento)
      .addScaledVector(ponta, grupo.rigidez * PASSO)
    velocidade.y -= 0.55 * PASSO
    ponta.copy(cauda).addScaledVector(velocidade, PASSO).sub(deslocamento)
    ponta.applyQuaternion(inversa.copy(orientacao).invert()).normalize()

    // Cone local de +Y. A partir de 70% do ângulo, comprime o excesso
    // continuamente até o limite, sem uma parada brusca na borda.
    if (ponta.y < grupo.inicio) {
      const lateral = Math.sqrt(ponta.x * ponta.x + ponta.z * ponta.z)
      if (lateral > 1e-10) {
        const faixa = grupo.limite * 0.3
        const excesso = Math.atan2(lateral, ponta.y) - (grupo.limite - faixa)
        const limitado = grupo.limite - faixa / (1 + excesso / faixa)
        const fator = Math.sin(limitado) / lateral
        ponta.set(ponta.x * fator, Math.cos(limitado), ponta.z * fator)
      } else {
        ponta.copy(Y)
      }
    }
    if (ultimo) gravarOscilacao(m)
    ponta.applyQuaternion(orientacao).multiplyScalar(tamanho)
    velocidade.subVectors(ponta, cauda).add(deslocamento).multiplyScalar(1 / PASSO)
    cauda.copy(ponta)
  }

  function atualizarOsso(m, passos) {
    lerPose(m)
    const { razao } = estado
    if (razao !== 1) {
      // Crescer ao redor da raiz não é uma aceleração do pivô.
      m.pivoAnterior.sub(raizAnterior).multiplyScalar(razao).add(raizAnterior)
      m.pivoSimulado.sub(raizAnterior).multiplyScalar(razao).add(raizAnterior)
      m.cauda.multiplyScalar(razao)
    }
    if (pivo.distanceToSquared(m.pivoAnterior) > 0.25) {
      reiniciar(m)
      return
    }
    for (let j = 0; j < passos; j++) {
      interpolar(m, j)
      simular(m, j === passos - 1)
    }
    m.pivoAnterior.copy(pivo)
    m.baseAnterior.copy(base)
    m.osso.quaternion.multiply(m.oscilacao)
  }

  function atualizar(dt, { velocidade = 0, giro = 0, noChao = true, vy = 0, aterrou = 0 } = NEUTRO) {
    if (!ativo) return corpo
    if (ganho === 0) {
      for (let i = 0; i < molas.length; i++) molas[i].osso.quaternion.copy(molas[i].repouso)
      return corpo
    }
    dt = Number.isFinite(dt) ? clamp(dt, 0, MAX_PASSOS * PASSO) : 0
    const escalaAtual = lerRaiz()
    if (raiz.distanceToSquared(raizAnterior) > 0.25) {
      repor()
      estado.velocidadeMedia = velocidade
      return corpo
    }

    // Os instantes de amostragem dentro do quadro são os mesmos para todos os ossos.
    const passos = Math.min(MAX_PASSOS, Math.floor((estado.sobra + dt + 1e-12) / PASSO))
    for (let j = 0; j < passos; j++) {
      fracoes[j] = Math.min(1, ((j + 1) * PASSO - estado.sobra) / dt)
    }
    estado.sobra = Math.max(0, estado.sobra + dt - passos * PASSO)
    estado.razao = escalaAtual / estado.escalaAnterior
    for (let i = 0; i < molas.length; i++) atualizarOsso(molas[i], passos)
    raizAnterior.copy(raiz)
    estado.escalaAnterior = escalaAtual

    // Frente em +Z. Giro positivo leva a +X, portanto o corpo gira em -Z.
    const curva = clamp(-0.024 * giro * velocidade * ganho, -0.16, 0.16)
    const estica = noChao ? 0 : clamp(vy * 0.018 * ganho, 0, 0.065)
    estado.impacto = Math.max(estado.impacto, aterrou)
    for (let i = 0; i < passos; i++) {
      // Diferença para a média exponencial = aceleração filtrada, sem dividir por dt.
      estado.velocidadeMedia += (velocidade - estado.velocidadeMedia) * respostaX
      const alvo = clamp((velocidade - estado.velocidadeMedia) * .075 * ganho, -.12, .12)
      corpo.inclinaX += (alvo - corpo.inclinaX) * respostaZ
      corpo.inclinaZ += (curva - corpo.inclinaZ) * respostaZ
      if (estado.impacto > 0) {
        corpo.achata = Math.min(0, corpo.achata)
        estado.impulso = -Math.min(3.5, estado.impacto * 0.7 * ganho)
        estado.impacto = 0
      }
      estado.impulso += ((estica - corpo.achata) * 360 - estado.impulso * 17) * PASSO
      corpo.achata = clamp(corpo.achata + estado.impulso * PASSO, -0.10, 0.08)
    }
    return corpo
  }

  function desligar() {
    repor()
    ativo = false
    molas.length = 0
  }

  repor()
  return { atualizar, repor, desligar }
}

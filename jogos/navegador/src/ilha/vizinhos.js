// Os pedidos locais escolhem casas. O último pedido de cada recém-chegado
// depende de onde o outro vai ficar, não de onde estava na jogada passada.
const pedido = (id, texto, pista, vale) => ({ id, texto, pista, vale })
const mar = pedido('mar', 'Quero molhar o pé da janela.', 'Procure água bem ao lado.', a => a.mar)
const seco = pedido('seco', 'Nem dois pulos podem dar no mar.', 'Preciso de terra por dois passos para cada lado.', a => a.seco)
const lampiao = pedido('lampiao', 'Quero uma estrela acesa na calçada.', 'Quem ilumina a porta à noite?', a => a.tem(6))
const flores = pedido('flores', 'Quero um jardim que faça atchim!', 'Plante algo perfumado ao lado.', a => a.tem(3))
const horta = pedido('horta', 'Gosto de colher a sopa na porta.', 'Onde cresce o almoço?', a => a.tem(4))
const arvores = pedido('arvores', 'Quero um galho de cada lado do bico.', 'Duas árvores junto de casa fazem sombra.', a => a.arvores >= 2)
const palavras = ['', 'um', 'dois', 'três', 'quatro']
function baixa(n) {
  return pedido('maximo', n === 1 ? 'Escada? Minhas patas tiraram férias.' : 'Depois do segundo andar, dá preguiça.',
    'Até ' + palavras[n] + (n === 1 ? ' andar.' : ' andares.'), a => a.altura <= n)
}
function alta(n) {
  return pedido('minimo', n === 3 ? 'Do terceiro andar pra cima, eu canto!' : 'Só abro as asas lá do quarto andar pra cima.',
    'Quero pelo menos ' + palavras[n] + ' andares.', a => a.altura >= n)
}
const perto = (quem, nome) => ({ quem, perto: true, id: 'perto',
  texto: 'Quero ouvir ' + nome + ' espirrar.', pista: 'No máximo dois passos até ' + nome + '.' })
const longe = (quem, nome) => ({ quem, perto: false, id: 'longe',
  texto: 'Que ronco! Bem longe d' + nome + '!', pista: 'Deixe pelo menos seis passos até ' + nome + '.' })

export function criarVizinhos(semente) {
  let s = Math.imul(semente ^ 0x9e3779b9, 0x45d9f3b)
  const uma = (a, b) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s >>> 31 ? a : b
  }
  return [
    ['lontra', mar, baixa(uma(1, 2))],
    ['coruja', seco, uma(arvores, lampiao)],
    ['tatu', seco, baixa(uma(1, 2)), uma(horta, flores)],
    ['gaivota', mar, alta(uma(3, 4)),
      pedido('alta', 'Quero ver cada telhado ao lado lá de cima!', 'Meu telhado precisa ganhar de todos ao lado.', a => a.maior)],
    ['cabra', seco,
      pedido('turma', 'Quero um trio de portas pra bater.', 'Três ou mais casas encostadas.', a => a.casas >= 3),
      pedido('unica', 'Se copiarem minha tinta, eu berro!', 'Confira a cor das casas ao lado.', a => !a.igual),
      perto(2, 'o tatu')],
    ['sapo', mar, uma(lampiao, flores), perto(0, 'a lontra')],
    ['gato', mar,
      pedido('farol', 'Quero caçar a luz que gira no mar.', 'Fique a até dois passos do farol.', a => a.farol),
      longe(3, 'a gaivota')],
    ['urso', seco,
      pedido('sossego', 'Meu ronco sacode as casas coladas.', 'Deixe os lados sem casas.', a => !a.casas),
      pedido('pomar', 'Se cair uma maçã, quero pegar!', 'O pomar fica a até dois passos.', a => a.pomar),
      perto(1, 'a coruja')],
  ].map(([id, ...pedidos]) => ({ id, pedidos, par: pedidos.find(p => p.quem != null) }))
}

function distancia(c, v, n) {
  return Math.abs(c % n - v % n) + Math.abs(Math.floor(c / n) - Math.floor(v / n))
}

function combina(p, c, casas, n) {
  const vizinho = casas[p.quem]
  return vizinho >= 0 && vizinho !== c &&
    (p.perto ? distancia(c, vizinho, n) <= 2 : distancia(c, vizinho, n) >= 6)
}

function examinar(ilha, lados, n) {
  const { terra, alto, cor, coisa } = ilha
  const perto = { farol: new Set(), pomar: new Set() }
  for (const { id, celulas } of ilha.especiais) {
    if (!perto[id]) continue
    for (const a of celulas) for (const v of lados[a]) {
      perto[id].add(v)
      for (const u of lados[v]) perto[id].add(u)
    }
  }
  const casas = []
  for (let c = 0; c < alto.length; c++) {
    if (!alto[c]) continue
    const a = { c, altura: alto[c], casas: 0, arvores: 0, igual: false, maior: true,
      mar: false, seco: !!terra[c], tem: q => lados[c].some(v => coisa[v] === q),
      farol: perto.farol.has(c), pomar: perto.pomar.has(c) }
    for (const v of lados[c]) {
      if (!terra[v]) a.mar = true
      if (a.seco && (!terra[v] || lados[v].some(u => !terra[u]))) a.seco = false
      if (coisa[v] === 1) a.arvores++
      if (alto[v]) {
        a.casas++
        if (cor[v] === cor[c]) a.igual = true
        if (alto[v] >= alto[c]) a.maior = false
      }
    }
    casas.push(a)
  }
  return casas
}

// Mar e interior não compartilham candidatos. Em cada grupo de quatro,
// tentamos os endereços antigos primeiro. Uma casa a mais vale mais que
// preservar todas as anteriores. O teto corta ramos que só dariam empate.
function distribuir(ordem, moradores, opcoes, antigas, casas, n) {
  const teto = [0,0,0,0,0]
  for (let i = 3; i >= 0; i--) {
    const k = ordem[i], vagas = opcoes[k]
    teto[i] = teto[i + 1] + (vagas.length ? 5 + Number(vagas[0] === antigas[k]) : 0)
  }
  let melhor = -1, final
  function tentar(i, pontos) {
    if (pontos + teto[i] <= melhor) return
    if (i === 4) {
      melhor = pontos
      final = casas.slice()
      return
    }
    const k = ordem[i], p = moradores[k].par
    if (!p || casas[p.quem] >= 0) for (const c of opcoes[k]) {
      if (casas.includes(c) || (p && !combina(p, c, casas, n))) continue
      casas[k] = c
      tentar(i + 1, pontos + 5 + Number(c === antigas[k]))
      casas[k] = -1
      if (pontos + teto[i] <= melhor) return
    }
    tentar(i + 1, pontos)
  }
  tentar(0, 0)
  for (const k of ordem) casas[k] = final[k]
}

export function acomodar(ilha, lados, n) {
  const { moradores, vizinhos } = ilha
  const casas = examinar(ilha, lados, n)
  const antigas = vizinhos.map(v => v.casa)
  const opcoes = moradores.map(({ pedidos }, k) => {
    const vagas = []
    for (const a of casas) if (pedidos.every(p => !p.vale || p.vale(a))) {
      if (a.c === antigas[k]) vagas.unshift(a.c)
      else vagas.push(a.c)
    }
    return vagas
  })
  let quantos = Math.max(1, vizinhos.filter(v => v.chegou).length)
  const enderecos = Array(8).fill(-1)
  while (true) {
    const vagas = opcoes.map((v, k) => k < quantos ? v : [])
    enderecos.fill(-1)
    distribuir([0,5,3,6], moradores, vagas, antigas, enderecos, n)
    distribuir([1,7,2,4], moradores, vagas, antigas, enderecos, n)
    if (quantos === 8 || enderecos.indexOf(-1) < quantos) break
    quantos++
  }
  return moradores.map(({ id, pedidos }, k) => {
    const casa = enderecos[k], chegou = k < quantos
    let candidata = -1, pontos = -1
    const vale = (p, a) => p.vale ? p.vale(a) : combina(p, a.c, enderecos, n)
    for (const a of casas) {
      if (casa !== -1 && a.c !== casa) continue
      let total = 0
      for (const p of pedidos) if (vale(p, a)) total++
      if (total > pontos) { pontos = total; candidata = a.c }
      if (total === pedidos.length) break
    }
    moradores[k].candidata = candidata
    const a = casas.find(v => v.c === candidata)
    return { id, chegou, casa, contente: casa !== -1,
      pedidos: pedidos.map(p => ({ id: p.id, texto: p.texto, certo: !!a && vale(p, a) })) }
  })
}

export function dicaPara(ilha, id, nivel, n) {
  const k = ilha.vizinhos.findIndex(v => v.id === id)
  if (k < 0) return null
  const v = ilha.vizinhos[k], m = ilha.moradores[k]
  const falta = v.pedidos.findIndex(p => !p.certo)
  let texto = v.contente ? 'Já estou em casa!' : falta < 0 ? 'Falta outra casa assim.' : m.pedidos[falta].pista
  const c = m.candidata < 0 ? ilha.terra.indexOf(1) : m.candidata
  if (nivel >= 2 && !v.contente && ilha.alto[c]) texto = 'Uma das suas casas quase serve. ' + texto
  return nivel >= 3 ? { texto, celula: c } : { texto }
}


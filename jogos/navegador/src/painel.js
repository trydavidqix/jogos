const hexValido = valor => typeof valor === 'string' && /^#[0-9a-f]{6}$/i.test(valor)

function lerCores(chaveCores) {
  try {
    const dados = JSON.parse(localStorage.getItem(chaveCores))
    if (dados && typeof dados === 'object' && !Array.isArray(dados)) return dados
  } catch {
    // Dados corrompidos ou armazenamento bloqueado.
  }
  return {}
}

function salvarCores(chaveCores, cores) {
  try {
    if (cores) localStorage.setItem(chaveCores, JSON.stringify(cores))
    else localStorage.removeItem(chaveCores)
  } catch {
    // As escolhas continuam valendo nesta sessão.
  }
}

function elemento(tag, classe, texto = '') {
  const el = document.createElement(tag)
  el.className = classe
  el.textContent = texto
  return el
}

function criarIdades(conteudo, idades, aoIdade, botao) {
  const secao = elemento('section', 'heroi-idades')
  const opcoes = elemento('div', 'heroi-faixas')
  const botoes = new Map()
  for (const { id, nome, anos } of idades) {
    const opcao = botao('heroi-idade', nome + ' ', () => aoIdade(id))
    opcao.append(elemento('span', '', anos + ' anos'))
    opcao.setAttribute('aria-pressed', 'false')
    botoes.set(id, opcao)
    opcoes.append(opcao)
  }

  const barra = elemento('div', 'heroi-xp')
  barra.setAttribute('role', 'progressbar')
  barra.setAttribute('aria-label', 'Experiência do herói')
  const trilho = elemento('div', 'heroi-trilho')
  const preenchimento = elemento('div', 'heroi-progresso')
  const texto = elemento('span', '')
  trilho.append(preenchimento)
  barra.append(trilho, texto)
  secao.append(elemento('h2', '', 'Idade'), opcoes, barra)
  conteudo.append(secao)

  return function definirProgresso({ xp, idade, de, ate, fracao }) {
    for (const [id, opcao] of botoes) {
      opcao.setAttribute('aria-pressed', String(id === idade))
    }
    texto.textContent = ate === null ? 'XP máximo' : `XP ${xp} / ${ate}`
    preenchimento.style.width = fracao * 100 + '%'
    barra.setAttribute('aria-valuemin', ate === null ? 0 : de)
    barra.setAttribute('aria-valuemax', ate ?? xp)
    barra.setAttribute('aria-valuenow', xp)
    barra.setAttribute('aria-valuetext', texto.textContent)
  }
}

export function criarPainel(raiz, {
  cores, acoes = [], idades = [], aoMudarCor, aoAgir, aoIdade,
  chaveCores = 'heroi-cores-v2', recolhido,
}) {
  const eventos = new AbortController()
  const { signal } = eventos
  const painel = elemento('aside', 'painel-heroi')
  painel.setAttribute('aria-label', 'Personalização do herói')
  const conteudo = elemento('div', 'heroi-conteudo')
  const campos = new Map()

  function botao(classe, texto, aoClicar) {
    const el = elemento('button', classe, texto)
    el.type = 'button'
    el.addEventListener('click', aoClicar, { signal })
    return el
  }

  const alternar = botao('heroi-titulo', 'Meu herói', () => {
    conteudo.hidden = !conteudo.hidden
    alternar.setAttribute('aria-expanded', String(!conteudo.hidden))
  })
  conteudo.hidden = recolhido ?? window.matchMedia?.('(max-width: 720px)').matches ?? false
  alternar.setAttribute('aria-expanded', String(!conteudo.hidden))
  painel.append(alternar, conteudo)

  const definirProgresso = idades.length ? criarIdades(conteudo, idades, aoIdade, botao) : () => {}

  if (acoes.length) {
    const barra = elemento('div', 'heroi-acoes')
    for (const { id, nome } of acoes) {
      barra.append(botao('heroi-acao', nome, () => aoAgir(id)))
    }
    conteudo.append(barra)
  }

  const cabecalho = elemento('div', 'heroi-cores')
  cabecalho.append(elemento('h2', '', 'Cores'), botao('heroi-repor', 'Repor', repor))
  conteudo.append(cabecalho)

  function mostrar(chave, hex) {
    const campo = campos.get(chave)
    if (!campo || !hexValido(hex)) return
    campo.seletor.value = hex
    campo.valor = campo.seletor.value
    for (const amostra of campo.amostras) {
      amostra.setAttribute('aria-pressed', String(amostra.value === campo.valor))
    }
  }

  function escolher(chave, hex) {
    if (!hexValido(hex) || campos.get(chave).valor === hex) return
    mostrar(chave, hex)
    const valores = Array.from(campos, ([id, campo]) => [id, campo.valor])
    salvarCores(chaveCores, Object.fromEntries(valores))
    aoMudarCor(chave, hex)
  }

  function repor() {
    salvarCores(chaveCores, null)
    for (const [chave, campo] of campos) {
      mostrar(chave, campo.inicial)
      aoMudarCor(chave, campo.inicial)
    }
  }

  function definir(cores) {
    for (const { chave, valor } of cores) mostrar(chave, valor)
  }

  const salvas = lerCores(chaveCores)
  for (const { chave, nome, valor, amostras } of cores) {
    const grupo = elemento('fieldset', 'heroi-grupo')
    const opcoes = elemento('div', 'heroi-opcoes')
    grupo.append(elemento('legend', '', nome), opcoes)
    const botoes = []
    for (const hex of amostras.filter(hexValido)) {
      const amostra = botao('heroi-amostra', '', () => escolher(chave, amostra.value))
      amostra.value = hex.toLowerCase()
      amostra.style.setProperty('--cor', hex)
      amostra.setAttribute('aria-label', nome + ' ' + hex)
      botoes.push(amostra)
      opcoes.append(amostra)
    }

    const seletor = elemento('input', 'heroi-livre')
    seletor.type = 'color'
    seletor.setAttribute('aria-label', 'Escolher outra cor para ' + nome)
    const selecionar = () => escolher(chave, seletor.value)
    seletor.addEventListener('input', selecionar, { signal })
    seletor.addEventListener('change', selecionar, { signal })
    opcoes.append(seletor)
    conteudo.append(grupo)

    const inicial = hexValido(valor) ? valor.toLowerCase() : '#000000'
    const salva = salvas[chave]
    const atual = hexValido(salva) ? salva.toLowerCase() : inicial
    campos.set(chave, { seletor, amostras: botoes, inicial })
    mostrar(chave, atual)
    if (hexValido(salva)) aoMudarCor(chave, atual)
  }
  raiz.append(painel)

  function desligar() {
    eventos.abort()
    painel.remove()
  }

  return {
    definir, definirProgresso, desligar,
    get recolhido() { return conteudo.hidden },
  }
}

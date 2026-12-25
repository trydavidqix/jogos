import { N, CELULA } from '../ilha/regras.js'

export const TERRAS = ['prado','outono','neve','deserto','vulcao','cristal']
export const RECURSOS = ['madeira','pedra','fruta','peixe','trigo','brasa','cristal']
export const CONSTRUCOES = ['poco','fogueira','caminho','armazem','cabana']
export const MELHORIAS = {
  prado: ['passos','bracos'], outono: ['pomar','colheita'], neve: ['porao','treno'],
  deserto: ['madrugar','mutirao'], vulcao: ['forja','calor'], cristal: ['eco','prisma'],
}
export const ETAPAS = [
  { madeira:8, pedra:8, fruta:6 }, { madeira:10, pedra:8, fruta:10 },
  { madeira:10, pedra:12, peixe:10 }, { pedra:12, fruta:10, trigo:12 },
  { madeira:14, peixe:12, brasa:12 }, { trigo:14, brasa:12, cristal:14 },
]

const terra = (nome, adivinha, segredo, ...dicas) => ({ nome, adivinha, segredo, dicas })
const melhoria = (nome, efeito) => ({ nome, efeito })
export const TEXTOS = {
  terras: {
    prado: terra('Prado', 'Já estamos em casa!', 'O farol sonha em tocar o céu.',
      'O que dá para colher com a mão?', 'Um ajudante leva tudo ao armazém.', 'Mude o ofício na cabana quando precisar.'),
    outono: terra('Outono', 'Uma já teve folhas. A outra pula no lago se você jogar de lado.',
      'Meu pomar tem sede e detesta ronco.',
      'O que traz água para as raízes?', 'Até um vizinho de canto faz barulho.',
      'Poço ao lado, até na diagonal. Afaste cabanas e armazéns.'),
    neve: terra('Neve', 'Traga o que vira lenha e o lanche com casca que cresce no galho.',
      'O lago tirou um cochilo debaixo do gelo.',
      'O que derrete a coberta do lago?', 'O calor também chega pelos cantos.',
      'A fogueira aquece até dois passos, mesmo na diagonal.'),
    deserto: terra('Deserto', 'Um dorme no fundo do rio. O outro nada por cima dele e tem escamas.',
      'A água sabe correr, mas esqueceu como virar.',
      'Olhe ao longo das fileiras.', 'O que faz sombra entre a água e a espiga?',
      'Alinhe poço e espiga sem nada no meio. Caminho pode.'),
    vulcao: terra('Vulcão', 'Quero pão antes de ser farinha, um doce do pomar e um nadador de escamas.',
      'Para acordar o calor, primeiro esfrie a cabeça.',
      'Quem traz água bem de perto?', 'Não vale encostar só a pontinha.',
      'Poço de lado. Deixe as fogueiras a mais de três passos.'),
    cristal: terra('Cristal', 'Um carvão que ainda pisca, o tronco que o alimenta e o grão que vira pão.',
      'Dois fachos fazem uma cruz. O brilho passa para o par.',
      'De onde pode vir a luz?', 'Um facho vem de lado e outro de cima ou de baixo.',
      'Alinhe duas fogueiras sem bloqueios. O vizinho de lado pega o brilho também.'),
  },
  melhorias: {
    passos: melhoria('Passos ligeiros','Os ajudantes andam 35% mais rápido.'),
    bracos: melhoria('Braços fortes','Levam dois por vez e andam 15% mais devagar.'),
    pomar: melhoria('Pomar','As fontes voltam em 11 segundos.'),
    colheita: melhoria('Colheita','Cada coleta à mão rende três.'),
    porao: melhoria('Porão','Cada armazém guarda mais 15 de cada tipo.'),
    treno: melhoria('Trenó','Nos caminhos, a velocidade passa a 2,6 vezes a normal.'),
    madrugar: melhoria('Madrugar','O trabalho na fonte leva metade do tempo.'),
    mutirao: melhoria('Mutirão','Dois ajudantes por cabana, até seis cabanas.'),
    forja: melhoria('Forja','Construir custa metade, no mínimo uma pedra ou madeira.'),
    calor: melhoria('Calor','O calor da fogueira chega um passo mais longe.'),
    eco: melhoria('Eco','Cada quarto fardo vale o dobro.'),
    prisma: melhoria('Prisma','As fontes de cristal rendem o dobro.'),
  },
  motivos: {
    invalida:'Escolha uma ação.', fechada:'Abra essa terra primeiro.', ocupada:'Esse lugar já tem dono.',
    acesso:'Deixe uma passagem livre.', andando:'Espere o ajudante passar.', limite:'Chegamos ao limite aqui.',
    falta:'Ainda falta material.', cheio:'O armazém está cheio.', 'sem-fonte':'Não há fonte pronta.',
    'sem-armazem':'Construa um armazém.', espera:'Já já volta.', dorme:'A fonte está dormindo.',
    errada:'Tente outra mistura.', aberta:'Já está aberta.', mais:'Abra mais terras primeiro.',
    pronta:'Já está pronto.', oficio:'Escolha um ofício para a cabana.', vazio:'Escolha uma construção.',
  },
}

const pedidos = {
  outono:['madeira','pedra'], neve:['madeira','fruta'], deserto:['pedra','peixe'],
  vulcao:['trigo','fruta','peixe'], cristal:['brasa','madeira','trigo'],
}
export const PEDIDOS = Object.fromEntries(Object.entries(pedidos).map(([t,r])=>
  [t,{tipos:r.length,cada:r.length===2?8:10}]))
const precos = {
  poco:{pedra:4}, fogueira:{madeira:4}, caminho:{pedra:1}, armazem:{madeira:6,pedra:4},
  cabana:{madeira:6,pedra:2},
}
const pares = {
  prado:{madeira:6,pedra:4}, outono:{fruta:6,madeira:4}, neve:{peixe:6,pedra:4},
  deserto:{trigo:6,fruta:4}, vulcao:{brasa:6,pedra:4}, cristal:{cristal:6,madeira:4},
}
export const OFICIOS = { lenhador:['madeira'], pedreiro:['pedra','brasa','cristal'], agricultor:['fruta','trigo'], pescador:['peixe'] }
const origem = [[7,7],[1,7],[7,1],[13,7],[7,13],[13,1]]
const farol = [189,190,209,210]
const M = N*N, passo = 1/30
const grade = Array.from({length:M}, (_,c)=>c)
const X = c => c%N, Z = c => Math.floor(c/N)
const x = c => (X(c)+.5-N/2)*CELULA, z = c => (Z(c)+.5-N/2)*CELULA
const rei = (a,b) => Math.max(Math.abs(X(a)-X(b)),Math.abs(Z(a)-Z(b)))
const lados = grade.map(c=>[c+N,c+1,c-N,c-1].filter(v=>v>=0 && v<M && rei(v,c)===1))
const inteiro = (v,max) => Number.isSafeInteger(v) && v>=0 && v<=max
const chave = id => TERRAS.find(t=>MELHORIAS[t].includes(id))
const sim = (...celulas) => ({ok:true,motivo:'',celulas})
const nao = (motivo, extra) => ({ok:false,motivo,...extra})
const itens = o => Object.entries(o)
const vazio = () => Object.fromEntries(RECURSOS.map(r=>[r,0]))
const solido = b => b.tipo!=='caminho'

// Índices locais em 6 × 6. Cada molde reserva uma solução e espaços para
// três prédios. Quatro fontes, uma ou duas jazidas, três enfeites.
// A transposição mantém as saídas para as terras vizinhas.
const moldes = {
  outono: [
    [15,22,25,19,23,6,33,24,21],
    [26,25,28,16,13,15,1,29,22],
    [27,20,13,19,31,14,1,29,15],
    [15,22,18,20,21,3,19,14,24],
    [19,25,16,22,27,7,3,6,15],
    [22,16,6,8,18,4,19,29,24],
  ],
  neve: [
    [1,11,24,27,9,28,13,21],
    [34,21,11,1,25,23,14,24],
    [19,7,11,33,20,3,15,21],
  ],
  deserto: [
    [9,4,25,6,27,29,13,23],
    [24,27,23,6,7,15,11,14],
    [24,8,28,15,19,9,16,34],
    [1,27,22,19,10,14,4,34],
  ],
  vulcao: [
    [21,16,14,19,24,15,1,25,20],
    [15,22,25,18,26,34,21,24,20],
    [25,13,16,21,15,4,3,34,20],
    [22,27,11,9,25,7,19,29,24],
    [22,29,20,13,3,14,16,4,25],
    [20,27,29,22,21,4,18,6,24],
  ],
  cristal: [
    [8,17,2,23,22,1,34,26],
    [23,14,29,13,11,6,26,27],
    [2,19,3,25,16,22,24,33],
    [20,3,26,4,27,19,17,16],
  ],
}

function desenhar(j) {
  let s = j.semente
  const sorte = n => {
    s = (s + 0x9e3779b9) >>> 0
    let a = Math.imul(s ^ s>>>16, 0x21f0aaad)
    a = Math.imul(a ^ a>>>15, 0x735a2d97)
    return ((a ^ a>>>15)>>>0) % n
  }
  const fonte = (c,recurso) => j.fontes.push({c,recurso,acordada:false,pronta:false,volta:1})
  origem.forEach(([u,v],i)=>{
    const t = TERRAS[i], trocar = i!==5 && i!==0 && sorte(2)
    const local = a => u + a%6 + N*(v+Math.floor(a/6))
    for (let a=0;a<36;a++) j.dono[local(a)]=i
    if (!i) {
      ;[0,5,30,35,2,12,17].forEach((a,k)=>fonte(local(a),k<4?'madeira':'pedra'))
      return
    }
    const mapa = moldes[t][sorte(moldes[t].length)]
    mapa.forEach((a,k)=>{
      const c = local(trocar ? a%6*6+Math.floor(a/6) : a)
      if (k<4) fonte(c,RECURSOS[i+1])
      else if (k<mapa.length-3) fonte(c,RECURSOS[sorte(2)])
      else j.enfeites.push({c,terra:t,qual:sorte(3)})
    })
  })
  const cantos = grade.filter(c=>j.dono[c]>=0 && lados[c].filter(v=>j.dono[v]<0).length===2)
  for (const c of cantos) j.dono[c]=-1
}

function tabuleiro(j, lista) {
  const ocupada = j.fixas.slice()
  for (const b of lista) ocupada[b.c] = b.tipo
  return ocupada
}

// As linhas de visão param na primeira peça. O próprio alvo recebe a luz.
function alcance(j, tipo, c, mapa) {
  const i = j.dono[c], t = TERRAS[i], fora = j.ligadas.vulcao==='calor' ? 1 : 0
  if (!t || !['poco','fogueira'].includes(tipo)) return []
  if (tipo==='poco' && t==='deserto' || tipo==='fogueira' && t==='cristal') {
    const faixa = []
    for (const d of [N,1,-N,-1]) for (let a=c+d;j.dono[a]===i;a+=d) {
      faixa.push(a)
      if (mapa[a] && mapa[a]!=='caminho') break
    }
    return faixa
  }
  if (tipo==='poco' && t==='vulcao') return lados[c].filter(v=>j.dono[v]===i)
  const raio = tipo==='poco' ? 1 : (t==='vulcao'?3:2)+fora
  return j.celulas[i].filter(v=>v!==c && rei(c,v)<=raio)
}

function acordadas(j, lista, mapa) {
  const ativas = new Set(), cruzes = []
  const raios = lista.filter(b=>b.tipo==='poco'||b.tipo==='fogueira')
    .map(b=>({...b,area:alcance(j,b.tipo,b.c,mapa)}))
  for (const {c,recurso} of j.fontes) {
    if (!j.terra[c]) continue
    const t = TERRAS[j.dono[c]]
    const toca = tipo => raios.some(b=>b.tipo===tipo && b.area.includes(c))
    if (recurso==='madeira'||recurso==='pedra') ativas.add(c)
    else if (t==='cristal') {
      const luz = raios.filter(b=>b.tipo==='fogueira' && b.area.includes(c))
      if (luz.some(b=>X(b.c)===X(c)) && luz.some(b=>Z(b.c)===Z(c))) cruzes.push(c)
    } else if (t==='neve' ? toca('fogueira') : toca('poco')) {
      if (t==='vulcao' && toca('fogueira')) continue
      if (t==='outono' && lista.some(b=>(b.tipo==='cabana'||b.tipo==='armazem') && rei(c,b.c)<=1)) continue
      ativas.add(c)
    }
  }
  for (const f of j.fontes) if (f.recurso==='cristal' && cruzes.some(c=>c===f.c || lados[c].includes(f.c))) ativas.add(f.c)
  return ativas
}


// Só se anda pelos lados. Toda casa e toda fonte precisa de pelo menos uma porta.
function ligado(j, mapa, terra = j.terra) {
  const passa = c => terra[c] && (!mapa[c] || mapa[c]==='caminho')
  const inicio = grade.find(passa)
  if (inicio===undefined) return false
  const fila = [inicio], viu = new Uint8Array(M)
  viu[inicio]=1
  for (let k=0;k<fila.length;k++) for (const v of lados[fila[k]]) {
    if (!viu[v] && passa(v)) { viu[v]=1; fila.push(v) }
  }
  for (const c of grade) if (terra[c] && !viu[c]) {
    if (passa(c)) return false
    if (mapa[c]!=='enfeite' && mapa[c]!=='farol' && !lados[c].some(v=>viu[v])) return false
  }
  return farol.some(c=>lados[c].some(v=>viu[v]))
}

function preco(qual, numero, metade) {
  const custo = {...precos[qual]}
  if (qual==='cabana' && numero>=3) Object.assign(custo,numero<=4 ? {fruta:4} : {trigo:4,peixe:4})
  if (metade) for (const r in custo) custo[r]=Math.ceil(custo[r]/2)
  return custo
}

export class Reino {
  constructor({semente=Math.floor(Math.random()*2**32)}={}) {
    this.semente=semente>>>0
    this.terra=new Uint8Array(M)
    this.dono=new Int8Array(M).fill(-1)
    this.abertas=new Set(['prado'])
    this.pagas=new Set()
    this.ligadas={}
    this.tem={...vazio(),madeira:6,pedra:4}
    this.farol=this.versao=this.fardos=this.sobra=0
    this.niveis={}
    this.eventos=[]
    this.fontes=[]
    this.enfeites=[]
    this.ajudantes=[]
    this.construcoes=[
      {id:1,c:230,tipo:'armazem'},
      {id:2,c:150,tipo:'cabana',oficio:'lenhador'},
    ]
    this.proximo=3
    this.pagos={1:preco('armazem'),2:preco('cabana',1)}
    desenhar(this)
    this.celulas=TERRAS.map((_,i)=>grade.filter(c=>this.dono[c]===i))
    this.fixas=Array(M).fill(null)
    for (const c of farol) this.fixas[c]='farol'
    for (const a of this.enfeites) this.fixas[a.c]='enfeite'
    for (const a of this.fontes) this.fixas[a.c]='fonte'
    this.recalcular()
    this.limpar()
  }

  limpar() { this.eventos.length=0 }
  emitir(tipo,c,dados) {
    this.eventos.push({tipo,...(Number.isInteger(c) && c>=0?{c,x:x(c),z:z(c)}:{}),...dados})
  }
  get limite() {
    const n=this.contar('armazem')
    return n*(this.ligadas.neve==='porao'?30:15)
  }
  // Sem armazém, as mãos ainda levam o necessário para reconstruir o primeiro.
  limiteManual(recurso) {
    return this.capacidade || precos.armazem[recurso] || 0
  }
  contar(tipo,i) {
    return this.construcoes.filter(b=>b.tipo===tipo && (i==null || this.dono[b.c]===i)).length
  }
  cabe(c) { return !!this.terra[c] && (!this.mapa[c] || this.mapa[c]==='caminho') }
  alcance(tipo,c) { return alcance(this,tipo,c,this.mapa) }

  custo(a) {
    if (a?.tipo==='por' && CONSTRUCOES.includes(a.qual))
      return preco(a.qual,this.contar('cabana')+1,this.ligadas.vulcao==='forja')
    if (a?.tipo==='abrir' && Object.hasOwn(pedidos,a.terra))
      return Object.fromEntries(RECURSOS.filter(r=>Array.isArray(a.recursos) && a.recursos.includes(r)).map(r=>[r,PEDIDOS[a.terra].cada]))
    if (a?.tipo==='melhorar' && chave(a.id) && !this.pagas.has(chave(a.id))) return {...pares[chave(a.id)]}
    if (a?.tipo==='etapa') return {...ETAPAS[this.farol]}
    return {}
  }

  previsao({tipo,de,c,qual}) {
    const lista=this.construcoes.filter(b=>tipo!=='tirar' || b.c!==c)
      .map(b=>tipo==='mudar' && b.c===de ? {...b,c} : b)
    if (tipo==='por') lista.push({tipo:qual,c})
    return lista
  }
  efeito(a) {
    const delta={acorda:[],adormece:[]}
    if (!a || !['por','tirar','mudar','melhorar','abrir'].includes(a.tipo)) return delta
    const lista=this.previsao(a)
    const j={...this}
    if (a.tipo==='melhorar') j.ligadas={...this.ligadas,[chave(a.id)]:a.id}
    if (a.tipo==='abrir') {
      j.terra=this.terra.slice()
      for (const c of this.celulas[TERRAS.indexOf(a.terra)]||[]) j.terra[c]=1
    }
    const acesas=acordadas(j,lista,tabuleiro(this,lista))
    for (const f of this.fontes) if (f.acordada!==acesas.has(f.c))
      delta[f.acordada?'adormece':'acorda'].push(f.c)
    return delta
  }

  pode(a) {
    if (!a || typeof a!=='object') return nao('invalida')
    const {tipo,c,de,qual,oficio,terra,id,recursos}=a
    const b=this.construcoes.find(v=>v.c===(tipo==='mudar'?de:c))
    if (tipo==='abrir') {
      if (!Object.hasOwn(pedidos,terra)) return nao('invalida')
      if (this.abertas.has(terra)) return nao('aberta')
      if (terra==='vulcao' && this.abertas.size<3 ||
          terra==='cristal' && !(this.abertas.has('neve') && this.abertas.has('deserto'))) return nao('mais')
      const lista=Array.isArray(recursos)?[...new Set(recursos)]:[]
      const certos=lista.filter(r=>pedidos[terra].includes(r)).length
      if (certos!==pedidos[terra].length || certos!==recursos?.length) return nao('errada',{certos})
      const solo=this.terra.slice()
      for (const v of this.celulas[TERRAS.indexOf(terra)]) solo[v]=1
      if (!ligado(this,this.mapa,solo)) return nao('acesso')
    } else if (tipo==='melhorar') {
      const t=chave(id)
      if (!t) return nao('invalida')
      if (!this.abertas.has(t)) return nao('fechada')
      if (this.ligadas[t]===id) return nao('pronta')
      if (id==='mutirao' && this.contar('cabana')>6) return nao('limite')
    } else if (tipo==='etapa') {
      if (this.farol>=6) return nao('pronta')
      if (this.abertas.size<=this.farol) return nao('mais')
    } else {
      if (!inteiro(c,M-1) || !this.terra[c]) return nao('fechada')
      if (tipo==='apanhar') {
        const f=this.fontes.find(v=>v.c===c)
        if (!f) return nao('invalida')
        if (!f.acordada) return nao('dorme')
        if (!f.pronta) return nao('espera')
        if (this.tem[f.recurso]>=this.limiteManual(f.recurso)) return nao('cheio')
        return sim(c)
      }
      if (tipo==='tirar') return b ? sim(c) : nao('vazio')
      if (tipo==='oficio') return b?.tipo==='cabana' && Object.hasOwn(OFICIOS,oficio) ? sim(c) : nao('oficio')
      if (tipo!=='por' && tipo!=='mudar') return nao('invalida')
      if (tipo==='mudar' && !b) return nao('vazio')
      const alvo=tipo==='mudar'?b.tipo:qual
      if (!CONSTRUCOES.includes(alvo)) return nao('invalida')
      if (this.mapa[c]) return nao('ocupada')
      if (alvo==='cabana' && oficio!==undefined && !Object.hasOwn(OFICIOS,oficio)) return nao('oficio')
      const i=this.dono[c]
      if (tipo==='por' && alvo==='cabana' && this.contar(alvo)>=(this.ligadas.deserto==='mutirao'?6:8)) return nao('limite')
      if (['poco','fogueira','armazem'].includes(alvo) && (tipo==='por'||this.dono[de]!==i) &&
          this.contar(alvo,i)>=(alvo==='armazem' && !i ? 3:2)) return nao('limite')
      if (alvo!=='caminho') {
        if (this.ajudantes.some(h=>h.c===c || h.para===c)) return nao('andando')
        const mapa=tabuleiro(this,this.previsao(a))
        if (!ligado(this,mapa)) return nao('acesso')
      }
    }
    if (itens(this.custo(a)).some(([r,n])=>this.tem[r]<n)) return nao('falta')
    if (tipo==='abrir') return sim(...this.celulas[TERRAS.indexOf(terra)])
    if (tipo==='mudar') return sim(de,c)
    if (tipo==='etapa') return sim(...farol)
    return tipo==='por'?sim(c):sim()
  }

  fazer(a) {
    const r=this.pode(a)
    if (!r.ok) {
      this.emitir(['errada','cheio'].includes(r.motivo)?r.motivo:'nao',inteiro(a?.c,M-1)?a.c:null,r)
      return r
    }
    const {tipo,c,qual,de,oficio,terra,id}=a
    const b=this.construcoes.find(v=>v.c===(tipo==='mudar'?de:c))
    const custo=this.custo(a)
    for (const [k,v] of itens(custo)) this.tem[k]-=v
    if (tipo==='apanhar') {
      const f=this.fontes.find(v=>v.c===c)
      const n=Math.min(this.limiteManual(f.recurso)-this.tem[f.recurso],this.rendimento(f,true))
      this.tem[f.recurso]+=n
      this.colher(f,n,null)
      return r
    }
    if (tipo==='por') {
      const nova={id:this.proximo++,tipo:qual,c}
      if (qual==='cabana') nova.oficio=oficio??'lenhador'
      this.construcoes.push(nova)
      this.pagos[nova.id]=custo
      this.emitir('por',c,{oque:qual,id:nova.id})
    } else if (tipo==='tirar') {
      this.construcoes.splice(this.construcoes.indexOf(b),1)
      for (const [k,n] of itens(this.pagos[b.id])) this.tem[k]+=n
      delete this.pagos[b.id]
      this.emitir('tirou',c,{oque:b.tipo,id:b.id})
    } else if (tipo==='mudar') {
      b.c=c
      this.emitir('mudou',c,{de,oque:b.tipo,id:b.id})
    } else if (tipo==='oficio') {
      b.oficio=oficio
      this.emitir('mudou',c,{id:b.id,oficio})
    } else if (tipo==='abrir') {
      this.abertas.add(terra)
      this.emitir('abriu',r.celulas[16],{terra})
    } else if (tipo==='melhorar') {
      const t=chave(id)
      this.pagas.add(t)
      this.ligadas[t]=id
      this.emitir('melhorou',null,{terra:t,id})
    } else {
      this.farol++
      this.emitir('etapa',farol[0],{etapa:this.farol})
      if (this.farol===6) this.emitir('festa',farol[0])
    }
    this.versao++
    this.recalcular()
    return r
  }

  dica(t) {
    if (!TERRAS.includes(t)) return {nivel:0,texto:''}
    const nivel=this.niveis[t]=Math.min(3,(this.niveis[t]||0)+1)
    return {nivel,texto:TEXTOS.terras[t].dicas[nivel-1]}
  }
  objetivo() {
    if (this.farol===6) return {tipo:'livre',texto:'O farol brilha! Agora o reino é todo seu.'}
    if (!this.contar('armazem')) return {tipo:'juntar',texto:'Reconstrua um armazém com madeira e pedra.'}
    if (this.pode({tipo:'etapa'}).ok) return {tipo:'etapa',texto:'Já dá para subir o farol!'}
    const terra=TERRAS[this.abertas.size]
    for (const t of this.abertas) {
      if (t==='prado') continue
      const fontes=this.fontes.filter(f=>f.recurso===RECURSOS[TERRAS.indexOf(t)+1])
      if (fontes.every(f=>!f.acordada)) return {tipo:'acordar',terra:t,texto:'Descubra o segredo de '+TEXTOS.terras[t].nome+'.'}
    }
    if (terra && pedidos[terra].every(r=>this.tem[r]>=PEDIDOS[terra].cada))
      return {tipo:'abrir',terra,texto:'Tente a adivinha de '+TEXTOS.terras[terra].nome+'.'}
    if (this.contar('cabana')<2) return {tipo:'cabana',texto:'Chame mais um ajudante com outra cabana.'}
    if (!this.pagas.size && this.pode({tipo:'melhorar',id:'passos'}).ok)
      return {tipo:'melhorar',terra:'prado',texto:'Escolha uma melhoria para a turma.'}
    return {tipo:'juntar',texto:terra?'Junte materiais para abrir outra terra.':'Junte o que falta para o farol.',...(terra?{terra}:{})}
  }

  rendimento(f,mao) {
    const dobro=f.recurso==='cristal' && this.ligadas.cristal==='prisma'
    return (mao ? this.ligadas.outono==='colheita'?3:1 : this.ligadas.prado==='bracos'?2:1)*(dobro?2:1)
  }
  colher(f,n,quem) {
    f.pronta=false
    f.volta=0
    this.emitir('apanhou',f.c,{quem,recurso:f.recurso,n})
  }
  recalcular() {
    for (const c of grade) this.terra[c]=+this.abertas.has(TERRAS[this.dono[c]])
    this.mapa=tabuleiro(this,this.construcoes)
    const acesas=acordadas(this,this.construcoes,this.mapa)
    for (const f of this.fontes) {
      const antes=f.acordada
      f.acordada=acesas.has(f.c)
      f.pronta=f.acordada && f.volta===1
      if (antes!==f.acordada && f.recurso!=='madeira' && f.recurso!=='pedra')
        this.emitir(f.acordada?'acordou':'adormeceu',f.c,{recurso:f.recurso})
    }
    this.rotas=new Map()
    organizar(this)
  }

  atualizar(dt) {
    if (!Number.isFinite(dt) || dt<=0) return
    this.sobra+=Math.min(.25,dt)
    while (this.sobra+1e-10>=passo) {
      this.sobra=Math.max(0,this.sobra-passo)
      for (const f of this.fontes) if (f.volta<1) {
        f.volta+=passo/(this.ligadas.outono==='pomar'?11:18)
        if (f.volta>=1-1e-10) { f.volta=1; f.pronta=f.acordada }
      }
      for (const h of this.ajudantes) andar(this,h)
    }
    for (const h of this.ajudantes) {
      h.x=interpolar(h,this.sobra,x)
      h.z=interpolar(h,this.sobra,z)
    }
  }

  estado() {
    const {semente,abertas,tem,farol,pagas,ligadas,niveis,construcoes,proximo,pagos,ajudantes,fardos,sobra}=this
    return structuredClone({semente,abertas:[...abertas],tem,farol,pagas:[...pagas],ligadas,niveis,
      construcoes,proximo,pagos,ajudantes,fardos,sobra,volta:this.fontes.map(f=>f.volta)})
  }
  repor(d) {
    try {
      const novo=restaurar(d)
      if (!novo) return false
      novo.versao=this.versao+1
      novo.limpar()
      Object.assign(this,novo)
      return true
    } catch { return false }
  }
}


// Dijkstra por célula de partida, compartilhado até mudar o mapa. A primeira
// metade da aresta usa o piso de saída e a segunda usa o de chegada.
const fator = (j,c) => j.mapa[c]==='caminho' ? (j.ligadas.neve==='treno'?2.6:1.8) : 1
function caminhos(j, inicio) {
  if (j.rotas.has(inicio)) return j.rotas.get(inicio)
  const custo=new Float64Array(M).fill(Infinity), primeiro=new Int16Array(M).fill(-1)
  const fila=[inicio], pendente=new Uint8Array(M)
  custo[inicio]=0
  while (fila.length) {
    let k=0
    for (let i=1;i<fila.length;i++) if (custo[fila[i]]<custo[fila[k]]) k=i
    const a=fila[k]
    fila[k]=fila[fila.length-1]; fila.pop()
    pendente[a]=0
    for (const b of lados[a]) if (j.cabe(b)) {
      const t=custo[a]+.5/fator(j,a)+.5/fator(j,b)
      if (custo[b]<=t) continue
      custo[b]=t
      primeiro[b]=a===inicio?b:primeiro[a]
      if (!pendente[b]) { fila.push(b); pendente[b]=1 }
    }
  }
  const rota={custo,primeiro}
  j.rotas.set(inicio,rota)
  return rota
}

function perto(j,h,opcoes) {
  const {custo,primeiro}=caminhos(j,h.c)
  let d=Infinity, alvo=null
  for (const o of opcoes) for (const a of lados[o.c]) if (custo[a]<d) {
    alvo={c:o.c,para:primeiro[a]}
    d=custo[a]
  }
  return alvo
}

function organizar(j) {
  const antigos=j.ajudantes, novos=[]
  for (const b of j.construcoes) if (b.tipo==='cabana') {
    for (let k=0;k<(j.ligadas.deserto==='mutirao'?2:1);k++) {
      const id=b.id*2+k
      let h=antigos.find(a=>a.id===id)
      if (!h) {
        const c=lados[b.c].filter(v=>j.cabe(v))
        const inicio=c[k%c.length]
        h={id,casa:b.id,c:inicio,para:-1,u:0,antes:0,x:x(inicio),z:z(inicio),rumo:0,anda:0,trabalha:0,
          carrega:null,n:0,contente:0,motivo:'',alvo:-1,descanso:0}
        j.emitir('chegou',inicio,{quem:id,oficio:b.oficio})
      }
      if (h.oficio!==b.oficio) { h.trabalha=0; h.alvo=-1 }
      h.oficio=b.oficio
      h.descanso=0
      novos.push(h)
    }
  }
  // Ao sair, entrega o que couber, sem ultrapassar o limite nem reduzir o estoque.
  for (const h of antigos) if (h.carrega && !novos.includes(h))
    j.tem[h.carrega]+=Math.min(h.n,Math.max(0,j.limite-j.tem[h.carrega]))
  j.ajudantes=novos
  j.armazens=j.construcoes.filter(b=>b.tipo==='armazem')
  j.capacidade=j.limite
}

function decidir(j,h) {
  if (h.carrega) {
    const destino=perto(j,h,j.armazens)
    if (!destino) { h.motivo='sem-armazem'; return }
    h.motivo=''
    if (destino.para>=0) { h.para=destino.para; return }
    const recurso=h.carrega
    const dobro=j.ligadas.cristal==='eco' && (j.fardos+1)%4===0
    const n=Math.min(j.capacidade-j.tem[recurso],h.n*(dobro?2:1))
    // A mão ou outro ajudante pode ter preenchido a última vaga no caminho.
    // O ajudante fica livre para buscar outro recurso, mesmo ao trocar de ofício.
    h.n=0; h.carrega=null
    if (n<=0) { h.motivo='cheio'; return }
    j.tem[recurso]+=n
    j.fardos++
    h.contente=1
    j.emitir('guardou',destino.c,{quem:h.id,recurso,n})
    return
  }
  const aceita=OFICIOS[h.oficio]
  const disponivel=f=>f.pronta && aceita.includes(f.recurso) && j.tem[f.recurso]<j.capacidade &&
    !j.ajudantes.some(a=>a!==h && a.alvo===f.c)
  let f=h.alvo<0?null:j.fontes.find(v=>v.c===h.alvo)
  if (!f || !disponivel(f)) {
    h.alvo=-1; h.trabalha=0
    const destino=j.armazens.length && perto(j,h,j.fontes.filter(disponivel))
    if (!destino) {
      h.motivo=!j.armazens.length?'sem-armazem':j.fontes.some(v=>v.acordada &&
        aceita.includes(v.recurso) && j.tem[v.recurso]>=j.capacidade)?'cheio':'sem-fonte'
      const casa=j.construcoes.find(b=>b.id===h.casa)
      const volta=perto(j,h,[casa])
      if (volta.para>=0) h.para=volta.para
      else {
        const opcoes=lados[h.c].filter(v=>j.cabe(v) && rei(v,casa.c)<=1)
        if (opcoes.length) h.para=opcoes[h.id%opcoes.length]
        h.descanso=1.2
      }
      return
    }
    h.alvo=destino.c
    f=j.fontes.find(v=>v.c===h.alvo)
  }
  h.motivo=''
  h.para=perto(j,h,[f]).para
  if (h.para>=0) return
  h.rumo=Math.atan2(x(f.c)-x(h.c),z(f.c)-z(h.c))
  h.trabalha+=passo/(j.ligadas.deserto==='madrugar'?1.5:3)
  if (h.trabalha>=1-1e-10) {
    h.carrega=f.recurso
    h.n=j.rendimento(f,false)
    j.colher(f,h.n,h.id)
    h.trabalha=0
    h.alvo=-1
  }
}

// Interpola dentro de uma única aresta, inclusive ao dobrar a esquina.
function interpolar(h,sobra,coord) {
  if (h.para<0) return coord(h.c)
  const u=h.antes+(h.u-h.antes)*(sobra/passo)
  return coord(h.c)+(coord(h.para)-coord(h.c))*u
}

function andar(j,h) {
  if (h.u===1) { h.c=h.para; h.para=-1; h.u=0 }
  h.antes=h.u
  h.contente=Math.max(0,h.contente-passo)
  if (h.para<0) {
    if (h.descanso>0) h.descanso=Math.max(0,h.descanso-passo)
    else decidir(j,h)
  }
  h.anda=h.para<0?0:1
  if (!h.anda) return
  const a=h.c, b=h.para
  const velocidade=1.7*(j.ligadas.prado==='passos'?1.35:j.ligadas.prado==='bracos'?.85:1)
  const du=passo*velocidade/CELULA
  const ateMeio=Math.max(0,.5-h.u)/fator(j,a)
  h.u=Math.min(1,h.u+Math.min(du,ateMeio)*fator(j,a)+Math.max(0,du-ateMeio)*fator(j,b))
  h.rumo=Math.atan2(x(b)-x(a),z(b)-z(a))
}

function restaurar(d) {
  const objeto=o=>o && typeof o==='object' && !Array.isArray(o)
  const fracao=v=>Number.isFinite(v) && v>=0 && v<=1
  const lista=(v,n)=>Array.isArray(v) && v.length===n
  if (!inteiro(d?.semente,0xffffffff) || !Array.isArray(d.abertas) ||
      !d.abertas.length || d.abertas.length>TERRAS.length || TERRAS.slice(0,d.abertas.length).some(t=>!d.abertas.includes(t)) ||
      !inteiro(d.farol,Math.min(6,d.abertas.length)) || !inteiro(d.fardos,1e9) ||
      !inteiro(d.proximo,1e9) || d.proximo<3 || !fracao(d.sobra) || d.sobra>=passo ||
      !objeto(d.tem) || Object.keys(d.tem).length!==7 || !RECURSOS.every(r=>inteiro(d.tem[r],1e6)) ||
      !objeto(d.niveis) || itens(d.niveis).some(([t,n])=>!TERRAS.includes(t)||!inteiro(n,3)) ||
      !Array.isArray(d.pagas) || !objeto(d.ligadas) || !Array.isArray(d.construcoes) ||
      d.construcoes.length>M || !objeto(d.pagos) || Object.keys(d.pagos).length!==d.construcoes.length) return
  const j=new Reino({semente:d.semente})
  j.abertas=new Set(d.abertas)
  j.pagas=new Set(d.pagas)
  if (j.pagas.size!==d.pagas.length || j.pagas.size!==Object.keys(d.ligadas).length ||
      d.pagas.some(t=>!j.abertas.has(t)||!MELHORIAS[t].includes(d.ligadas[t]))) return
  for (const k of ['tem','niveis','ligadas','proximo','fardos','sobra','farol','pagos','construcoes'])
    j[k]=structuredClone(d[k])
  if (!lista(d.volta,j.fontes.length) || !Array.from(d.volta).every(fracao)) return
  j.fontes.forEach((f,i)=>f.volta=d.volta[i])
  const ocupadas=new Set(), ids=new Set()
  for (const b of j.construcoes) {
    if (!inteiro(b.id,d.proximo-1) || !b.id || ids.has(b.id) || !inteiro(b.c,M-1) || ocupadas.has(b.c) ||
        !j.abertas.has(TERRAS[j.dono[b.c]]) || j.fixas[b.c] || !CONSTRUCOES.includes(b.tipo) ||
        b.tipo==='cabana' && !Object.hasOwn(OFICIOS,b.oficio)) return
    const pago=d.pagos[b.id]
    if (!objeto(pago) || ![1,3,5].some(n=>[true,false].some(m=>{
      const valor=preco(b.tipo,n,m)
      return Object.keys(valor).length===Object.keys(pago).length && itens(valor).every(([k,v])=>pago[k]===v)
    }))) return
    ids.add(b.id); ocupadas.add(b.c)
  }
  for (let i=0;i<6;i++) if (j.contar('armazem',i)>(i?2:3) || j.contar('poco',i)>2 || j.contar('fogueira',i)>2) return
  if (j.contar('cabana')>(j.ligadas.deserto==='mutirao'?6:8)) return
  j.ajudantes=[]
  j.recalcular()
  if (!ligado(j,j.mapa) || !lista(d.ajudantes,j.ajudantes.length)) return
  for (const [k,v] of j.ajudantes.entries()) {
    const h=d.ajudantes[k]
    if (h.id!==v.id || h.casa!==v.casa || h.oficio!==v.oficio ||
        !inteiro(h.c,M-1) || !j.cabe(h.c) || !fracao(h.u) || !fracao(h.antes) || h.antes>h.u || h.u-h.antes>.084 ||
        (h.para===-1?h.u!==0:!lados[h.c].includes(h.para)||!j.cabe(h.para)) ||
        !fracao(h.trabalha) || !fracao(h.contente) || !fracao(h.anda) || !Number.isFinite(h.rumo) ||
        !Number.isFinite(h.descanso) || h.descanso<0 || h.descanso>1.2 ||
        !['','cheio','sem-fonte','sem-armazem'].includes(h.motivo) ||
        (h.carrega===null?h.n!==0:!RECURSOS.includes(h.carrega)||![1,2,4].includes(h.n) || (h.n===4 && h.carrega!=='cristal')) ||
        (h.alvo!==-1 && !j.fontes.some(f=>f.c===h.alvo && OFICIOS[h.oficio].includes(f.recurso)))) return
    if (h.carrega && h.alvo!==-1 || h.trabalha && (h.para!==-1 || !lados[h.c].includes(h.alvo))) return
    for (const [eixo,coord] of [['x',x],['z',z]]) {
      const p=interpolar(h,d.sobra,coord)
      if (!Number.isFinite(h[eixo]) || Math.abs(h[eixo]-p)>1e-7) return
    }
  }
  j.ajudantes=structuredClone(d.ajudantes)
  return j
}


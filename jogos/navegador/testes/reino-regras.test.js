import { expect, it } from 'vitest'
import { Reino, RECURSOS, TERRAS, TEXTOS, MELHORIAS, PEDIDOS, ETAPAS } from '../src/reino/regras.js'
import { CELULA, N } from '../src/ilha/regras.js'

const receitas = {outono:['madeira','pedra'],neve:['madeira','fruta'],deserto:['pedra','peixe'],
  vulcao:['trigo','fruta','peixe'],cristal:['brasa','madeira','trigo']}
const abrir = terra => ({tipo:'abrir',terra,recursos:receitas[terra]})
const por = (qual,c,oficio) => ({tipo:'por',qual,c,oficio})
const chave = t => ['neve','cristal'].includes(t)?'fogueira':'poco'
const liberar = j => { for (const r of RECURSOS) j.tem[r]=1000 }
function executar(j,a) {
  const r=j.fazer(a)
  if (!r.ok) throw Error(JSON.stringify([j.semente,a,r]))
  return r
}
function espacos(j,t) {
  const i=TERRAS.indexOf(t)
  return Array.from(j.dono.keys()).filter(c=>j.dono[c]===i && j.cabe(c) && !j.mapa[c])
}
function contar(j,t) {
  const livres=espacos(j,t), tipo=chave(t)
  const fontes=j.fontes.filter(f=>f.recurso===RECURSOS[TERRAS.indexOf(t)+1])
  let validas=0, acertos=0, solucao
  for (let i=0;i<livres.length;i++) {
    const a=por(tipo,livres[i])
    if (!j.pode(a).ok) continue
    executar(j,a)
    for (const c of livres.slice(i+1)) {
      const b=por(tipo,c)
      if (!j.pode(b).ok) continue
      validas++
      const {acorda}=j.efeito(b)
      if (!fontes.every(f=>f.acordada || acorda.includes(f.c))) continue
      acertos++
      if (!solucao) {
        executar(j,b)
        const extra=completar(j,t,0)
        if (extra) solucao=[a,b,...extra]
        executar(j,{tipo:'tirar',c})
      }
    }
    executar(j,{tipo:'tirar',c:a.c})
  }
  return {validas,acertos,solucao,fracao:acertos/validas}
}
function completar(j,t,k) {
  if (k===3) return []
  for (const c of espacos(j,t)) {
    const a=por(k?'cabana':'armazem',c)
    if (!j.pode(a).ok || j.efeito(a).adormece.length) continue
    executar(j,a)
    const resto=completar(j,t,k+1)
    executar(j,{tipo:'tirar',c})
    if (resto) return [a,...resto]
  }
}


function avancar(j,s) {
  for (let k=0;k<s*60;k++) j.atualizar(1/60)
}
function construir(j,qual,t='prado',oficio) {
  const a=espacos(j,t).map(c=>por(qual,c,oficio)).find(a=>j.pode(a).ok)
  if (!a) throw Error('Sem lugar para '+qual+' em '+t)
  executar(j,a)
  return a.c
}
const tirar=c=>({tipo:'tirar',c})
const melhorar=id=>({tipo:'melhorar',id})

it('40 sementes, todas as duplas legais, quatro fontes e três prédios acessíveis',()=>{
  const max={}
  for (let semente=0;semente<40;semente++) {
    const j=new Reino({semente})
    liberar(j)
    for (const t of TERRAS.slice(1)) {
      executar(j,abrir(t))
      const novas=j.fontes.filter(f=>j.dono[f.c]===TERRAS.indexOf(t) && !f.acordada)
      expect(novas).toHaveLength(4)
      const {validas,acertos,fracao,solucao}=contar(j,t)
      expect(acertos).toBeGreaterThan(0)
      expect(acertos/validas,t+' '+semente).toBeLessThanOrEqual(.12)
      max[t]=Math.max(max[t]||0,fracao)
      expect(solucao).toHaveLength(5)
      for (const a of solucao) executar(j,a)
      expect(novas.every(f=>f.acordada && f.pronta)).toBe(true)
      for (const a of solucao.reverse()) executar(j,tirar(a.c))
      expect(novas.every(f=>!f.acordada)).toBe(true)
    }
  }
  console.log('Maior fração de duplas que resolvem',max)
},40000)

it('começo, dicas, adivinhas e prévia sem revelar o pedido nem gastar em erro',()=>{
  const j=new Reino({semente:5})
  expect(j.limite).toBe(15)
  expect(j.fontes.filter(f=>f.pronta)).toHaveLength(7)
  expect(j.tem).toMatchObject({madeira:6,pedra:4})
  expect(j.ajudantes).toHaveLength(1)
  expect(j.dono[141]).toBe(-1)
  expect(j.pode(por('caminho',189)).motivo).toBe('ocupada')
  expect(j.pode(por('caminho',142)).motivo).toBe('fechada')
  expect(j.pode(abrir('vulcao')).motivo).toBe('mais')
  expect(j.pode(abrir('cristal')).motivo).toBe('mais')
  for (const t of TERRAS.slice(1)) {
    const texto=TEXTOS.terras[t]
    expect(PEDIDOS[t]).toEqual({tipos:receitas[t].length,cada:receitas[t].length===2?8:10})
    for (const frase of [texto.segredo,texto.adivinha,...texto.dicas]) expect(frase.length).toBeLessThanOrEqual(110)
    expect([1,2,3,4].map(()=>j.dica(t).nivel)).toEqual([1,2,3,3])
    expect(j.custo({tipo:'abrir',terra:t})).toEqual({})
  }
  const antes=j.estado()
  expect(j.fazer({...abrir('outono'),recursos:['madeira','madeira']})).toMatchObject({ok:false,certos:1})
  expect(j.fazer(abrir('outono')).motivo).toBe('falta')
  expect(j.estado()).toEqual(antes)
  liberar(j)
  executar(j,abrir('outono'))
  const a=contar(j,'outono').solucao[0]
  const salvo=j.estado()
  const delta=j.efeito(a)
  expect(j.estado()).toEqual(salvo)
  j.limpar()
  executar(j,a)
  expect(j.eventos[0]).toMatchObject({tipo:'por',oque:'poco'})
  expect(j.eventos.filter(e=>e.tipo==='acordou').map(e=>e.c)).toEqual(delta.acorda)
  expect(j.efeito(tirar(a.c)).adormece).toEqual(delta.acorda)
})

it('sem cabana e sem armazém sempre é possível recomeçar à mão',()=>{
  const j=new Reino({semente:6})
  executar(j,tirar(150))
  executar(j,tirar(230))
  expect(j.limite).toBe(0)
  expect(j.tem).toMatchObject({madeira:18,pedra:10})
  const madeira=j.fontes.find(f=>f.pronta && f.recurso==='madeira')
  const pedra=j.fontes.find(f=>f.pronta && f.recurso==='pedra')
  const a={tipo:'apanhar',c:madeira.c}
  expect(j.pode(a).motivo).toBe('cheio')
  executar(j,abrir('outono'))
  executar(j,{tipo:'apanhar',c:pedra.c})
  avancar(j,18)
  executar(j,{tipo:'apanhar',c:pedra.c})
  executar(j,melhorar('passos'))
  expect(j.tem).toMatchObject({madeira:4,pedra:0})
  const versao=j.versao
  for (let k=0;k<4;k++) {
    avancar(j,18)
    if (k<2) executar(j,a)
    executar(j,{tipo:'apanhar',c:pedra.c})
    expect(j.pode({tipo:'apanhar',c:pedra.c}).motivo).toBe('espera')
  }
  expect(j.versao).toBe(versao)
  expect(j.eventos.at(-1)).toMatchObject({tipo:'apanhou',quem:null,recurso:'pedra',n:1})
  construir(j,'armazem')
  expect(j.limite).toBe(15)
  expect(j.tem).toMatchObject({madeira:0,pedra:0})
  avancar(j,17.95)
  expect(pedra.pronta).toBe(false)
  avancar(j,.05)
  expect(pedra.pronta).toBe(true)
})

it('limites por terra, custo real devolvido e id estável mesmo com a forja',()=>{
  const j=new Reino({semente:2})
  liberar(j)
  for (const t of TERRAS.slice(1)) executar(j,abrir(t))
  for (const tipo of ['armazem','fogueira','poco']) {
    const cs=[construir(j,tipo),construir(j,tipo)]
    expect(j.pode(por(tipo,espacos(j,'prado')[0])).motivo).toBe('limite')
    for (const c of cs) executar(j,tirar(c))
  }
  const antes={...j.tem}
  const de=construir(j,'poco')
  const id=j.construcoes.at(-1).id
  const p=espacos(j,'outono').map(c=>({tipo:'mudar',de,c})).find(a=>j.pode(a).ok)
  executar(j,p)
  expect(j.construcoes.at(-1)).toMatchObject({id,c:p.c})
  expect(j.tem.pedra).toBe(antes.pedra-4)
  executar(j,melhorar('forja'))
  expect(j.custo(por('poco'))).toEqual({pedra:2})
  const estoque=j.tem.pedra
  executar(j,tirar(p.c))
  expect(j.tem.pedra).toBe(estoque+4)
  const c=construir(j,'poco')
  executar(j,melhorar('calor'))
  executar(j,tirar(c))
  expect(j.tem.pedra).toBe(estoque+4)
  for (const t of TERRAS) {
    const [a,b]=MELHORIAS[t]
    expect(j.custo(melhorar(a))).toEqual(j.custo(melhorar(b)))
    executar(j,melhorar(a))
    const salvo={...j.tem}
    executar(j,melhorar(b))
    expect(j.tem).toEqual(salvo)
    expect(j.ligadas[t]).toBe(b)
    expect(j.pagas.has(t)).toBe(true)
  }
  expect(j.limite).toBe(15)
  executar(j,melhorar('porao'))
  expect(j.limite).toBe(30)
})

function equipe() {
  const j=new Reino({semente:20})
  liberar(j)
  for(const t of TERRAS.slice(1)) executar(j,abrir(t))
  for(let i=2;i<=8;i++) {
    const extra=i<3?{}:i<5?{fruta:4}:{trigo:4,peixe:4}
    expect(j.custo(por('cabana'))).toEqual({madeira:6,pedra:2,...extra})
    construir(j,'cabana',TERRAS[i%6],i%2?'lenhador':'pedreiro')
  }
  expect(j.pode(por('cabana',espacos(j,'prado')[0])).motivo).toBe('limite')
  expect(j.pode(melhorar('mutirao')).motivo).toBe('limite')
  for(const r of RECURSOS) j.tem[r]=0
  j.limpar()
  return j
}

it('o mutirão troca o limite, a profissão da casa vale para os dois',()=>{
  const j=equipe()
  for(let i=0;i<2;i++) executar(j,tirar(j.construcoes.at(-1).c))
  j.tem.fruta=4
  executar(j,melhorar('mutirao'))
  expect(j.ajudantes).toHaveLength(12)
  expect(j.pode(por('cabana',espacos(j,'prado')[0])).motivo).toBe('limite')
  executar(j,{tipo:'oficio',c:150,oficio:'pescador'})
  avancar(j,2)
  expect(j.ajudantes.slice(0,2).every(h=>h.oficio==='pescador' && h.motivo==='sem-fonte')).toBe(true)
  executar(j,melhorar('madrugar'))
  expect(j.ajudantes).toHaveLength(6)
})

it('oito ajudantes, velocidade, reservas e custo por quadro em jogo',()=>{
  const j=equipe()
  const pos=j.ajudantes.map(h=>[h.x,h.z])
  const quadros=7200
  let ms=0, guardados=0
  for(let k=0;k<quadros;k++) {
    if(k%600===0) { j.tem.madeira=0; j.tem.pedra=0 }
    const t=performance.now()
    j.atualizar(1/60)
    ms+=performance.now()-t
    const alvos=new Set()
    for(const [i,h] of j.ajudantes.entries()) {
      const c=Math.floor(h.x/CELULA+N/2)+N*Math.floor(h.z/CELULA+N/2)
      if(!j.terra[c] || j.mapa[c] && j.mapa[c]!=='caminho') throw Error('Atravessou '+c)
      const dx=h.x-pos[i][0], dz=h.z-pos[i][1]
      if(Math.abs(dx*dz)>1e-12 || Math.hypot(dx,dz)>1.7/60+1e-8) throw Error('Salto de posição '+[dx,dz,h.c,h.para])
      pos[i]=[h.x,h.z]
      if(h.alvo>=0) {
        if(alvos.has(h.alvo)) throw Error('Fonte reservada duas vezes')
        alvos.add(h.alvo)
      }
    }
    for (const e of j.eventos) if(e.tipo==='guardou') {
      expect(e).toMatchObject({quem:expect.any(Number),recurso:expect.any(String),n:1})
      guardados++
    }
    j.limpar()
  }
  expect(guardados).toBeGreaterThan(20)
  console.log('Oito ajudantes em ms/quadro',ms/quadros)
  expect(ms/quadros).toBeLessThan(.5)
})

it('não fecha o acesso nem põe um prédio no passo do ajudante',()=>{
  const j=new Reino({semente:22})
  liberar(j)
  j.tem.madeira=10
  avancar(j,.2)
  const h=j.ajudantes[0]
  expect(h.para).toBeGreaterThanOrEqual(0)
  for(const c of [h.c,h.para]) expect(j.pode(por('poco',c)).motivo).toBe('andando')
  executar(j,por('caminho',h.para))
  const {x,z}=h
  j.atualizar(1/30)
  expect(Math.hypot(h.x-x,h.z-z)).toBeCloseTo(1.7/30)
  avancar(j,.8)
  const antes={...h}
  j.atualizar(1/30)
  expect(Math.hypot(h.x-antes.x,h.z-antes.z)).toBeCloseTo(1.7*1.8/30)
  executar(j,tirar(150))
  liberar(j)
  executar(j,por('poco',148))
  expect(j.pode(por('poco',167)).motivo).toBe('acesso')
})

it('repor é atômico, conserva o passo e rejeita dados estragados',()=>{
  const j=equipe()
  avancar(j,4)
  j.dica('neve')
  const salvo=JSON.parse(JSON.stringify(j.estado()))
  const outro=new Reino()
  expect(outro.repor(salvo)).toBe(true)
  expect(outro.estado()).toEqual(salvo)
  for(const lixo of [null,undefined,{},[],1,'x']) expect(outro.repor(lixo)).toBe(false)
  for(const mudar of [
    d=>d.semente=-1, d=>d.pagas.push('lua'), d=>d.abertas.push('prado'), d=>d.ligadas.prado='pomar',
    d=>d.tem.pedra=-1, d=>d.tem.madeira=Infinity, d=>d.sobra=1, d=>d.volta[1]=NaN, d=>d.volta.pop(),
    d=>d.proximo=0,d=>d.farol=7,d=>d.pagos[1].pedra=800,d=>d.construcoes[0].c=189,
    d=>d.construcoes[1].c=d.construcoes[0].c,d=>d.ajudantes[0].x+=2,d=>d.ajudantes[1].u=-1,
    d=>d.ajudantes[0].para=0,d=>d.ajudantes[0].n=500,d=>d.ajudantes[0].oficio='fantasma',
  ]) {
    const d=structuredClone(salvo)
    mudar(d)
    expect(outro.repor(d),String(mudar)).toBe(false)
    expect(outro.estado()).toEqual(salvo)
  }
  avancar(j,40)
  for(let k=0;k<1200;k++) outro.atualizar(1/30)
  expect(outro.estado()).toEqual(j.estado())
  outro.atualizar(80)
  j.atualizar(.25)
  expect(outro.estado()).toEqual(j.estado())
})

// Uma decisão a cada seis segundos. Só usa a mão, a prévia de encaixe
// e o lenhador inicial. Não muda o estoque nem avança o relógio por fora.
function jogar(semente) {
  const j=new Reino({semente})
  let segundos=0, festas=0
  function turno(a) {
    if (a) executar(j,a)
    for (let i=0;i<24;i++) j.atualizar(.25)
    segundos+=6
    festas+=j.eventos.filter(e=>e.tipo==='festa').length
    j.limpar()
    if (segundos>3600) throw Error(JSON.stringify([semente,j.objetivo(),j.tem]))
  }
  function juntar(custo) {
    const falta=r=>j.tem[r]<custo[r]
    while (Object.keys(custo).some(falta)) {
      const f=j.fontes.find(f=>f.pronta && falta(f.recurso))
      turno(f && {tipo:'apanhar',c:f.c})
    }
  }
  for (const t of TERRAS.slice(1)) {
    juntar(j.custo(abrir(t)))
    turno(abrir(t))
    const tipo=chave(t), livres=espacos(j,t)
    juntar(tipo==='poco'?{pedra:8}:{madeira:8})
    let pronto=false
    for (const c of livres) {
      if (!j.pode(por(tipo,c)).ok) continue
      turno(por(tipo,c))
      const restantes=j.fontes.filter(f=>j.terra[f.c] && !f.acordada)
      const segunda=livres.map(b=>por(tipo,b)).find(a=>{
        if (!j.pode(a).ok) return false
        const efeito=j.efeito(a)
        return !efeito.adormece.length && restantes.every(f=>efeito.acorda.includes(f.c))
      })
      if (segunda) {
        turno(segunda)
        pronto=true
        break
      }
      turno({tipo:'tirar',c})
    }
    if (!pronto) throw Error('Sem encaixe em '+t+' na semente '+semente)
  }
  const etapa={tipo:'etapa'}
  while(j.farol<6) {
    juntar(j.custo(etapa))
    turno(etapa)
  }
  return {segundos,festas,j}
}

it.each([1,2,3])('até a festa sem injetar estoque, semente %i',semente=>{
  const {segundos,festas,j}=jogar(semente)
  console.log('Festa',semente,segundos,'segundos de jogo')
  expect(segundos).toBeGreaterThanOrEqual(18*60)
  expect(segundos).toBeLessThanOrEqual(60*60)
  expect(festas).toBe(1)
  expect(j.farol).toBe(ETAPAS.length)
  expect(j.objetivo().tipo).toBe('livre')
  expect(j.repor(j.estado())).toBe(true)
  expect(j.fazer({tipo:'etapa'}).ok).toBe(false)
  expect(j.eventos.some(e=>e.tipo==='festa')).toBe(false)
},12000)

it('o último espaço ocupado à mão não trava uma troca de ofício',()=>{
  const j=new Reino({semente:3})
  j.tem.madeira=14
  const h=j.ajudantes[0]
  for(let k=0;k<2000 && !h.carrega;k++) j.atualizar(1/60)
  expect(h.carrega).toBe('madeira')
  const outra=j.fontes.find(f=>f.recurso==='madeira' && f.pronta)
  executar(j,{tipo:'apanhar',c:outra.c})
  executar(j,{tipo:'oficio',c:150,oficio:'pedreiro'})
  avancar(j,50)
  expect(j.tem.madeira).toBe(15)
  expect(j.tem.pedra).toBeGreaterThan(4)
})

it('eco dobra só o quarto fardo, pomar acelera e colheita rende três',()=>{
  const j=new Reino({semente:1})
  liberar(j)
  for(const t of TERRAS.slice(1)) executar(j,abrir(t))
  executar(j,melhorar('eco'))
  executar(j,melhorar('pomar'))
  j.tem.madeira=j.tem.pedra=0
  const f=j.fontes.find(f=>f.recurso==='pedra' && f.pronta)
  executar(j,{tipo:'apanhar',c:f.c})
  avancar(j,10.95)
  expect(f.pronta).toBe(false)
  avancar(j,.05)
  expect(f.pronta).toBe(true)
  executar(j,melhorar('colheita'))
  executar(j,{tipo:'apanhar',c:f.c})
  expect(j.tem.pedra).toBe(4)
  avancar(j,100)
  expect(j.eventos.filter(e=>e.tipo==='guardou').slice(0,5).map(e=>e.n)).toEqual([1,1,1,2,1])
})


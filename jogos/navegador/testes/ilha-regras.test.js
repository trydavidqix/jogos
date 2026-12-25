import { expect, it } from 'vitest'
import { Ilha, N, COISAS, NOMES, ADIVINHAS, TOPO } from '../src/ilha/regras.js'

const cel = (x,z) => z*N+x
function oficina(semente = 1) {
  const i = new Ilha({ semente })
  function fazer(tipo, x, z, extra) {
    const r = i.fazer({ tipo, x, z, ...extra })
    if (!r.ok) throw Error([tipo,x,z,r.motivo].join(' '))
  }
  const terra = (x,z) => { if (!i.terra[cel(x,z)]) fazer('terra', x, z) }
  const campo = (x,z,w,h) => {
    for (let b=z; b<z+h; b++) for (let a=x; a<x+w; a++) terra(a,b)
  }
  const casa = (x,z,h=1,cor=0) => {
    terra(x,z)
    for (let a=0; a<h; a++) fazer('casa',x,z,{ cor })
  }
  const coisa = (x,z,qual) => fazer('coisa',x,z,{ qual })
  return { i, fazer, terra, casa, campo, coisa }
}

const casos = {
  passagem({ casa }) {
    casa(3,4,2); casa(5,4)
    return () => casa(5,4)
  },
  patio({ terra,casa }) {
    terra(4,4); casa(3,4,2); casa(5,4,2); casa(4,3)
    return () => casa(4,5)
  },
  farol({ casa }) {
    casa(4,4,4)
    return () => casa(4,4)
  },
  moinho({ campo,casa,coisa,fazer }) {
    campo(3,3,3,3); casa(4,4,3); coisa(3,3,'flores')
    return () => fazer('apagar',3,3)
  },
  jardim({ casa }) {
    casa(4,4); casa(3,4,2); casa(5,4,2); casa(4,3,2); casa(4,5)
    return () => casa(4,5)
  },
  castelo({ casa }) {
    for (let x=3; x<=5; x++) for (let z=3; z<=5; z++)
      casa(x,z,x===4 || z===4 ? 1 : x===5 && z===5 ? 2 : 3)
    return () => casa(5,5)
  },
  lago({ terra }) {
    terra(4,3); terra(3,4); terra(5,4)
    return () => terra(4,5)
  },
  escadaria({ casa }) {
    casa(4,4); casa(4,5,2); casa(4,6,3); casa(4,7,3)
    return () => casa(4,7)
  },
  rua({ terra,casa }) {
    for (let z=4; z<=7; z++) { terra(4,z); casa(3,z); if (z<7) casa(5,z) }
    return () => casa(5,7)
  },
  cais({ terra,fazer,coisa }) {
    terra(4,5); fazer('casa',4,4)
    return () => coisa(4,3,'barco')
  },
  festa({ casa,fazer }) {
    for (let x=4; x<10; x++) casa(x,4,1,(x-4)%5)
    return () => fazer('pintar',9,4,{ cor:5 })
  },
  pomar({ campo,coisa }) {
    campo(3,3,4,4)
    coisa(4,4,'arvore'); coisa(5,4,'arvore'); coisa(4,5,'arvore')
    return () => coisa(5,5,'arvore')
  },
}

it.each(Object.keys(casos))('%s só nasce com o último detalhe', id => {
  const o = oficina(), { i } = o
  const completar = casos[id](o)
  const buscar = () => i.especiais.find(p => p.id === id)
  expect(buscar()).toBeUndefined()
  completar()
  const p = buscar()
  expect(p.celulas).toContain(cel(4,4))
  expect(i.especiais).toBe(i.especiais)
  if (id === 'passagem') expect(p).toMatchObject({ rumo: 1, nivel: 1 })
  if (id === 'patio') expect(i.especiais.some(a => a.id === 'passagem')).toBe(false)
  if (id === 'castelo') expect(p.celulas[0]).toBe(cel(4,4))
  if (id === 'cais') expect(p.celulas).toEqual([cel(4,4), cel(4,3)])
  if (id === 'escadaria') expect(p.rumo).toBe(0)
  expect(NOMES[id].length).toBeLessThanOrEqual(60)
  expect(ADIVINHAS[id].length).toBeLessThanOrEqual(60)
  i.desfazer()
  expect(buscar()).toBeUndefined()
  expect(i.descobertas.has(id)).toBe(true)
  i.refazer()
  expect(buscar()).toEqual(p)
  expect(i.eventos.filter(e => e.tipo === 'descobriu' && e.id === id)).toHaveLength(1)
})

it('preserva o anel, a última terra e as regras da praia e do interior', () => {
  const { i, campo, coisa, fazer } = oficina()
  const inicio = i.estado()
  expect(i.terra.reduce((a,b) => a+b)).toBe(13)
  const acao = (tipo,x,z,qual) => ({ tipo,x,z,qual })
  for (const a of [acao('terra',0,1), acao('terra',20,2), acao('terra',1,-1), acao('casa',3,3),
    acao('coisa',2,3,'barco'), acao('coisa',10,10,'palmeira'), acao('pintar',3,3)]) {
    expect(i.pode(a).ok).toBe(false)
    expect(i.fazer(a).ok).toBe(false)
  }
  expect(i.estado()).toEqual(inicio)
  expect(i.versao).toBe(0)
  campo(1,1,3,3)
  expect(i.praia(cel(1,1))).toBe(true)
  for (const q of ['arvore','fogueira','horta']) expect(i.pode(acao('coisa',1,1,q)).ok).toBe(false)
  for (const q of COISAS.filter(q => !['palmeira','barco'].includes(q))) coisa(2,2,q)
  coisa(1,1,'palmeira'); coisa(2,2,'arvore')
  expect(i.pode(acao('casa',2,2)).ok).toBe(false)
  coisa(2,2,'horta'); fazer('casa',2,2)
  expect(i.coisa[cel(2,2)]).toBe(0)
  for (let c=0; c<N*N; c++) {
    while (i.coisa[c] || i.alto[c]) fazer('apagar',c%N, Math.floor(c/N))
    if (i.terra[c] && c!==cel(10,10)) fazer('apagar',c%N, Math.floor(c/N))
  }
  expect(i.fazer(acao('apagar',10,10)).ok).toBe(false)
})

it('arrasto, palafita, tinta e mais de duzentas jogadas reversíveis', () => {
  const { i, fazer, terra } = oficina()
  terra(2,2)
  i.grupo(() => {
    for (let k=0;k<TOPO;k++) fazer('casa',2,3,{ cor:1 })
    fazer('casa',2,4)
    terra(2,3)
  })
  expect(i.alto[cel(2,3)]).toBe(TOPO)
  expect(i.pode({ tipo:'casa', x:2, z:3 }).ok).toBe(false)
  expect(i.desfazer()).toEqual([cel(2,3), cel(2,4)])
  expect(i.terra[cel(2,3)]).toBe(0)
  expect(i.refazer()).toHaveLength(2)
  for (let k=0;k<205;k++) fazer('pintar',2,3,{ cor:k%2 })
  for (let k=0;k<205;k++) expect(i.desfazer()).toEqual([cel(2,3)])
  expect(i.cor[cel(2,3)]).toBe(1)
  fazer('apagar',2,3)
  expect(i.podeRefazer).toBe(false)
  expect(i.refazer()).toBeNull()
})

function povoar(o) {
  const { campo, casa, coisa, i } = o
  const quer = (k,id) => i.vizinhos[k].pedidos.some(p => p.id===id)
  casa(3,3)
  campo(3,6,14,11)
  casa(12,11)
  coisa(11,11,'arvore')
  coisa(12,10,'lampiao')
  for (const x of [12,13]) for (const z of [12,13]) coisa(x,z,'arvore')
  casa(6,10)
  coisa(6,9,quer(2,'horta') ? 'horta' : 'flores')
  casa(12,2,4)
  casa(8,10,1,3); casa(7,10); casa(8,11); casa(9,10)
  casa(5,3); campo(5,4,1,1)
  coisa(5,4,quer(5,'lampiao') ? 'lampiao' : 'flores')
  casa(18,15,5)
  casa(14,11)
}

it('oito endereços válidos ao mesmo tempo em trinta sementes, só com fazer', () => {
  const variantes = new Set()
  for (let semente=0; semente<30; semente++) {
    const o = oficina(semente), { i } = o
    expect(i.vizinhos.filter(v => v.chegou)).toHaveLength(1)
    povoar(o)
    const v = i.vizinhos
    expect(v.every(a => a.chegou && a.contente && a.casa >= 0 && a.pedidos.every(p => p.certo))).toBe(true)
    expect(new Set(v.map(a => a.casa)).size).toBe(8)
    expect(i.eventos.filter(e => e.tipo === 'chegou').map(e => e.id)).toEqual(v.map(a => a.id))
    variantes.add(JSON.stringify(v.map(a => a.pedidos)))
    const b = new Ilha()
    expect(b.repor(JSON.parse(JSON.stringify(i.estado())))).toBe(true)
    expect(b.vizinhos).toEqual(v)
    i.desfazer()
    i.refazer()
    expect(i.eventos.filter(e => e.tipo==='festa')).toHaveLength(1)
  }
  expect(variantes.size).toBeGreaterThan(5)
}, 15000)

it('a lontra cede a única casa que serve ao sapo e não muda à toa', () => {
  const o = oficina(), { i, casa, fazer } = o
  povoar(o)
  const antes = i.vizinhos.map(v => v.casa)
  casa(1,1)
  expect(i.vizinhos.map(v => v.casa)).toEqual(antes)
  fazer('apagar',3,3)
  expect(i.vizinhos[5].contente).toBe(false)
  casa(7,3)
  expect(i.vizinhos[5].contente).toBe(true)
  expect(i.vizinhos[0].casa).toBe(cel(7,3))
  expect(i.dica('sapo',3).celula).toBe(cel(5,3))
})

it('pistas graduais e gravação estragada recusada sem nenhum efeito', () => {
  const o = oficina(), { i } = o
  o.casa(2,2,3)
  const d = i.estado(), v = i.versao
  expect(i.dica('lontra',1).texto).not.toBe(i.vizinhos[0].pedidos[1].texto)
  expect(i.dica('lontra',2).celula).toBeUndefined()
  expect(i.dica('lontra',3).celula).toBe(cel(2,2))
  for (const alterar of [
    a=>a.alto[0]=7, a=>a.cor[5]=-1, a=>a.terra[0]=1, a=>a.coisa[1]=1,
    a=>a.coisa[cel(2,2)]=3, a=>a.alto.pop(), a=>a.semente=NaN, a=>a.casas[0]=400,
    a=>a.descobertas.push('nuvem'), a=>a.chegaram=9, a=>a.terra.fill(0),
  ]) {
    const copia = structuredClone(d)
    alterar(copia)
    expect(i.repor(copia)).toBe(false)
    expect(i.estado()).toEqual(d)
    expect(i.versao).toBe(v)
  }
  expect(i.repor(null)).toBe(false)
  expect(i.repor({})).toBe(false)
})

it('ilha cheia com os oito vizinhos, menos de 4 ms por mudança', () => {
  const o = oficina(), { i, casa, fazer } = o
  povoar(o)
  for (let x=1;x<N-1;x++) for (let z=1;z<N-1;z++) {
    if (i.coisa[cel(x,z)]) fazer('apagar',x,z)
    casa(x,z)
  }
  expect(i.alto.filter(Boolean)).toHaveLength((N-2)**2)
  expect(i.vizinhos.filter(v=>v.chegou)).toHaveLength(8)
  i.limpar()
  const tempos = []
  for (let k=0;k<600;k++) {
    const t = performance.now()
    fazer('pintar',10,10,{ cor:k%5+1 })
    tempos.push(performance.now()-t)
  }
  tempos.sort((a,b)=>a-b)
  const media = tempos.reduce((a,b)=>a+b)/tempos.length
  console.log('Ilha cheia, ms por mudança: média',media.toFixed(3),'p95',tempos[570].toFixed(3),'máx.',tempos.at(-1).toFixed(3))
  expect(tempos[570]).toBeLessThan(4)
  expect(media).toBeLessThan(4)
}, 15000)


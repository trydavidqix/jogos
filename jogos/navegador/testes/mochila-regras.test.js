import { expect, it } from 'vitest'
import { Coleta } from '../src/mochila/regras.js'
import { Mochila, CABE, SAVE_MOCHILA } from '../src/casa/regras.js'
import { InventarioArmas } from '../src/armas/inventario.js'

function loja(dados) {
  const mapa = new Map([[SAVE_MOCHILA, JSON.stringify(dados)]])
  return { getItem: k => mapa.get(k), setItem: (k,v) => mapa.set(k,v), mapa }
}

it('as visitas antigas, a noite, os outros itens e as receitas continuam na casa', () => {
  const storage = loja({ casa: { ilha: 'porto', visitas: 9, noite: true }, receitas: ['salada'],
    mochila: { coco: 2 }, bau: { queijo: 3 } })
  const a = new Coleta(1, { storage })
  expect(a.apanhar(0).tipo).toBe('maca')
  expect(a.apanhar(0)).toBeNull()
  expect(a.apanhar(97)).toBeNull()
  const b = new Coleta(9, { storage })
  expect(b.bolsa.tem('maca')).toBe(1)
  b.apanhar(2)
  a.reiniciar()
  expect(a.estado().apanhados).toBe(0)
  const casa = new Mochila({ storage, armas: new InventarioArmas({ storage }) })
  expect(casa).toMatchObject({ visitas: 9, noite: true, receitas: ['salada'], mochila: { coco: 2, maca: 1, amora: 1 }, bau: { queijo: 3 } })
  expect([...storage.mapa.keys()]).toEqual(['mochila-v1'])
})

it('coletas de ilhas diferentes chegam à cozinha e só a casa cozinha', () => {
  const storage = loja()
  for (const [fase, i] of [[1,1],[2,1],[3,1],[5,0]]) new Coleta(fase, { storage }).apanhar(i)
  const casa = new Mochila({ storage, armas: new InventarioArmas({ storage }), ilha:'forte' })
  expect(casa.cozinhar(['alga','peixe','tempero'])).toMatchObject({ok:true, receita:{id:'caldo'}})
  expect(new Coleta(7, { storage }).estado().itens).toEqual([])
})

it('lotação desvia para o baú, recursos usam só armas-v1 até quando a mochila está cheia', () => {
  const storage = loja({ mochila: { coco: CABE }, bau: { alga: 3 } })
  const a = new Coleta(3, { storage })
  expect(a.apanhar(0)).toMatchObject({bau:true, texto:expect.stringContaining('baú')})
  expect(a.apanhar(1).bau).toBe(false)
  expect(a.apanhar(2).bau).toBe(false)
  expect(a.estado()).toMatchObject({ cheia: 24, cabe: 24, noBau: 4, total: 3, apanhados: 3 })
  expect(JSON.parse(storage.getItem('armas-v1')).recursos).toMatchObject({ peixes:1, conchas:1 })
  expect(JSON.parse(storage.getItem('mochila-v1')).mochila).toEqual({ coco: CABE })
  expect(a.guardar('concha')).toBe(0)
  expect(a.comer('concha')).toBe(false)
  expect(a.comer('peixe')).toBe(true)
  expect(a.comer('peixe')).toBe(false)
  expect(a.guardar('coco')).toBe(1)
  expect(a.guardar()).toBe(23)
  const b = new Coleta(2, { storage })
  expect(b.estado()).toMatchObject({ cheia: 0, noBau: 28, podeGuardar:false, itens: [{ tipo:'concha', quantos:1, comida:false }] })
  expect(b.bolsa.tirar('alga')).toBe(1)
})

it('comer persiste sem bônus, não consome madeira nem aceita tipos estranhos', () => {
  const storage = loja()
  const a = new Coleta(1, { storage })
  a.apanhar(0); a.apanhar(1)
  expect(a.comer('maca')).toBe(true)
  expect(a.comer('madeira')).toBe(false)
  expect(a.guardar('__proto__')).toBe(0)
  expect(new Coleta(1, { storage }).estado().itens).toEqual([{ tipo:'madeira', nome:'Madeira', comida:false, quantos:1 }])
})

it('dados estragados e loja bloqueada não interrompem a partida', () => {
  for (const storage of [null, {getItem:()=>'{',setItem(){throw Error()}},
    {getItem(){throw Error()},setItem(){throw Error()}},
    loja({mochila:{maca:-100,banana:'1'},bau:[],receitas:42})]) {
    const a = new Coleta(1, { storage, apanhados:[NaN,-1,'0',77,null] })
    expect(a.estado().apanhados).toBe(0)
    expect(a.apanhar(0)).toBeTruthy()
    expect(a.guardar('maca')).toBe(1)
    expect(a.bolsa.noBau('maca')).toBe(1)
    a.reiniciar()
    expect(a.apanhar(0)).toBeTruthy()
    expect(a.bolsa.tem('maca')).toBe(1)
  }
})

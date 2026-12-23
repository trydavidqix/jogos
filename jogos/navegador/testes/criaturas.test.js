import {test,expect} from 'vitest'
import {existsSync,readFileSync,statSync} from 'node:fs'
import {elenco,papeis,papel} from '../src/campanha/criaturas.js'

const caminho=n=>new URL('../public/bichos/'+n+'.glb',import.meta.url)
// Lê só o cabeçalho JSON do GLB: não descodifica malha nem imagens.
const ler=n=>{const b=readFileSync(caminho(n));return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString())}

test('cada papel de cada região tem uma ficha',()=>{
  for(const [i,p] of Object.entries(papeis)){
    for(const nome of Object.values(p))expect(elenco[nome],nome).toBeDefined()
    expect(papel(i,{chefe:true})).toBe(p.chefe)
    expect(papel(i,{tipo:'vigia'})).toBe(p.vigia)
    expect(papel(i,{tipo:'lobo'})).toBe(p.guarda)
  }
  expect(papel(0,{chefe:true})).toBeUndefined()
})

test('os modelos existem, são leves e trazem os clipes pedidos',()=>{
  for(const [nome,f] of Object.entries(elenco)){
    const a=f.arquivo??nome
    expect(existsSync(caminho(a)),a).toBe(true)
    expect(statSync(caminho(a)).size,a).toBeLessThan(6e6)
    const clipes=ler(a).animations.map(c=>c.name)
    for(const c of [f.parado,f.andar,f.ataque,f.morte])
      if(c)expect(clipes.some(n=>n.endsWith(c)),`${nome}: ${c}`).toBe(true)
  }
})

import {test,expect} from 'vitest'
import {existsSync,readFileSync,statSync} from 'node:fs'
import * as T from 'three'
import {regioes} from '../src/mapa/lugares.js'
import {criarCriaturas,elenco,papeis,papel} from '../src/campanha/criaturas.js'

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

test('quem perde a vida cai ao chão, fica um momento e só depois desaparece',()=>{
  const cena=new T.Group();cena.add(new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial()))
  const clipe=n=>new T.AnimationClip(n,1,[])
  const modelos=new Map([['vespa',{scene:cena,animations:[clipe('Flying')]}],['espirito',{scene:cena,animations:[clipe('Take 001')]}]])
  for(const tipo of ['vespa','vigia']){
    const base={x:0,z:2},o={x:0,z:2,base,tipo,voa:tipo==='vespa',escala:.55,vida:2,max:2,fase:'ronda',relogio:0,brilho:0,angulo:0}
    const ator=criarCriaturas(5,modelos).para(o);let t=0
    const passar=s=>{for(const fim=t+s;t<fim;t+=1/60)ator.mover(t,regioes[5])}
    const corpo=ator.grupo.children[0]
    passar(.5);const alto=ator.grupo.position.y
    o.vida=0;o.fase='morto';passar(1)
    expect(ator.grupo.visible).toBe(true);expect(ator.grupo.position.y).toBeLessThan(alto)
    expect(Math.hypot(corpo.rotation.x,corpo.rotation.z)).toBeGreaterThan(.5)
    passar(1);expect(ator.grupo.visible).toBe(false)
    // Quando o herói recomeça, volta de pé.
    o.vida=2;o.fase='ronda';passar(1)
    expect(ator.grupo.visible).toBe(true);expect(ator.grupo.scale.x).toBeCloseTo(1)
    expect(Math.abs(corpo.rotation.x)).toBeLessThan(.01);expect(corpo.position.y).toBeCloseTo(0)
  }
})

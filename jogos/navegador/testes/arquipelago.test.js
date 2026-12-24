import {test,expect} from 'vitest'
import {Scene} from 'three'
import {criarMundo, ilhas, pontes, piso} from '../src/mapa/arquipelago.js'

test('rotas completas entre ilhas sem bloqueios ou degraus altos',()=>{
  const mundo=criarMundo(new Scene())
  expect(pontes.length).toBe(8)
  for(const {i,j} of pontes){
    const [x,z]=ilhas[i], [a,b]=ilhas[j]
    let h=piso(x,z)
    for(let n=0;n<=500;n++){
      const u=x+(a-x)*n/500,v=z+(b-z)*n/500
      if(!mundo.livre(u,v)||Math.abs(h-piso(u,v))>.17) throw Error([i,j,u,v])
      h=piso(u,v)
    }
  }
  expect(piso(60,0)).toBeNull()
})
test('cada cristal conta uma vez',()=>{
  const mundo=criarMundo(new Scene())
  for(const i of [1,1,2,4]) mundo.atualizar(...ilhas[i].slice(0,2),1)
  expect(mundo.atualizar(0,0,2)).toContain('Três cristais')
})

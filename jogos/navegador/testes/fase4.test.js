import { expect, it } from 'vitest'
import { JogoFase4, pontoTrilho } from '../src/fase4/jogo.js'
import { COZINHA, CONCHAS, MIRANTE, MOVEIS, NASCENTE, PA, PORTA_SUL, TRILHA, VIGILIA } from '../src/fase4/plano.js'

const dt = 1/60
const andar = (j, alvo, agir = false) => {
  for (let i=0; i<1500; i++) {
    const p = j.mov.pos, dx = alvo.x-p.x, dz = alvo.z-p.z, d = Math.hypot(dx,dz)
    if (d<.27) return
    const tecla = (a,b) => Math.abs(a)>.42*Math.abs(b) ? Math.sign(a) : 0
    j.passo(dt,{x:tecla(dx,dz),z:-tecla(dz,dx),agir,correr:d>1.3})
  }
  throw Error('Travou em '+JSON.stringify(j.mov.pos)+' indo até '+JSON.stringify(alvo))
}
function entrar() {
  const j = new JogoFase4()
  for (const [x,z] of TRILHA.slice(1,-1)) andar(j,{x,z})
  andar(j,PORTA_SUL)
  j.passo(dt,{agir:true})
  expect(j.modo).toBe('aviao')
  return j
}
function escoltar(j) {
  const inicio = j.tempo
  for (let i=0; i<60*150 && j.modo==='aviao'; i++) {
    const a = j.aviao, q = j.objetivo
    const erro = Math.atan2(q.x-a.x,q.z-a.z)-a.rumo
    const delta = Math.atan2(Math.sin(erro),Math.cos(erro))
    const inclinacao = Math.atan2(q.y-a.y,Math.hypot(q.x-a.x,q.z-a.z))
    j.passo(dt,{ x:Math.abs(delta)>.045 ? -Math.sign(delta) : 0,
      z:Math.abs(inclinacao-a.inclina)>.05 ? Math.sign(inclinacao-a.inclina) : 0, agir:true })
  }
  expect(j.trem.entregues).toBe(3)
  return j.tempo-inicio
}

it('percurso de teclado, da trilha até o facho, sem alterar o estado', () => {
  const j = entrar(), voo = escoltar(j)
  expect(voo).toBeGreaterThanOrEqual(89.9)
  expect(voo).toBeLessThan(120)
  expect(j.eventos.filter(v=>v.tipo==='traca')).toHaveLength(9)
  andar(j,MIRANTE)
  for (let i=0; i<420; i++) {
    j.passo(dt,{z:1,correr:true,saltar:i===0,planar:j.mov.podePlanar})
    if (i>19 && j.mov.noChao) break
  }
  expect(j.argolas.size).toBe(5)
  andar(j,PA)
  j.passo(dt,{agir:true})
  expect(j.feitos.has('pa')).toBe(true)
  andar(j,NASCENTE)
  for (const p of [{x:2,z:-24},CONCHAS[0],{x:0,z:-31},{x:0,z:-37},CONCHAS[1],{x:-6,z:-45},CONCHAS[2]]) andar(j,p,true)
  for (let i=0;i<60*38 && !j.feitos.has('roda');i++) j.passo(dt)
  expect(j.conchas).toEqual([1,1,1])
  andar(j,VIGILIA)
  j.passo(dt,{agir:true})
  for (let i=0; i<310; i++) j.passo(dt)
  expect(j.terminada).toBe(true)
  expect(j.farol).toBe(1)
  expect(j.facho).toBeGreaterThan(3)
  expect(j.noite).toBe(1)
  console.log('Percurso em segundos',j.tempo,'cozinha',voo)
  const m = j.mov
  j.reiniciar()
  expect(j.mov).toBe(m)
  expect(j.modo).toBe('pe')
  expect(j.conchas).toEqual([0,0,0])
  expect(j.feitos.size).toBe(0)
})

it('60 segundos insistindo nos cantos, sem atravessar móveis nem ficar preso', () => {
  const j = entrar(), a = j.aviao
  let caminho = 0, menor = Infinity
  for (let i=0; i<3600; i++) {
    const x = a.x, z = a.z, canto = Math.floor(i/900)
    const alvo = Math.atan2(COZINHA.x+(canto%2?32:-32)-x,COZINHA.z+(canto<2?24:-24)-z)
    j.passo(dt,{x:-Math.sign(Math.sin(alvo-a.rumo)),z:i%720<360?1:-1,correr:true})
    caminho += Math.hypot(a.x-x,a.z-z)
    if (i%60===59) { menor = Math.min(menor,caminho); caminho = 0 }
    if (Math.abs(a.x-COZINHA.x)>COZINHA.hx || Math.abs(a.z-COZINHA.z)>COZINHA.hz || a.y<0 || a.y>COZINHA.alto) throw Error('Saiu da cozinha')
    for (const c of Object.values(MOVEIS)) if (Math.abs(a.x-c.x)<c.hx && Math.abs(a.z-c.z)<c.hz && a.y>c.y0 && a.y<c.y1) throw Error('Entrou no móvel')
  }
  expect(menor).toBeGreaterThan(4)
  expect(j.trem.velocidade).toBeCloseTo(.4)
  for (let i=0; i<1200; i++) j.passo(dt)
  expect(j.tracas.filter(q=>q.estado==='pousa').length).toBeGreaterThanOrEqual(3)
  expect(j.trem.velocidade).toBe(0)
  j.passo(dt,{voltar:true})
  for (let i=0;i<30;i++) j.passo(dt)
  expect(j.modo).toBe('aviao')
})

it('trilho contínuo, com passo constante na subida e na curva', () => {
  const d = []
  for (let i=0;i<500;i++) {
    const a = pontoTrilho(i/500), b = pontoTrilho((i+1)/500)
    d.push(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z))
  }
  expect(Math.max(...d)/Math.min(...d)).toBeLessThan(1.02)
  expect(pontoTrilho(1)).toEqual(pontoTrilho(0))
  expect(pontoTrilho(-.25)).toEqual(pontoTrilho(.75))
})

it('cair sem planar permite pegar a pá e R mantém as entregas', () => {
  const j = entrar()
  escoltar(j)
  andar(j,MIRANTE)
  for (let i=0; i<600 && !j.feitos.has('praia'); i++) j.passo(dt,{z:1,correr:true,saltar:i===0})
  expect(j.feitos.has('praia')).toBe(true)
  expect(j.eventos.some(v => v.tipo==='asa' || v.tipo==='voltar')).toBe(false)
  andar(j,PA)
  j.passo(dt,{agir:true})
  const seguro = j.seguro
  j.passo(dt,{voltar:true})
  for (let i=0;i<32;i++) j.passo(dt)
  expect(j.mov.pos.x).toBeCloseTo(seguro.x)
  expect(j.mov.pos.z).toBeCloseTo(seguro.z)
  expect(j.trem.entregues).toBe(3)
  expect(j.feitos.has('pa')).toBe(true)
})

it('segurar F por um segundo dispara quatro rolhas e a mira escolhe a traça do cone', () => {
  const j = entrar()
  const a = j.aviao, q = j.tracas[0], dx = q.x-a.x, dy = q.y-a.y, dz = q.z-a.z
  const mira = {x:a.x,y:a.y,z:a.z,dx,dy,dz}
  j.passo(dt,{agir:true,mira})
  expect(j.rolhas[0].alvo).toBe(q)
  for (let i=1;i<60;i++) j.passo(dt,{agir:true,mira})
  expect(j.eventos.filter(v=>v.tipo==='rolha')).toHaveLength(4)
  expect(j.eventos.some(v=>v.tipo==='traca' && v.indice===q.id)).toBe(true)
})

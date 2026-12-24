import { expect, test } from 'vitest'
import * as T from 'three'
import { criarCameraFuga } from '../src/fase5/camera5.js'
import { JogoFase5 } from '../src/fase5/jogo.js'
import { ARCO, FIM, PINCA, TENAZ, TORRE, TRECHOS, fuga } from '../src/fase5/plano.js'

function bancada() {
  const cam = new T.PerspectiveCamera(42,16/9,.12,420)
  const c = criarCameraFuga(cam), j = new JogoFase5()
  const projetar = (p,y) => new T.Vector3(p.x,y,p.z).project(cam)
  const visivel = (p,y) => {
    const v = projetar(p,y)
    return Math.max(Math.abs(v.x),Math.abs(v.y))<1 && v.z>0 && v.z<1
  }
  return {j,c,cam,visivel}
}

test('muralha e ponte mantêm o menino e os olhos do polvo no quadro',()=>{
  const {j,c,visivel} = bancada()
  const dt = 1/30
  let ultimo
  j.corrida.velocidade = 7.2
  for(let s=350;s<FIM;s+=7.2*dt) {
    j.corrida.s=s
    j.corrida.trecho=TRECHOS.find(t=>t.ate>=s)
    const p=fuga(s)
    Object.assign(j.mov.pos,p)
    j.tempo+=dt
    j.perseguir(dt)
    c.fuga(dt,j.tempo,j)
    if(ultimo!=null) expect(Math.abs(j.polvo.y-ultimo)).toBeLessThan(.35)
    ultimo=j.polvo.y
    if(s<383) continue
    expect(visivel(p,p.y+.7),String(s)).toBe(true)
    expect(visivel(j.polvo,j.polvo.y+2),String(s)).toBe(true)
  }
})

test.each([30,144])('combate a %i Hz, controle relativo e retorno ao arco',hz=>{
  const {j,c,cam,visivel} = bancada()
  const dt=1/hz
  const vista={dist:5,por(az){this.az=az},atualizar(_,m){
    const p=m.pos
    cam.position.set(p.x+5*Math.sin(this.az),p.y+3,p.z+5*Math.cos(this.az))
    cam.lookAt(p.x,p.y+1.5,p.z)
    cam.updateMatrixWorld()
  }}
  j.corrida.s=FIM
  j.perseguir(dt)
  j.lanterna=1
  j.feitos.add('torre')
  j.feitos.add('lanterna')
  for(const q of PINCA) {
    j.mov.colocar({...q,y:TORRE.y})
    Object.assign(j.pinca,q)
    for(let i=0;i<hz;i++) c.torre(dt,i*dt,j,vista,{})
    expect(visivel(q,TORRE.y)).toBe(true)
    expect(visivel(TENAZ,TORRE.y+4)).toBe(true)
    const antes = cam.getWorldDirection(new T.Vector3()).setY(0).normalize()
    expect(antes.x).toBeCloseTo(-Math.sin(c.az))
    expect(antes.z).toBeCloseTo(-Math.cos(c.az))
    expect(cam.position.y).toBeGreaterThan(TORRE.y+5)
  }
  j.pisadas=3
  for(let i=1;i<=Math.ceil(5.55*hz);i++){
    j.desfecho=i*dt
    c.torre(dt,j.desfecho,j,vista,{})
    if(i===2*hz) {
      expect(visivel(j.mov.pos,TORRE.y+.75)).toBe(true)
      expect(visivel(j.polvo,j.polvo.y+2)).toBe(true)
    }
  }
  expect(visivel(ARCO,TORRE.y+1)).toBe(true)
  expect(c.az).toBeCloseTo(vista.az)
})

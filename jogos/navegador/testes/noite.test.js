import {test,expect,vi} from 'vitest'
import {Vector3,Scene} from 'three'
import {Relogio} from '../src/mapa/relogio.js'
import {Noturnos} from '../src/mapa/noturnos.js'
import {criarMundo} from '../src/mapa/arquipelago.js'
import {saltos,travessiaFlutuante} from '../src/mapa/lugares.js'
import {InventarioArmas} from '../src/armas/inventario.js'
import {Porte} from '../src/sistemas/armas.js'

test('dia neutro, noite por um terço dos oito minutos e transições contínuas',()=>{
  const r=new Relogio(),luz=new Vector3(),anterior=new Vector3()
  let noite=0
  for(let i=0;i<480;i++){
    r.luz(luz)
    if(r.fase==='dia')expect(luz.length()).toBe(0)
    if(r.fase==='noite')noite++
    expect(luz.distanceTo(anterior)).toBeLessThan(.075)
    anterior.copy(luz)
    r.passo(1)
  }
  expect(noite).toBe(160)
  expect(r.t).toBe(0)
  expect(anterior.length()).toBeLessThan(.004)
})
test('hora fixada só muda ao avançar manualmente',()=>{
  const r=new Relogio('dia')
  for(const fase of ['dia','tarde','noite','amanhecer','dia']){
    r.passo(333)
    expect(r.fase).toBe(fase)
    r.avancar()
  }
})

const mundo=criarMundo(new Scene())
function preparar(){
  const n=new Noturnos(mundo),o=n.todos[0]
  const m={pos:{x:o.x,z:o.z+1,y:n.piso(o.x,o.z+1)},angulo:0,noChao:true,
    repelir:vi.fn(),voltar:vi.fn(),seguro:{x:0,z:0}}
  const andar=(s,e)=>{for(let i=0;i<s*60;i++)n.passo(m,1/60,e)}
  return {n,o,m,andar}
}

test('patrulhas em chão amplo, livres de cristais, pontes e saltos',()=>{
  const {n,andar}=preparar()
  expect(n.todos.length).toBeGreaterThanOrEqual(6)
  expect(n.todos.length).toBeLessThanOrEqual(10)
  for(const o of n.todos){
    expect(Math.hypot(o.x,o.z)).toBeGreaterThan(10)
    for(const p of [...saltos.flat(),...travessiaFlutuante]){
      expect(Math.hypot(o.x-p.x,o.z-p.z)).toBeGreaterThan(4)
    }
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16
      expect(n.bloqueado(o.x+1.47*Math.sin(a),o.z+1.47*Math.cos(a))).toBe(false)
    }
  }
  andar(15,{suspenso:true})
  for(const o of n.todos)expect(n.bloqueado(o.x,o.z)).toBe(false)
})

test('aviso, dois recuos e retorno no terceiro golpe seguido, sem corações',()=>{
  const {n,o,m,andar}=preparar()
  andar(.7)
  expect(o.fase).toBe('aviso')
  expect(m.repelir).not.toHaveBeenCalled()
  m.seguro={x:o.x,z:o.z}
  andar(6.7)
  expect(m.repelir).toHaveBeenCalledTimes(2)
  expect(m.voltar).toHaveBeenCalledTimes(1)
  expect(m.seguro).toEqual({x:0,z:0})
  expect(n.seguidos).toBe(0)
})
test('sair do combate quebra a sequência e nenhuma pancada acerta durante o nado ou em interiores',()=>{
  const {n,m,andar}=preparar()
  andar(1.3)
  m.nadando=true;andar(9)
  m.nadando=false;m.galeria={};andar(4)
  expect(n.seguidos).toBe(0)
  expect(m.repelir).toHaveBeenCalledTimes(1)
})
test('defesa atordoa, rede mantém o tempo maior, acerto dobra o dano e uma nova noite repõe a patrulha',()=>{
  const {n,o,m,andar}=preparar()
  andar(.84);andar(.5,{defender:true})
  expect(o.fase).toBe('atordoado')
  n.prender(o,2);n.prender(o,.3)
  expect(o.relogio).toBe(2)
  expect(n.golpear(o,m,12)).toBe(true)
  expect(o.vida).toBe(o.max-2)
  n.ferir(o,m,1)
  expect(n.golpear(o,m,12)).toBe(false)
  n.reiniciar()
  expect(o.vida).toBe(o.max)
  expect(o.fase).toBe('ronda')
})
test('o Porte real aceita os noturnos e concede uma única concha',()=>{
  const {n,o,m}=preparar(),porte=new Porte(new InventarioArmas({storage:null}))
  porte.inv.selecionarTipo('lanca');porte.equipar()
  porte.passo(0,m,n,true)
  for(let i=0;i<4;i++){
    porte.combate.folego=100
    porte.combate.atacar('normal')
    for(let j=0;j<60;j++)porte.passo(1/60,m,n,true)
  }
  expect(o.vida).toBe(0)
  expect(porte.inv.recursos.conchas).toBe(1)
  porte.passo(0,m,null,true)
  expect(porte.alvos).toHaveLength(0)
})

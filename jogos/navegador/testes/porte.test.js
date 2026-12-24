import {describe,it,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {Bone,Group,Vector3} from 'three'
import {Porte} from '../src/sistemas/armas.js'
import {InventarioArmas} from '../src/armas/inventario.js'
import {TIPOS_ARMA} from '../src/armas/catalogo.js'
import {Confronto} from '../src/campanha/confronto.js'
import {criarPoseArma} from '../src/heroi/pose-arma.js'
import {VISUAL} from '../src/heroi/heroi.js'

const jornada=()=>({ultima:7,vitorias:0,check:0,tesouros:0,salvar(){}})
function luta(tipo='lanca',regiao=1){
  const jogo=new Confronto(jornada(),regiao),porte=new Porte(new InventarioArmas({storage:null}))
  porte.inv.selecionarTipo(tipo);porte.equipar()
  const o=jogo.guardas[0],m={pos:{x:o.x,y:0,z:o.z+1.6},angulo:0,noChao:true}
  m.pos.y=jogo.piso(m.pos.x,m.pos.z)
  const andar=(s,quieto=true)=>{for(let i=0;i<s*60;i++){porte.passo(1/60,m,jogo,true);if(quieto)for(const g of jogo.todos)if(g.fase==='atordoado')g.relogio-=1/60}}
  porte.passo(0,m,jogo,true)
  return {jogo,porte,o,m,andar}
}
describe('armas no confronto',()=>{
  it('todas as armas ferem o inimigo à frente, mesmo de costas viradas',()=>{
    for(const tipo of TIPOS_ARMA){
      const {porte,o,andar}=luta(tipo)
      const antes=o.vida
      porte.combate.atacar('normal');andar(1.2)
      expect(o.vida,tipo).toBeLessThan(antes)
    }
  })
  it('vencer dá conchas e não acerta fora do alcance',()=>{
    const {porte,o,m,andar}=luta('lanca')
    for(let i=0;i<4&&o.vida;i++){porte.combate.folego=100;porte.combate.atacar('normal');andar(.8)}
    expect(o.vida).toBe(0)
    expect(porte.inv.recursos.conchas).toBe(1)
    const b=luta('lanca');b.m.pos.z+=6
    b.porte.combate.atacar('normal');b.andar(1)
    expect(b.o.vida).toBe(b.o.max)
  })
  it('a couraça do chefe continua a proteger e a arma não funciona no Forte',()=>{
    const {jogo}=luta();jogo.estado=2
    const m={pos:{x:jogo.boss.x,z:jogo.boss.z+2}},v=jogo.boss.vida
    jogo.boss.fase='aviso';expect(jogo.golpear(jogo.boss,m,64)).toBe(false);expect(jogo.boss.vida).toBe(v)
    jogo.boss.fase='persegue';expect(jogo.golpear(jogo.boss,m,12)).toBe(true);expect(jogo.boss.vida).toBe(v-1)
    const f=new Confronto(jornada(),0),g=f.guardas[0]
    expect(f.golpear(g,{pos:{x:g.x,z:g.z}},64)).toBe(false)
  })
  it('a rede prende o inimigo e ele não ataca enquanto dura',()=>{
    const {porte,o,andar}=luta('rede')
    porte.combate.atacar('forte');andar(.8,false)
    expect(o.fase).toBe('atordoado');expect(o.relogio).toBeGreaterThan(.5)
  })
  it('a 240 fps o herói nunca vira para o lado errado ao atacar',()=>{
    const {porte,m,jogo}=luta('lanca')
    porte.combate.atacar('normal')
    for(let i=0;i<60;i++){porte.passo(1/240,m,jogo,true);if(porte.golpe?.fase==='preparacao'&&i>1)expect(Math.abs(Math.cos(m.angulo)+1)).toBeLessThan(.2)}
  })
  it('mira quem está à frente, mesmo com outro mais perto atrás',()=>{
    const {porte,m,jogo}=luta('estilingue'),[a,b]=jogo.guardas
    Object.assign(a,{x:m.pos.x,z:m.pos.z-4});Object.assign(b,{x:m.pos.x,z:m.pos.z+3})
    b.base={...b.base,z:a.base.z}
    m.angulo=Math.PI;porte.combate.atacar('normal');porte.passo(1/60,m,jogo,true)
    expect(Math.cos(m.angulo)).toBeLessThan(-.9)
    porte.largar();m.angulo=0;porte.combate.atacar('normal');porte.passo(1/60,m,jogo,true)
    expect(Math.cos(m.angulo)).toBeGreaterThan(.9)
  })
  it('o escudo levantado bloqueia e a bolha prende',()=>{
    const e=luta('escudo');e.porte.combate.atacar('forte');e.andar(.3)
    expect(e.jogo.escudo).toBeGreaterThan(0)
    const vida=e.jogo.vida;e.jogo.imunidade=0;e.jogo.dano(e.m);expect(e.jogo.vida).toBe(vida)
    const b=luta('bolhas');b.porte.combate.atacar('normal');b.andar(.7,false)
    expect(b.o.fase).toBe('atordoado')
  })
  it('o veneno gasta a vida aos poucos',()=>{
    const {porte,o,andar}=luta('lanca'),v=o.vida
    porte.alvos[0].envenenado=1;andar(1)
    expect(o.vida).toBe(v-.5)
  })
  it('o gancho leva o herói à argola, por cima da água, e larga-o no chão',()=>{
    const porte=new Porte(new InventarioArmas({storage:null})),argolas=[{x:0,y:4,z:10,destino:{x:0,z:9}}]
    const m={pos:{x:0,y:1,z:0},angulo:0,noChao:true,piso:(x,z)=>z>8?2:z<1?1:null}
    const andar=s=>{let alto=0;for(let i=0;i<s*60;i++){porte.passo(1/60,m,null,true,.78,argolas);alto=Math.max(alto,m.pos.y)}return alto}
    porte.inv.selecionarTipo('lanca');porte.equipar();andar(.1);porte.combate.atacar('normal');andar(1.5)
    expect(m.pos.z).toBe(0)
    porte.inv.selecionarTipo('gancho');porte.equipar();porte.combate.atacar('normal')
    expect(andar(2)).toBeGreaterThan(2.4)
    expect(m.pos).toEqual({x:0,y:2,z:9});expect(porte.salto).toBe(null)
    // Já lá em cima, a mesma argola não volta a puxar.
    porte.combate.folego=100;porte.combate.atacar('normal');andar(1.5);expect(m.pos.z).toBe(9)
  })
  it('trocar a arma do espaço nunca repete uma das outras',()=>{
    const {porte}=luta()
    for(let i=0;i<15;i++){porte.proxima();expect(new Set(porte.inv.espacos).size).toBe(3);expect(porte.arma.tipo).toBe(porte.inv.tipoAtual)}
  })
})
it.each([1,2,3,4])('os golpes apontam a arma para a frente e devolvem o esqueleto, idade %i',idade=>{
  const b=readFileSync(new URL('../public/heroi/heroi'+idade+'.glb',import.meta.url))
  const {nodes}=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
  const modelo=new Group(),ossos=nodes.map(n=>{const o=new Bone();o.name=n.name;if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);return o})
  nodes.forEach((n,i)=>n.children?.forEach(j=>ossos[i].add(ossos[j])))
  for(const o of ossos)if(!o.parent)modelo.add(o)
  const osso=n=>modelo.getObjectByName(n),cana=osso('cana0')
  const eixo=osso('cana1').position.clone().applyQuaternion(cana.quaternion).normalize()
  const pose=criarPoseArma({modelo,ossos:osso,alturaOlhos:VISUAL[idade].escala},eixo)
  const antes=ossos.map(o=>o.quaternion.clone()),mao=osso('maoD'),p=new Vector3(),d=new Vector3()
  for(const tipo of TIPOS_ARMA)for(const modo of ['normal','forte']){
    for(const [fase,s] of [['preparacao',.2],['acerto',.2],['voo',.2],['recuperacao',.1],[null,.6]])for(let t=0;t<s;t+=1/60){
      modelo.rotation.set(0,0,0)
      pose.animar(fase&&{tipo,modo,nivel:1,fase,progresso:Math.min(1,t/s)},1/60)
      modelo.updateMatrixWorld(true)
      d.copy(eixo).transformDirection(mao.matrixWorld)
      expect(Number.isFinite(d.x)).toBe(true)
      if(fase==='voo'&&t>.17&&tipo!=='estilingue')expect(tipo==='escudo'?d.y:d.z,tipo+modo).toBeGreaterThan(.45)
      pose.restaurar()
    }
    ossos.forEach((o,i)=>expect(o.quaternion.toArray()).toEqual(antes[i].toArray()))
  }
})

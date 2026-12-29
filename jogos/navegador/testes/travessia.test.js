import {test, expect} from 'vitest'
import {Scene} from 'three'
import {Travessia} from '../src/sistemas/travessia.js'
import {Voo} from '../src/sistemas/asa.js'
import {criarMundo} from '../src/mapa/arquipelago.js'
import {piso, pontes, eixo, saltos, centro} from '../src/mapa/relevo.js'
import {partidas,farol,ilhas} from '../src/mapa/lugares.js'

const mundo=criarMundo(new Scene())
function partir(x,z){
  const m=new Travessia(mundo.obstaculo,mundo.solo,mundo.rocha)
  m.seguro={x,z}
  m.voltar()
  return m
}
function queda(m) {
  m.pos.y+=9
  m.noChao=false
  m.vy=-3
  return m
}
const passo=(m,x,z,saltar=false)=>m.passo(1/60,{x,z,saltar,correr:true,segurarSalto:true})
test.each([[-9.5,10,0,1],[-9,-13.5,-1,0],[-8.5,14,1,0]])('rocha da margem em %f,%f detém o corpo e permite recuar',(x,z,dx,dz)=>{
  const m=partir(0,0)
  m.mergulharEm({x,z,profundidade:0},m.seguro)
  for(let i=0;i<100;i++)passo(m,dx,dz)
  expect(m.pertoRocha).toBe(true)
  expect(m.nadando).toBe(true)
  expect(m.velocidade).toBeLessThan(.05)
  expect(m.tocaRocha(m.pos.x,m.pos.y,m.pos.z)).toBe(false)
  const antes={...m.pos}
  // A primeira enseada tem outra pedra logo atrás. A saída é pela esquerda.
  for(let i=0;i<22;i++)passo(m,dz?-1:-dx,-dz)
  expect(Math.hypot(m.pos.x-antes.x,m.pos.z-antes.z)).toBeGreaterThan(.28)
})
test.each([[-9.5,8.35,0,-1],[-10.6,-13.5,1,0],[-6.65,14,-1,0]])('sair de cima da pedra em %f,%f não prende os ombros',(x,z,dx,dz)=>{
  const m=partir(x,z)
  for(let i=0;i<115;i++){
    passo(m,i>55&&dz?-1:dx,dz)
    if(m.nadando)expect(m.tocaRocha(m.pos.x,m.pos.y,m.pos.z)).toBe(false)
  }
  expect(m.nadando).toBe(true)
  expect(m.velocidade).toBeGreaterThan(2)
  expect(m.quedas).toBe(0)
})
test('a direção da câmera da enseada conduz ao cristal e permite subir ao farol',()=>{
  const {x,z,camera}=partidas.get('enseada')
  const m=partir(x,z),az=Math.atan2(camera[0],camera[2])
  const [cx,cz]=ilhas[4]
  let perto=false
  for(let i=0;i<360 && m.pos.z>farol.z+2.1;i++){
    m.passo(1/60,{x:0,z:1,correr:true,saltar:i===12,segurarSalto:true},az)
    if(Math.hypot(m.pos.x-cx,m.pos.z-cz)<.96 && m.noChao) perto=true
  }
  expect(perto).toBe(true)
  expect(m.saltos).toBe(1)
  expect(m.quedas).toBe(0)
  expect(m.pos.z).toBeLessThan(farol.z+2.2)
  expect(m.pos.y).toBeCloseTo(piso(m.pos.x,m.pos.z))
})
test('a asa pousa na trilha da enseada antes do cristal',()=>{
  const {x,z}=partidas.get('enseada')
  const m=partir(x,z),v=new Voo(mundo.copa)
  m.angulo=Math.PI
  expect(v.ligar(queda(m))).toBe(true)
  for(let i=0;i<550&&v.ativo;i++) v.passo(m,{x:0,z:0,correr:m.pos.z<ilhas[4][1]+3},1/60)
  expect(v.ativo).toBe(false)
  expect(m.noChao).toBe(true)
  expect(m.pos.z).toBeGreaterThan(ilhas[4][1])
  expect(m.pos.z).toBeLessThan(z-4)
  expect(m.pos.y).toBeCloseTo(piso(m.pos.x,m.pos.z))
})
test('a costa leste da enseada permite nadar até o mar aberto',()=>{
  const z=ilhas[4][1]
  let x=0
  while(x<24 && piso(x,z)!=null)x+=.1
  const m=partir(x-.6,z)
  for(let i=0;i<100 && !m.quedas;i++)passo(m,1,0)
  expect(m.quedas).toBe(0)
  expect(m.nadando).toBe(true)
  expect(m.pos.y).toBeLessThan(0)
})
test('o controle atravessa as oito pontes nos dois sentidos',()=>{
  for(const p of pontes) for(const sentido of [1,-1]){
    const a=sentido===1?0:p.d
    const m=partir(p.x+p.u*a,p.z+p.v*a)
    // Subir desacelera o personagem. Medir a chegada em vez de exigir a velocidade do plano.
    const destinoX=p.x+p.u*(p.d-a),destinoZ=p.z+p.v*(p.d-a)
    for(let i=0;i<1.25*60*p.d/m.correr;i++){
      passo(m,p.u*sentido,-p.v*sentido)
      if(Math.hypot(m.pos.x-destinoX,m.pos.z-destinoZ)<.12)break
    }
    expect(m.quedas).toBe(0)
    expect(Math.hypot(m.pos.x-p.x-p.u*(p.d-a),m.pos.z-p.z-p.v*(p.d-a))).toBeLessThan(.4)
  }
})
for(const s of [-1,1]){
  test('da praça pela cortina de água até a lagoa '+s,()=>{
    const m=partir(23*s,-17)
    for(let n=0;n<340&&m.pos.z> -33;n++){
      const a=m.pos.z>-20?23+(-m.pos.z-17)*.72:eixo(1,m.pos.z-.52)
      passo(m,(a*s-m.pos.x)/.32,1)
    }
    expect(m.quedas).toBe(0)
    expect(m.pos.z).toBeLessThan(-32.8)
    expect(m.pos.y).toBeCloseTo(piso(m.pos.x,m.pos.z))
  })
  for(const velocidade of [1.95,3.2,5.6]){
    test('seis saltos consecutivos, lado '+s+' a '+velocidade+' m/s',()=>{
      const m=partir(s*4.8,-7.1)
      m.correr=velocidade;m.andar=.4*velocidade
      const pista=saltos[s<0?0:1]
      let i=0
      for(let n=0;n<640 && i<pista.length;n++){
        const p=pista[i], dx=centro(p,m.tempo+.69)-m.pos.x,dz=m.pos.z-p.z
        const dist=Math.hypot(dx,dz)
        passo(m,dx/dist,dz/dist,m.noChao&&dist<(velocidade<2?1.69:2.24))
        if(m.plataforma===p) i++
      }
      expect(m.quedas).toBe(0)
      expect(i).toBe(6)
      expect(m.saltos).toBe(6)
    })
  }
}
test.each([-4.8,4.8])('aterrissar da primeira pedra permite continuar correndo até o Porto, x=%f',x=>{
  const m=partir(x,-7.12)
  for(let n=0;n<100&&!m.plataforma;n++)passo(m,0,1,m.noChao&&m.pos.z< -8.37)
  expect(m.plataforma).toBe(saltos[x<0?0:1][0])
  for(let n=0;n<24;n++)passo(m,0,0)
  for(let n=0;n<108;n++)passo(m,0,-1)
  expect(m.noChao).toBe(true)
  expect(m.pos.z).toBeGreaterThan(-7.2)
})
test('cair da pista permite nadar e voltar à margem',()=>{
  const m=partir(-4.8,-7)
  for(let n=0;n<90&&!m.quedas;n++) passo(m,0,1)
  expect(m.quedas).toBe(0)
  expect(m.nadando).toBe(true)
  for(let n=0;n<125;n++)passo(m,0,-1)
  expect(m.pos.z).toBeGreaterThan(-8.5)
  expect(m.noChao).toBe(true)
})
test('voo, freio, pouso e caminhada sem deslocamento súbito',()=>{
  const m=partir(0,0),v=new Voo(mundo.copa)
  m.angulo=Math.PI
  v.ligar(queda(m))
  for(let i=0;i<500&&v.ativo;i++) v.passo(m,{x:0,z:0,correr:m.pos.z<-25.5},1/60)
  expect(v.ativo).toBe(false)
  expect(m.pos.z).toBeLessThan(-26)
  const z=m.pos.z
  passo(m,0,1)
  expect(Math.abs(z-m.pos.z)).toBeLessThan(.1)
  expect(m.pos.y).toBeCloseTo(piso(0,m.pos.z))
})
test('a asa exige queda fora da gruta do moinho',()=>{
  const v=new Voo()
  expect(v.ligar(queda(partir(0,-30)))).toBe(true)
  expect(new Voo().ligar(queda(partir(eixo(-1,-26),-26)))).toBe(false)
})
test('inércia da curva e impulso',()=>{
  const m=partir(0,0),v=new Voo(mundo.copa)
  v.ligar(queda(m))
  for(let i=0;i<72;i++) v.passo(m,{x:1,z:1,segurarSalto:true},1/60)
  expect(v.velocidade).toBeGreaterThan(15)
  expect(v.rumo).toBeLessThan(-1)
  const a=v.banco
  v.passo(m,{x:0,z:0},1/60)
  expect(v.banco).toBeGreaterThan(a)
  expect(v.banco).toBeLessThan(-.3)
})
test('o ar da cachoeira eleva a asa sem impulso',()=>{
  const v=new Voo()
  const m=partir(-4.8,-7.1)
  v.ligar(queda(m))
  Object.assign(m.pos,{x:-4.8,y:10,z:-22})
  m.angulo=v.rumo=Math.PI
  v.abrindo=v.erguer=v.subida=0
  v.passo(m,{x:0,z:0},1/60)
  expect(v.corrente).toBeGreaterThan(.9)
  expect(v.subida).toBeGreaterThan(0)
})

test('asa só na descida perigosa e sem impulso ao abrir',()=>{
  const m=new Travessia(()=>false,()=>0), asa=new Voo()
  expect(asa.ligar(m)).toBe(false)
  m.noChao=false;m.pos.y=6;m.vy=2
  expect(asa.ligar(m)).toBe(false)
  m.pos.y=1.99;m.vy=-2
  expect(asa.ligar(m)).toBe(false)
  m.pos.y=2
  expect(asa.ligar(m)).toBe(true)
  for(let i=0;i<18;i++){
    const y=m.pos.y
    asa.passo(m,{x:0,z:0},1/60)
    expect(m.pos.y).toBeLessThanOrEqual(y)
  }
})
test.each([['aventura',70,0],['passeio',100,1],['desafio',100,0]])('queda de dois metros em %s',(ritmo,vida,quedas)=>{
  const m=new Travessia(()=>false,()=>1)
  m.ritmoQueda=ritmo;m.noChao=false;m.pos.y=3;m.vy=-1;m.coyote=0
  for(let i=0;i<60;i++)m.passo(1/60,{})
  expect(m.vidaQueda).toBe(vida)
  expect(m.quedas).toBe(quedas)
  expect(m.noChao).toBe(true)
})
test('o salto comum não abre a asa nem tira energia',()=>{
  const m=new Travessia(()=>false,()=>1), asa=new Voo()
  m.ritmoQueda='aventura'
  for(let i=0;i<80;i++){
    m.passo(1/60,{saltar:i===0,segurarSalto:true})
    expect(asa.disponivel(m)).toBe(false)
  }
  expect(m.vidaQueda).toBe(100)
})

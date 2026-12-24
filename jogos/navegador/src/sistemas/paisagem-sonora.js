import {galeria, gruta, moinho, naufragio, xGruta, xQueda} from '../mapa/lugares.js'
import {caminhos, ponteEm, suave, terreno} from '../mapa/relevo.js'

const {abs, hypot, min, max} = Math
export const fundos = ['porto','valdora','bosque','vulcao','neve','ceu','deserto','abismo']
export const chefes = ['pinca','bronze','cervo','brasa','rosnado','serpe','mandibula','infera']
export const passos = ['areia','pedra','grama','pedra','nevePasso','grama','areia','pedra']

// Trabalhar com a posição do menino evita aumentar o volume ao girar a câmera.
export function paisagem(mov, ambiente, voo, veiculo) {
  const {x,y,z} = mov.pos, local = mov.galeria
  if (local?.expedicao) return {[fundos[local.r.i]]:.59}
  if (local) {
    const d = min(hypot(abs(x)-5.26,z+9.6), hypot(x,z+26))
    return {templo:.64, cachoeira:.22*suave(12,4,d)}
  }
  const {calendario, relogio} = ambiente
  const profundo = mov.nadando ? suave(.05,.75,mov.imersao) : 0
  const casco = suave(14,3,hypot(x-naufragio.x,z-naufragio.z,y-naufragio.y))
  const mar = {mergulho:profundo*(.72-.23*casco), madeiraVelha:profundo*casco*.66}
  if (profundo===1) return mar
  const abrigo = gruta(x,z)
  const altura = voo || veiculo==='nave' ? suave(1,12,y) : 0
  const ar = (1-profundo)*(1-.83*altura)
  const chuva = calendario.chove && !abrigo
  const inverno = calendario.indice===3
  const t = relogio.t
  const noite = suave(235,280,t)-suave(420,450,t)
  const mata = suave(15,4,min(hypot(x+23,z+17),hypot(x-23,z+17)))
  const queda = suave(14,2,min(hypot(abs(x)-xGruta,z+19.94),hypot(abs(x)-xQueda,z+23.95)))
  const velas = suave(10,2,hypot(x-moinho.x,z-moinho.z))
  const exterior = ar*(abrigo ? .07 : 1)
  const praia = 1-.7*suave(.3,4,y)
  const tranquilo = (chuva ? .54 : 1)*(1-.6*queda)
  return {
    ...mar,
    porto:exterior*praia*(1-.66*mata)*.63*tranquilo,
    bosque:exterior*mata*(1-noite)*.62*tranquilo,
    ceu:altura*.54,
    noite:exterior*noite*.54*tranquilo,
    neve:chuva && inverno ? .63*(1-profundo) : 0,
    chuva:chuva && !inverno ? .68*(1-profundo) : 0,
    moinho:exterior*velas*.55,
    cachoeira:ar*queda*(abrigo ? .38 : .68),
    templo:abrigo ? .48*ar : 0
  }
}

export function pisoSonoro(mov, calendario) {
  const {x,y,z} = mov.pos, local = mov.galeria
  if (local?.expedicao) {
    if (z<-15 && z>-25 && !local.r.vao && local.r.i!==4) return 'madeira'
    return passos[local.r.i]
  }
  if (local) return z<galeria.margem && z>galeria.outra ? 'madeira' : 'pedra'
  if (mov.plataforma) return 'pedra'
  if (ponteEm(x,z)) return 'madeira'
  if (gruta(x,z) || y>terreno(x,z)+.28) return 'pedra'
  if (calendario.indice===3 && y>.6) return 'nevePasso'
  if (y<.16) return 'poca'
  if (y<.6) return 'areia'
  return terreno(x,z,caminhos)<1.22 ? 'cascalho' : 'grama'
}

// As malhas da fauna já contêm os desvios e as posições finais de cada bicho.
// Ler só as instâncias ativas, algumas vezes por segundo, sem repetir órbitas.
const fauna = {
  gaivota:['gaivota',16], peixe:['cardume',3.3], tartaruga:['tartaruga',4.5],
  raia:['raia',6], medusa:['medusa',3.7], tubarao:['tubarao',7],
  'Calha · golfinho':['golfinho',12], 'Calha · tartaruga':['tartaruga',5],
  'Calha · raia':['raia',6], 'Calha · cardume':['cardume',4]
}
export function localizarAnimais(cena) {
  const fontes = []
  cena.traverse(obj => {
    const par = fauna[obj.name]
    if (par) fontes.push({obj,nome:par[0],raio:par[1]})
  })
  return fontes
}
export function animaisProximos(fontes, pos, abaixo) {
  const perto = new Map()
  for (const {obj,nome,raio} of fontes) {
    if (!obj.visible || abaixo === (nome==='gaivota')) continue
    const a = obj.instanceMatrix?.array
    for (let i=0; i<(a ? obj.count : 1); i++) {
      const k = 16*i+12
      const x = (a ? a[k] : obj.position.x)-pos.x
      const y = (a ? a[k+1] : obj.position.y)-pos.y
      const z = (a ? a[k+2] : obj.position.z)-pos.z
      const d = x*x+y*y+z*z
      if (d>=raio*raio || d>=(perto.get(nome)?.d ?? Infinity)) continue
      perto.set(nome,{nome,x,z,d,volume:.15+.31*suave(raio,0,Math.sqrt(d))})
    }
  }
  return perto
}

// Onde fica cada coisa no mundo. Só números e contas simples, em metros:
// x cresce para leste, z negativo é o norte e y é a altura absoluta.
// Mudar um lugar aqui muda o chão, a física, as construções e os textos.
const {abs,sin,hypot}=Math

// [x, z, raio, altura, nome]
export const ilhas = [
  [0,0,10,1.25,'Porto das Velas'],
  [-23,-17,11,2.1,'Bosque de Âmbar'],
  [23,-17,11,1.35,'Jardim das Marés'],
  [0,-32,9,6.6,'Alto do Moinho'],
  [0,-57,12,3.8,'Enseada da Lua']
]
// Pares de ilhas ligadas por ponte.
export const ligacoes=[[0,1],[0,2],[0,3],[1,3],[2,3],[1,4],[2,4],[3,4]]
export const recife={x:22,z:20,raio:6.4}
export const pontoMergulho={x:23,z:7.65,profundidade:2.55}
export const mar={esquerda:-61,direita:61,norte:-84,sul:43,superficie:0}
// Duas galerias na fossa oriental e a passagem oculta do lado do Bosque.
export const cavernas=[
  {nome:'Catedral de Nácar',x:42,inicio:9,fim:-9,cor:0x55ffe0},
  {nome:'Fenda das Medusas',x:42,inicio:-15,fim:-34,cor:0xff9a56},
  {nome:'Cripta das Estrelas',x:-46,inicio:-23,fim:-44,cor:0xaf8aff}
]
// Na calha oeste, a onze metros da boca da Cripta.
export const naufragio={x:-46,y:-10.3,z:-12,giro:-.16,inclinacao:.19}
// Centros dos percursos em água livre, longe de portais e túneis.
export const bancosMarinhos=[
  {tartaruga:[-46,-5.1,-7],raia:[-50,-4.9,-12],golfinho:[-46,-2.9,-17],cardume:[-42,-6.1,-9]},
  {tartaruga:[26,-2.65,7],raia:[33,-3.6,13],golfinho:[36,-2.2,20],cardume:[24,-3.5,6]}
]
export const portas=cavernas.map(c=>({x:c.x,z:c.inicio+3,profundidade:6.25}))
export const perolas=cavernas.map(c=>({x:c.x,z:(c.inicio+c.fim)*.5,y:-6.85}))
export const santuario={x:42,z:-42,y:-6.65}
export const pilares=[-1,1].flatMap(s=>Array.from({length:4},(_,j)=>({
  x:santuario.x+s*(j===3?3.47:5.72),z:santuario.z+3.1-j*2.48,
  topo:j===3?-3.8:-6.6+.94*Math.sin(3*s+j*2)
})))
export const vigilia={x:0,z:-60.45}

// Rotas do Mapa 1. Cada par é (x,z). O colo entre as duas margens é o
// único ponto de travessia obrigatória. A relíquia fica fora da rota.
export const regioes=[
  ['Forte da Ressaca','Tenaz, senhor das marés','caranguejo','Destrave o molinete','Acenda a torre do cais','Bússola de madrepérola',[-5,-9],0,[5,-29],[1,-44],[10,-5],2,0x68b8de,0x78eee1,0x146579],
  ['Reino de Valdora','O cavaleiro de bronze','sentinela','Toque o sino da feira','Erga a grade da muralha','Coroa de cobre',[6,-8],3,[-4,-30],[-5,-45],[-11,-6],4,0x91c8db,0xffd889,0xa84b2a],
  ['Floresta dos Antigos','Cervo das raízes','cervo','Desperte o salgueiro','Ilumine a árvore-mãe','Semente do tempo',[-7,-6],-5,[3,-31],[7,-45],[9,-11],3,0x74c0aa,0xb7ff75,0x255e49],
  ['Coração Vulcânico','Brasa, o devorador','fera','Abra a válvula de basalto','Resfrie a forja','Obsidiana viva',[4,-11],-3,[-8,-29],[0,-43],[-10,-4],5,0x783c39,0xffc258,0x85352a],
  ['Cordilheira de Cristal','Lobo da geada','lobo','Repique o sino de gelo','Ative o braseiro','Flor das neves',[-6,-10],1,[7,-31],[3,-46],[10,-8],7,0x99badd,0x74f4ff,0x4863a2],
  ['Arquipélago Celestial','Serpe da tempestade','serpe','Inverta a gravidade','Trave o astrolábio','Pena do vendaval',[6,-7],5,[-2,-31],[-8,-43],[-9,-10],6,0x8aacfa,0xffef99,0x625eab],
  ['Deserto dos Ecos','Mandíbula, o crocodilo das dunas','crocodilo','Alinhe o sol poente','Gire o espelho do nascente','Olho de âmbar',[-7,-8],-4,[5,-30],[6,-46],[10,-6],3,0xffbc7c,0x9dffff,0xc2833b],
  ['Abismo Esquecido','Ínfera, a última dragonesa','dragao','Quebre a corrente da noite','Liberte a luz do farol','Coração da aurora',[7,-10],0,[-6,-29],[0,-46],[-11,-9],4,0x302849,0xffb77e,0x753782]
].map(([nome,chefe,tipo,primeira,segunda,reliquia,a,colo,b,fim,desvio,subida,ceu,luz,cor],i)=>{
  const ponto=([x,z])=>({x,z})
  const inicio={x:0,z:7},arena=ponto(fim),alta=ponto(b),baixa=ponto(a)
  const trilha=[inicio,baixa,{x:colo,z:-15},{x:colo,z:-25},alta,arena]
  return {i,nome,chefe,tipo,primeira,segunda,reliquia,inicio,arena,alta,baixa,colo,desvio:ponto(desvio),
    subida,ceu,luz,cor,trilha,vao:[3,5,7].includes(i),posto:{x:colo,z:-26},
    guardas:[{x:baixa.x*.45,z:-2},{x:baixa.x,z:baixa.z+1},{x:alta.x,z:alta.z-1}],
    marco:{x:arena.x,z:arena.z-7},vendedor:{x:-2,z:4}}
})
export const lanternas=[[-21,-15],[-23,-13],[-25,-15]]
// Centros dos anéis de ferro e pousos livres na face interna de cada suporte.
export const argolas=[
  {x:-2.2,y:3.22,z:8.35,destino:{x:-1,z:7}},
  {x:-22.3,y:3.7,z:-9.6,destino:{x:-21,z:-10.65}},
  {x:24.8,y:2.87,z:-13.1,destino:{x:23.5,z:-13.35}},
  {x:-2.55,y:8.89,z:-32.6,destino:{x:-1.3,z:-32}},
  {x:-1.95,y:6.73,z:-49.25,destino:{x:-1.25,z:-50.5}},
  {x:20,y:2.26,z:22.1,destino:{x:20.75,z:21.5}}
]
export const aros=[-39,-45,-51].map(z=>({x:0,y:12,z}))
export const lancamento={x:0,z:-55}
export const enseadaSegura={x:0,z:-54}
export const praiaLua={x:13,z:-48.36,y:.39}
export const trilhaLua={x:6,z:-50.7,y:3.54}
export const cardumes=[[23,6],[20,4],[25,8],[4,-16],[-5,-17],[-17,-7],[34,-35],[-22,-44],[0,19],[15,-43],
  [42,4],[42,-6],[42,-22],[42,-31],[42,-41],[-46,-31],[-46,-40],[34,8],[18,33],[-16,22],[-13,-46],[32,-56]]
// Manchas de terra que recortam a costa: [x, z, raio em x, raio em z]
export const costa=[
  [0,0,10.5,10],[7,4,8,7],[-8,1,7,5],[-5,9,5,6],
  [-23,-17,12,10],[-33,-12,6,6],[-29,-24,8,10],[-27,-34,6,6],
  [23,-17,12,10],[28,-11,6,9],[26,-26,7,11],[27,-34,7,5],
  [0,-32,10,10],[-8,-31,6,7],[6,-36,8,8],
  [0,-57,13,12],[-10,-61,8,8],[6,-65,8,10],[12,-53,7,6]
]
// Montanhas: [x, z, raio, altura]
export const picos=[
  [-11,2,4.2,3.7],[10,5,5,4.3],[-7,10,3.5,3.8],
  [-32,-18,6,9],[-30,-26,5,9],[31,-24,5,11],[30,-10,5,5],
  [-7,-29,5.6,9],[6,-31,5,11],[7,-37,6,8],
  [-10,-60,7,13],[7,-65,7,15],[12,-55,5,8],[-1,-67,6,7]
]

// Construções. O chão fica plano em volta: `plano` é [onde começa, onde já está nivelado].
// `teto` é [raio, altura] do volume que a asa e a câmera respeitam.
// Reservar um metro à esquerda do eixo dos aros. Antes, a área de proteção
// das pás empurrava a asa para cima até em x=-0,001, acima do primeiro aro.
export const moinho={x:-5,y:7,z:-36,cor:0xb84929,plano:[3,1],teto:[4,15]}
export const casas=[
  {x:-6,y:1.45,z:2,cor:0xa4482b,plano:[3,1.8],teto:[3,6.6]},
  {x:6,y:1.45,z:2,cor:0x21536a,plano:[3,1.8],teto:[3,6.6]}
]
// As casas permanecem dentro das reservas da praça. Medidas incluem o beiral.
export const fachadas=[
  {modelo:'Sobrado',largura:2.96,altura:3.68,fundo:2.98,giro:Math.PI},
  {modelo:'Pousada',largura:3.12,altura:3.44,fundo:3.1,giro:-Math.PI/2}
]
export const aqueduto={x:0,y:2.6,z:-61,modulo:5.2}
export const farol={x:0,y:5,z:-63,plano:[3,1.5],teto:[3,16]}
export const subidaFarol={origem:ilhas[4],destino:farol,curva:.38}
export const mercado=[
  {x:-4.3,y:.99,z:6.25,cor:0xc96237,plano:[2.3,1.3],teto:[2,4.6]},
  {x:4.2,y:.92,z:6.4,cor:0x16877e,plano:[2.3,1.3],teto:[2,4.6]},
  {x:8.6,y:1.55,z:.5,cor:0x315a80,plano:[2,1.15],teto:[2,5.2]}
]
export const construcoes=[moinho,farol,...casas,...mercado]
// Ilhas que guardam um cristal no centro.
export const comCristal=[1,2,4]

// As duas grutas e as duas quedas centrais são espelhadas: uma de cada lado, em -x e +x.
export const xGruta=26, xQueda=4.85
export function leitoCachoeira(x,z){
  return ((abs(x)-xGruta)/2.86)**2+((z+18.74)/1.77)**2<1
}
export function eixo(s,z){return s*(xGruta+1.15*sin((z+21)*.48))}
// O interior usa coordenadas locais. O arco fica à direita de quem entra no Bosque.
export const arcoBosque={x:eixo(-1,-24)+1.4,z:-24}
export const galeria={
  entrada:{x:0,z:.45}, roda:{x:-1.95,z:-3.75}, piso:1.6,
  inicio:2.8, margem:-5, outra:-11, mirante:-16, largura:3.45, meiaPonte:1.06
}
export function juntoAoArco(x,z){
  return gruta(x,z) && Math.abs(z-arcoBosque.z)<1.32 && Math.abs(x-arcoBosque.x)<2.64
}
function desvio(x,z){return abs(abs(x)-eixo(1,z))}
function trecho(z){return z<-20.6 && z>-31.3}
export function gruta(x,z){return trecho(z) && desvio(x,z)<2.1}
export function paredeGruta(x,z){
  if(!trecho(z)||abs(x)<=18) return false
  if(Math.abs(z-arcoBosque.z)<1.36 && x>arcoBosque.x-.48 && x<arcoBosque.x+1.5)return true
  const d=desvio(x,z)
  return d>1.55 && d<4.2
}
// Topo dos paredões: 0 onde não há nada por cima do chão.
export function tetoRochas(x,z){
  const a=abs(x)
  if(z<-18.9 && z>-33 && desvio(x,z)<5.4) return 14
  if(z<-21 && z>-31 && abs(a-6)<4.4) return 15.8
  if(z<-29 && z>-37 && abs(a-8)<3.15) return 19
  for(const c of construcoes) if(hypot(x-c.x,z-c.z)<c.teto[0]) return c.teto[1]
  return 0
}

// Duas pistas de pedras flutuantes, uma de cada lado da ponte central.
export const saltos=[-1,1].map(s=>Array.from({length:6},(_,i)=>({
  x:s*(4.8+(s>0?[0,.55,.95,.25,-.36,0][i]:0)), z:-10.6-i*2.15,
  y:1.46+i*.45, meio:.78, movel:s>0 && (i===2||i===4)
})))
export const travessiaFlutuante=Array.from({length:5},(_,i)=>({
  x:24,z:-4.38+2.03*i,y:.68+.22*i,meio:.78,movel:i===1||i===3
}))
saltos.push(travessiaFlutuante)
export const entradaCripta={x:eixo(-1,-33),z:-33}

// Pontos de partida por endereço (?regiao=nome): posição, para onde o herói olha e câmera.
export const partidas=new Map([
  ['prado',{x:0,z:2.4}],
  ['praia',{x:6,z:-8.99,camera:[-1.68,2.95,3.57]}],
  ['recife',{x:recife.x,z:recife.z-3,camera:[0,2.11,4.7]}],
  ['cachoeira',{x:-25.54,z:-16.24,camera:[.28,2.95,5.05],alvo:1.55}],
  ['vale',{x:0,z:-15.4,camera:[.16,1.24,10.6]}],
  ['clareira',{x:1.35,z:5.75,camera:[-1.16,1.69,3.8]}],
  ['bosque',{x:-23,z:-15}],
  ['jardim',{x:23,z:-15}],
  ['moinho',{x:0,z:-30}],
  ['enseada',{x:-.52,z:-49,camera:[.48,2.85,13.7],alvo:1.72}]
])

// Textos do ecrã.
export function nomeDoLugar(x,z){
  if(hypot(x-santuario.x,z-santuario.z)<7)return 'Santuário da Guardiã'
  for(const c of cavernas)if(abs(c.x-x)<6&&z<c.inicio+4&&z>c.fim-2)return c.nome
  if(hypot(x-recife.x,z-recife.z)<11)return 'Recife do Coral'
  if(gruta(x,z)) return 'Gruta das Correntes'
  if(abs(x)>21&&z<-31) return 'Lagoa secreta'
  if(abs(x)<7&&abs(x)>2&&z<-8&&z>-22) return 'Pedras do vento'
  return ilhas.find(([a,b,r])=>hypot(x-a,z-b)<r+1)?.[4]??'Mar de Âmbar'
}
export function dicaDoLugar(x,z){
  if(gruta(x,z)) return 'Siga os cristais até a outra saída'
  if((abs(x)>2 && abs(x)<7 && z<-6 && z>-23)||abs(x-24)<1.9&&z>-6&&z<6) return 'Aperte Espaço de novo na descida para quicar nas pedras'
  if(abs(x)>20&&z<-15&&z>-21) return 'Uma luz brilha por trás da água'
  return ''
}

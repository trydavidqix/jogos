// Planta do final, A vez de voltar. Fonte única das medidas: regras, chão, peças e imagem.
// Porto das Velas ao anoitecer. A praça fica em (0,0); o cais segue para -z até à ilhota do farol.
export const limitar=(n,a,b)=>Math.max(a,Math.min(b,n))
export const suave=t=>{t=limitar(t,0,1);return t*t*(3-2*t)}
export const distancia=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const areas=['praca','cais','farol','rede','volta','gesto','fim']
export const missao=['praca','farol','rede','volta']
export const capitulo=['Oito lanternas','A última linha','A vez de voltar']
export const INICIO={x:0,z:24}
export const MAR=-1.15
// As oito ilhas, na ordem da história. A cor é a da luz de cada uma.
export const ILHAS=[
  {id:'forte',nome:'Forte da Ressaca',guardiao:'Tenaz',reliquia:'Bússola de madrepérola',cor:'#5fd0e8',verso:'Apontou pra praia mesmo quando todo mundo procurava no mar.'},
  {id:'valdora',nome:'Reino de Valdora',guardiao:'O cavaleiro de bronze',reliquia:'Coroa de cobre',cor:'#ffb35a',verso:'Coube numa cabeça bem pequena. Sobrou espaço para duas orelhas.'},
  {id:'floresta',nome:'Floresta dos Antigos',guardiao:'Cervo das raízes',reliquia:'Semente do tempo',cor:'#8fe06a',verso:'Guarda o verão em que a vara ainda dava folhas.'},
  {id:'vulcao',nome:'Coração Vulcânico',guardiao:'Brasa',reliquia:'Obsidiana viva',cor:'#ff6a3a',verso:'Brasa soprou até ver, no vidro, uma porta em vez de uma jangada.'},
  {id:'cristal',nome:'Cordilheira de Cristal',guardiao:'Lobo da geada',reliquia:'Flor das neves',cor:'#bfe8ff',verso:'Brotou onde duas botas ficaram esperando.'},
  {id:'celeste',nome:'Arquipélago Celestial',guardiao:'Serpe da tempestade',reliquia:'Pena do vendaval',cor:'#b49cff',verso:'Foi a primeira a avisar que o vento tinha virado. Voou de ré.'},
  {id:'deserto',nome:'Deserto dos Ecos',guardiao:'Mandíbula',reliquia:'Olho de âmbar',cor:'#ffd84a',verso:'Lê pelo avesso. Tente com a palavra OVO.'},
  {id:'abismo',nome:'Abismo Esquecido',guardiao:'Ínfera',reliquia:'Coração da aurora',cor:'#66f0c8',verso:'Ficou quentinho de tanto dormir debaixo de uma asa.'}
]
// O toco grande no meio da praça guarda as relíquias. Quem anda desvia-se destes círculos.
export const TOCO={x:0,z:0,r:4.4,alto:1.15}
// Oito lanternas em roda na praça; a abertura a norte (-z) dá para o cais e a sul (+z) para a trilha.
export const PRACA={x:0,z:0,raio:15.5}
export const LANTERNAS=[-62,-90,-118,-146,146,118,90,62].map((g,i)=>{const a=g*Math.PI/180;return {i,x:11.5*Math.sin(a),z:-11.5*Math.cos(a)}})
export const OBSTACULOS=[TOCO,...LANTERNAS.map(l=>({x:l.x,z:l.z,r:.5}))]
// Cais de tábuas por cima do mar, com oito estacas alternadas: a 0 fica junto do farol, a 7 junto da praia.
export const CAIS={z0:-20,z1:-68,meia:2.6}
export const ESTACAS=Array.from({length:8},(_,i)=>({i,x:(i%2?1:-1)*2.15,z:-64+i*5.6}))
export const GUARDIOES=ESTACAS.map(({i,x,z})=>({i,x:Math.sign(x)*13.5,z,lado:Math.sign(x)}))
export const ILHOTA={x:0,z:-77,raio:10.5}
export const FAROL={x:0,z:-81}
export const MESA={x:0,z:-73.4}           // enigma 0, a lente do farol
export const NO={x:0,z:-66.5}             // enigma 1, a rede embaraçada, antes de voltar pelo cais
// Praia ao lado do cais: aqui a raposa senta e ele vai até ela.
export const PRAIA={x:-9,z:-17,raio:7}
export const RAPOSA={x:-10.5,z:-19.5}
export const PESCA={x:-7.2,z:-21.2}       // margem para pescar ao lado dela
// Meia largura livre em cada z, a pé. null = fora do caminho.
export function meia(z){
  if(z>PRACA.raio)return 2.6
  if(z>-14)return Math.max(2.6,Math.sqrt(Math.max(0,PRACA.raio**2-z*z)))
  if(z>CAIS.z1)return CAIS.meia
  const d=ILHOTA.raio**2-(z-ILHOTA.z)**2
  return d>0?Math.max(CAIS.meia,Math.sqrt(d)-1.2):null
}
const ruido=(x,z)=>Math.sin(x*.19+z*.07)*.5+Math.sin(z*.23-x*.11)*.35+Math.sin(x*.51+z*.43)*.15
// Terra firme: aldeia plana, areia que desce para o mar a norte, colinas a sul.
export function altura(x,z){
  const praia=suave((z+27+1.6*Math.sin(x*.13)+6*Math.exp(-(((x+10)/7)**2)))/13),lados=suave((58-Math.abs(x)+3*Math.sin(z*.1))/14)
  let y=-4.2+4.2*praia*lados
  const dentro=suave((26-Math.hypot(x,z*.95))/8)
  y+=(1-dentro)*praia*lados*.35*ruido(x,z)
  y+=suave((z-24)/40)*9*lados+suave((Math.abs(x)-24)/26)*suave((z+4)/20)*4*lados
  const trilha=suave((5-Math.abs(x))/3)*suave((z-12)/6)
  y+=(Math.max(0,(z-26)*.1)-y)*trilha*(z<70?1:0)
  const i=Math.hypot(x-ILHOTA.x,z-ILHOTA.z)
  if(i<ILHOTA.raio+7)y=Math.max(y,-4.2+4.2*suave((ILHOTA.raio+5+.8*Math.sin(Math.atan2(x,z+77)*5)-i)/5.5))
  return y
}
// Altura onde se pisa: o cais fica sempre a 0.
export const piso=(x,z)=>z<CAIS.z0+3&&z>CAIS.z1-1&&Math.abs(x)<=CAIS.meia+.4?0:altura(x,z)

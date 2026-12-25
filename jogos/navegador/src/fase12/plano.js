// Planta da Fase 12, Abismo Esquecido. Fonte única das medidas: regras, chão e imagem.
// Tudo segue para -z: quadros que se atravessam, corrida a giz, dobra, arena, Ínfera e arco.
export const limitar=(n,a,b)=>Math.max(a,Math.min(b,n))
export const suave=t=>{t=limitar(t,0,1);return t*t*(3-2*t)}
export const distancia=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const areas=['galeria','giz','dobra','batalha','vigia','infera','arco','fim']
export const missao=['galeria','giz','dobra','batalha']
export const capitulo=['Dentro dos quadros','O menino de giz','A dobra que faltava']
export const INICIO={x:0,z:13}
// O caminho serpenteia; perto de cada moldura estreita para caber na passagem.
export const centro=z=>z>-4?0:3.4*Math.sin((z+4)*.047)*suave((-4-z)/14)
export const QUADROS=[-16,-52,-88,-126].map((z,i)=>({x:centro(z),z,estilo:i+1})) // 1 pincel, 2 gravura, 3 quadradinhos, 4 lousa
export const PASSAGEM={meia:2.45,alto:4.3}
export const meia=z=>2+4.6*suave((Math.min(...QUADROS.map(q=>Math.abs(z-q.z)))-1.5)/5)
export const CAVALETE={x:centro(-48.5)+1.3,z:-48.5} // enigma 0, antes do segundo quadro
// Um giz escondido em cada mundo pintado: J amarelo, K azul, L rosa.
export const GIZES=[[-33,1],[-70,-1],[-108,1]].map(([z,l],i)=>({x:centro(z)+l*5.3,z,cor:i}))
export const MUROS=QUADROS.map(q=>q.z+1.1) // z onde o menino pára se o quadro estiver fechado
// Corrida a giz: o menino corre de lado numa parede; s em metros, z=GIZ.z-s.
export const GIZ={z:-140,fim:396,apoios:[0,128,262],vel:6.4}
export const FERRAMENTA={buraco:0,muro:1,chuva:2} // J ponte, K mola, L guarda-chuva
export const DESENHA=[17,1.6]  // desenha-se de 17 m a 1,6 m antes do obstáculo
// pedra e vao saltam-se; buraco, muro e chuva precisam do desenho certo. A semente troca a ordem.
export function pista(seed=0){
  const n=['buraco','muro','chuva'],g=i=>n[(i*2+seed+(seed>>2)*(i%2))%3]
  return [
    ['pedra',20],['vao',33],['buraco',50],['pedra',68],['muro',84],['vao',99],['chuva',113],
    ['vao',142],[g(1),158],['pedra',174],['pedra',181],[g(2),197],['vao',213],[g(3),229],[g(4),246],
    ['pedra',274],['vao',284],[g(5),300],[g(6),316],['vao',330],['pedra',338],[g(7),354],[g(8),371]
  ].map(([tipo,s],id)=>({id,tipo,s,l:{pedra:.7,vao:2.1,buraco:7,muro:1,chuva:6.5}[tipo]}))
}
export const DOBRA={x:0,z:-560}            // enigma 1; chega-se em z=-548
export const ARENA={x:0,z:-584,raio:10}
export const INFERA={x:0,z:-606}
export const FAROL={x:-13,z:-628}
export const ARCO={x:0,z:-622}
// Zonas a pé fora da galeria: meia largura e limites em z.
export const zonas={dobra:[4.5,-562,-547],batalha:[9,-593,-575],arco:[3,-623,-603]}
// O chão é plano no caminho e ondula fora dele.
export function altura(x,z){
  if(z<-150)return 0
  const d=Math.abs(x-centro(z))
  return suave((d-7)/16)*(1.5+1.1*Math.sin(x*.21+z*.05)+.7*Math.sin(z*.13-x*.09))
}
// Em que mundo pintado está este ponto (0 = abismo real).
export const estiloEm=z=>QUADROS.filter(q=>z<q.z).length

// Planta da Fase 11, Deserto dos Ecos. Fonte única das medidas: regras, chão e imagem.
// Tudo segue para -z: oásis, caçada nas dunas, relógio de sol, ponte, espelho, arena e arco.
export const limitar=(n,a,b)=>Math.max(a,Math.min(b,n))
export const suave=t=>{t=limitar(t,0,1);return t*t*(3-2*t)}
export const distancia=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const areas=['oasis','caca','relogio','ponte','espelho','batalha','vigia','mandibula','arco','fim']
export const missao=['oasis','caca','relogio','espelho','batalha']
export const capitulo=['O vento que repete','Quem chega mais perto?','A palavra ao contrário']
export const INICIO={x:0,z:13}
export const CARRO={x:0,z:-6}             // F junto ao carro começa a caçada
export const CACA={x:0,z:-190,raio:125}   // bacia de dunas da caçada
export const RELOGIO={x:0,z:-372}         // chega-se em z=-360
export const PONTE={de:-380,ate:-412,meia:1.5} // três tábuas podres
export const VAOS=[-387,-396,-405]        // centro de cada vão, com 2,2 m de comprimento
export const ESPELHO={x:0,z:-424}
export const ARENA={x:0,z:-446,raio:10}
export const GUARDIAO={x:0,z:-460}
export const ARCO={x:0,z:-474}
// Zonas a pé: meia largura e limites em z.
export const zonas={oasis:[7,-7,14],relogio:[4,-374,-360],espelho:[4,-426,-413],batalha:[9,-455,-437],arco:[3,-475,-456]}
export const RODADAS=3, TEMPO=34
// Alcances do tornado: fora de LONGE a sonda não vale; dentro de LEVA o carro sobe no ar.
export const LONGE=46, LEVA=9
const onda=(x,z)=>4.4*Math.sin(x*.041+1.7*Math.sin(z*.017))+3*Math.sin(z*.052+x*.019)+1.1*Math.sin(x*.093-z*.071)
// Altura do chão. Plano nas zonas a pé; dunas suaves na bacia, com a borda alta.
export function altura(x,z){
  const d=Math.hypot(x-CACA.x,z-CACA.z)
  const bacia=1-suave((d-CACA.raio)/38)
  const trilho=suave((Math.abs(x)-11)/34)
  const borda=20*suave((d-CACA.raio+6)/48)*suave((Math.abs(x)-16)/40)
  return (onda(x,z)+2)*Math.max(bacia*suave((CACA.raio+12-d)/40),trilho*.9)+borda
}
export const naPonte=z=>z<PONTE.de&&z>PONTE.ate
export const noVao=z=>VAOS.some(v=>Math.abs(z-v)<1.1)

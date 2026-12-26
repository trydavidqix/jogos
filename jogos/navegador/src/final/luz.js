// A hora do dia segue a história: poente na praça, noite clara de lua no cais. O céu é o da fase 4.
import {criarLuz as base} from '../fase4/luz4.js'
import {FAROL,limitar} from './plano.js'
export function criarLuz(cena,renderer){
  const l=base(cena,renderer),topo=[FAROL.x,14.6,FAROL.z],spot=cena.children.find(o=>o.isSpotLight)
  l.facho.position.set(...topo);spot.position.set(...topo);let n=.27,giro=0
  return {...l,get noite(){return n},atualizar(t,dt,alvo,cam,j,luzFarol){
    const acesas=j.luzes.filter(Boolean).length,quer=j.modo==='praca'?.27+.022*acesas:j.modo==='cais'?.70:j.modo==='farol'?.80:1
    n+=(quer-n)*(dt?1-Math.exp(-dt*(quer>.5&&n<.62?2.2:.8)):1);n=limitar(n,0,1);giro+=dt*.42
    l.atualizar(t,dt,alvo,cam,n,false,{farol:luzFarol*.8,facho:giro})
  }}
}

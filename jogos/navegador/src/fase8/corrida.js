import { limitar } from './plano.js'
const {sin,cos,PI}=Math
const R=8/PI, mola=1.48
export function percurso(plano){
  const trechos=[]
  let x=0,y=0,z=0,a=0,s=0
  function por(tipo,lado=1){
    const l=tipo==='looping'?4+2*PI*mola:4
    const base={x,y,z,a,s,tipo,lado,l}
    trechos.push(base)
    ;({x,y,z,a}=local(base,l))
    s+=l
  }
  por('regua');por('regua');por('rampa');por('ponte');por('regua')
  for(const [i,lado] of plano.entries()){
    if(i===Math.floor(plano.length/3)||i===Math.floor(plano.length*2/3))por("looping")
    if(lado){
      por('curva',-lado);por('curva',lado)
    }else por('ponte')
    por('regua');por('salto');por('voo');por('regua')
  }
  por('regua');por('looping');por('regua');por('ponte')
  por('salto');por('voo');por('regua');por('regua');por('regua')
  return {trechos,fim:s-5,plano}
}
// Coordenadas locais da fita, medidas pelo arco, também usadas pelos rivais.
function local(b,u){
  let x=0,y=0,z=u,virar=0,inclina=0
  switch(b.tipo){
    case 'curva':
      virar=b.lado*u/R;x=b.lado*R*(1-cos(virar));z=R*sin(u/R);break
    case 'rampa':case 'salto':{
      const k=b.tipo==='rampa'?1:.78
      y=k*u/4;inclina=Math.atan(k/4);break
    }
    case 'voo':{
      const t=u/4;y=4.5*t*(1-t)-.78*t;inclina=.32-.64*t;break
    }
    case 'looping':{
      const k=limitar((u-2)/(2*PI*mola),0,1)
      inclina=2*PI*k
      z=u<2?u:k<1?2+mola*sin(inclina):u-2*PI*mola
      y=mola*(1-cos(inclina))
      const q=limitar(Math.min(u,b.l-u)/2,0,1)
      x=.36*(2*k-1)*q*q*(3-2*q);break
    }
  }
  return {x:b.x+x*cos(b.a)+z*sin(b.a),z:b.z+z*cos(b.a)-x*sin(b.a),y:b.y+y,
    a:b.a+virar,inclina,tipo:b.tipo,trecho:b}
}
export function ponto(p,s,faixa=0){
  const b=p.trechos.find(o=>o.s+o.l>s)??p.trechos.at(-1)
  const v=local(b,limitar(s-b.s,0,b.l))
  const d=faixa*(b.tipo==='looping'?.78:1)
  v.x+=d*cos(v.a);v.z-=d*sin(v.a)
  return v
}
export class Corrida{
  constructor(plano,grau){
    this.p=percurso(plano)
    this.grau=grau
    this.tempo=0;this.media=3;this.volta=1;this.fim=false
    this.carros=[0,1,2,3].map(i=>({s:i%2?2:1,faixa:[-.34,.34,.86,-.86][i],v:0,turbo:0,percurso:0}))
  }
  get eu(){return this.carros[0]}
  get lugar(){return 1+this.carros.slice(1).filter(o=>o.percurso>this.eu.percurso).length}
  passo(dt,e,eventos){
    if(this.fim)return
    if((!this.tempo||this.aguarda)&&!(e.z>0))return
    this.aguarda=false
    this.tempo+=dt
    this.media+=(this.eu.v-this.media)*dt*.24
    // Resolver primeiro quem vai à frente evita reposicionar quem vem atrás.
    const ordem=this.carros.filter(c=>!c.concluiu).sort((a,b)=>b.s-a.s)
    for(const c of ordem){
      const i=this.carros.indexOf(c)
      const pt=ponto(this.p,c.s),b=pt.trecho
      if(c.concluiu)continue
      const frente=ordem.findLast(o=>o!==c&&o.s>c.s&&o.s<c.s+3.4&&Math.abs(o.faixa-c.faixa)<.58)
      const alvoLateral=frente?(frente.faixa>0?-.79:.79):Math.sin(this.tempo*.77+i*1.7)*.79
      const giro=i?limitar(2*(alvoLateral-c.faixa),-1.6,1.6):-(e.x||0)*2.35
      let lado=limitar(c.faixa+dt*giro,-.91,.91)
      for(const o of ordem){
        if(o===c||Math.abs(c.s-o.s)>=.88-1e-6)continue
        if(o.faixa>c.faixa)lado=Math.min(lado,o.faixa-.518)
        else lado=Math.max(lado,o.faixa+.518)
      }
      c.faixa=lado
      c.turbo=Math.max(0,c.turbo-dt)
      const alvo=i?limitar(1.05+this.media*.63+.26*this.grau+.38*(i-2)+.32*sin(this.tempo+i),2.3,5.25):
        e.z>0?4.7:e.z<0?0:1.55
      const v=alvo*(b.tipo==='curva'?1-.16*b.lado*c.faixa:1)+(c.turbo?1.95:0)
      c.v+=(v-c.v)*dt*(e.z<0&&!i?5:1.8)
      if(['looping','voo'].includes(b.tipo))c.v=Math.max(3.6,c.v)
      let avanco=c.v*dt
      for(const o of ordem){
        if(o.s>c.s&&Math.abs(o.faixa-c.faixa)<.518-1e-6)
          avanco=Math.min(avanco,Math.max(0,o.s-c.s-.88))
      }
      c.s+=avanco;c.percurso=c.s
      if(c.s>=b.s+b.l){
        if(b.tipo==='salto'){c.turbo=1.5;if(!i)eventos.push('fole')}
        if(b.tipo==='voo'&&!i)eventos.push('pouso')
        if(b.tipo==='regua'&&Math.abs(c.faixa)<.29)c.turbo=.65
        if(!i&&ponto(this.p,c.s).tipo==='looping')eventos.push('mola')
      }
      if(!i&&this.volta<3&&c.s>=this.p.fim*this.volta/3){this.volta++;eventos.push('volta')}
      if(c.s>=this.p.fim){
        c.concluiu=true;c.percurso=this.p.fim+1/this.tempo
        if(!i){this.fim=true;eventos.push('chegadaRali')}
      }
    }
  }
}

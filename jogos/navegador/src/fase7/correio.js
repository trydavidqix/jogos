import {desvio,eixo,margem,terreno,limitar,ENTREGAS} from './plano.js'
export class Correio {
  constructor(){this.entregues=0;this.corda=0;this.voltas=0;this.repor()}
  repor(){
    this.s=ENTREGAS[this.entregues-1]??0
    this.lado=this.v=this.deriva=this.giro=this.balanco=this.vb=this.risco=this.parada=0
    this.caiu=false
    this.piso='terra'
  }
  centro(s){return eixo(s)+(this.ramo||0)*desvio(s)}
  get x(){return this.centro(this.s)+this.lado}
  get z(){return -this.s}
  get peso(){return 3-this.entregues}
  get rumo(){return Math.PI-Math.atan((this.centro(this.s+.1)-this.centro(this.s-.1))*5)-this.giro}
  passo(dt,e,eventos){
    if(e.repor){this.repor();eventos.push('voltar');return}
    const enrola=e.corda||e.agir
    if(this.caiu){
      this.parada+=dt
      if(this.parada>.42&&enrola){this.caiu=false;this.risco=this.parada=0;eventos.push('recolher')}
      return
    }
    if(enrola){
      const antes=this.corda
      this.corda=limitar(antes+dt*.56,0,1)
      if(Math.floor(this.corda*12)>Math.floor(antes*12))eventos.push('corda')
    }
    const piso=terreno(this.s,this.lado)
    if(piso==='agua'&&this.piso!==piso)eventos.push('poca')
    this.piso=piso
    const peso=1+.13*this.peso
    const molhado=piso==='agua',lama=piso==='lama'
    const limite=(molhado?3.5:lama?5.7:8.4)/Math.sqrt(peso)
    const alvo=(!enrola&&this.corda>0)?(e.z||0)*limite:0
    this.v+=(alvo-this.v)*(1-Math.exp(-dt*(enrola?6:molhado?3:2.6)/peso))
    if(!enrola)this.corda=Math.max(0,this.corda-dt*Math.abs(this.v)*peso*(lama?.025:.017))
    const direcao=e.x||0
    const vel=Math.abs(this.v)
    this.giro+=(direcao*.58-this.giro)*(1-Math.exp(-dt*5/peso))
    this.deriva+=(this.giro*this.v-this.deriva)*(1-Math.exp(-dt*(molhado?1.8:lama?3:8)/peso))
    this.s=limitar(this.s+this.v*dt,ENTREGAS[this.entregues-1]??0,ENTREGAS[this.entregues])
    this.voltas+=this.v*dt
    const curva=this.centro(this.s+1)-2*this.centro(this.s)+this.centro(this.s-1)
    this.lado+=dt*(this.deriva-this.lado*vel*.095-curva*this.v*this.v*.085)
    const batida=Math.abs(this.lado)>margem(this.s)-.63
    if(batida){
      this.lado=Math.sign(this.lado)*(margem(this.s)-.63)
      this.deriva*=-.22
      this.v*=.92
    }
    const forca=vel*(direcao*.42+curva*vel*.17+(lama?.19:molhado?.23:.063)*Math.sin(this.s*4))
    this.vb+=dt*(forca*3-26*this.balanco-5*this.vb)
    this.balanco=limitar(this.balanco+this.vb*dt,-.49,.49)
    this.risco=this.assistir?0:limitar(this.risco+dt*(batida&&vel>1.3?2.45:vel>3&&Math.abs(direcao)>.7?.62:-.84),0,1)
    if(this.risco>=1){
      this.caiu=true;this.parada=this.v=this.deriva=0;eventos.push('carga');return
    }
    if(this.s>=ENTREGAS[this.entregues]){
      this.entregues++
      this.risco=0
      eventos.push('entrega')
    }
  }
}

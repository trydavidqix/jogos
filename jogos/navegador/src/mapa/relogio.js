import {suave} from './relevo.js'

const marcas={dia:0,tarde:235,noite:340,amanhecer:450}
const seguinte={dia:'tarde',tarde:'noite',noite:'amanhecer',amanhecer:'dia'}

export class Relogio {
  constructor(hora){
    this.fixo=Object.hasOwn(marcas,hora)
    this.t=this.fixo?marcas[hora]:0
  }
  get fase(){
    return this.t<190?'dia':this.t<270?'tarde':this.t<430?'noite':'amanhecer'
  }
  avancar(){this.t=marcas[seguinte[this.fase]]}
  passo(dt){
    if(!this.fixo)this.t=(this.t+dt)%480
  }
  // Pesos do poente, luar e aurora. As quatro transições têm derivada zero nas pontas.
  luz(v){
    const t=this.t
    v.set(suave(190,235,t)-suave(235,280,t),
      suave(235,280,t)-suave(420,450,t),suave(420,450,t)-suave(450,480,t))
  }
}

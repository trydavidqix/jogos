import {Timer} from 'three'

// Duas amostras de 250 ms para reagir à carga e quatro segundos de folga
// para recuperar um nível. Uma única travada não muda a resolução.
export class Resolucao {
  constructor(maxima){
    this.maxima=this.atual=maxima
    this.lentas=this.rapidas=0
  }
  medir(fps,atrasos=0,segundos=1){
    // O intervalo de atualização do monitor varia. Ignorar jitter de até
    // 1,3 ms e cortar custo também quando a média esconde picos repetidos.
    const sobrecarga=fps<59 || (fps<82 && atrasos>.16 && this.atual>=.95)
      || (fps<74 && atrasos>.20 && this.atual>=.90)
    this.lentas=sobrecarga?this.lentas+1:0
    this.rapidas=fps>76 && atrasos<.04?this.rapidas+segundos:0
    if(this.lentas>=2 && this.atual>.65){
      this.atual=Math.max(.65,this.atual-(fps<38?.16:.08))
      this.lentas=0
    }else if(this.rapidas>=4 && this.atual<this.maxima){
      this.atual=Math.min(this.maxima,this.atual+.08)
      this.rapidas=0
    }
    return this.atual
  }
}

// Com `diagnostico`, o título da página mostra as medidas.
export function animar(renderer,quadro,diagnostico,transicao=()=>false){
  const relogio=new Timer()
  const escala=new Resolucao(renderer.getPixelRatio())
  let aquecimento=12,amostras=0,decorrido=0,atrasos=0
  let soma=0,quadros=0,pior=0,oculto=document.hidden
  renderer.setAnimationLoop(t=>{
    relogio.update(t)
    const dt=relogio.getDelta()
    quadro(Math.min(dt,.05))
    // O diagnóstico inclui até os quadros longos durante as transições.
    // Só a resolução dinâmica ignora essas pausas pontuais.
    if(diagnostico){
      if(document.hidden||oculto)soma=quadros=pior=0
      else if(dt>0){
        soma+=dt;quadros++;pior=Math.max(pior,dt)
        if(soma>=1){
          const {calls,triangles}=renderer.info.render
          document.title='Ravi Gael: O Segredo das Oito Ilhas • '+Math.round(quadros/soma)+' FPS • '+calls+' chamadas • '+Math.round(triangles/1000)+' mil triângulos • pico '+Math.round(pior*1000)+' ms • '+escala.atual.toFixed(2)
          soma=quadros=pior=0
        }
      }
      oculto=document.hidden
    }
    if(transicao()){aquecimento=12;amostras=decorrido=atrasos=0;return}
    if(document.hidden||dt<=0||dt>.25){amostras=decorrido=atrasos=0;return}
    if(aquecimento>0){aquecimento--;return}
    amostras++;decorrido+=dt
    if(dt>.018)atrasos++
    if(decorrido<.25) return
    const fps=amostras/decorrido
    const qualidade=escala.atual
    if(escala.medir(fps,atrasos/amostras,decorrido)!==qualidade)renderer.setPixelRatio(escala.atual)
    amostras=decorrido=atrasos=0
  })
}

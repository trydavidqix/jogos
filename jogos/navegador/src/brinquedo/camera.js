import { orbitar } from '../sistemas/comando.js'
import { PerspectiveCamera, Vector3 } from 'three'
import { TROCA } from './plano.js'

const suave = u => u*u*(3-2*u)
const mistura = (a,b,t) => a+(b-a)*t

export function criarCamera() {
  const cam = new PerspectiveCamera(45, 16/9, .06, 180)
  const alvo = new Vector3()
  let alto, x, z, inicio, destino, tempo, duracao, calmo, desvio, anterior
  const vista = { cam, dist: 0, escurece: 0, atualizar }
  function atualizar(dt,j,pouco=false) {
    const p=j.mov.pos
    const reset = anterior!==j.mov.galeria || j.eventos.includes('repor') || x==null ||
      Math.hypot(p.x-x,p.z-z)>6
    anterior=j.mov.galeria
    const mapa=p.z<=TROCA.sobe && p.z>TROCA.desce
    if (reset) {
      x=p.x; z=p.z; desvio=0
      inicio=alto=destino=Number(mapa)
      tempo=duracao=1; calmo=pouco
    }
    // Histerese na volta: um passo para trás não inicia outra transição.
    const quer=destino ? p.z<TROCA.sobe+2 && p.z>TROCA.desce : mapa && p.z>TROCA.desce+2
    if (Number(quer)!==destino && tempo>=duracao) {
      inicio=alto; destino=Number(quer); tempo=0
      calmo=pouco; duracao=calmo?1.15:3
    }
    tempo=Math.min(duracao,tempo+dt)
    const u=tempo/duracao
    vista.escurece=calmo?suave(Math.min(1,Math.min(u,1-u)*2.6)):0
    alto=calmo?(u<.5?inicio:destino):mistura(inicio,destino,suave(u))
    j.modo=u<1?(destino?'sobe':'desce'):alto?'mapa':p.z<TROCA.desce?'floresta':'chegada'

    const k=1-Math.exp(-dt*9)
    x=mistura(x,p.x,k); z=mistura(z,p.z,k)
    // Se o caminho passa rente a uma casa, elevar a lente antes do telhado.
    let risco=0
    for (const c of j.casas) {
      if (c.z<z-.1 || c.z>z+6) continue
      risco=Math.max(risco,Math.min(1,1.3+c.r-Math.abs(x-c.x),6-c.z+z))
    }
    desvio=mistura(desvio,risco,reset?1:1-Math.exp(-dt*6))
    const inclinacao=mistura(21+desvio*44,60+desvio*8,alto)*Math.PI/180
    vista.dist=mistura(5.1,14.8,alto)
    alvo.set(x,.74-.55*alto+p.y*.23,z-mistura(.65,1.35,alto))
    cam.position.copy(alvo)
    cam.position.y+=vista.dist*Math.sin(inclinacao)
    cam.position.z+=vista.dist*Math.cos(inclinacao)
    orbitar(cam.position,alvo,p,j)
    cam.lookAt(alvo)
    cam.updateMatrixWorld()
  }
  return vista
}

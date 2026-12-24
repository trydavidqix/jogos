// Câmera da fuga e da cena do polvo. A pé, manda a câmera da fase 1.
// 'costas': atrás do menino, desviada para se ver o polvo; 'frente': à frente dele, a olhar para trás.
import * as T from 'three'
import { ARCO, TORRE, TENAZ, MOLINETE, fuga, suave, mistura } from './plano.js'
const { sin, cos, exp, min, max, PI } = Math
export function criarCameraFuga(cam) {
  const olho = new T.Vector3(), alvo = new T.Vector3(), o = new T.Vector3(), a = new T.Vector3(); let fi = 0, fov = 50, novo = true, treme = 0, alto = 0, sy = 0
  let arena = false, saindo = false
  const aux = new T.Vector3()
  return {
    novo() { novo = true }, tremer(q) { treme = max(treme, q) },
    fuga(dt, t, jogo) {
      const c = jogo.corrida, b = jogo.polvo, frente = c.trecho.camera === 'frente', k = novo ? 1 : 1 - exp(-dt * 2.6); if (novo) { fi = frente ? 1 : 0; sy = jogo.mov.pos.y }
      fi += ((frente ? 1 : 0) - fi) * k; const u = suave(0, 1, fi), ch = fuga(c.s), g = fuga(c.s + 4.5), rumo = ch.rumo
      sy += (mistura(ch.y, jogo.mov.pos.y, .35) - sy) * (novo ? 1 : 1 - exp(-dt * 8)); alto = sy
      // gira por fora da curva, do lado contrário ao polvo
      const ang = mistura(0, PI, u), d = mistura(5.0, 7.4, u), dx = -sin(rumo + ang) * d, dz = -cos(rumo + ang) * d, fora = mistura(1.15, 1.5, u) + sin(ang) * 1.4, ex = -cos(rumo), ez = sin(rumo), lx = c.lado * .55
      const mx = ch.x + ex * lx, mz = ch.z + ez * lx
      o.set(mx + dx + ex * fora, alto + mistura(2.55, 3.05, u), mz + dz + ez * fora)
      a.set(mx+(g.x-mx)*.9*(1-u)+(b.x-ch.x)*mistura(.10,.16,u), alto+1+.25*u,
        mz+(g.z-mz)*.9*(1-u)+(b.z-ch.z)*mistura(.10,.16,u))
      const forte = suave(362,382,c.s)
      if (forte) {
        // Na ponte a câmera recua pelo lado de fora para abrir a vista da baía.
        const avanco = mistura(-9,8,u)
        const torreao = min(Math.abs(c.s+avanco-394),Math.abs(c.s+avanco-452))
        const lateral = mistura(6,mistura(1.05,4.35,suave(5,15,torreao)),u)
        o.lerp(aux.set(mx+ex*lateral+sin(rumo)*avanco,alto+mistura(4.4,4.1,u),
          mz+ez*lateral+cos(rumo)*avanco),forte)
        a.lerp(aux.set(mx+(b.x-ch.x)*.33,alto+1.2,mz+(b.z-ch.z)*.33),forte)
      }
      const q = novo ? 1 : 1 - exp(-dt * 12); olho.lerp(o, q); alvo.lerp(a, novo ? 1 : 1 - exp(-dt * 7)); this.por(dt, t, mistura(56, 52, u) + 5 * suave(5, 7.4, c.velocidade) + 6*forte)
    },
    // A orientação é a mesma para o desenho, a bússola e a leitura das teclas.
    get az() { return Math.atan2(cam.matrixWorld.elements[8], cam.matrixWorld.elements[10]) },
    torre(dt, t, jogo, vista, entrada) {
      const p = jogo.mov.pos, q = jogo.pinca, b = jogo.polvo
      const fim = jogo.desfecho, altura = TORRE.y
      if (!arena) {
        arena = true
        olho.copy(cam.position)
        cam.getWorldDirection(alvo).multiplyScalar(vista.dist).add(olho)
        fov = cam.fov
      }
      const dx = TORRE.x - TENAZ.x, dz = TORRE.z - TENAZ.z
      const az = Math.atan2(dx, dz)-.16
      // Eixo estável para não inverter A/D quando a pinça muda de alvo.
      a.set(.54*p.x+.16*q.x+.30*TENAZ.x, altura+1.22+.16*(p.y-altura),
        .54*p.z+.16*q.z+.30*TENAZ.z)
      const elev = .69, campo = 52
      let d = 10.6
      function enquadrar(pos, y, margem) {
        const x = pos.x-a.x, z = pos.z-a.z
        const perto = x*sin(az)+z*cos(az)
        const largura = Math.abs(x*cos(az)-z*sin(az))+margem
        const alto = Math.abs((y-a.y)*cos(elev)-perto*sin(elev))+margem
        const profundidade = perto*cos(elev)+(y-a.y)*sin(elev)
        d = max(d, profundidade+max(alto/.41,largura/(cam.aspect*.44)))
      }
      enquadrar(p,altura+.6,1.05)
      enquadrar(q,altura+1,1.75)
      enquadrar(TENAZ,altura+3.3,2.4)
      o.set(sin(az)*cos(elev),sin(elev),cos(az)*cos(elev)).multiplyScalar(d).add(a)

      // Passa por cima do ombro, segura o olhar do polvo e acompanha o mergulho.
      const close = suave(0,1.2,fim)
      if (close) {
        const ang = Math.atan2(p.x-b.x,p.z-b.z)
        const r = ang+.34
        o.lerp(aux.set(p.x+sin(r)*4.85,altura+2.28+.3*(p.y-altura),p.z+cos(r)*4.85),close)
        a.lerp(aux.set(p.x-3*sin(ang),altura+1.25-.48*suave(3.1,4.4,fim),p.z-3*cos(ang)),close)
      }
      const volta = suave(3.45,5.55,fim)
      if (volta) {
        if (!saindo) {
          vista.por(Math.atan2(p.x-ARCO.x,p.z-ARCO.z),.33)
          saindo = true
        }
        vista.atualizar(dt,jogo.mov,'pe',entrada)
        o.lerp(cam.position,volta)
        cam.getWorldDirection(aux).multiplyScalar(vista.dist).add(cam.position)
        a.lerp(aux,volta)
      }
      const k = volta===1 ? 1 : 1-exp(-dt*(jogo.lanterna<1 ? 7 : 10))
      olho.lerp(o,k); alvo.lerp(a,k)
      this.por(dt,t,mistura(mistura(campo,44,close),cam.fov,volta))
      if (volta===1) arena = false
    },
    sair() { arena = saindo = false },
    /** Cena: primeiro o molinete e o menino, depois o polvo a subir. u: 0..1 */
    cena(dt, t, jogo, u) {
      // Abre a partir do molinete pelo lado do mar. Mantém o menino no
      // primeiro plano e separa os olhos do polvo dos postes do cais.
      const v = suave(.18, .51, u), w = suave(.54, 1, u)
      const p = jogo.mov.pos
      o.set(mistura(3.4, -1.9, v), mistura(3.3, 5.3, v), mistura(34.2, p.z + 7.6, v))
      a.set(mistura(MOLINETE.x, -3.4 - 3.6*w, v), mistura(2.4, 3.7, v), mistura(MOLINETE.z, p.z - 7, v))
      const q = novo ? 1 : 1 - exp(-dt * 6)
      olho.lerp(o, q)
      alvo.lerp(a, q)
      this.por(dt, t, 46 + 9*v + 8*w)
    },
    agarrado(dt, t, p) { const q = 1 - exp(-dt * 4); o.copy(olho).sub(a.set(p.x, p.y, p.z)).setY(0).normalize().multiplyScalar(7.5).add(a); o.y = p.y + 1.6; olho.lerp(o, q); alvo.lerp(a.setY(p.y + .5), 1 - exp(-dt * 8)); this.por(dt, t, 50) },
    por(dt, t, f) { treme *= exp(-dt * 6); cam.position.copy(olho); cam.position.x += sin(t * 61) * .07 * treme; cam.position.y += sin(t * 53 + 1) * .09 * treme; cam.up.set(0, 1, 0); cam.lookAt(alvo); fov += (f - fov) * (novo ? 1 : 1 - exp(-dt * 3)); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); novo = false },
    get dist() { return cam.position.distanceTo(alvo) },
  }
}

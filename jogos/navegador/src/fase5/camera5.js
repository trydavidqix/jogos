// Câmera da fuga e da cena do polvo. A pé, manda a câmera da fase 1.
// 'costas': atrás do menino, desviada para se ver o polvo; 'frente': à frente dele, a olhar para trás.
import * as T from 'three'
import { BAIA, MOLINETE, fuga, suave, mistura } from './plano.js'
const { sin, cos, exp, min, max, PI } = Math
export function criarCameraFuga(cam) {
  const olho = new T.Vector3(), alvo = new T.Vector3(), o = new T.Vector3(), a = new T.Vector3(); let fi = 0, fov = 50, novo = true, treme = 0, alto = 0, sy = 0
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
      if (u < .5) a.set(mistura(mx, g.x, .9) + (b.x - ch.x) * .10, alto + 1.0, mistura(mz, g.z, .9) + (b.z - ch.z) * .10); else a.set(mx + (b.x - ch.x) * .16, alto + 1.25, mz + (b.z - ch.z) * .16)
      const q = novo ? 1 : 1 - exp(-dt * 12); olho.lerp(o, q); alvo.lerp(a, novo ? 1 : 1 - exp(-dt * 7)); this.por(dt, t, mistura(56, 52, u) + 5 * suave(5, 7.4, c.velocidade))
    },
    /** Cena: primeiro o molinete e o menino, depois o polvo a subir. u: 0..1 */
    cena(dt, t, jogo, u) {
      const b = jogo.polvo, v = suave(.12, .42, u), w = suave(.80, 1, u); o.set(mistura(3.6, 5.2, v), mistura(3.6, 5.0, v), mistura(34.5, 33.0, v)); a.set(mistura(MOLINETE.x, b.x, v * .88), mistura(2.4, 5.0 + b.y * .3, v), mistura(MOLINETE.z, b.z, v))
      const ini = fuga(0); o.lerp(new T.Vector3(ini.x + 1.5, ini.y + 3.0, ini.z - 7.4), w); a.lerp(new T.Vector3(ini.x, ini.y + 1.3, ini.z), w)
      const q = novo ? 1 : 1 - exp(-dt * 5); olho.lerp(o, q); alvo.lerp(a, q); this.por(dt, t, mistura(44, 38, v) + 12 * w)
    },
    agarrado(dt, t, p) { const q = 1 - exp(-dt * 4); o.copy(olho).sub(a.set(p.x, p.y, p.z)).setY(0).normalize().multiplyScalar(7.5).add(a); o.y = p.y + 1.6; olho.lerp(o, q); alvo.lerp(a.setY(p.y + .5), 1 - exp(-dt * 8)); this.por(dt, t, 50) },
    por(dt, t, f) { treme *= exp(-dt * 6); cam.position.copy(olho); cam.position.x += sin(t * 61) * .07 * treme; cam.position.y += sin(t * 53 + 1) * .09 * treme; cam.up.set(0, 1, 0); cam.lookAt(alvo); fov += (f - fov) * (novo ? 1 : 1 - exp(-dt * 3)); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); novo = false },
    get dist() { return cam.position.distanceTo(alvo) },
  }
}

// Câmera das montarias: afasta-se conforme o tamanho do bicho, deita um pouco nas curvas do voo e mergulha com ele.
import * as T from 'three'
import { piso, agua } from './plano.js'
const { sin, cos, min, max, exp, PI, atan2, abs, tan } = Math
const dif = (a) => atan2(sin(a), cos(a))

export function criarCamera(tela, solidos) {
  const cam = new T.PerspectiveCamera(44, 1, .12, 900), foco = new T.Vector3(), d = new T.Vector3(), olho = new T.Vector3(), alvo = new T.Vector3()
  let az = 0, inc = .2, zoom = 1, dist = 5, livre = 5, alto = 1.2, pausa = 0, inicio = true, fov = 44, arrasto = false, deita = 0, treme = 0, tempo = 0
  const girar = (x, y) => { az -= x; inc = min(1.25, max(-.75, inc + y)); pausa = 1.7 }
  tela.addEventListener('click', () => { if (document.pointerLockElement !== tela) tela.requestPointerLock?.()?.catch?.(() => {}) })
  tela.addEventListener('pointerdown', () => { arrasto = true; tela.focus() }); addEventListener('pointerup', () => { arrasto = false })
  addEventListener('pointermove', (e) => { if (document.pointerLockElement === tela) girar(e.movementX * .0024, e.movementY * .002); else if (arrasto) girar(e.movementX * .0045, e.movementY * .0035) })
  tela.addEventListener('wheel', (e) => { e.preventDefault(); zoom = min(1.7, max(.6, zoom * exp(e.deltaY * .0009))) }, { passive: false })
  // só estorva o que é grosso e está perto do menino
  const tapa = (x, y, z) => { for (const c of solidos) { const a = x - c.x, b = z - c.z; if (y < c.y1 && a * a + b * b < c.r * c.r) return true } return false }
  return {
    cam, get az() { return az }, get dist() { return livre }, por(a, i = .2) { az = a; inc = i; inicio = true }, tremer(f) { treme = max(treme, f) },
    /** p: ponto a seguir; o: { angulo, velocidade, corre, rola, vy, altura, longe, voa, mar, calmo } */
    atualizar(dt, p, o, e = {}) {
      tempo += dt; if (e.olharX || e.olharY) girar(e.olharX * dt * 2.6, e.olharY * dt * 1.7); if (e.centralizar) { az = o.angulo + PI; pausa = 0 }
      pausa = max(0, pausa - dt); const embalo = min(1.3, o.velocidade / o.corre), solta = o.voa || o.mar
      if (!pausa && o.velocidade > .5) {
        const q = dif(o.angulo + PI - az); if (abs(q) < 2.6) az += q * (1 - exp(-dt * (solta ? .5 + 1.1 * embalo : .35 + .9 * embalo * abs(sin(q)))))
        inc += ((solta ? .22 - .035 * o.vy : .2) - inc) * (1 - exp(-dt * .9))
      }
      dist += (o.longe * zoom - dist) * (inicio ? 1 : 1 - exp(-dt * 2.4)); alto += (o.altura - alto) * (inicio ? 1 : 1 - exp(-dt * 3.2))
      alvo.set(p.x, p.y + alto, p.z); foco.x += (alvo.x - foco.x) * (inicio ? 1 : 1 - exp(-dt * 12)); foco.z += (alvo.z - foco.z) * (inicio ? 1 : 1 - exp(-dt * 12)); foco.y += (alvo.y - foco.y) * (inicio ? 1 : 1 - exp(-dt * (solta ? 9 : 7)))
      const quer = dist * (1 + .16 * embalo); d.set(sin(az) * cos(inc), sin(inc), cos(az) * cos(inc)); let l = quer
      for (let i = 2; i <= 14; i++) { const t = quer * i / 14, x = foco.x + d.x * t, y = foco.y + d.y * t, z = foco.z + d.z * t; if (tapa(x, y, z) || y < piso(x, z) - 1.2) { l = max(1.4, quer * (i - 1) / 14); break } }
      livre = inicio || l < livre ? l + (livre - l) * (inicio ? 0 : exp(-dt * 10)) : livre + (l - livre) * (1 - exp(-dt * 1.8))
      olho.copy(foco).addScaledVector(d, livre); olho.y = max(olho.y, piso(olho.x, olho.z) + .45)
      // a lente nunca fica a meio da superfície: ou está dentro de água ou fora dela
      if (o.mar && p.y < agua - 1.6) olho.y = min(olho.y, agua - .45); else olho.y = max(olho.y, agua + .55)
      if (treme > .01 && !o.calmo) { olho.x += sin(tempo * 47) * treme * .12; olho.y += sin(tempo * 61) * treme * .1 } treme *= exp(-dt * 5)
      cam.position.copy(olho); cam.lookAt(foco.x, foco.y + dist * .035, foco.z)
      deita += ((o.calmo || !solta ? 0 : -o.rola * .22) - deita) * (1 - exp(-dt * 3)); cam.rotateZ(deita)
      const f = 44 + (o.calmo ? 0 : 9 * max(0, embalo - .35)); fov += (f - fov) * (1 - exp(-dt * 3)); if (abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix() }
      cam.updateMatrixWorld(); inicio = false
    },
    /** Onde um ponto do mundo aparece no ecrã, ou null atrás da câmera. */
    noEcra(v) { alvo.copy(v).project(cam); return alvo.z > 1 ? null : [(alvo.x * .5 + .5) * innerWidth, (.5 - alvo.y * .5) * innerHeight] },
  }
}

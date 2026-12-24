// Câmera do mar: segue a popa a dançar com as ondas, abre quando a baleia vem e vira-se para a boia na pesca.
import * as T from 'three'
const { sin, cos, min, max, exp, PI, atan2, abs, hypot } = Math, dif = (a) => atan2(sin(a), cos(a))
export function criarCamera(tela) {
  const cam = new T.PerspectiveCamera(46, 1, .15, 3200), foco = new T.Vector3(), olho = new T.Vector3(), v = new T.Vector3()
  let az = PI, inc = .16, zoom = 1, dist = 8, pausa = 0, inicio = true, arrasto = false, deita = 0, treme = 0, tempo = 0, fov = 46, baleia = 0
  const girar = (x, y) => { az -= x; inc = min(1.2, max(-.12, inc + y)); pausa = 2 }
  tela.addEventListener('click', () => { if (document.pointerLockElement !== tela) tela.requestPointerLock?.()?.catch?.(() => {}) }); tela.addEventListener('pointerdown', () => { arrasto = true; tela.focus() }); addEventListener('pointerup', () => { arrasto = false })
  addEventListener('pointermove', (e) => { if (document.pointerLockElement === tela) girar(e.movementX * .0024, e.movementY * .002); else if (arrasto) girar(e.movementX * .0045, e.movementY * .0035) }); tela.addEventListener('wheel', (e) => { e.preventDefault(); zoom = min(1.8, max(.55, zoom * exp(e.deltaY * .0009))) }, { passive: false })
  return {
    cam, get az() { return az }, get dist() { return dist }, por(a, i = .16) { az = a; inc = i; inicio = true; pausa = 0 }, tremer(f) { treme = max(treme, f) },
    /** o: { angulo, velocidade, rola, pesca, boia, baleia: {x,y,z}|null, calmo, altura(x,z) } */
    atualizar(dt, p, o, e = {}) {
      tempo += dt; if (e.olharX || e.olharY) girar(e.olharX * dt * 2.6, e.olharY * dt * 1.7); if (e.centralizar) pausa = 0; pausa = max(0, pausa - dt)
      const s = (k) => (inicio ? 1 : 1 - exp(-dt * k)), luta = o.pesca && o.boia
      if (luta) az += dif(atan2(p.x - o.boia.x, p.z - o.boia.z) + .3 + .85 * max(0, -cos(atan2(o.boia.x - p.x, o.boia.z - p.z) - o.angulo)) - az) * s(o.prende ? 3.2 : pausa ? 0 : 1.6)
      else if (!pausa) { let q = o.angulo + PI; if (o.baleia) { const w = atan2(o.baleia.x - p.x, o.baleia.z - p.z), d = dif(w - o.angulo); q -= max(-.5, min(.5, -d * .45)) } az += dif(q - az) * s(o.velocidade > .6 || o.baleia ? 1.5 : .4) }
      if (!pausa) inc += ((o.trofeu ? .16 : luta ? .25 : .1) - inc) * s(1.1); baleia += ((o.baleia ? 1 : 0) - baleia) * s(1.2)
      dist += ((o.trofeu ? 3.9 : luta ? 6.7 : 7.6 + min(2, o.velocidade * .17) + baleia * 4.4) * zoom - dist) * s(1.8)
      v.set(p.x, p.y + 1.25, p.z); if (o.trofeu) v.set(p.x - sin(o.angulo) * 1.1, p.y + 1.35, p.z - cos(o.angulo) * 1.1); else if (luta) { v.x += (o.boia.x - p.x) * .16; v.z += (o.boia.z - p.z) * .16 } if (o.baleia) { v.x += (o.baleia.x - p.x) * .16 * baleia; v.z += (o.baleia.z - p.z) * .16 * baleia }
      foco.x += (v.x - foco.x) * s(11); foco.z += (v.z - foco.z) * s(11); foco.y += (v.y - foco.y) * s(3.4)
      olho.set(foco.x + sin(az) * cos(inc) * dist, foco.y + sin(inc) * dist, foco.z + cos(az) * cos(inc) * dist)
      let chao = -9; for (const k of [0, .18, .36]) chao = max(chao, o.altura(olho.x + (foco.x - olho.x) * k, olho.z + (foco.z - olho.z) * k) + .75 * (1 - k)); olho.y = max(olho.y, chao)
      if (treme > .01 && !o.calmo) { olho.x += sin(tempo * 41) * treme * .1; olho.y += sin(tempo * 53) * treme * .09 } treme *= exp(-dt * 4.5)
      cam.position.lerp(olho, inicio ? 1 : 1 - exp(-dt * 14)); cam.position.y = max(cam.position.y, o.altura(cam.position.x, cam.position.z) + .4); cam.lookAt(foco); deita += ((o.calmo ? 0 : o.rola * .16) - deita) * s(3); cam.rotateZ(-deita)
      const f = 46 + (o.calmo ? 0 : min(9, max(0, o.velocidade - 5) * 1.6)); fov += (f - fov) * s(2.4); if (abs(fov - cam.fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix() } cam.updateMatrixWorld(); inicio = false
    },
    noEcra(q) { v.copy(q).project(cam); return v.z > 1 ? null : [(v.x * .5 + .5) * innerWidth, (.5 - v.y * .5) * innerHeight] },
  }
}

// Câmera de construir: vista de cima inclinada, como uma maquete em cima da mesa. Gira, aproxima e passeia.
import * as T from 'three'
import { MEIO, N, CELULA, TERRA, altura, cel } from './relevo.js'
import { ANDAR } from './planta.js'
const { sin, cos, exp, min, max, PI } = Math

export function criarVista(cam) {
  const alvo = { x: 0, z: 0, az: .62, inc: .82, dist: 40 }, real = { ...alvo, y: 1 }, raio = new T.Raycaster(), rato = new T.Vector2(), p = new T.Vector3(), lim = MEIO * .8
  const cerca = () => { alvo.x = max(-lim, min(lim, alvo.x)); alvo.z = max(-lim, min(lim, alvo.z)); alvo.inc = max(.24, min(1.42, alvo.inc)); alvo.dist = max(9, min(78, alvo.dist)) }
  // a ilha fica um pouco acima do meio do ecrã, por causa da caixa de construir
  const por = () => { const b = real.dist * .075, X = real.x + sin(real.az) * b, Z = real.z + cos(real.az) * b; cam.position.set(X + sin(real.az) * cos(real.inc) * real.dist, real.y + sin(real.inc) * real.dist, Z + cos(real.az) * cos(real.inc) * real.dist); cam.lookAt(X, real.y, Z); cam.updateMatrixWorld() }
  return {
    alvo, real,
    girar(x, y) { alvo.az -= x; alvo.inc += y; cerca() },
    zoom(k) { alvo.dist *= k; cerca() },
    /** Desliza no plano do chão, em metros de ecrã. */
    andar(dx, dz) { const s = sin(alvo.az), c = cos(alvo.az); alvo.x += dx * c + dz * s; alvo.z += -dx * s + dz * c; cerca() },
    ver(x, z, dist = 22) { alvo.x = x; alvo.z = z; alvo.dist = min(alvo.dist, dist); cerca() },
    /** Entra na vista de cima a partir de onde a câmera estiver. */
    entrar(x, z) { p.copy(cam.position); alvo.x = x; alvo.z = z; alvo.dist = 34; alvo.inc = .82; cerca(); const d = max(2, Math.hypot(p.x - x, p.y - 1, p.z - z)); Object.assign(real, { x, z, y: 1, dist: d, az: alvo.az, inc: max(.1, Math.asin(min(1, max(0, (p.y - 1) / d)))) }); cam.fov = 34; cam.updateProjectionMatrix() },
    atualizar(dt) { const k = 1 - exp(-dt * 9); for (const n of ['x', 'z', 'inc', 'dist']) real[n] += (alvo[n] - real[n]) * k; real.az += (alvo.az - real.az) * k; por() },
    /** Célula debaixo do ponteiro: casas contam pela parede e pelo telhado. */
    tocar(ilha, nx, ny) {
      raio.setFromCamera(rato.set(nx, ny), cam); const { origin: o, direction: d } = raio.ray; if (d.y > -.02) return -1
      const teto = TERRA + 6 * ANDAR + 1.5; let t = max(0, (teto - o.y) / d.y)
      for (let i = 0; i < 900; i++) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, c = cel(x, z), h = c < 0 ? 0 : ilha.alto[c] ? TERRA + ilha.alto[c] * ANDAR + .5 : max(0, altura(ilha, x, z)); if (y <= h) return c; if (y < -.1) return c; t += max(.06, min(.5, (y - h) * .3)) }
      return -1
    },
  }
}

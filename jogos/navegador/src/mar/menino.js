// O menino no barco: sentado ao leme, ou de pé a pescar virado para a boia, com o corpo a compensar o balanço.
import { Vector3, Quaternion, Euler } from 'three'
import { criarArticulacao } from '../heroi/articula.js'
const { exp, sin, cos, min, max, atan2 } = Math
const suave = (x) => x * x * (3 - 2 * x)

export function criarMenino(heroi, barco) {
  const m = heroi.modelo, c = criarArticulacao(heroi, 16), { tronco, peito, pescoco, lados, inclinar, apontar } = c, p = new Vector3(), q = new Quaternion(), s = new Vector3(), giro = new Quaternion(), e = new Euler(), a = new Vector3(), b = new Vector3(), eixo = new Vector3(), d = new Vector3()
  const cana = [0, 1, 2, 3].map((i) => heroi.ossos('cana' + i)), reto = cana.map((o) => o.quaternion.clone()); cana[0].scale.setScalar(1.7); let pe = 0, vira = 0, olha = 0, dobra = 0, vd = 0
  return {
    ponta: new Vector3(), get emPe() { return pe },
    guardar() { c.restaurar() },
    /** o: { pescar, rumo (mundo), forca, esforco } */
    por(dt, v, o) {
      pe += ((o.pescar ? 1 : 0) - pe) * (1 - exp(-dt * 7)); const k = suave(min(1, max(0, pe))), dq = o.rumo - v.angulo, alvo = o.pescar ? atan2(sin(dq), cos(dq)) : 0; vira += atan2(sin(alvo - vira), cos(alvo - vira)) * (1 - exp(-dt * 8))
      const g = barco.grupo; g.updateMatrixWorld(true); g.matrixWorld.decompose(p, q, s); c.guardar(); const calma = 1 - k
      // o tronco fica direito enquanto o barco deita
      inclinar(tronco, -.04 * calma + v.inclina * .45, 0, -v.rola * .5); inclinar(peito, .07 * calma + o.forca * -.2 * k, -.1 * v.leme * calma, -v.rola * .2); olha += ((o.olhar ?? 0) - olha) * (1 - exp(-dt * 4)); inclinar(pescoco, v.inclina * .3, olha * calma, 0)
      if (calma > .02) for (const { s: l, braco, manga, cotovelo, coxa, joelho, pe: peB } of lados) { apontar(coxa, l * .24, .02, 1, calma); apontar(joelho, l * .1, -.93, .42, calma); apontar(peB, l * .1, -.3, 1, calma * .9); if (l < 0) { apontar(braco, -.42 - .12 * v.leme, -.86, .12, calma, manga); apontar(cotovelo, -.42 - .3 * v.leme, -.18, .8, calma) } else { apontar(braco, .3, -.86, .36, calma, manga); apontar(cotovelo, -.1, -.42, .9, calma) } }
      if (k > .02) for (const { s: l, coxa, joelho } of lados) { apontar(coxa, l * .24 + v.rola * .5, -1, .16 + o.forca * .12, k * .75); apontar(joelho, l * .12, -1, -.16, k * .7) }
      c.limitar(dt)
      const sent = a.set(.34, .55, -1.26), alto = c.altura(lados[0].coxa); b.set(-.12, .295, -1.12); a.lerp(b, k); a.y -= alto * calma; giro.setFromEuler(e.set(0, vira, 0)); m.position.copy(a).applyQuaternion(q).add(p); m.quaternion.copy(q).multiply(giro); m.updateMatrixWorld(true)
    },
    /** Verga a cana na direção de `alvo` e guarda onde fica a ponta. */
    vergar(dt, alvo, forca) {
      vd += ((forca - dobra) * 160 - vd * 11) * dt; dobra = max(-.4, min(1.3, dobra + vd * dt))
      for (let i = 1; i < 4; i++) { const o = cana[i]; o.quaternion.copy(reto[i]); o.updateMatrixWorld(true); o.parent.getWorldQuaternion(q); d.copy(o.position).normalize(); a.copy(alvo).sub(o.getWorldPosition(b)).applyQuaternion(q.invert()); eixo.crossVectors(d, a); if (eixo.lengthSq() > 1e-8) o.quaternion.premultiply(q.setFromAxisAngle(eixo.normalize(), dobra * (.12 + .11 * i))); o.updateMatrixWorld(true) }
      this.ponta.copy(heroi.pontaCana).applyMatrix4(cana[3].matrixWorld)
    },
  }
}

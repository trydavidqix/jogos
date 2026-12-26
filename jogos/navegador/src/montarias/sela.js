// O menino montado: senta-se conforme a largura do dorso e o corpo dele responde ao movimento do bicho.
import * as T from 'three'
import { criarArticulacao } from '../heroi/articula.js'
const { sin, cos, min, max, exp, PI } = Math
const mix = (a, b, k) => a + (b - a) * k

export function criarCavaleiro(heroi, pecas, cena) {
  const corpo = criarArticulacao(heroi, 16), lugar = new T.Vector3(), cima = new T.Vector3(), giro = new T.Quaternion(), antes = new T.Vector3(), vel = new T.Vector3(), velAntes = new T.Vector3()
  const selas = {}; let sela = null, balanco = 0, bv = 0, frente = 0, fv = 0, lado = 0, passo = 0, dono = null
  return {
    guardar() { corpo.restaurar() },
    vestir(bicho, criatura) {
      if (sela) sela.visible = false; dono = criatura; balanco = bv = frente = fv = lado = 0; corpo.esquecer()
      if (!criatura) return; sela = selas[bicho.grupo] ??= (() => { const s = pecas.sela(bicho.grupo); s.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true }); cena.add(s); return s })()
      const l = min(.95, max(.34, criatura.larga)); sela.scale.set(l / .5, .82, .82); sela.visible = true; criatura.lugar(antes); vel.set(0, 0, 0); velAntes.set(0, 0, 0)
    },
    /** Chamado depois de heroi.atualizar e de criatura.atualizar. */
    sentar(dt, m, calmo) {
      if (!dono) return; const g = dono.grupo; dono.lugar(lugar); g.getWorldQuaternion(giro); cima.set(0, 1, 0).applyQuaternion(giro)
      // a inércia: quando o dorso sobe, o corpo afunda; quando trava, o corpo vai à frente
      const k = 1 / max(dt, 1 / 240); vel.copy(lugar).sub(antes).multiplyScalar(k); if (vel.lengthSq() > 2500) vel.set(0, 0, 0); antes.copy(lugar)
      const ay = max(-30, min(30, (vel.y - velAntes.y) * k)), av = max(-30, min(30, (Math.hypot(vel.x, vel.z) - Math.hypot(velAntes.x, velAntes.z)) * k)); velAntes.copy(vel)
      const h = dt / 3; for (let i = 0; i < 3; i++) { bv += (-ay * .22 - 210 * balanco - 19 * bv) * h; balanco += bv * h; fv += (-av * .5 - 70 * frente - 12 * fv) * h; frente += fv * h }
      balanco = max(-.07, min(.07, balanco)); frente = max(-.3, min(.3, frente)); lado += (m.rola - lado) * (1 - exp(-dt * 5)); if (calmo) { balanco *= .4; frente *= .4 }
      sela.position.copy(lugar).addScaledVector(cima, -.32); sela.quaternion.copy(giro)
      const l = min(1, max(0, (dono.larga - .2) / .75)), corre = min(1, m.velocidade / m.bicho.corre), ar = m.voando || m.salto ? 1 : 0; passo += dt * (1.5 + m.velocidade * .5)
      corpo.guardar(); const o = heroi.modelo
      o.position.copy(lugar).addScaledVector(cima, -.44 + balanco); o.quaternion.copy(giro); o.scale.set(1, 1, 1)
      // deita-se para a frente a galope e a mergulhar, endireita a subir, e compensa parte da inclinação
      const curva = .12 + .3 * corre + .1 * ar - frente + max(-.2, min(.25, m.inclina * -.45))
      corpo.inclinar(corpo.tronco, curva * .55, 0, -lado * .3); corpo.inclinar(corpo.peito, curva * .45, m.giro * .06, -lado * .25); corpo.inclinar(corpo.pescoco, -curva * .75, m.giro * .13, -lado * .2)
      for (const { s, braco, manga, cotovelo, coxa, joelho, pe } of corpo.lados) {
        const j = balanco * 1.6
        corpo.apontar(braco, s * .3, -.62 + j, .74 + corre * .1, 1, manga); corpo.apontar(cotovelo, -s * .2, -.12 + j, 1, 1)
        // dorso fino: pernas para baixo; dorso largo: pernas abertas e joelho dobrado
        corpo.apontar(coxa, s * mix(.5, 1.05, l), mix(-.72, -.2, l) - j, mix(.62, .5, l), 1); corpo.apontar(joelho, s * mix(-.02, .42, l), -1, mix(-.42, -.5, l) - .16 * corre, 1)
        corpo.apontar(pe, s * .22, -.42 - j, .9, .8)
      }
      corpo.limitar(dt)
    },
    get visivel() { return !!dono },
  }
}
/** Arco e flecha do sagitário, nossos: ficam na mão dele. */
export function criarArco() {
  const g = new T.Group(), mad = new T.MeshStandardMaterial({ color: 0x7a4a2c, roughness: .6 }), ouro = new T.MeshStandardMaterial({ color: 0xd9a441, roughness: .4, metalness: .5 }), pts = []
  for (let i = 0; i <= 14; i++) { const t = i / 7 - 1; pts.push(new T.Vector3(0, t * .82, .3 * (1 - t * t) - .08 * (Math.abs(t) > .8 ? (Math.abs(t) - .8) * -8 : 0))) }
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 32, .024, 7), mad), new T.Mesh(new T.CylinderGeometry(.004, .004, 1.64, 4), new T.MeshStandardMaterial({ color: 0xf4ead4 })))
  for (const s of [-1, 1]) { const b = new T.Mesh(new T.SphereGeometry(.04, 10, 8), ouro); b.position.set(0, s * .82, 0); g.add(b) }
  g.traverse((o) => { o.castShadow = true }); return g
}

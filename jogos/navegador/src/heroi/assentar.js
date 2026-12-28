import * as THREE from 'three'

// Ao parar de andar, os pés não deslizam até à pose de quieto: cada um fica onde
// pousou e dá, um de cada vez, o passo que falta. Só mexe nas pernas.
const PASSO = 0.22 // duração de cada passo (s)
const ESPERA = 0.17 // o segundo pé sai pouco antes de o primeiro pousar
const PERTO = 0.012 // m: abaixo disto não vale a pena levantar o pé
const suave = (x) => x * x * (3 - 2 * x)

/** Tempo de cada pé (0 a 1) no instante `t`; `ordem` 0 é o primeiro a mexer. */
export const andamento = (t, ordem) => Math.min(1, Math.max(0, (t - ordem * ESPERA) / PASSO))
export const DURACAO = ESPERA + PASSO

/** Joelho para uma perna de ossos `a` e `b`, de `anca` a `fim`, a dobrar para o lado de `joelho` e nunca para trás: `rumo` é a frente do corpo. Muda e devolve `sai`; `fim` é encurtado se a perna não chega. */
export function dobrar(anca, joelho, fim, a, b, sai, rumo) {
  // perto de esticada, um milímetro no pé são muitos graus no joelho: aproximar-se do limite devagar
  const eixo = _e.copy(fim).sub(anca), longe = eixo.length(), folga = (a + b) * 0.035, cedo = (a + b) * 0.998 - folga
  const d = longe > cedo ? cedo + folga * (1 - Math.exp((cedo - longe) / folga)) : longe
  eixo.normalize(); fim.copy(anca).addScaledVector(eixo, d)
  const x = (a * a - b * b + d * d) / (2 * d), frente = _f.copy(joelho).sub(anca)
  frente.addScaledVector(eixo, -frente.dot(eixo)).addScaledVector(rumo, a * 0.35) // com a perna esticada, o joelho antigo não diz nada
  frente.addScaledVector(eixo, -frente.dot(eixo))
  return sai.copy(anca).addScaledVector(eixo, x).addScaledVector(frente.normalize(), Math.sqrt(Math.max(0, a * a - x * x)))
}
const _e = new THREE.Vector3(), _f = new THREE.Vector3()

export function criarAssentar(modelo) {
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion()
  const pes = ['E', 'D'].map((l) => {
    const [coxa, perna, pe] = ['coxa', 'perna', 'pe'].map((n) => modelo.getObjectByName(n + l))
    return { coxa, perna, pe, ponta: modelo.getObjectByName('ponta'+l), apoio: V(), preso: false, desvio: V(), limpas: [coxa, perna, pe].map((o) => o.quaternion.clone()), casa: null, casaQ: Q(), de: V(), deQ: Q(), agora: V(), agoraQ: Q(), ordem: 0 }
  })
  const h = V(), k = V(), t = V(), k2 = V(), u = V(), w = V(), rumo = V(), q = Q(), g = Q(), mq = Q(), invM = new THREE.Matrix4(), c = V()
  let tempo = -1, peso = 0, mexido = false

  // roda um osso, no mundo, o que falta para `de` apontar para `para`
  function virar(osso, de, para, forca) {
    g.setFromUnitVectors(de.normalize(), para.normalize()); osso.getWorldQuaternion(q).premultiply(g); por(osso, q, forca)
  }
  function por(osso, mundo, forca) {
    osso.parent.getWorldQuaternion(g).invert(); mundo.premultiply(g)
    osso.quaternion.slerp(mundo, forca); osso.updateWorldMatrix(false, true)
  }
  return {
    get ativo() { return tempo >= 0 },
    /** Antes do mixer: repõe a perna sem a correção do quadro anterior. */
    repor() { if (mexido) for (const p of pes) [p.coxa, p.perna, p.pe].forEach((o, i) => o.quaternion.copy(p.limpas[i])); mexido = false },
    /** O menino vinha a andar e ficou quieto: usa os pés do último quadro. */
    comecar() {
      if (!pes[0].casa) return
      modelo.updateWorldMatrix(true, true)
      for (const p of pes) { p.pe.getWorldPosition(p.de); p.pe.getWorldQuaternion(p.deQ); p.falta = p.de.distanceTo(modelo.localToWorld(c.copy(p.casa))) }
      // primeiro o pé que já vai no ar; o outro está a segurar o peso
      const primeiro = pes[0].de.y > pes[1].de.y ? 0 : 1
      pes[primeiro].ordem = 0; pes[1 - primeiro].ordem = 1
      tempo = 0; peso = 1
    },
    // Prende a ponta do tênis no mundo apenas durante o apoio. A sola
    // acompanha o declive e o tornozelo conserva a orientação do clipe.
    apoiar(dt, andando, escala) {
      for (const p of pes) {
        if (!andando || tempo >= 0 || !p.ponta) {
          p.preso = false; p.desvio.setScalar(0)
          continue
        }
        p.ponta.getWorldPosition(c)
        const baixo = c.y - modelo.position.y < .069 * escala
        if (baixo && p.preso && p.apoio.distanceTo(c) < .24 * escala) {
          p.desvio.subVectors(p.apoio, c); p.desvio.y = 0
          p.desvio.clampLength(0, .15 * escala)
        } else {
          p.apoio.copy(c)
          p.desvio.multiplyScalar(Math.exp(-dt * 38))
        }
        p.preso = baixo
        p.limpas[0].copy(p.coxa.quaternion); p.limpas[1].copy(p.perna.quaternion); p.limpas[2].copy(p.pe.quaternion)
        if (p.desvio.lengthSq() < 1e-7) continue
        p.coxa.getWorldPosition(h); p.perna.getWorldPosition(k); p.pe.getWorldPosition(w)
        p.pe.getWorldQuaternion(p.agoraQ)
        t.copy(w).add(p.desvio)
        rumo.set(0, 0, 1).applyQuaternion(modelo.quaternion)
        dobrar(h, k, t, h.distanceTo(k), k.distanceTo(w), k2, rumo)
        virar(p.coxa, u.subVectors(k, h), c.subVectors(k2, h), 1)
        p.perna.getWorldPosition(k); p.pe.getWorldPosition(w)
        virar(p.perna, u.subVectors(w, k), c.subVectors(t, k), 1)
        por(p.pe, p.agoraQ, 1)
        mexido = true
      }
    },
    /** Depois do mixer. `quieto`: a animação atual é a de parado, com os pés no chão; `cheio`: só ela conta. */
    atualizar(dt, quieto, cheio) {
      if (tempo < 0) {
        if (!pes[0].casa && quieto && cheio) { // onde os pés moram quando está quieto
          modelo.updateWorldMatrix(true, true); invM.copy(modelo.matrixWorld).invert(); modelo.getWorldQuaternion(mq).invert()
          for (const p of pes) { p.casa = p.pe.getWorldPosition(V()).applyMatrix4(invM); p.pe.getWorldQuaternion(p.casaQ).premultiply(mq) }
        }
        return
      }
      tempo += dt; if (!quieto) peso -= dt / 0.09
      if (peso <= 0 || tempo >= DURACAO + 0.12) { tempo = -1; return }
      modelo.updateWorldMatrix(true, true); modelo.getWorldQuaternion(mq)
      rumo.set(0, 0, 1).applyQuaternion(mq)
      const alto = pes[0].casa.y, forca = suave(Math.min(peso, 1, (DURACAO + 0.12 - tempo) / 0.12))
      for (const p of pes) {
        [p.coxa, p.perna, p.pe].forEach((o, i) => p.limpas[i].copy(o.quaternion))
        const x = suave(andamento(tempo, p.ordem)), arco = p.falta > PERTO ? Math.sin(Math.PI * x) * Math.min(1, p.falta / 0.12) * alto * 0.55 : 0
        modelo.localToWorld(t.copy(p.casa)); t.lerpVectors(p.de, t, x); t.y += arco
        p.coxa.getWorldPosition(h); p.perna.getWorldPosition(k); p.pe.getWorldPosition(w)
        dobrar(h, k, t, h.distanceTo(k), k.distanceTo(w), k2, rumo)
        virar(p.coxa, u.subVectors(k, h), c.subVectors(k2, h), forca)
        p.perna.getWorldPosition(k); p.pe.getWorldPosition(w)
        virar(p.perna, u.subVectors(w, k), c.subVectors(t, k), forca)
        p.agoraQ.copy(mq).multiply(p.casaQ); por(p.pe, q.copy(p.deQ).slerp(p.agoraQ, x), forca)
      }
      mexido = true
    },
  }
}

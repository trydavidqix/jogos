// Dá vida aos modelos prontos: tamanho, animações, marcha calculada, asas, natação e o lugar de quem monta.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { CORPO } from './bichos.js'

const { sin, cos, min, max, exp, PI, atan2, abs } = Math
const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1)
const q = new T.Quaternion(), qp = new T.Quaternion(), qw = new T.Quaternion(), qr = new T.Quaternion(), a = new T.Vector3(), b = new T.Vector3()
const V = Array.from({ length: 7 }, () => new T.Vector3()), qpe = new T.Quaternion()
const limpo = (s) => T.PropertyBinding.sanitizeNodeName(s), suave = (k) => k * k * (3 - 2 * k)
const ANDA = { anda: 1, corre: 1, nada: 1, mergulha: 1 }

/** Troca a cor de um modelo e guarda só o claro-escuro da textura. */
function pintar(m, cor) {
  m.onBeforeCompile = (s) => { s.uniforms.nova = { value: new T.Color(cor) }; s.fragmentShader = 'uniform vec3 nova;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float lz=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(nova*.35,mix(nova,vec3(1.,.93,.78),smoothstep(.12,.3,lz)),smoothstep(.0,.16,lz));') }
}
const leitor = new GLTFLoader()
export async function carregarCriatura(id) { return new Criatura(id, await leitor.loadAsync(`/montarias/${id}.glb`)) }

export class Criatura {
  constructor(id, gltf) {
    const c = this.c = CORPO[id]; this.id = id
    this.grupo = new T.Group(); this.eixo = new T.Group(); this.modelo = gltf.scene; this.grupo.add(this.eixo); this.eixo.add(this.modelo); this.grupo.rotation.order = 'YXZ'
    this.modelo.rotation.y += c.gira ?? 0
    this.malhas = []; this.ossos = []
    this.modelo.traverse((o) => {
      if (o.isBone) this.ossos.push(o)
      if (!o.isMesh) return
      this.malhas.push(o); o.castShadow = o.receiveShadow = true; o.frustumCulled = false
      const v = o.material, m = new T.MeshStandardMaterial(); T.MeshStandardMaterial.prototype.copy.call(m, v); m.defines = { STANDARD: '' }; m.metalness = min(m.metalness, .3); m.envMapIntensity = .6
      // recortes com transparência completa custam caro e trocam de ordem: passam a recorte simples
      if (m.transparent) { m.transparent = false; m.alphaTest = .4; m.depthWrite = true }
      if (c.cor) pintar(m, c.cor); o.material = m
    })
    this.repouso = this.ossos.map((o) => [o, o.quaternion.clone(), o.position.clone()])
    this.mixer = new T.AnimationMixer(this.modelo); this.acoes = {}
    for (const [k, [nome, ritmo]] of Object.entries(c.clipes)) {
      const clipe = gltf.animations.find((x) => x.name.includes(nome)); if (!clipe) { console.warn('sem clipe', id, nome); continue }
      // cada estado tem a sua cópia: o mesmo clipe pode andar a ritmos diferentes
      const s = clipe.clone(); s.uuid = T.MathUtils.generateUUID(); const ac = this.mixer.clipAction(s); ac.play(); ac.paused = true; ac.weight = 0; this.acoes[k] = { ac, ritmo, fase: 0, peso: 0, dura: clipe.duration }
    }
    this.tempo = 0; this.passo = 0; this.estado = ''; this.batida = 0; this.aberta = 0; this.anda = 0; this.curva = this.atraso = 0; this.esforco = .8; this.ritmoAsa = 1; this.baixa = 0
    if (this.acoes.parado) { this.acoes.parado.peso = this.acoes.parado.ac.weight = 1; this.mixer.update(0) }
    this.eixo.rotation.y = c.vira?.parado ?? 0; this.medir(); this.prepararPernas(); this.prepararAsas(); this.prepararBanco(); this.firme = 1; this.prepararColuna(); this.prepararPatas()
    this.soltos = [...(c.cauda ?? [])].map((n) => this.osso(n)).filter(Boolean)
  }
  osso(n) { const l = limpo(n).toLowerCase(); return this.ossos.find((o) => o.name.toLowerCase() === l) ?? this.ossos.find((o) => o.name.toLowerCase().startsWith(l) && !/end/i.test(o.name)) }

  /** Percorre os pontos da pele já deformada, no espaço da criatura. */
  pontos(faz, salto = 1) {
    this.grupo.updateMatrixWorld(true); const inv = this.grupo.matrixWorld.clone().invert()
    for (const o of this.malhas) { const n = o.geometry.attributes.position.count; for (let i = 0; i < n; i += salto) { o.getVertexPosition(i, a); a.applyMatrix4(o.matrixWorld).applyMatrix4(inv); faz(a, o, i) } }
  }
  medir() {
    const cx = new T.Box3(), t = new T.Vector3(), [e, m] = this.c.mede; this.pontos((p) => cx.expandByPoint(p), 3); cx.getSize(t)
    const k = m / t[e]; this.eixo.scale.setScalar(k); this.escala = k
    // origem no chão, debaixo do meio do corpo
    this.eixo.position.set(-(cx.min.x + cx.max.x) / 2 * k + (this.c.desvio ?? 0), -cx.min.y * k, -(cx.min.z + cx.max.z) / 2 * k)
    this.eixo0 = this.eixo.position.clone(); this.caixa = { x: t.x * k, y: t.y * k, z: t.z * k }
  }
  prepararBanco() {
    if (this.c.dorso) { const [n, sobe, larga] = this.c.dorso, o = this.osso(n); this.grupo.updateMatrixWorld(true); const p = o.getWorldPosition(new T.Vector3()); p.y += sobe; this.banco = new T.Object3D(); o.add(this.banco); this.banco.position.copy(o.worldToLocal(p.clone())); this.bancoFixo = p; this.larga = larga; return }
    const [f, folga] = this.c.banco, z0 = (f - .5) * this.caixa.z; let alto = null, y = -9
    const largo = max(.12, this.caixa.x * .05), perto = max(.2, this.caixa.z * .035)
    this.pontos((p, o, i) => { if ((this.c.vira || abs(p.x) < largo) && abs(p.z - z0) < perto && p.y > y) { y = p.y; alto = [o, i, p.clone()] } })
    const [o, i, p] = alto ?? [null, 0, a.set(0, this.caixa.y * .7, z0).clone()]; if (!this.c.vira) p.x = 0; p.y += folga
    let dono = this.modelo
    if (o?.isSkinnedMesh) { const s = o.geometry.attributes.skinIndex, w = o.geometry.attributes.skinWeight; let g = -1; for (let k = 0; k < 4; k++) { const v = w.getComponent(i, k); if (v > g) { g = v; dono = o.skeleton.bones[s.getComponent(i, k)] } } }
    this.banco = new T.Object3D(); dono.updateWorldMatrix(true, false); this.grupo.updateMatrixWorld(true)
    this.banco.position.copy(p).applyMatrix4(this.grupo.matrixWorld).applyMatrix4(dono.matrixWorld.clone().invert()); dono.add(this.banco); this.bancoFixo = p; const px = p.x
    // largura do dorso: é ela que diz quanto as pernas abrem
    let l = 0; this.pontos((v) => { if (abs(v.z - p.z) < perto && v.y > p.y - .55 && v.y < p.y - .2) l = max(l, abs(v.x - px)) }, 2); this.larga = min(l, 1.4); p.x = 0
  }

  // ---- marcha: cada osso da perna recebe um ângulo certo no plano do andar, seja qual for a pose de origem
  prepararPernas() {
    let l = this.c.pernas; this.pernas = []; if (!l) return
    if (l === 'auto') l = this.acharPernas()
    this.grupo.updateMatrixWorld(true)
    for (const p of l) {
      const ossos = p.slice(0, 3).map((n) => (n.isBone ? n : this.osso(n))); if (ossos.some((o) => !o)) { console.warn('perna sem osso', this.id, p); continue }
      const pes = ossos.map((o, i) => ossos[i + 1] ?? this.filho(o)), ang = ossos.map((o, i) => this.angulo(o, pes[i]))
      this.pernas.push({ ossos, pes, ang, base: ang.slice(), fase: p[3], frente: p[4] === 'f', nome: p[0] })
    }
    const mod = this.c.modelo; if (mod) for (const p of this.pernas) p.base = this.pernas.find((r) => r.nome === mod[p.frente ? 'f' : 't']).ang.slice()
  }
  filho(o) { const f = o.children.find((x) => x.isBone); if (f) return f; const t = new T.Object3D(); t.position.copy(o.position).multiplyScalar(.6); o.add(t); return t }
  acharPernas() {
    // cadeias que acabam perto do chão, uma por canto do corpo
    const cantos = {}, v = new T.Vector3(); this.grupo.updateMatrixWorld(true)
    for (const o of this.ossos) { if (o.children.some((x) => x.isBone)) continue; o.getWorldPosition(v); this.grupo.worldToLocal(v); if (v.y > this.caixa.y * .22 || abs(v.x) < .1) continue; const k = (v.z > 0 ? 'f' : 't') + (v.x > 0 ? 'E' : 'D'); if (!cantos[k] || v.y < cantos[k].y) cantos[k] = { o, y: v.y } }
    return Object.entries(cantos).map(([k, { o }]) => { const c = []; for (let n = o; n?.isBone && c.length < 4; n = n.parent) c.unshift(n); return [...c.slice(-3), { fE: 0, tD: .1, fD: .5, tE: .6 }[k], k[0]] })
  }
  angulo(o, f) { o.getWorldPosition(a); f.getWorldPosition(b); b.sub(a).applyQuaternion(this.grupo.getWorldQuaternion(q).invert()); return atan2(b.z, -b.y) }
  /** Roda um osso em volta de um eixo da criatura, sem mexer nos irmãos. */
  rodar(o, eixo, g) {
    if (!g) return; o.parent.getWorldQuaternion(qp); this.grupo.getWorldQuaternion(qw); qr.setFromAxisAngle(eixo, g); qr.premultiply(qw).multiply(qw.invert()); o.quaternion.premultiply(qp).premultiply(qr).premultiply(qp.invert()); o.updateWorldMatrix(false, true)
  }
  andar(peso, corre) {
    const A = (this.c.amplo ?? .42) + corre * .16, s = .62 - corre * .16
    for (const p of this.pernas) {
      const f = ((this.passo + p.fase * (1 - corre * .45)) % 1 + 1) % 1, k = f < s ? 0 : sin(PI * (f - s) / (1 - s)), w = f < s ? 1 - 2 * f / s : -1 + 2 * suave((f - s) / (1 - s))
      const quer = p.frente ? [p.base[0] + A * w + .25 * k, p.base[1] + A * w * .8 - (1.05 + corre * .3) * k, p.base[2] + A * w * .5 - 1.3 * k] : [p.base[0] + A * w + .3 * k, p.base[1] + A * w * .8 - (.75 + corre * .3) * k, p.base[2] + A * w * .6 - .5 * k]
      p.ossos.forEach((o, i) => this.rodar(o, X, -(quer[i] - this.angulo(o, p.pes[i])) * peso))
    }
  }

  // ---- asas de quem as tem só na pose de origem
  prepararAsas() {
    this.asas = []; if (!this.c.asas) return; const w = this.c.asas
    for (const [s, l] of [[1, 'L'], [-1, 'R']]) { const os = (Array.isArray(w[0]) ? w[s > 0 ? 0 : 1] : w.map((n) => n + l)).map((n) => this.osso(n)); if (os.every(Boolean)) this.asas.push({ s, os }) }
    const parte = new Set(); for (const { os } of this.asas) (os[0].parent?.isBone && /shoulder/i.test(os[0].parent.name) ? os[0].parent : os[0]).traverse((o) => parte.add(o)); this.repousoAsas = this.repouso.filter(([o]) => parte.has(o))
  }
  bater(peso, forte, ritmo) {
    for (const [o, r] of this.repousoAsas) o.quaternion.slerp(r, peso)
    this.modelo.updateWorldMatrix(true, true)
    const t = this.batida * 2 * PI
    for (const { s, os } of this.asas) { this.rodar(os[0], Z, s * peso * (.12 + forte * .62 * sin(t))); this.rodar(os[1], Z, s * peso * forte * .42 * sin(t - .8)); this.rodar(os[2], Z, s * peso * forte * .5 * sin(t - 1.5)) }
  }

  /** estado e velocidade vêm da física; `sozinho` é quem está no ninho, longe do jogador. */
  atualizar(dt, { estado = 'parado', velocidade = 0, inclina = 0, rola = 0, corre = 10, anda = 3, giro = 0, vy = 0, chao = null } = {}) {
    const c = this.c, A = this.acoes; this.tempo += dt; this.estado = estado
    let quer = estado; if (quer === 'nada' || quer === 'mergulha') quer = velocidade > anda * 1.3 ? 'corre' : velocidade > .3 ? 'anda' : 'parado'
    if (!A[quer]) quer = { corre: 'anda', plana: 'voa', salto: 'corre', dom: velocidade > .3 ? 'anda' : 'parado', festa: 'parado' }[quer] ?? 'parado'
    if (!A[quer]) quer = A.anda && quer === 'corre' ? 'anda' : 'parado'
    let soma = 0; for (const k in A) { const s = A[k]; s.peso += ((k === quer ? 1 : 0) - s.peso) * (1 - exp(-dt * 7)); if (s.peso < .002) s.peso = 0; soma += s.peso }
    const pe = ANDA[estado] || estado === 'salto', macio = 1 - exp(-dt * 5)
    // o corpo sente a física: curva e esforço chegam com atraso à cauda, ao pescoço e às asas
    this.curva += (giro - this.curva) * macio; this.atraso += (this.curva - this.atraso) * (1 - exp(-dt * 2.6)); this.esforco += (min(1.5, max(.18, .75 + vy * .1 - velocidade * .012)) - this.esforco) * macio
    this.ritmoAsa = .45 + this.esforco * .62
    for (const k in A) {
      const s = A[k]; s.ac.weight = soma ? s.peso / soma : 0; if (!s.peso) { if (k === 'dom' || k === 'salto') s.fase = 0; continue }
      s.fase += dt * (k === 'anda' || k === 'corre' ? velocidade / s.ritmo : k === 'voa' ? s.ritmo * (.5 + this.esforco * .62) : s.ritmo); s.ac.time = (s.fase % 1) * s.dura
    }
    if (soma) this.mixer.update(0); else for (const [o, r, p] of this.repouso) { o.quaternion.copy(r); o.position.copy(p) }
    // quem não tem clipe de andar mexe as pernas pela distância percorrida
    const rapido = min(1, max(0, (velocidade - anda) / max(1, corre - anda)))
    this.passo += dt * velocidade / ((c.passada ?? 3) * (1 + rapido * .9)); this.anda += ((pe && velocidade > .15 ? 1 : 0) - this.anda) * (1 - exp(-dt * 8))
    if (this.pernas.length || this.asas.length || this.soltos.length) this.modelo.updateWorldMatrix(true, true)
    if (this.pernas.length && (this.anda > .01 || c.modelo)) c.modelo && this.anda < .99 ? this.pousar(this.anda, rapido) : this.andar(this.anda, rapido)
    const ar = estado === 'voa' || estado === 'plana' ? 1 : 0; this.aberta += (ar - this.aberta) * (1 - exp(-dt * 5)); this.batida += dt * this.ritmoAsa
    if (this.asas.length && this.aberta > .01) this.bater(this.aberta, min(1, .22 + this.esforco * .7))
    this.soltos.forEach((o, i) => { const f = this.tempo * (1.3 + min(1.4, velocidade * .14)) * 2 - i * .75, g = (.05 + min(.13, velocidade * .014)) * (1 + i * .1); this.rodar(o, Y, sin(f) * g); this.rodar(o, X, cos(f * .5 - i * .3) * g * .4) })
    this.grupo.rotation.x = -inclina; this.grupo.rotation.z = rola
    if (this.pernas.length && this.anda > .01) this.modelo.position.y = (this.y0 ??= this.modelo.position.y) + this.anda * (.02 + rapido * .06) * abs(sin(this.passo * 2 * PI)) / this.escala
    this.dobrar()
    this.prender()
    if (chao) this.assentar(dt, chao, ar || estado === 'salto')
  }
  /** Coluna em cadeia: a cabeça entra na curva primeiro e a cauda chega depois. */
  prepararColuna() {
    const pai = new Set(); for (let n = this.banco.parent; n?.isBone; n = n.parent) pai.add(n)
    const tira = () => { this.pescoco = this.pescoco.filter((o) => !pai.has(o) && !/end/i.test(o.name)); this.rabo = this.rabo.filter((o) => !pai.has(o) && !/end|ctrl|_ik/i.test(o.name)) }
    const [pn, rn] = [this.c.pescoco, this.c.rabo].map((l) => l?.map((n) => this.osso(n)).filter(Boolean)); if (pn && rn) { this.pescoco = pn; this.rabo = rn; return tira() }
    const v = new T.Vector3(), cad = (raiz, frente) => {
      // a cadeia mais comprida que sai do meio para a frente ou para trás, junto ao eixo do corpo
      let melhor = []; const anda = (o, l) => { o.getWorldPosition(v); this.grupo.worldToLocal(v); if (!this.c.vira && abs(v.x) > this.caixa.x * .12) return; const z = v.z * frente; if (l.length && z < l.at(-1).z - .02) return; const n = [...l, { o, z }]; if (n.at(-1).z > (melhor.at(-1)?.z ?? -99)) melhor = n; for (const f of o.children) if (f.isBone) anda(f, n) }
      anda(raiz, []); return melhor.filter((e) => e.z > this.caixa.z * .12).map((e) => e.o)
    }
    this.grupo.updateMatrixWorld(true); let meio = this.banco.parent; if (!meio?.isBone) meio = this.ossos[0]
    // sobe até um osso que tenha frente e trás como descendentes
    let f = [], t = []; for (let n = meio; n?.isBone; n = n.parent) { const a1 = cad(n, 1), b1 = cad(n, -1); if (a1.length > f.length) f = a1; if (b1.length > t.length) t = b1 }
    const poucos = (l, n) => l.length <= n ? l : Array.from({ length: n }, (_, i) => l[Math.floor(i * l.length / n)])
    this.pescoco = pn ?? poucos(f, 5); this.rabo = rn ?? poucos(t, 7).filter((o) => !this.pescoco.includes(o)); tira()
  }
  dobrar() {
    if (this.c.semColuna || abs(this.curva) + abs(this.atraso) < .004) return
    this.modelo.updateWorldMatrix(true, true); const F = .42 / max(1, this.pescoco.length), R = .6 / max(1, this.rabo.length)
    for (const o of this.pescoco) this.rodar(o, Y, this.curva * F)
    for (const o of this.rabo) this.rodar(o, Y, -this.atraso * R)
  }

  /** Patas: mede-se onde cada uma pisa e dobra-se a perna para acompanhar o relevo. */
  prepararPatas() {
    this.patas = []; if (this.c.semPatas) return; this.grupo.updateMatrixWorld(true); const v = new T.Vector3(), cantos = {}
    if (this.c.patas) for (const l of this.c.patas) { const [a1, b1, c1] = l.map((n) => this.osso(n)); if (!c1) { console.warn('pata sem osso', this.id, l); continue } this.patas.push({ a: a1, b: b1, c: c1, solta: 0 }) }
    else if (this.pernas.length) for (const p of this.pernas) { const k = p.pes[2] ?? p.ossos[2]; k.getWorldPosition(v); this.grupo.worldToLocal(v); this.patas.push({ a: p.ossos[0], b: p.ossos[1], c: p.ossos[2], alto: v.y, solta: 0, peso: 0 }) }
    else {
      for (const o of this.ossos) { o.getWorldPosition(v); this.grupo.worldToLocal(v); if (v.y > this.caixa.y * .16 || abs(v.x) < .06) continue; let n = 0; for (let k = o; k?.isBone && n < 9; k = k.parent) n++; if (n < 5) continue; const k = (this.quatro() && v.z > this.bancoFixo.z ? 'f' : 't') + (v.x > 0 ? 'E' : 'D'); if (!cantos[k] || v.y > cantos[k].y) cantos[k] = { o, y: v.y } }
      for (const { o, y } of Object.values(cantos)) { const c = o, b = c.parent, a = b?.parent; if (a?.isBone) this.patas.push({ a, b, c, alto: y, solta: 0, peso: 0 }) }
    }
  }
  quatro() { return !['tirano', 'raptor', 'grifo', 'riku'].includes(this.id) }
  assentar(dt, chao, ar) {
    const g = this.grupo; this.firme += ((ar ? 0 : 1) - this.firme) * (1 - exp(-dt * 9)); if (this.firme < .02 || !this.patas.length) return
    g.updateMatrixWorld(true); let menor = 0
    for (const p of this.patas) {
      p.c.getWorldPosition(a); b.copy(a); g.worldToLocal(b); const h = chao(a.x, a.z)
      // quanto o terreno debaixo desta pata difere do plano inclinado do corpo
      b.y = 0; b.applyMatrix4(g.matrixWorld); const d = max(-.45, min(.45, h - b.y)); p.solta += (d - p.solta) * (1 - exp(-dt * 14)); menor = min(menor, p.solta)
    }
    this.baixa += (menor - this.baixa) * (1 - exp(-dt * 9)); this.eixo.position.y += this.baixa * this.firme; g.updateMatrixWorld(true)
    for (const p of this.patas) { const sobe = (p.solta - this.baixa) * this.firme; if (sobe > .008) this.dobrarPerna(p, sobe) }
  }
  /** Duas peças de osso e um alvo: mantém os comprimentos e o lado para onde o joelho já dobra. */
  dobrarPerna(p, sobe) {
    const A = p.a.getWorldPosition(V[0]), B = p.b.getWorldPosition(V[1]), C = p.c.getWorldPosition(V[2]), alvo = V[3].copy(C); alvo.y += sobe
    const l1 = A.distanceTo(B), l2 = B.distanceTo(C), d = min((l1 + l2) * .999, max(abs(l1 - l2) * 1.02 + .001, A.distanceTo(alvo))); p.c.getWorldQuaternion(qpe)
    const u = V[4].copy(B).sub(A), w = V[5].copy(C).sub(B), n = V[6].crossVectors(u, w); if (n.lengthSq() < 1e-7) n.set(1, 0, 0).applyQuaternion(this.grupo.getWorldQuaternion(q)); n.normalize()
    const cAng = (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), quer = PI - Math.acos(max(-1, min(1, cAng))), tem = u.angleTo(w); this.girarMundo(p.b, n, quer - tem)
    p.c.getWorldPosition(C); u.copy(C).sub(A).normalize(); w.copy(alvo).sub(A).normalize(); qr.setFromUnitVectors(u, w); this.somarMundo(p.a, qr)
    // o pé fica com a inclinação que tinha
    p.c.parent.getWorldQuaternion(qp).invert(); p.c.quaternion.copy(qp.multiply(qpe)); p.c.updateWorldMatrix(false, true)
  }
  girarMundo(o, eixo, g) { this.somarMundo(o, qr.setFromAxisAngle(eixo, g)) }
  somarMundo(o, giro) { o.parent.getWorldQuaternion(qp); o.quaternion.premultiply(qp).premultiply(giro).premultiply(qp.invert()); o.updateWorldMatrix(false, true) }

  /** Os clipes prontos passeiam e sobem sozinhos: quem decide onde o bicho está é a física, por isso o dorso fica preso. */
  prender() {
    this.eixo.position.copy(this.eixo0); if (this.c.vira) { let g = 0; for (const k in this.acoes) g += this.acoes[k].ac.weight * (this.c.vira[k] ?? 0); this.eixo.rotation.y = g }
    if (this.c.deita) this.eixo.rotation.x = this.c.deita * this.aberta
    this.grupo.updateMatrixWorld(true); this.banco.getWorldPosition(a); this.grupo.worldToLocal(a)
    this.eixo.position.x += (this.bancoFixo.x - a.x) * (this.c.vira ? 1 : .9); this.eixo.position.z += (this.bancoFixo.z - a.z) * .9
    if (this.aberta > .01) { const d = this.bancoFixo.y - a.y; this.eixo.position.y += d * this.aberta * (abs(d) > 1.2 ? 1 : .8) }
  }
  /** Quem foi modelado a meio do passo pousa as quatro patas quando para. */
  pousar(peso, rapido) { for (const p of this.pernas) p.ossos.forEach((o, i) => this.rodar(o, X, -(p.base[i] - this.angulo(o, p.pes[i])))); if (peso > .01) this.andar(peso, rapido) }
  /** Onde se senta o menino, em coordenadas do mundo. */
  lugar(destino) { this.banco.updateWorldMatrix(true, false); return destino.setFromMatrixPosition(this.banco.matrixWorld) }
}

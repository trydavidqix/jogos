import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Companheiro } from './companheiro.js'

const ALTURA = .7 // das patas à ponta das orelhas, em metros
const { clamp } = THREE.MathUtils

// Raposa companheira. `atualizar` põe-na na mesma cena do herói, por isso
// acompanha-o no arquipélago, no templo e nas fases sem ligações extra.
export async function carregarRaposa() {
  const { scene, animations } = await new GLTFLoader().loadAsync('bichos/raposa.glb')
  const modelo = new THREE.Group(), corpo = new THREE.Group()
  modelo.name = 'raposa'; modelo.add(corpo); corpo.add(scene)
  let malha
  scene.traverse((o) => { if (o.isSkinnedMesh) malha = o })
  malha.castShadow = malha.receiveShadow = true
  malha.frustumCulled = false
  const escala = ALTURA / 1.4
  modelo.rotation.order = 'YXZ'

  const mix = new THREE.AnimationMixer(scene), clipe = {}
  for (const c of animations) {
    const a = mix.clipAction(c); a.play(); a.setEffectiveWeight(0)
    clipe[c.name] = a
  }
  clipe.Sit.setLoop(THREE.LoopOnce); clipe.Sit.clampWhenFinished = true
  const peso = { Idle: 1, Walk: 0, Run: 0, Sit: 0, SitIdle: 0 }
  const cabeca = scene.getObjectByName('face_010'), pescoco = scene.getObjectByName('spine004_08')
  const guia = new Companheiro(), q = new THREE.Quaternion(), qp = new THREE.Quaternion(), eixo = new THREE.Vector3(0, 1, 0)
  // O mixer só reescreve um osso quando o clipe o muda: sem repor a pose, a
  // viragem da cabeça somava-se a cada quadro.
  const limpos = [pescoco, cabeca].map((osso) => ({ osso, pose: osso.quaternion.clone() }))
  let olhar = 0, sentada = 0

  function animar(dt) {
    const { estado, ritmo = 0 } = guia
    const alvo = { Idle: 0, Walk: 0, Run: 0, Sit: 0, SitIdle: 0 }
    if (estado === 'sentar') {
      if (!sentada) clipe.Sit.reset().play()
      sentada += dt
      alvo[sentada < .38 ? 'Sit' : 'SitIdle'] = 1
    } else {
      sentada = 0
      if (estado === 'andar') { const k = clamp((ritmo - 1.5) / .8, 0, 1); alvo.Walk = 1 - k; alvo.Run = k }
      else if (estado === 'correr' || estado === 'saltar') alvo.Run = 1
      else if (estado === 'nadar') alvo.Walk = 1
      else alvo.Idle = 1
    }
    const k = 1 - Math.exp(-dt * 11)
    let soma = 0
    for (const n in peso) { peso[n] += (alvo[n] - peso[n]) * k; soma += peso[n] }
    for (const n in peso) clipe[n].setEffectiveWeight(peso[n] / soma)
    // Passada medida no próprio clipe: as patas não escorregam no chão.
    clipe.Walk.timeScale = estado === 'nadar' ? 1.15 + ritmo * .3 : clamp(ritmo / PASSADA.Walk, .5, 2.1)
    clipe.Run.timeScale = clamp(ritmo / PASSADA.Run, .6, 1.7)
    if (estado === 'saltar') { clipe.Run.timeScale = 0; clipe.Run.time = clipe.Run.getClip().duration * (.12 + .5 * guia.fracaoSalto) }
    for (const { osso, pose } of limpos) osso.quaternion.copy(pose)
    mix.update(dt)
    for (const { osso, pose } of limpos) pose.copy(osso.quaternion)
  }

  // Parada, vira a cabeça para o menino.
  function fitar(dt, heroi) {
    const parada = guia.estado === 'parado' || guia.estado === 'sentar'
    let a = 0
    if (parada) {
      a = Math.atan2(heroi.x - guia.pos.x, heroi.z - guia.pos.z) - guia.angulo
      a = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.15, 1.15)
    }
    olhar += (a - olhar) * (1 - Math.exp(-dt * 5))
    if (Math.abs(olhar) < .01) return
    modelo.updateWorldMatrix(true, true)
    for (const [osso, parte] of [[pescoco, .45], [cabeca, .55]]) {
      osso.parent.getWorldQuaternion(qp)
      q.setFromAxisAngle(eixo, olhar * parte)
      osso.quaternion.premultiply(qp.clone().invert().multiply(q).multiply(qp))
      osso.updateMatrixWorld(true)
    }
  }

  return {
    modelo, guia,
    atualizar(dt, mov, heroi, oculto = false) {
      const pai = heroi.modelo.parent
      if (pai && modelo.parent !== pai) pai.add(modelo)
      guia.passo(dt, mov, oculto)
      modelo.visible = guia.visivel && guia.presenca > .01
      if (!modelo.visible) return
      const { x, y, z } = guia.pos, nada = guia.estado === 'nadar'
      modelo.position.set(x, y - (nada ? ALTURA * .5 + Math.sin(guia.tempo * 2.6) * .015 : 0), z)
      modelo.rotation.set(nada ? -.16 : -guia.subida, guia.angulo, 0)
      modelo.scale.setScalar(escala * (1 - (1 - guia.presenca) ** 3))
      animar(dt); fitar(dt, mov.pos)
    },
  }
}

// m/s de cada clipe a velocidade normal, já no tamanho do jogo.
const PASSADA = { Walk: .75, Run: 1.9 }

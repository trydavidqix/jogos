// Kart 1 no jogo: carrega public/veiculos/kart1.glb (gerado por ferramentas/veiculos/kart.py) e liga-o à física de `Kart`.
// Frente = +Z. Dois lugares lado a lado: piloto à esquerda (+X) no volante, copiloto à direita (-X) na alça/turbo.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { criarPessoa } from './pessoas.js'

export const NOS = [
  'carroceria', 'roda_TE', 'roda_TD', 'pivo_FE', 'pivo_FD', 'roda_FE', 'roda_FD',
  'volante_base', 'volante', 'chama_E', 'chama_D', 'ancora_piloto', 'ancora_copiloto',
]
export const RAIOS = { T: .365, F: .255 }

export async function criarKart(url = 'veiculos/kart1.glb') {
  const gltf = await new GLTFLoader().loadAsync(url)
  const raiz = new T.Group()
  raiz.rotation.order = 'YXZ'
  const modelo = gltf.scene
  raiz.add(modelo)
  modelo.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  const no = n => { const o = modelo.getObjectByName(n); if (!o) throw new Error(`kart1.glb sem o nó ${n}`); return o }
  const n = Object.fromEntries(NOS.map(k => [k, no(k)]))

  // Piloto (criança de 7 anos) e copiloto (pai)
  const piloto = criarPessoa({
    camisa: 0xf7b924, detalhe: 0xffffff, calca: 0x243b6b, pele: 0xf0c09a,
    cabelo: 0x422616, bone: 0xe6221a, sapato: 0xf5f6fa, escala: .85,
  })
  const copiloto = criarPessoa({
    camisa: 0x2262d6, detalhe: 0xf7c21a, calca: 0x222c42, pele: 0xd9a77f,
    cabelo: 0x22160f, bone: 0x1a56d6, sapato: 0xe8ebf0, escala: 1.0,
  })
  n.ancora_piloto.add(piloto.g)
  n.ancora_copiloto.add(copiloto.g)

  // Braços do piloto estendidos para segurar o volante
  piloto.esq.rotation.set(-1.35, 0, -.12)
  piloto.dir.rotation.set(-1.35, 0, .12)
  // Copiloto: mão esquerda (-X é dir? No local da pessoa, esq = +X = lado de dentro, dir = -X = lado de fora)
  // Lado de fora do copiloto fica para -X (direita do carro), alça fica em frente ao peito (-Z/+Z local)
  copiloto.esq.rotation.set(-1.20, 0, -.05)
  copiloto.dir.rotation.set(-.65, 0, -.25)

  // Chamas duplas (cone externo alaranjado + núcleo amarelo) alinhadas aos dois escapes megafone
  const fogoExt = new T.MeshBasicMaterial({ color: 0xff6f1a, transparent: true, opacity: .88 })
  const fogoInt = new T.MeshBasicMaterial({ color: 0xffe46b })
  const chamas = ['chama_E', 'chama_D'].map(k => {
    const grp = new T.Group()
    const ext = new T.Mesh(new T.ConeGeometry(.105, .68, 10), fogoExt)
    ext.rotation.x = -Math.PI / 2
    ext.position.z = -.34
    const int = new T.Mesh(new T.ConeGeometry(.055, .42, 8), fogoInt)
    int.rotation.x = -Math.PI / 2
    int.position.z = -.21
    grp.add(ext, int)
    grp.visible = false
    n[k].add(grp)
    return grp
  })

  let t = 0, mola = 0, velMola = 0, vAnt = 0
  return {
    raiz, piloto, copiloto, nos: n,
    triangulos() {
      let k = 0
      raiz.traverse(o => { if (o.isMesh) k += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 })
      return k
    },
    atualizar(b, dt = 0) {
      t += dt
      // Suspensão reage a impactos no pouso, arrancadas (turbo) e travagens
      if (b.impacto > 0) velMola -= b.impacto * .045
      const dv = dt > 0 ? (b.velocidade - vAnt) / dt : 0
      vAnt = b.velocidade
      const alvoMola = Math.max(-.04, Math.min(.04, -dv * .0012))
      velMola += ((alvoMola - mola) * 140 - velMola * 14) * Math.min(dt, .05)
      mola += velMola * Math.min(dt, .05)
      const arfagem = Math.max(-.045, Math.min(.045, -dv * .0022))

      raiz.position.set(b.x, b.y + mola, b.z)
      raiz.rotation.set(-b.inclina + arfagem, b.angulo, b.rola)
      n.roda_TE.rotation.x = n.roda_TD.rotation.x = b.distancia / RAIOS.T
      n.roda_FE.rotation.x = n.roda_FD.rotation.x = b.distancia / RAIOS.F
      n.pivo_FE.rotation.y = n.pivo_FD.rotation.y = -b.esterco * .5
      n.volante.rotation.z = -b.esterco * 1.6

      // Inclinação sutil dos ocupantes nas curvas e reação no ar/turbo
      piloto.tronco.rotation.z = -b.esterco * .14
      piloto.cabeca.rotation.y = -b.esterco * .22
      copiloto.tronco.rotation.z = -b.esterco * .12
      copiloto.cabeca.rotation.y = -b.esterco * .16

      for (const grp of chamas) {
        grp.visible = b.turbo
        if (b.turbo) {
          const s = .85 + Math.random() * .45
          grp.scale.set(1, 1, s)
        }
      }
      // Buzina faz o copiloto acenar alto; no turbo ele levanta o punho empolgado
      if (b.buzina) {
        copiloto.dir.rotation.set(-.3, 0, -2.55 + Math.sin(t * 16) * .35)
      } else if (b.turbo) {
        copiloto.dir.rotation.set(-1.1, 0, -1.8 + Math.sin(t * 20) * .15)
      } else {
        copiloto.dir.rotation.set(-.65, 0, -.25)
      }
      const salto = b.noChao ? 0 : .045
      piloto.g.position.y = salto
      copiloto.g.position.y = salto
    },
  }
}

// Terreno e pista de teste para o Kart na vitrine (isolado do mar para trocar de veículo limpo).
import * as T from 'three'

const { sin, cos, abs, min, max, hypot, PI } = Math
const suave = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

const rampas = [
  [0, 25, 12, 7, 2.6], [35, 0, 9, 6, 1.8], [-30, -25, 14, 8, 3.2], [0, -45, 8, 6, 1.2],
]
const lombas = [[12, -10, 3.5, .6], [-14, 8, 4, .7], [20, 35, 3, .5], [-8, -52, 5, .9], [28, -30, 4, .7]]

export function altura(x, z) {
  let h = .5 * sin(x * .06 + 1) * sin(z * .05)
  for (const [cx, cz, len, larg, alto] of rampas) {
    const u = z - cz, w = abs(x - cx) / (larg / 2)
    if (u > 0 && u < len + 1.2) h += alto * (u / len) * (1 - suave(.8, 1, w)) * (1 - suave(len, len + 1.2, u))
  }
  for (const [cx, cz, r, alto] of lombas) { const d = hypot(x - cx, z - cz); if (d < r) h += alto * .5 * (1 + cos(PI * d / r)) }
  const d = hypot(x + 40, z - 40)
  if (d < 20) h += 5 * .5 * (1 + cos(PI * d / 20))
  return h
}

function pistaDist(x, z) {
  const cz = max(-35, min(42, z))
  const d1 = hypot(x, z - cz)
  const qx = x - 28, qz = max(-35, min(42, z)), d2 = hypot(qx, z - qz)
  const top = hypot(x - 14, z - 42) - 14, bot = hypot(x - 14, z + 35) - 14
  const arco = (z > 42) ? abs(top) : ((z < -35) ? abs(bot) : 1e9)
  return min(d1, d2, arco)
}

function texturaPista(LADO) {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N
  const g = c.getContext('2d'), img = g.createImageData(N, N), d = img.data
  for (let py = 0; py < N; py++) {
    const z = (py / N - .5) * LADO
    for (let px = 0; px < N; px++) {
      const x = (px / N - .5) * LADO
      const grao = sin(x * .18 + z * .13) * .5 + sin(x * .43 - z * .37) * .3 + ((Math.imul(px * 374761393 + py * 668265263, 1274126177) >>> 24) / 255 - .5) * .8
      let R = 88 + 14 * grao, G = 158 + 16 * grao, B = 76 + 10 * grao
      const dp = pistaDist(x, z)
      if (dp < 4.6) {
        if (dp > 3.9) {
          const seg = Math.floor((x + z) * 1.2) & 1
          R = seg ? 232 : 245; G = seg ? 42 : 246; B = seg ? 34 : 250
        } else {
          const asf = 48 + 10 * ((Math.imul(px * 668265263 + py * 374761393, 1274126177) >>> 24) / 255 - .5)
          R = asf; G = asf + 2; B = asf + 7
          if (abs(x) < .14 && sin(z * 1.4) > 0) { R = 242; G = 236; B = 210 }
          if (abs(x) < 3.8 && z > -14.6 && z < -13.2) {
            const q = (Math.floor((x + 4) * 1.6) + Math.floor((z + 15) * 1.6)) & 1
            R = q ? 245 : 24; G = q ? 246 : 26; B = q ? 250 : 32
          }
        }
      }
      const rampa = rampas.some(([cx, cz, len, larg]) => z > cz - .3 && z < cz + len + 1.2 && abs(x - cx) < larg / 2 + .3)
      if (rampa) { R = 228 + 10 * grao; G = 194 + 8 * grao; B = 126 + 6 * grao }
      const idx = (py * N + px) * 4
      d[idx] = R; d[idx + 1] = G; d[idx + 2] = B; d[idx + 3] = 255
    }
  }
  g.putImageData(img, 0, 0)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

export function criarCenarioKart(cena) {
  const grupo = new T.Group()
  cena.add(grupo)

  const LADO = 200, SEG = 128
  const chaoGeo = new T.PlaneGeometry(LADO, LADO, SEG, SEG)
  chaoGeo.rotateX(-PI / 2)
  {
    const p = chaoGeo.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, altura(p.getX(i), p.getZ(i)))
    chaoGeo.computeVertexNormals()
  }
  const tex = texturaPista(LADO)
  const chaoMat = new T.MeshStandardMaterial({ map: tex, roughness: .92 })
  const chao = new T.Mesh(chaoGeo, chaoMat)
  chao.receiveShadow = true
  grupo.add(chao)

  let s = 7
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  const troncoG = new T.CylinderGeometry(.25, .35, 2, 6), copaG = new T.ConeGeometry(1.8, 4.5, 8)
  const mTronco = new T.MeshStandardMaterial({ color: 0x6b4a2b })
  const mCopa = new T.MeshStandardMaterial({ color: 0x2f7d46, roughness: .9 })
  const N = 60
  const troncos = new T.InstancedMesh(troncoG, mTronco, N)
  const copas = new T.InstancedMesh(copaG, mCopa, N)
  const m = new T.Matrix4()
  for (let i = 0; i < N; i++) {
    const a = rnd() * PI * 2, r = 55 + rnd() * 35, x = cos(a) * r, z = sin(a) * r, y = altura(x, z), e = .8 + rnd() * .7
    m.makeScale(e, e, e).setPosition(x, y + e, z); troncos.setMatrixAt(i, m)
    m.makeScale(e, e, e).setPosition(x, y + 2 * e + 2.2 * e, z); copas.setMatrixAt(i, m)
  }
  troncos.castShadow = copas.castShadow = true
  grupo.add(troncos, copas)

  const coneG = new T.ConeGeometry(.22, .6, 10)
  const coneM = new T.MeshStandardMaterial({ color: 0xff7a1a })
  const cones = new T.InstancedMesh(coneG, coneM, 14)
  for (let i = 0; i < 14; i++) {
    const x = -22 + (i % 2 ? 2.5 : -2.5), z = -50 + i * 6
    m.identity().setPosition(x, altura(x, z) + .3, z); cones.setMatrixAt(i, m)
  }
  cones.castShadow = true
  grupo.add(cones)

  function desmontar() {
    cena.remove(grupo)
    for (const d of [chaoGeo, chaoMat, tex, troncoG, copaG, mTronco, mCopa, coneG, coneM]) d.dispose()
  }

  return { desmontar }
}

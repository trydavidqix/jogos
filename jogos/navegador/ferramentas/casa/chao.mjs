// Tira de casa.glb a grelha de pisos onde o menino cabe em pé. Correr numa pasta com @gltf-transform/core:
//   node chao.mjs casa.glb chao.bin                    casa do Porto (unidades do ficheiro)
//   node chao.mjs forte.glb forte.bin metros "folhas"   casas das ilhas: em metros, sem água pintada; materiais com esse nome não contam
// Cada coluna guarda até 4 pisos, em quartos de unidade do ficheiro + 1 (0 = sem piso).
// Depois, um byte por coluna: 1 = água pintada. No fim, 32 bits por coluna: o que está ocupado, de 2 em 2 unidades de altura.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { writeFileSync } from 'node:fs'
import sharp from 'sharp'
const [, , de, para, modo, folhas] = process.argv, E = modo === 'metros' ? 1 / .11 : 1, some = folhas ? new RegExp(folhas, 'i') : null, X0 = -144, Z0 = -156, C = 1.6, NX = 208, NZ = 208, K = 4, NY = 90, CORPO = 11, CAMADAS = 4
const d = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(de)
const cheio = new Uint8Array(NX * NZ * NY), topo = new Float32Array(NX * NZ * NY).fill(-1), azul = new Int32Array(NX * NZ)
for (const no of d.getRoot().listNodes()) {
  const m = no.getMesh(); if (!m || no.getName() === 'Object_6') continue
  const w = no.getWorldMatrix()
  for (const p of m.listPrimitives()) {
    if (some?.test(p.getMaterial()?.getName() ?? '')) continue
    const uv = E === 1 ? p.getAttribute('TEXCOORD_0') : null, { data, info } = uv ? await sharp(p.getMaterial().getBaseColorTexture().getImage()).ensureAlpha().raw().toBuffer({ resolveWithObject: true }) : {}, f = [], g = [], o = []
    const a = p.getAttribute('POSITION'), ix = p.getIndices().getArray(), n = a.getCount(), v = new Float32Array(n * 3), e = []
    for (let i = 0; i < n; i++) { const [x, y, z] = a.getElement(i, e); v[i * 3] = (w[0] * x + w[4] * y + w[8] * z + w[12]) * E; v[i * 3 + 1] = (w[1] * x + w[5] * y + w[9] * z + w[13]) * E; v[i * 3 + 2] = (w[2] * x + w[6] * y + w[10] * z + w[14]) * E }
    for (let i = 0; i < ix.length; i += 3) {
      const A = ix[i] * 3, B = ix[i + 1] * 3, D = ix[i + 2] * 3, ux = v[B] - v[A], uy = v[B + 1] - v[A + 1], uz = v[B + 2] - v[A + 2], wx = v[D] - v[A], wy = v[D + 1] - v[A + 1], wz = v[D + 2] - v[A + 2]
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz); if (l < 1e-9) continue
      if (uv) { uv.getElement(ix[i], f); uv.getElement(ix[i + 1], g); uv.getElement(ix[i + 2], o) }
      const plano = Math.abs(ny / l) > .55, q = Math.max(1, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(wx, wy, wz), Math.hypot(ux - wx, uy - wy, uz - wz)) / .55))
      for (let s = 0; s <= q; s++) for (let t = 0; t <= q - s; t++) {
        const x = v[A] + (ux * s + wx * t) / q, y = v[A + 1] + (uy * s + wy * t) / q, z = v[A + 2] + (uz * s + wz * t) / q
        const cx = Math.floor((x - X0) / C), cz = Math.floor((z - Z0) / C), cy = Math.floor(y + 4)
        if (cx < 0 || cz < 0 || cy < 0 || cx >= NX || cz >= NZ || cy >= NY) continue
        const k = (cz * NX + cx) * NY + cy; cheio[k] = 1; if (plano && y > topo[k]) topo[k] = y
        if (uv && plano && y < 14) { const r = 1 - (s + t) / q, U = f[0] * r + (g[0] * s + o[0] * t) / q, V = f[1] * r + (g[1] * s + o[1] * t) / q, P = (Math.min(info.height - 1, Math.max(0, V * info.height | 0)) * info.width + Math.min(info.width - 1, Math.max(0, U * info.width | 0))) * 4; azul[cz * NX + cx] += data[P + 2] > data[P] + 25 && data[P + 2] > 90 ? 1 : -1 }
      }
    }
  }
}
const sai = new Uint8Array(NX * NZ * (CAMADAS + 5)); let usados = 0
for (let c = 0; c < NX * NZ; c++) {
  let ocupa = 0; for (let y = 0; y < 64; y++) if (cheio[c * NY + y + 4]) ocupa |= 1 << (y >> 1)
  new DataView(sai.buffer).setUint32(NX * NZ * (CAMADAS + 1) + c * 4, ocupa >>> 0, true)
  let n = 0; sai[NX * NZ * CAMADAS + c] = azul[c] > 0 ? 1 : 0
  for (let y = 0; y < NY - CORPO && n < CAMADAS; y++) {
    const k = c * NY + y; if (topo[k] < 0) continue
    // até 4 unidades (44 cm) acima ainda é degrau ou tralha baixa; daí para cima tem de estar livre
    let livre = true; for (let h = 2; h <= CORPO; h++) if (cheio[k + h]) { livre = false; break }
    if (livre && topo[k] < 62) { sai[c * CAMADAS + n++] = Math.min(255, Math.round(topo[k] * K) + 1); usados++ }
  }
}
writeFileSync(para, sai); console.log(sai.length, 'bytes', usados, 'pisos')

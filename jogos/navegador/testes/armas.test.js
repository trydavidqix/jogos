import { test, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { ARMAS, ORCAMENTO, TIPOS, porId, porTipo } from '../src/armas/catalogo.js';

const caminhoGlb = (ficheiro) => new URL(`../public/armas/${ficheiro}`, import.meta.url);

function lerGlb(ficheiro) {
  const buf = readFileSync(caminhoGlb(ficheiro));
  expect(buf.toString('ascii', 0, 4), `${ficheiro}: cabeçalho glTF`).toBe('glTF');
  const jLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.toString('utf8', 20, 20 + jLen));
  const bOff = 20 + jLen;
  const bin = bOff + 8 <= buf.length ? buf.subarray(bOff + 8, bOff + 8 + buf.readUInt32LE(bOff)) : Buffer.alloc(0);
  return { buf, json, bin };
}

function dimensaoImagem(blob) {
  // PNG
  if (blob.length >= 24 && blob[0] === 0x89 && blob[1] === 0x50 && blob[2] === 0x4e && blob[3] === 0x47) {
    return [blob.readUInt32BE(16), blob.readUInt32BE(20)];
  }
  // JPEG
  if (blob.length >= 4 && blob[0] === 0xff && blob[1] === 0xd8) {
    let i = 2;
    while (i + 9 < blob.length) {
      if (blob[i] !== 0xff) { i++; continue; }
      const m = blob[i + 1];
      i += 2;
      if (m === 0xd8 || m === 0xd9 || (m >= 0xd0 && m <= 0xd7)) continue;
      if (i + 2 > blob.length) break;
      const segLen = blob.readUInt16BE(i);
      if ((m === 0xc0 || m === 0xc1 || m === 0xc2 || m === 0xc3) && i + 7 <= blob.length) {
        return [blob.readUInt16BE(i + 5), blob.readUInt16BE(i + 3)];
      }
      i += segLen;
    }
  }
  // WebP VP8X
  if (blob.length >= 30 && blob.toString('ascii', 0, 4) === 'RIFF' && blob.toString('ascii', 8, 12) === 'WEBP') {
    if (blob.toString('ascii', 12, 16) === 'VP8X') {
      const w = 1 + blob[24] + (blob[25] << 8) + (blob[26] << 16);
      const h = 1 + blob[27] + (blob[28] << 8) + (blob[29] << 16);
      return [w, h];
    }
  }
  return [0, 0];
}

function lerAccessorFloats(json, bin, accIdx) {
  const acc = json.accessors[accIdx];
  const bv = json.bufferViews[acc.bufferView];
  const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[acc.type] ?? 1;
  const off = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
  const stride = bv.byteStride ?? comps * 4;
  const out = [];
  for (let i = 0; i < acc.count; i++) {
    const row = [];
    for (let c = 0; c < comps; c++) row.push(bin.readFloatLE(off + i * stride + c * 4));
    out.push(row);
  }
  return out;
}

test('catalogo.js lista as 34 entradas dos grupos 1, 2 e 3 (30 GLBs únicos) sem depender do Three.js', () => {
  const codigo = readFileSync(new URL('../src/armas/catalogo.js', import.meta.url), 'utf8');
  expect(codigo).not.toMatch(/from\s+['"]three/);
  expect(ARMAS).toHaveLength(34);
  expect(porTipo('cana')).toHaveLength(3);
  expect(porTipo('arpao')).toHaveLength(3);
  expect(porTipo('lanca')).toHaveLength(3);
  expect(porTipo('tridente')).toHaveLength(2);
  expect(porTipo('rede')).toHaveLength(2);
  expect(porTipo('ancora')).toHaveLength(2);
  expect(porTipo('estilingue')).toHaveLength(2);
  expect(porTipo('bolhas')).toHaveLength(2);
  expect(porTipo('lanca_agua')).toHaveLength(2);
  expect(porTipo('baiacu')).toHaveLength(2);
  expect(porTipo('remo')).toHaveLength(1);
  expect(porTipo('escudo')).toHaveLength(1);
  expect(porTipo('gancho')).toHaveLength(1);
  expect(porTipo('isca')).toHaveLength(8);

  // 4 iscas elementais reutilizam isca_articulada.glb sem criar GLB novo (30 GLBs únicos)
  const glbsUnicos = new Set(ARMAS.map((a) => a.ficheiro));
  expect(glbsUnicos.size).toBe(30);
  for (const id of ['isca_fogo', 'isca_gelo', 'isca_raio', 'isca_veneno']) {
    const isca = porId(id);
    expect(isca.ficheiro).toBe('isca_articulada.glb');
    expect(isca.elemento).toBeTruthy();
  }

  const ids = new Set();
  for (const a of ARMAS) {
    expect(ids.has(a.id), `id duplicado ${a.id}`).toBe(false);
    ids.add(a.id);
    expect(porId(a.id)).toBe(a);
    expect(typeof a.nome).toBe('string');
    expect(TIPOS.some((t) => t.id === a.tipo)).toBe(true);
    expect(a.nivel).toBeGreaterThanOrEqual(1);
    expect(a.ficheiro.endsWith('.glb')).toBe(true);
    expect(a.dano).toBeGreaterThan(0);
    expect(a.alcance).toBeGreaterThan(0);
  }
});

test('todos os 30 GLBs existem, respeitam orçamento de triângulos, texturas, altura e nós', () => {
  for (const a of ARMAS) {
    const url = caminhoGlb(a.ficheiro);
    expect(existsSync(url), `falta ${a.ficheiro}`).toBe(true);
    expect(statSync(url).size, `${a.ficheiro} tamanho`).toBeLessThan(4 * 1024 * 1024);

    const { json, bin } = lerGlb(a.ficheiro);

    // Triângulos <= 5000
    let tris = 0;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const m of json.meshes ?? []) {
      for (const p of m.primitives) {
        const count = p.indices !== undefined
          ? json.accessors[p.indices].count
          : json.accessors[p.attributes.POSITION].count;
        tris += count / 3;
        const posAcc = json.accessors[p.attributes.POSITION];
        if (posAcc.min && posAcc.max) {
          minY = Math.min(minY, posAcc.min[1]);
          maxY = Math.max(maxY, posAcc.max[1]);
        }
      }
    }
    expect(tris, `${a.ficheiro} triângulos`).toBeGreaterThan(20);
    expect(tris, `${a.ficheiro} triângulos <= ${ORCAMENTO.triangulos}`).toBeLessThanOrEqual(ORCAMENTO.triangulos);

    // Texturas <= 1024
    for (const img of json.images ?? []) {
      if (img.bufferView === undefined) continue;
      const bv = json.bufferViews[img.bufferView];
      const off = bv.byteOffset ?? 0;
      const blob = bin.subarray(off, off + bv.byteLength);
      const [w, h] = dimensaoImagem(blob);
      expect(Math.max(w, h), `${a.ficheiro} textura <= ${ORCAMENTO.textura}`).toBeLessThanOrEqual(ORCAMENTO.textura);
    }

    // Altura em +Y e pega próxima de 0
    const alturaY = maxY - minY;
    expect(alturaY, `${a.ficheiro} altura Y`).toBeGreaterThan(a.altura * 0.90);
    expect(alturaY, `${a.ficheiro} altura Y`).toBeLessThan(a.altura * 1.10);
    expect(minY, `${a.ficheiro} pega na origem`).toBeLessThanOrEqual(0.015);
    expect(maxY, `${a.ficheiro} ponta em +Y`).toBeGreaterThan(a.altura * 0.45);

    // Nós obrigatórios: ponta (todas) e linha (canas)
    const nomesNos = (json.nodes ?? []).map((n) => n.name);
    for (const no of a.nos) {
      expect(nomesNos, `${a.ficheiro} nó ${no}`).toContain(no);
    }
  }
});

test('isca_articulada.glb traz o clipe "nadar" em 3 eixos que repete sem salto', () => {
  const { json, bin } = lerGlb('isca_articulada.glb');
  const anims = json.animations ?? [];
  const nadar = anims.find((c) => c.name === 'nadar');
  expect(nadar, 'clipe nadar').toBeDefined();

  const rotCanais = nadar.channels.filter((c) => c.target.path === 'rotation');
  expect(rotCanais.length, '3 eixos animados').toBeGreaterThanOrEqual(3);

  for (const ch of rotCanais) {
    const sampler = nadar.samplers[ch.sampler];
    const quats = lerAccessorFloats(json, bin, sampler.output);
    expect(quats.length).toBeGreaterThan(8);
    const ini = quats[0];
    const fim = quats[quats.length - 1];
    // Quatérnios q e -q representam a mesma rotação: |dot(ini, fim)| deve ser ~1
    const dot = Math.abs(ini[0] * fim[0] + ini[1] * fim[1] + ini[2] * fim[2] + ini[3] * fim[3]);
    expect(dot, 'loop sem salto no clipe nadar').toBeGreaterThan(0.999);
  }
});

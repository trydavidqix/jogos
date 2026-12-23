import * as THREE from 'three';
import { carregarPecas, cor3, criarRoupa, F, R1, R2, relevo, rep, v2 } from './base.js';

const CORES = ['#e0332f', '#ffc21f', '#4fc22e', '#1f4fd0', '#9a2fae'], textura = (d, w, h) => { const t = new THREE.DataTexture(d, w, h); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Losangos de 4 x 4 por ladrilho: uma fila branca, uma fila as cores. */
function losangos(n = 512) {
  const d = new Uint8Array(n * n * 4), branco = rgb('#f4eee4'), cores = ['#1d5fc4', '#f6c21c', '#b81c22', '#f26a1b'].map(rgb), K = 3, costura = .012;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const s = [0, 0, 0];
    for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) {
      const u = (x + (a + .5) / K) / n * 4, v = (y + (b + .5) / K) / n * 4, p = u + v, q = u - v, i = Math.floor(p), j = Math.floor(q), fila = i - j, col = i + j;
      const c = fila & 1 ? cores[((((col - 1) / 2 + (fila - 1) / 2 * 3) % 4) + 4) % 4] : branco, e = Math.min(p - i, i + 1 - p, q - j, j + 1 - q), k = e < costura ? .72 : 1;
      for (let m = 0; m < 3; m++) s[m] += c[m] * k;
    }
    const o = (y * n + x) * 4; for (let m = 0; m < 3; m++) d[o + m] = s[m] / (K * K); d[o + 3] = 255;
  }
  return textura(d, n, n);
}
/** Seis colunas (uma por cor), com fios ao longo do cacho, raiz mais escura e ponta mais clara. */
function fios(w = 384, h = 128) {
  const d = new Uint8Array(w * h * 4), cs = [...CORES, CORES[3]].map(rgb);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = cs[Math.floor(x / w * 6)], v = y / h, k = (.62 + .42 * Math.min(1, v * 2.4)) * (.86 + .28 * R1(x / w, v * .06, 60)) + .10 * Math.max(0, v - .6), o = (y * w + x) * 4; for (let m = 0; m < 3; m++) d[o + m] = Math.min(255, c[m] * k + 10 * v); d[o + 3] = 255; }
  return textura(d, w, h);
}

export const carregar = () => carregarPecas('palhaco');
/** Roupa de palhaco (so a idade 2): macacao de cetim aos losangos, gola vermelha, peruca de cachos as cores e sapatos. */
export function vestir(M, { gltf }, { mao }) {
  const nCetim = relevo((x, y) => R2(x, y, 5) * 1.0 + R1(x, y, 11) * .35, 1.6), cetim = { roughness: .36, sheen: .35, sheenRoughness: .35, specularIntensity: .7, side: 2 };
  const mats = {
    cetim: F({ ...cetim, color: '#ffffff', map: losangos(), normalMap: rep(nCetim, 1), normalScale: v2(.35), sheenColor: cor3('#ffffff') }),
    vermelho: F({ ...cetim, color: '#d3171c', normalMap: rep(nCetim, .12), normalScale: v2(.30), sheenColor: cor3('#ff8a78') }),
    peruca: F({ color: '#ffffff', map: fios(), roughness: .46, sheen: .5, sheenRoughness: .4, sheenColor: cor3('#ffffff'), specularIntensity: .5 }),
    botaoverde: F({ color: '#14924a', roughness: .25, clearcoat: .8, clearcoatRoughness: .2 }),
    botaolaranja: F({ color: '#f4641c', roughness: .25, clearcoat: .8, clearcoatRoughness: .2 }),
    amarelo: F({ color: '#ffc61e', roughness: .7 }),
    sola: F({ color: '#f1ece0', roughness: .7 }),
    linha: F({ color: '#f4eee4', roughness: .8 }),
  };
  nCetim.dispose();
  const roupa = criarRoupa(M, gltf, mats, { semSombra: ['linha', 'botaoverde', 'botaolaranja', 'amarelo'], emprestados: { pele: mao } });
  roupa.esconder(null);
  return roupa.pronta();
}

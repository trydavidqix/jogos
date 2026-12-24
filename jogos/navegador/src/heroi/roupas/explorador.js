import * as THREE from 'three';
import { carregarPecas, cor3, criarRoupa, F, R1, R2, relevo, rep, ruido, v2 } from './base.js';

/** Pano de tela: fios cruzados um a um, com grossura irregular. */
const tela = (n) => (x, y) => { const a = x * n, b = y * n, i = Math.floor(a), j = Math.floor(b), u = a - i - .5, v = b - j - .5; return ((i + j) % 2 ? .55 + .45 * Math.cos(u * 3) * Math.cos(v * 1.3) : .55 + .45 * Math.cos(v * 3) * Math.cos(u * 1.3)) + .22 * R1(x, y, 48) + .25 * R2(x, y, 12); };
/** Camuflado original: manchas grandes de quatro cores, sobrepostas. `cores` = [fundo, segunda, terceira, manchas escuras]. */
function camuflado(cores, n = 512) {
  const r = [11, 23, 37, 53].map(ruido), c = cores.map((h) => { const k = cor3(h).convertLinearToSRGB(); return [k.r * 255, k.g * 255, k.b * 255]; }), d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x / n, Y = y / n, wx = X + .055 * (r[3](X, Y, 8) - .5) + .02 * (r[0](X, Y, 26) - .5), wy = Y + .055 * (r[2](X, Y, 8) - .5) + .02 * (r[1](X, Y, 26) - .5), f = (q, k) => .72 * r[q](wx, wy, k) + .28 * r[q](wx, wy, k * 2);
    let k = 0; if (f(0, 5) > .56) k = 1; if (f(1, 5) > .60) k = 2; if (f(2, 7) > .665) k = 3;
    const g = .93 + .10 * R1(X, Y, 60), i = (y * n + x) * 4; for (let q = 0; q < 3; q++) d[i + q] = Math.min(255, c[k][q] * g); d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}

export const carregar = () => carregarPecas('explorador');
/** Roupa de explorador (so a idade 2): camisa safari de manga curta, cinto e chapeu camuflados. Os bracos usam a pele das maos. */
export function vestir(M, { gltf, dados: { chapeu } }, { mao }) {
  const nTela = relevo(tela(18), 1.7), nCouro = relevo((x, y) => R1(x, y, 18) * .7 + R2(x, y, 44) * .35, 1.1);
  const mats = {
    tela: F({ color: '#b4aa98', roughness: .88, normalMap: rep(nTela, .030), normalScale: v2(.45), sheen: .3, sheenRoughness: .6, sheenColor: cor3('#e6dfd0'), specularIntensity: .3, side: THREE.DoubleSide }),
    calca: F({ color: '#a89e8b', roughness: .9, normalMap: rep(nTela, .034), normalScale: v2(.55), sheen: .25, sheenRoughness: .6, sheenColor: cor3('#ddd5c4'), specularIntensity: .3 }),
    camo: F({ map: rep(camuflado(['#66704f', '#73553c', '#c0b288', '#2c3028']), .34), roughness: .9, normalMap: rep(nTela, .030), normalScale: v2(.5), sheen: .2, sheenRoughness: .6, specularIntensity: .3 }),
    camo_escuro: F({ map: rep(camuflado(['#2c3527', '#3a2f26', '#5d6146', '#14170f']), .22), roughness: .85, normalMap: rep(nTela, .026), normalScale: v2(.5), specularIntensity: .3 }),
    linha: F({ color: '#d2c8b4', roughness: .8, side: THREE.DoubleSide }),
    botao: F({ color: '#b98f7c', roughness: .32, clearcoat: .5, clearcoatRoughness: .25 }),
    couro: F({ color: '#5b3a24', roughness: .52, normalMap: rep(nCouro, .05), normalScale: v2(.35), clearcoat: .15, clearcoatRoughness: .4 }),
    sola: F({ color: '#2e2622', roughness: .8, normalMap: rep(nCouro, .04), normalScale: v2(.3) }),
    cadarco: F({ color: '#cbb890', roughness: .85, sheen: .3 }),
  };
  for (const t of [nTela, nCouro]) t.dispose();
  const roupa = criarRoupa(M, gltf, mats, { semSombra: ['linha', 'botao', 'cadarco', 'camo_escuro'], emprestados: { pele: mao } }), [frente, lado, tras] = chapeu.aba;
  roupa.esconder(chapeu, (sn, cs) => frente * Math.max(cs, 0) ** 1.5 + lado * sn ** 3 - tras * Math.max(-cs, 0) ** 1.3, [1.05, .45], .003, -.035);
  return roupa.pronta();
}

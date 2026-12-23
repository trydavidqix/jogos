import { barraNaCoxa, carregarPecas, cor3, criarRoupa, F, R1, R2, relevo, rep, sarja, v2 } from './base.js';

export const carregar = () => carregarPecas('treinador');
/** Roupa de treinador (so a idade 2): colete azul com fecho, mangas brancas, luvas verdes sem dedos e bone com um peixe. Os bracos usam a pele das maos. */
export function vestir(M, { gltf, dados: { chapeu } }, { mao }) {
  const nSarja = relevo(sarja, 1.5), nMalha = relevo((x, y) => R1(x, y, 40) * .5 + R2(x, y, 14) * .6, 1.1);
  const pano = (color, m, k, o = {}) => F({ color, roughness: .82, normalMap: rep(nSarja, m), normalScale: v2(k), sheen: .12, sheenRoughness: .55, sheenColor: cor3(color).lerp(cor3('#ffffff'), .2), specularIntensity: .35, ...o });
  const mats = {
    azul: pano('#1f3fa8', .034, .45, { side: 2 }),
    branco: pano('#fbf4e6', .032, .30, { side: 2, sheen: 0, emissive: cor3('#5c5548') }),
    vermelho: pano('#c9202a', .032, .40, { side: 2 }),
    amarelo: pano('#ffbe1e', .032, .40, { sheen: 0, emissive: cor3('#5e3c00') }),
    verde: F({ color: '#16924a', roughness: .62, normalMap: rep(nMalha, .05), normalScale: v2(.30), sheen: .4, sheenRoughness: .4, sheenColor: cor3('#8fe0ad'), side: 2 }),
    calca: pano('#3d5f8f', .026, .75, { roughness: .92 }),
    ziper: pano('#2f74d6', .020, .35),
    metal: F({ color: '#4f8fe6', roughness: .30, metalness: .35, clearcoat: .4 }),
    sola: F({ color: '#eeeae0', roughness: .7 }),
    linha: F({ color: '#e9e6dc', roughness: .8, side: 2 }),
  };
  for (const t of [nSarja, nMalha]) t.dispose();
  const roupa = criarRoupa(M, gltf, mats, { semSombra: ['linha', 'metal', 'ziper', 'amarelo'], emprestados: { pele: mao } });
  roupa.esconder(chapeu, (sn, cs) => (cs < -.25 ? -.06 * sn * sn : 0), [1, .12], .004, -.035);
  barraNaCoxa(roupa, mats, { azul: 0, ziper: .0014, amarelo: .0030, metal: .0036, linha: .0046 });
  return roupa.pronta();
}

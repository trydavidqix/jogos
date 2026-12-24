// Base local da Fase 4: terreno da fase 4, blocos boleados (sem arestas secas na escala 10x da cozinha),
// materiais de reboco/cal, madeira colorida, cerâmica e ferro fundido, reutilizando base2.js e base3.js.
import { altura, normal } from '../plano.js'
export {
  criarRng, BancoMalhas, BancoCor, pegarMaterial, criarQuadro, quadroEm,
  addTabua, addTubo, addCilindroOrg, addTufo, addGrade, addGradeCor, addCristalCor,
  hexLin, mistCor, envelhecer, brilhoVivo,
  criarMatPanoCor, criarMatOrganicoCor,
  criarInstancias, extrairPeca, instanciarPeca, contarTris,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor,
  criarMatNacar, criarMatBronze, criarMatPedraTemplo, criarMatPerola,
} from '../../fase3/lugares/base3.js'
import { envelhecer } from '../../fase2/lugares/base2.js'

const { min } = Math

/** Altura do terreno da Fase 4. */
export const chao = (x, z) => altura(x, z)

/** Normal do terreno da Fase 4. */
export function inclinarNoChao(x, z) {
  const n = normal(x, z, 0.35)
  return { nx: n.x, ny: n.y, nz: n.z }
}

/**
 * Caixa com cantos chanfrados/boleados reais, UV em metros e cor nos vértices (BancoCor).
 * Centrada em (0, 0, 0) no quadro `q`, dimensões totais (lx, ly, lz), chanfro `ch`.
 */
export function addCaixaBoleada(banco, q, lx, ly, lz, ch, corFn) {
  const c = min(ch, lx * 0.22, ly * 0.22, lz * 0.22)
  const hx = lx * 0.5, hy = ly * 0.5, hz = lz * 0.5
  const ix = hx - c, iy = hy - c, iz = hz - c
  const pos = [], uv = [], cor = [], idx = []

  // Gera 6 faces planas principais + 12 chanfros de aresta fechados (faces voltadas para fora!)
  const addQuad = (p0, p1, p2, p3, uLen, vLen, kCor) => {
    const b = pos.length / 3
    const pts = [p0, p1, p2, p3]
    const uvs = [[0, 0], [uLen, 0], [uLen, vLen], [0, vLen]]
    for (let i = 0; i < 4; i++) {
      const p = pts[i], pw = q(p[0], p[1], p[2])
      const col = typeof corFn === 'function' ? corFn(p[0] / (hx || 1), p[1] / (hy || 1), p[2] / (hz || 1), kCor) : corFn
      pos.push(pw[0], pw[1], pw[2])
      uv.push(uvs[i][0], uvs[i][1])
      cor.push(col[0], col[1], col[2])
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }

  // 6 faces principais (CCW vistas de fora)
  addQuad([-ix, -iy, hz], [ix, -iy, hz], [ix, iy, hz], [-ix, iy, hz], ix * 2, iy * 2, 0)         // +z
  addQuad([ix, -iy, -hz], [-ix, -iy, -hz], [-ix, iy, -hz], [ix, iy, -hz], ix * 2, iy * 2, 0)    // -z
  addQuad([-ix, hy, iz], [ix, hy, iz], [ix, hy, -iz], [-ix, hy, -iz], ix * 2, iz * 2, 1)        // +y
  addQuad([-ix, -hy, -iz], [ix, -hy, -iz], [ix, -hy, iz], [-ix, -hy, iz], ix * 2, iz * 2, -1)   // -y
  addQuad([hx, -iy, iz], [hx, -iy, -iz], [hx, iy, -iz], [hx, iy, iz], iz * 2, iy * 2, 0)        // +x
  addQuad([-hx, -iy, -iz], [-hx, -iy, iz], [-hx, iy, iz], [-hx, iy, -iz], iz * 2, iy * 2, 0)    // -x

  if (c > 1e-4) {
    const chL = c * 1.414
    // 4 chanfros horizontais superiores (+y)
    addQuad([-ix, iy, hz], [ix, iy, hz], [ix, hy, iz], [-ix, hy, iz], ix * 2, chL, 2)           // +y/+z
    addQuad([ix, iy, -hz], [-ix, iy, -hz], [-ix, hy, -iz], [ix, hy, -iz], ix * 2, chL, 2)       // +y/-z
    addQuad([hx, iy, iz], [hx, iy, -iz], [ix, hy, -iz], [ix, hy, iz], iz * 2, chL, 2)           // +y/+x
    addQuad([-hx, iy, -iz], [-hx, iy, iz], [-ix, hy, iz], [-ix, hy, -iz], iz * 2, chL, 2)       // +y/-x
    // 4 chanfros horizontais inferiores (-y)
    addQuad([-ix, -hy, iz], [ix, -hy, iz], [ix, -iy, hz], [-ix, -iy, hz], ix * 2, chL, -2)      // -y/+z
    addQuad([ix, -hy, -iz], [-ix, -hy, -iz], [-ix, -iy, -hz], [ix, -iy, -hz], ix * 2, chL, -2)  // -y/-z
    addQuad([ix, -hy, iz], [ix, -hy, -iz], [hx, -iy, -iz], [hx, -iy, iz], iz * 2, chL, -2)      // -y/+x
    addQuad([-ix, -hy, -iz], [-ix, -hy, iz], [-hx, -iy, iz], [-hx, -iy, -iz], iz * 2, chL, -2)  // -y/-x
    // 4 chanfros verticais
    addQuad([ix, -iy, hz], [hx, -iy, iz], [hx, iy, iz], [ix, iy, hz], chL, iy * 2, 2)           // +x/+z
    addQuad([hx, -iy, -iz], [ix, -iy, -hz], [ix, iy, -hz], [hx, iy, -iz], chL, iy * 2, 2)       // +x/-z
    addQuad([-ix, -iy, -hz], [-hx, -iy, -iz], [-hx, iy, -iz], [-ix, iy, -hz], chL, iy * 2, 2)   // -x/-z
    addQuad([-hx, -iy, iz], [-ix, -iy, hz], [-ix, iy, hz], [-hx, iy, iz], chL, iy * 2, 2)       // -x/+z

    // 8 triângulos de canto (fecha 100% a caixa boleada sem furos!)
    const addTri = (a, b, d) => {
      const o = pos.length / 3
      for (const p of [a, b, d]) {
        const pw = q(p[0], p[1], p[2])
        const col = typeof corFn === 'function' ? corFn(p[0] / (hx || 1), p[1] / (hy || 1), p[2] / (hz || 1), 2) : corFn
        pos.push(pw[0], pw[1], pw[2]); uv.push(0, 0); cor.push(col[0], col[1], col[2])
      }
      idx.push(o, o + 1, o + 2)
    }
    addTri([ix, iy, hz], [hx, iy, iz], [ix, hy, iz])
    addTri([hx, iy, -iz], [ix, iy, -hz], [ix, hy, -iz])
    addTri([-ix, iy, -hz], [-hx, iy, -iz], [-ix, hy, -iz])
    addTri([-hx, iy, iz], [-ix, iy, hz], [-ix, hy, iz])
    addTri([ix, -hy, iz], [hx, -iy, iz], [ix, -iy, hz])
    addTri([ix, -hy, -iz], [ix, -iy, -hz], [hx, -iy, -iz])
    addTri([-ix, -hy, -iz], [-hx, -iy, -iz], [-ix, -iy, -hz])
    addTri([-ix, -hy, iz], [-ix, -iy, hz], [-hx, -iy, iz])
  }

  banco.anexar(pos, uv, cor, idx)
}

/** Material de madeira colorida gasta com veio/manchas em metros do mundo (para móveis, livros e chão da cozinha). */
export function criarMatMadeiraCor(T, mats, escala = 0.25) {
  const opt = { color: 0xffffff, vertexColors: true, roughness: 0.78, metalness: 0.02 }
  if (mats?.tx?.tabua) {
    const mapa = mats.tx.tabua.clone()
    mapa.repeat.setScalar(escala)
    mapa.needsUpdate = true
    opt.map = mapa
    if (mats.tx.tabuaN) {
      const nor = mats.tx.tabuaN.clone()
      nor.repeat.setScalar(escala)
      nor.needsUpdate = true
      opt.normalMap = nor
      opt.normalScale = new T.Vector2(0.85, 0.85)
    }
  }
  return envelhecer(new T.MeshStandardMaterial(opt), { manchas: 0.38, relevo: 0.28, escala: 0.35 })
}

/** Cal pintada à mão, em metros do mundo: ondas da colher, escorridos de chuva e falhas que mostram a pedra. `tam` = 10 na cozinha gigante. */
export function criarMatCal(T, mats, side = T.FrontSide, tam = 1, falhas = 0.5) {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.9, side })
  const pedra = mats?.tx?.rocha ?? null
  m.customProgramCacheKey = () => `cal4-${tam}-${falhas}-${!!pedra}`
  m.onBeforeCompile = (s) => {
    s.uniforms.pedraC = { value: pedra }
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vCp, vCn;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vCp=(modelMatrix*vec4(transformed,1.)).xyz; vCn=normalize(mat3(modelMatrix)*objectNormal);')
    s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform sampler2D pedraC; varying vec3 vCp, vCn; float calF=0.;
      float ch(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
      float cr(vec3 p){ vec3 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),q.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),q.x),q.y),mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),q.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),q.x),q.y),q.z); }
      float falha(vec3 p){ float n=cr(p*.62+3.)*.58+cr(p*1.9)*.27+cr(p*6.3)*.15; return smoothstep(${(0.80 - 0.24 * falhas).toFixed(3)},${(0.815 - 0.24 * falhas).toFixed(3)},n); }
      float altoCal(vec3 p){ return cr(p*vec3(1.7,2.6,1.7))*.055+cr(p*5.1)*.018+cr(p*23.)*.0035; }
      void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 p=vCp/${tam.toFixed(2)}; vec3 a=pow(abs(vCn),vec3(4.)); a/=a.x+a.y+a.z; calF=falha(p);
        float esc=cr(vec3(p.x*3.1,p.y*.28,p.z*3.1)), n=cr(p*1.1+9.);
        vec3 cal=diffuseColor.rgb*(.80+.26*n)*mix(vec3(.80,.74,.62),vec3(1.),smoothstep(.22,.55,esc));
        vec3 pd=texture2D(pedraC,p.zy*.55).rgb*a.x+texture2D(pedraC,p.xz*.55).rgb*a.y+texture2D(pedraC,p.xy*.55).rgb*a.z;
        float borda=falha(p+vec3(0.,.035,0.))*(1.-calF); diffuseColor.rgb=mix(cal*(1.-.45*borda),pd*vec3(1.0,.86,.70)*1.15+.03,calF); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 p=vCp/${tam.toFixed(2)}; float e=.02, h0=altoCal(p); vec3 g=vec3(altoCal(p+vec3(e,0.,0.)),altoCal(p+vec3(0.,e,0.)),altoCal(p+vec3(0.,0.,e)))-h0; g=g/e*mix(1.,2.2,calF); vec3 nw=normalize(vCn); g-=nw*dot(g,nw); normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*.9*faceDirection); }`)
  }
  return m
}

/** Material de cerâmica/azulejo vidrado com desgaste sutil (para azulejos, louça, frascos e queijo/pão). */
export function criarMatCeramica(T, roughness = 0.36) {
  return envelhecer(new T.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness,
    metalness: 0.04,
  }), { manchas: 0.28, relevo: 0.16, escala: 0.55 })
}

/** Material de ferro fundido escuro envelhecido (nunca liso espelhado perto da luz!). */
export function criarMatFerro(T) {
  return envelhecer(new T.MeshStandardMaterial({
    color: 0x3b3d42,
    roughness: 0.58,
    metalness: 0.62,
  }), { manchas: 0.50, relevo: 0.35, escala: 0.8 })
}

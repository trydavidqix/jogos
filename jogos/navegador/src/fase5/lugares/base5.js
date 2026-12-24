// Base local da Fase 5 ("Forte da Ressaca"): terreno, helpers do caminho fuga(s, lado),
// recorte automático dos VAOS, materiais partilhados (já corrigidos em base4.js/base3.js)
// e utilitário para verificar peças/tábuas partidas em jogo.partidos.
import { altura, normal, fuga, VAOS, TRECHOS, MEIA, TORRE } from '../plano.js'
export {
  criarRng, BancoMalhas, BancoCor, pegarMaterial, criarQuadro, quadroEm,
  addTabua, addTubo, addCilindroOrg, addTufo, addGrade, addGradeCor, addCristalCor,
  hexLin, mistCor, envelhecer, brilhoVivo,
  criarMatPanoCor, criarMatOrganicoCor,
  criarInstancias, extrairPeca, instanciarPeca, contarTris,
  addSuperficieArco, addTuboArcoCor, addEsferaArcoCor, addCaixaBoleada,
  criarMatNacar, criarMatBronze, criarMatPedraTemplo, criarMatPerola,
  criarMatMadeiraCor, criarMatCal, criarMatCeramica, criarMatFerro,
} from '../../fase4/lugares/base4.js'
import {
  criarQuadro, addSuperficieArco, addCaixaBoleada,
  criarMatMadeiraCor, criarMatCal, criarMatPedraTemplo,
  criarMatFerro, criarMatBronze, criarMatPanoCor, criarMatCeramica,
  criarMatNacar, brilhoVivo,
} from '../../fase4/lugares/base4.js'

const { abs, max, floor, ceil } = Math

/** Meia largura oficial do piso da fuga: 2,9 m (0,6 m além de MEIA = 2,3 m). */
export const MEIA_PISO = MEIA + 0.6

/** Altura do terreno da Fase 5. */
export const chao = (x, z) => altura(x, z)

/** Normal do terreno da Fase 5. */
export function inclinarNoChao(x, z) {
  const n = normal(x, z, 0.35)
  return { nx: n.x, ny: n.y, nz: n.z }
}

/**
 * Quadro local alinhado ao caminho fuga(s, lado):
 * +z aponta para frente (rumo), -x aponta para +lado (direita), +y aponta para cima.
 */
export function quadroFuga(s, lado = 0, dy = 0, comInclina = false) {
  const f = fuga(s, lado)
  return criarQuadro(f.x, f.y + dy, f.z, f.rumo, comInclina ? -f.inclina : 0, 0)
}

/** Encontra o trecho em TRECHOS correspondente a uma posição s. */
export function trechoEm(s) {
  for (let i = 0; i < TRECHOS.length; i++) {
    const tr = TRECHOS[i]
    if (s >= tr.de && s <= tr.ate) return tr
  }
  return TRECHOS[0]
}

/**
 * Divide [de, ate] removendo todos os VAOS que cruzam esse intervalo.
 * Garante que nos VAOS nunca existe chão nem pranchas a tapar o buraco!
 */
export function subtrechosLivres(de, ate) {
  let segs = [[de, ate]]
  for (let i = 0; i < VAOS.length; i++) {
    const [v0, v1] = VAOS[i]
    const prox = []
    for (let j = 0; j < segs.length; j++) {
      const [a, b] = segs[j]
      if (v1 <= a || v0 >= b) {
        prox.push([a, b])
      } else {
        if (v0 > a + 0.05) prox.push([a, v0])
        if (v1 < b - 0.05) prox.push([v1, b])
      }
    }
    segs = prox
  }
  return segs
}

/**
 * Superfície varrida ao longo de fuga(s, lado) com UV medido pelo arco real em metros.
 * fnLadoY(s, v, u) -> [lado, dy].
 * Com v crescendo da esquerda (-lado) para a direita (+lado):
 * - inverter: false -> normal para CIMA (+y) ou para DENTRO.
 * - inverter: true  -> normal para BAIXO (-y) ou para FORA.
 */
export function addFaixaFuga(banco, s0, s1, nS, nV, fnLadoY, corFn, opt = {}) {
  const comp = max(0.2, s1 - s0)
  const passosS = max(2, nS || ceil(comp / 1.5))
  const qId = (x, y, z) => [x, y, z]
  addSuperficieArco(banco, qId, passosS, nV, (u, v) => {
    const s = s0 + comp * u
    const [lado, dy] = fnLadoY(s, v, u)
    const f = fuga(s, lado)
    return [f.x, f.y + dy, f.z]
  }, (u, v) => corFn(s0 + comp * u, v, u), opt)
}

/**
 * Adiciona uma caixa boleada alinhada com fuga(s, lado).
 * lLado = largura transversal, lAlt = altura, lFrente = comprimento ao longo do caminho.
 * dy = altura do CENTRO da caixa acima de fuga(s).y.
 */
export function addCaixaFuga(banco, s, lado, dy, lLado, lAlt, lFrente, ch, corFn, comInclina = true) {
  const q = quadroFuga(s, lado, dy, comInclina)
  addCaixaBoleada(banco, q, lLado, lAlt, lFrente, ch, corFn)
}

/**
 * Arco de pedra fechado com aduelas encostadas em cunha (sem blocos soltos a flutuar).
 * Construído no quadro `q`, abrindo no plano XY (largura livre `vao`, altura até o arranque `hPilar`).
 */
export function addArcoAduelas(banco, q, vao, hPilar, prof, espAduela, nAduelas, corA, corB) {
  const rInt = vao * 0.5
  const rMed = rInt + espAduela * 0.5
  const largPilar = espAduela * 1.15
  const passoAng = Math.PI / nAduelas
  // Pilares laterais com base enterrada (-0.6 m) e encostados no arranque do arco
  for (const sx of [-1, 1]) {
    const px = sx * (rInt + largPilar * 0.5)
    addCaixaBoleada(banco, (x, y, z) => q(px + x, hPilar * 0.5 - 0.3 + y, z), largPilar, hPilar + 0.6, prof, 0.08, corA)
    // Imposta/capitel marcando o encontro do pilar com o arco
    addCaixaBoleada(banco, (x, y, z) => q(px + x, hPilar + y, z), largPilar + 0.24, 0.28, prof + 0.22, 0.05, corB)
  }
  // Aduelas trapezoidais sobrepostas levemente nas juntas (0% fresta!)
  const corda = 2 * (rInt + espAduela) * Math.sin(passoAng * 0.52)
  for (let i = 0; i < nAduelas; i++) {
    const a = (i + 0.5) * passoAng
    const cx = Math.cos(a) * rMed
    const cy = hPilar + Math.sin(a) * rMed
    const chave = i === floor(nAduelas / 2)
    const altAd = espAduela * (chave ? 1.24 : 1.04)
    const pAd = prof * (chave ? 1.12 : 1.0)
    const ca = Math.cos(a - Math.PI * 0.5), sa = Math.sin(a - Math.PI * 0.5)
    const qAd = (x, y, z) => q(cx + x * ca - y * sa, cy + x * sa + y * ca, z)
    addCaixaBoleada(banco, qAd, corda, altAd, pAd, 0.06, i % 2 === 0 ? corA : corB)
  }
}

/** Verifica se um obstáculo ou tábua na posição `s` (ou índice `idx`) já foi partido em jogo.partidos. */
export function foiPartido(jogo, s, idx = -1, tol = 1.4) {
  const set = jogo?.partidos
  if (!set || set.size === 0) return false
  if (idx >= 0 && set.has(idx)) return true
  if (set.has(s)) return true
  for (const v of set) {
    if (typeof v === 'number' && abs(v - s) <= tol) return true
    if (typeof v === 'string') {
      const n = Number(v.replace(/[^0-9.\-]/g, ''))
      if (Number.isFinite(n) && abs(n - s) <= tol) return true
    }
  }
  return false
}

/**
 * Desenho de obra por cima de um material: 'conves' (tábuas ao comprido, em metros de UV), 'casco' (fiadas
 * horizontais e telhas nas águas) ou 'laje' (blocos de pedra). Junta escura, tom por peça e relevo na junta.
 */
export function comObra(m, tipo) {
  const antes = m.onBeforeCompile, chave = m.customProgramCacheKey?.bind(m)
  m.customProgramCacheKey = () => 'obra5' + tipo + (chave ? chave() : '')
  const padrao = {
    conves: 'if(n.y>.55) o=tijolo(q.yx, vec2(3.1,.27), .009, .33); else o=vec3(1.,.5,.5);',
    casco: 'if(abs(n.y)>.30&&n.y<.97) o=tijolo(q, vec2(.24,.42), .012, .5); else if(abs(n.y)<=.30){ float y=p.y/.23, k=floor(y), f=fract(y); o=vec3(smoothstep(0.,.10,f)*smoothstep(0.,.02,abs(fract(dot(p.xz,vec2(.7,.7))*.31+h5(vec2(k,3.)))-.5)*3.), h5(vec2(k,floor(dot(p.xz,vec2(.7,.7))*.31+h5(vec2(k,3.))))), f); } else o=vec3(1.,.5,.5);',
    laje: 'if(abs(n.y)>.7) o=tijolo(q+vec2(sin(q.y*2.1),sin(q.x*1.7))*.035, vec2(1.15,.74), .020, .5); else o=tijolo(vec2(dot(p.xz,normalize(vec2(-n.z,n.x)+1e-4)),p.y)+vec2(0.,sin(p.x*1.9+p.z)*.03), vec2(1.05,.52), .020, .5);',
    praca: `vec2 c=p.xz-vec2(${TORRE.x.toFixed(2)},${TORRE.z.toFixed(2)}); float r=length(c), l=floor(r/1.02), nn=max(1.,floor(6.2832*(l+.5)*1.02/1.45)), a=(atan(c.y,c.x)/6.2832+h5(vec2(l,2.)))*nn, fr=fract(r/1.02)*1.02, fa=fract(a)*6.2832*r/nn; float d=min(min(fr,1.02-fr),l<.5?9.:min(fa,6.2832*r/nn-fa)), w=.012; o=vec3(smoothstep(.022-w,.036+w,d),h5(vec2(l,mod(floor(a),nn))+3.7),0.);`,
  }
  padrao.casa = padrao.casco
  const obra = padrao[tipo], pedra = tipo === 'laje' || tipo === 'praca'
  m.onBeforeCompile = (s, r) => {
    antes?.call(m, s, r)
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vO5p, vO5n; varying vec2 vO5u;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vO5p=(modelMatrix*vec4(position,1.)).xyz; vO5n=mat3(modelMatrix)*normal; vO5u=uv;')
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vO5p, vO5n; varying vec2 vO5u; vec3 obra5=vec3(1.,.5,.5);
      float h5(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      // x: 0 na junta e 1 no meio da peça; y: sorte da peça
      vec3 tijolo(vec2 q, vec2 t, float junta, float salto){ float l=floor(q.y/t.y); q.x+=t.x*fract(l*salto+h5(vec2(l,9.))*.22); vec2 i=vec2(floor(q.x/t.x),l), f=(q/t-i)*t; vec2 b=min(f,t-f); float d=min(b.x,b.y), w=fwidth(d)*.8; return vec3(smoothstep(junta-w,junta+.012+w,d),h5(i+3.7),0.); }
      vec3 fazObra(vec2 q, vec3 p, vec3 n){ vec3 o; ${obra} return o; }
      void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      obra5=fazObra(vO5u,vO5p,normalize(vO5n)); { float longe=exp(-length(vViewPosition)*.022); float lz=dot(diffuseColor.rgb,vec3(.3,.59,.11));
      ${pedra ? '' : tipo === 'casa' ? 'diffuseColor.rgb=mix(vec3(lz)*vec3(1.05,1.,.92),diffuseColor.rgb,1.25)*2.5;' : 'diffuseColor.rgb=mix(vec3(lz)*vec3(1.10,1.,.86),diffuseColor.rgb,.52)*1.55;'}
      diffuseColor.rgb*=mix(1.,mix(${pedra ? '.42' : '.22'},1.,obra5.x),longe)*(${pedra ? '.74+.52' : '.66+.62'}*obra5.y); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float h=obra5.x*.016+obra5.y*.006; vec3 a=dFdx(-vViewPosition), b=dFdy(-vViewPosition), g1=cross(b,normal), g2=cross(normal,a); float de=dot(a,g1); normal=normalize(abs(de)*normal-sign(de)*(dFdx(h)*g1+dFdy(h)*g2)*exp(-length(vViewPosition)*.05)); }`)
  }
  return m
}

/** Rede de pesca: malha de fio recortada no próprio tecido. */
function criarMatRede(T) {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .95, side: T.DoubleSide })
  m.customProgramCacheKey = () => 'rede5'
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vRd;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vRd=uv;')
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec2 vRd;\nvoid main() {\n { vec2 q=mat2(.707,.707,-.707,.707)*vRd/.115; vec2 f=abs(fract(q)-.5); float w=fwidth(q.x)*.55; if(max(f.x,f.y)<.44-w*.5) discard; }')
  }
  return m
}

/** Materiais partilhados da Fase 5 (poucos programas WebGL, UV sempre em metros, pano sem textura). */
export function criarMatsFase5(T, mats) {
  return {
    pedra: comObra(criarMatPedraTemplo(T, mats, T.FrontSide, true), 'laje'),
    cal: criarMatCal(T, mats, T.FrontSide, 1.0, 0.48),
    madeira: criarMatMadeiraCor(T, mats, 0.35),
    madeiraCasco: comObra(criarMatMadeiraCor(T, mats, 0.26), 'casco'),
    conves: comObra(criarMatMadeiraCor(T, mats, 0.35), 'conves'),
    casa: comObra(criarMatMadeiraCor(T, mats, 0.26), 'casa'),
    praca: comObra(criarMatPedraTemplo(T, mats, T.FrontSide, true), 'praca'),
    rede: criarMatRede(T),
    ferro: criarMatFerro(T),
    bronze: criarMatBronze(T),
    pano: criarMatPanoCor(T, mats),
    ceramica: criarMatCeramica(T, 0.65),
    nacar: criarMatNacar(T, mats),
    luzQuente: brilhoVivo(new T.MeshStandardMaterial({
      color: 0x6e471a, vertexColors: true, emissive: 0xff9e3c, emissiveIntensity: 1.35, roughness: 0.35,
    }), 0.25, 1.65),
    corda: criarMatCeramica(T, 0.88),
  }
}

/** Finaliza um dicionário { chave: BancoCor } dentro de um grupo de trecho, com boundingSphere exata. */
export function montarGrupoTrecho(T, nome, bancos, matMap, opt = {}) {
  const g = new T.Group()
  g.name = nome
  for (const [k, banco] of Object.entries(bancos)) {
    if (!banco || banco.idx.length === 0) continue
    const mat = matMap[k]
    const emissivo = k === 'luzQuente'
    const mesh = banco.finalizar(T, mat, `${nome}-${k}`, {
      sombra: opt.sombra ?? !emissivo,
      recebeSombra: opt.recebeSombra ?? !emissivo,
    })
    if (mesh) g.add(mesh)
  }
  return g
}

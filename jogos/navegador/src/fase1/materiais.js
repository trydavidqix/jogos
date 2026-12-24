// Materiais da fase 1: relevo e cor CC0, musgo por cima, folhas que deixam passar a luz,
// vento, e plantas que se afastam do menino.
import * as T from 'three'

export const uni = { t: { value: 0 }, eu: { value: new T.Vector3(0, -99, 0) }, musgoC: { value: null }, musgoN: { value: null } }
const RUIDO = `float hh(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float rr(vec3 p){ vec3 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),q.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),q.x),q.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),q.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),q.x),q.y),q.z); }`

/**
 * Acrescenta efeitos a um material do three.
 * vento: metros na ponta; alto: altura da peça (para o pé escuro e o vento); some: [perto, longe] onde encolhe até desaparecer;
 * musgo: {cima, base, ruido} quanto musgo; luzPassa: folha contra o sol; cartao: normal do vértice sem virar; foge: afasta-se do menino
 */
export function vestir(m, { vento = 0, alto = 1, some = null, musgo = null, luzPassa = 0, cartao = false, foge = false, pe = 0, varia = 0, raso = false } = {}) {
  m.customProgramCacheKey = () => JSON.stringify([vento, alto, some, musgo, luzPassa, cartao, foge, pe, varia, raso])
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { t1: uni.t, eu1: uni.eu, mC: uni.musgoC, mN: uni.musgoN })
    s.vertexShader = s.vertexShader.replace('void main() {', `uniform float t1; uniform vec3 eu1; varying vec3 vMp, vMn; varying float vAl, vTom;
      void main() {`).replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        mat4 mI = modelMatrix * instanceMatrix;
      #else
        mat4 mI = modelMatrix;
      #endif
      vec3 pI = mI[3].xyz; vAl = position.y; vTom = fract(sin(dot(floor(pI.xz*7.), vec2(12.99,78.23)))*43758.5);
      ${some ? `transformed *= smoothstep(${some[1].toFixed(2)}, ${some[0].toFixed(2)}, distance(pI.xz, cameraPosition.xz) + vTom*${((some[1] - some[0]) * .35).toFixed(2)});` : ''}
      { vec3 w = (mI*vec4(transformed,1.)).xyz, o = vec3(0.); float k = clamp(position.y/${alto.toFixed(3)},0.,1.4);
        ${vento ? `float f = w.x*.22+w.z*.17; o.xz += ${vento.toFixed(4)}*k*k*vec2(sin(t1*1.1+f)+.45*sin(t1*2.7+f*3.1+vTom*6.), .7*cos(t1*.9+f*1.3)+.35*sin(t1*3.3+w.x*2.+w.y));` : ''}
        ${foge ? `vec2 d = w.xz-eu1.xz; float q = length(d); float e = smoothstep(.62,.12,q)*smoothstep(1.1,.0,abs(pI.y-eu1.y)); o.xz += d/max(q,.05)*e*.30*k; o.y -= e*.12*k;` : ''}
        mat3 r = mat3(mI); transformed += (transpose(r)*o)/max(dot(r[0],r[0]),1e-5); }
      vMp = (mI*vec4(transformed,1.)).xyz; vMn = normalize(mat3(mI)*objectNormal);`)
    let fr = s.fragmentShader.replace('void main() {', `uniform sampler2D mC, mN; varying vec3 vMp, vMn; varying float vAl, vTom; float musgoK = 0.; ${RUIDO}
      ${luzPassa ? `` : ''} void main() {`)
    if (luzPassa) fr = fr.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
      void RE_Folha(const in IncidentLight l, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in PhysicalMaterial mt, inout ReflectedLight rl){
        RE_Direct_Physical(l,gp,gn,gv,gc,mt,rl);
        float a = saturate(dot(-gn,l.direction)*.75+.25), b = pow(saturate(dot(-gv,l.direction)),3.);
        rl.directDiffuse += l.color*mt.diffuseColor*vec3(1.25,1.18,.42)*RECIPROCAL_PI*(a*.8+b*1.1)*${luzPassa.toFixed(2)}; }
      #undef RE_Direct
      #define RE_Direct RE_Folha`)
    let cor = ''
    if (pe) cor += `diffuseColor.rgb *= mix(${pe.toFixed(2)},1.,smoothstep(0.,${(alto * .7).toFixed(3)},vAl));`
    if (varia) cor += `diffuseColor.rgb *= mix(vec3(1.),mix(vec3(.80,.88,.72),vec3(1.22,1.12,.80),vTom),${varia.toFixed(2)});`
    if (musgo) cor += `{ vec3 n=normalize(vMn), a=abs(n); a=pow(a,vec3(4.)); a/=a.x+a.y+a.z; vec3 q=vMp*.62;
      float r=rr(vMp*vec3(.9,.45,.9))*.6+rr(vMp*vec3(3.1,1.7,3.1))*.28+rr(vMp*9.)*.12;
      float alt=vMp.y-${(musgo.chao ?? 0).toFixed(2)};
      float k=n.y*${(musgo.cima ?? 1).toFixed(2)}+${(musgo.base ?? 0).toFixed(2)}*exp(-max(alt,0.)*.16)+(r-.5)*${(musgo.ruido ?? 1.4).toFixed(2)}+dot(n.xz,vec2(.35,.45))*${(musgo.norte ?? .3).toFixed(2)}${musgo.acima ? `-1.2*(1.-smoothstep(${musgo.acima.toFixed(2)},${(musgo.acima + 1.4).toFixed(2)},vMp.y))` : ''};
      musgoK=smoothstep(${(musgo.de ?? .35).toFixed(2)},${((musgo.de ?? .35) + .28).toFixed(2)},k);
      vec3 mc=texture2D(mC,q.xz).rgb*a.y+texture2D(mC,q.zy).rgb*a.x+texture2D(mC,q.xy).rgb*a.z;
      mc*=mix(vec3(.72,.86,.70),vec3(1.28,1.16,.80),rr(vMp*.7+7.)); diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.,.62,smoothstep(.0,.5,musgoK)*(1.-musgoK)),mc,musgoK); }`
    fr = fr.replace('#include <map_fragment>', `#include <map_fragment>\n${cor}`)
    if (cartao) fr = fr.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n normal = normalize(vNormal);`)
    if (musgo) fr = fr.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 w=abs(normalize(vMn)); vec2 uvm=(w.y>max(w.x,w.z)?vMp.xz:w.x>w.z?vMp.zy:vMp.xy)*.62; vec3 mn=texture2D(mN,uvm).xyz*2.-1.; vec3 nv=normalize(vNormal); vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), t0=normalize(cross(up+vec3(.01,0.,.02),nv)), b0=cross(nv,t0);
        normal=normalize(mix(normal,normalize(nv+(t0*mn.x+b0*mn.y)*.75),musgoK)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.96,musgoK);')
    // o que encosta na lente desfaz-se em pontinhos em vez de tapar o ecrã
    if (raso) fr = fr.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>\n { float dl=distance(vMp,cameraPosition); if(dl<1.7 && smoothstep(.55,1.7,dl) < fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; }`)
    s.fragmentShader = fr
  }
  return m
}

export async function carregarMateriais(renderer, gl) {
  const tl = new T.TextureLoader(), an = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const tex = async (n, cor, r = 1, repete = true) => { const x = await tl.loadAsync(`fase1/tex/${n}.webp`); if (cor) x.colorSpace = T.SRGBColorSpace; if (repete) x.wrapS = x.wrapT = T.RepeatWrapping; x.anisotropy = an; x.repeat.setScalar(r); return x }
  const nomes = ['cedro', 'casca', 'folhas', 'lama', 'trilha', 'rocha', 'seixos', 'palha', 'tabua', 'musgo', 'trama'], tx = {}
  await Promise.all([...nomes.flatMap((n) => [tex(n + '_cor', true).then((x) => { tx[n] = x }), tex(n + '_nor', false).then((x) => { tx[n + 'N'] = x })]),
    ...['copa', 'samambaia', 'hera', 'folha'].map((n) => tex(n, true, 1, false).then((x) => { tx[n] = x }))])
  uni.musgoC.value = tx.musgo; uni.musgoN.value = tx.musgoN
  const p = (nome, cor, o = {}, r = .5) => { const a = tx[nome].clone(), b = tx[nome + 'N'].clone(); a.repeat.setScalar(r); b.repeat.setScalar(r); return new T.MeshStandardMaterial({ map: a, normalMap: b, color: cor, roughness: .88, ...o }) }
  const folhagem = (map, o = {}) => new T.MeshStandardMaterial({ map, alphaTest: .42, side: T.DoubleSide, roughness: .72, ...o })
  const telha = { cima: 1.0, ruido: 1.9, norte: .3, de: .52, acima: 4.3 }
  const M = { tx,
    cedro: vestir(p('cedro', 0xffffff, { normalScale: new T.Vector2(1.5, 1.5) }, .42), { musgo: { cima: .9, base: .62, ruido: 1.5, norte: .55, de: .42, chao: 2 } }),
    tronco: vestir(p('casca', 0xb8a58c, { normalScale: new T.Vector2(1.3, 1.3) }, .6), { musgo: { cima: .8, base: .5, ruido: 1.3, norte: .4, de: .45, chao: 2 } }),
    galhoLimpo: p('cedro', 0xd8b48c, {}, .8),
    copa: vestir(folhagem(tx.copa, { color: 0xe6f0c8 }), { vento: .11, alto: 14, luzPassa: 1.0, cartao: true, raso: true }),
    samambaia: vestir(folhagem(tx.samambaia, { color: 0xd4e8c0 }), { vento: .035, alto: .5, some: [30, 44], luzPassa: .85, foge: true, pe: .22, varia: .6, cartao: true, raso: true }),
    hera: vestir(folhagem(tx.hera, { color: 0xdcecc0 }), { luzPassa: .8, cartao: true, raso: true }),
    // para a aldeia (UV em metros)
    galho: p('cedro', 0xe2b98c, { roughness: .82 }, 1.6), palha: vestir(p('palha', 0xd8b070, { roughness: .95 }, .5), { musgo: telha }), madeira: vestir(p('tabua', 0xa98868, {}, .5), { musgo: telha }), tabua: vestir(p('tabua', 0xb8946c, {}, .5), { musgo: telha }), copaTelhado: vestir(folhagem(tx.copa, { color: 0xc8dc98 }), { vento: .02, alto: 6, luzPassa: .8, cartao: true, raso: true }), casca: p('casca', 0xb8a58c, {}, .7),
    musgo: vestir(p('musgo', 0xf0ffd8, { roughness: 1 }, .7), { luzPassa: .25 }), folha: vestir(folhagem(tx.folha, { color: 0xe0f0c4 }), { vento: .02, alto: 3, luzPassa: .9, raso: true }),
    pano: new T.MeshStandardMaterial({ color: 0xd8c4a0, roughness: .9, side: T.DoubleSide }), corda: p('palha', 0xc8a470, {}, 3), barro: vestir(p('rocha', 0xd8b8a0, {}, .8), { musgo: { cima: .8, ruido: 1.8, norte: .5, de: .5 } }), trama: vestir(p('trama', 0xffe2c0, { normalScale: new T.Vector2(1.6, 1.6), roughness: .8 }, .5), { musgo: { cima: .3, base: .75, ruido: 1.5, norte: .45, de: .55, chao: 2.1 } }),
    papelAceso: new T.MeshStandardMaterial({ color: 0xffd089, emissive: 0xff9a35, emissiveIntensity: 3.2, roughness: .8 }), metal: new T.MeshStandardMaterial({ color: 0x6b5a45, metalness: .8, roughness: .5 }), escuro: new T.MeshStandardMaterial({ color: 0x1b120b, roughness: 1 }),
  }
  return M
}

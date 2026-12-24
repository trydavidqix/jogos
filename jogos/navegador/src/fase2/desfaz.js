// O que fica entre a câmera e o menino desfaz-se em pontinhos: tronco, copa, poste, cogumelo.
const feitos = new WeakSet()
export function desfaz(raiz, fora = /^(chao|gruta-rocha)/) {
  raiz.traverse((o) => {
    if (!o.isMesh || fora.test(o.name)) return
    for (const m of [o.material].flat()) {
      if (!m.isMeshStandardMaterial || feitos.has(m)) continue
      feitos.add(m); const antes = m.onBeforeCompile, chave = m.customProgramCacheKey.call(m)
      m.customProgramCacheKey = () => chave + '|desfaz'
      m.onBeforeCompile = function (s, r) {
        antes.call(this, s, r)
        s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  { vec2 q = vViewPosition.xy / max(vViewPosition.z, .01); // vViewPosition aponta para a câmera
    vec3 face = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); float baixo = abs(face.y) < .55 ? .62 : .30;
    float meio = smoothstep(.42, .20, abs(q.x)) * smoothstep(baixo, baixo - .18, q.y), perto = smoothstep(4.0, 2.9, vViewPosition.z);
    float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
    if (meio * perto * .96 > g) discard; }`)
      }
    }
  })
}

// Comum a todas as roupas: tecidos feitos por codigo, pecas presas aos ossos do heroi e troca limpa.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const F = (o) => new THREE.MeshPhysicalMaterial(o), v2 = (k) => new THREE.Vector2(k, k);
/** Copia da textura com `m` metros por ladrilho. */
export const rep = (t, m) => { t = t.clone(); t.repeat.setScalar(1 / m); t.needsUpdate = true; return t; };
export const cor3 = (h) => new THREE.Color(h);
/** Relevo de pano: altura(x, y) num ladrilho, convertida em normal map. */
export function relevo(altura, forca, n = 256) {
  const h = new Float32Array(n * n), d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = altura(x / n, y / n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * forca, b = (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * forca, l = Math.hypot(a, b, 1), i = (y * n + x) * 4; d[i] = 127.5 - 127.5 * a / l; d[i + 1] = 127.5 - 127.5 * b / l; d[i + 2] = 127.5 + 127.5 / l; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/** Ruido que se repete no ladrilho. */
export function ruido(seed) {
  const N = 64, g = new Float32Array(N * N); let s = seed; for (let i = 0; i < g.length; i++) { s = (s * 16807) % 2147483647; g[i] = s / 2147483647; }
  const w = (t) => t * t * (3 - 2 * t); return (x, y, f) => { x = ((x * f) % f + f) % f; y = ((y * f) % f + f) % f; const i = x | 0, j = y | 0, a = w(x - i), b = w(y - j), q = (p, r) => g[((r % f) % N) * N + (p % f) % N]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
}
export const R1 = ruido(7), R2 = ruido(91);
export const sarja = (n) => (x, y) => { const a = x * n, b = y * n, i = Math.floor(a), j = Math.floor(b), cima = ((i + j) % 4 + 4) % 4 < 2, u = a - i - .5, v = b - j - .5; return (cima ? .62 + .38 * Math.cos(u * 3.1) * Math.cos(v * 1.2) : .30 + .38 * Math.cos(v * 3.1) * Math.cos(u * 1.2)) + .16 * R1(x, y, 60); };

export async function carregarPecas(nome) {
  const [gltf, dados] = await Promise.all([new GLTFLoader().loadAsync(`heroi/roupas/${nome}.glb`), fetch(`heroi/roupas/${nome}.json`).then((r) => { if (!r.ok) throw new Error(`${nome}.json: ${r.status}`); return r.json(); })]);
  return { gltf, dados };
}

/** Prende as pecas do GLB ao esqueleto do modelo. Tudo fica dentro do modelo, por isso acompanha o heroi em qualquer cena.
 *  `emprestados`: materiais do proprio heroi (pele), que nao se deitam fora com a roupa. */
export function criarRoupa(M, gltf, mats, { semSombra = [], emprestados = {} } = {}) {
  const osso = {}, repor = [], grupo = new THREE.Group(), pecas = [], porMaterial = {}, limpo = (n) => n.replace(/\.\d+$/, ''), todos = { ...mats, ...emprestados };
  M.traverse((o) => { if (o.isBone) osso[o.name] = o; });
  // uma malha por material: cada peca solta custava um desenho por passagem (imagem, sombra, reflexo)
  gltf.scene.traverse((o) => { if (o.isSkinnedMesh) (porMaterial[limpo(o.material.name)] ??= []).push(o); });
  for (const nome in porMaterial) {
    const l = porMaterial[nome], [p] = l, comuns = Object.keys(p.geometry.attributes).filter((a) => l.every((q) => q.geometry.attributes[a]));
    if (l.length > 1 && l.every((q) => q.skeleton.bones.every((b, i) => b === p.skeleton.bones[i]))) {
      for (const q of l) for (const a of Object.keys(q.geometry.attributes)) if (!comuns.includes(a)) q.geometry.deleteAttribute(a);
      const junta = mergeGeometries(l.map((q) => q.geometry)); if (junta) { for (const q of l) q.geometry.dispose(); p.geometry = junta; pecas.push(p); continue; }
    }
    pecas.push(...l);
  }
  for (const p of pecas) {
    const nome = limpo(p.material.name); if (!todos[nome]) throw new Error(`roupa sem material: ${nome}`);
    p.skeleton = new THREE.Skeleton(p.skeleton.bones.map((b) => osso[b.name]), p.skeleton.boneInverses); p.material = todos[nome]; p.bindMode = 'attached'; p.bindMatrix.identity(); p.removeFromParent();
    p.position.set(0, 0, 0); p.quaternion.identity(); p.scale.setScalar(1); p.frustumCulled = false; p.receiveShadow = true; p.castShadow = !semSombra.includes(nome); grupo.add(p);
  }
  return {
    grupo, osso, pecas,
    /** O que fica tapado sai: do corpo so ficam cabeca, orelhas e pescoco; do cabelo, o que nao esta dentro do chapeu.
     *  `aba(sen, cos)`: quanto a aba sobe em cada direcao; comeca no raio `inicio` e acaba em `inicio + largura`.
     *  Sem chapeu (`null`), o cabelo sai todo: a roupa traz peruca.
     *  `folgaDentro` negativa: por dentro da copa so corta mais acima, para o recorte nao se ver por baixo da aba. */
    esconder(chapeu, aba, [inicio, largura] = [], folga = .003, folgaDentro = folga) {
      const [c, n, f] = chapeu ? [chapeu.c, chapeu.n, chapeu.f].map((k) => new THREE.Vector3(...k)) : [], t = new THREE.Vector3();
      const dentro = (a, i) => { if (!chapeu) return false; t.fromBufferAttribute(a.position, i).sub(c); const h = t.dot(n), x = t.x / chapeu.rx, y = t.dot(f) / chapeu.ry, r = Math.hypot(x, y) || 1e-6, u = Math.min(1, Math.max(0, (r - inicio) / largura)); return h > u * u * (3 - 2 * u) * aba(Math.abs(x / r), y / r) - (r < .975 ? folgaDentro : folga); };
      const filtra = (o, fica) => { const era = o.geometry, ge = era.clone(), ix = ge.index.array, l = []; for (let i = 0; i < ix.length; i += 3) if (fica(ge.attributes, ix[i], ix[i + 1], ix[i + 2])) l.push(ix[i], ix[i + 1], ix[i + 2]); ge.setIndex(l); o.geometry = ge; repor.push(() => { o.geometry = era; ge.dispose(); }); };
      M.traverse((o) => { if ((/^(punho|gola)/i.test(o.name) || (!chapeu && /^cabelo/i.test(o.name))) && o.visible) { o.visible = false; repor.push(() => { o.visible = true; }); } if (!o.isMesh) return;
        if (/^corpo/i.test(o.name)) filtra(o, (a, i, j, k) => a.uv.getX(i) === a.uv.getX(j) && a.uv.getX(i) === a.uv.getX(k) && a.uv.getY(i) === a.uv.getY(j) && a.position.getY(i) > .6 && !(dentro(a, i) && dentro(a, j) && dentro(a, k)));
        if (/^cabelo/i.test(o.name)) filtra(o, (a, i, j, k) => !(dentro(a, i) || dentro(a, j) || dentro(a, k))); });
    },
    /** Poe o grupo no modelo e devolve o que `heroi.js` usa. `extras`: outros materiais criados pela roupa; `semBarro`: os que ficam iguais no modo sem textura. */
    pronta(extras = [], semBarro = []) {
      M.add(grupo); const malhas = []; grupo.traverse((o) => { o.layers.mask = M.layers.mask; if (o.isMesh) malhas.push([o, o.material]); });
      return {
        grupo, atualizar() {},
        argila(barro) { for (const [o, m] of malhas) if (!semBarro.some((n) => mats[n] === m)) o.material = barro ? (Array.isArray(m) ? m.map(() => barro) : barro) : m; },
        despir() {
          grupo.removeFromParent(); for (const f of repor) f(); for (const [o] of malhas) { o.geometry.dispose(); o.skeleton?.dispose(); if (o.isInstancedMesh) o.dispose(); }
          for (const m of new Set([...Object.values(mats), ...extras])) { for (const k of ['map', 'normalMap', 'alphaMap']) m[k]?.dispose(); m.dispose(); }
        },
      };
    },
  };
}

/** A barra da camisa pousa na coxa quando a perna sobe, em vez de a coxa a atravessar. Corre na placa grafica, depois do esqueleto.
 *  `camadas`: { material: altura em metros acima do pano }, para bolsos e linhas ficarem por cima. */
export function barraNaCoxa({ grupo, osso }, mats, camadas, raio = .067) {
  const u = { cA: { value: [0, 1].map(() => new THREE.Vector3()) }, cE: { value: [0, 1].map(() => new THREE.Vector3(0, -1, 0)) }, cD: { value: [0, 1].map(() => new THREE.Vector3(0, 0, 1)) }, cS: { value: [0, 0] } };
  for (const nome in camadas) {
    const m = mats[nome], r = raio + camadas[nome];
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 cA[2]; uniform vec3 cE[2]; uniform vec3 cD[2]; uniform float cS[2];').replace('#include <skinning_vertex>', `#include <skinning_vertex>
        float barra = 1. - smoothstep(.50, .56, position.y);
        for (int i = 0; i < 2; i++) { vec3 rel = transformed - cA[i]; float ao = dot(rel, cE[i]); vec3 q = rel - cE[i] * ao; float a = dot(q, cD[i]), dentro = ${(r * r).toFixed(7)} - dot(q, q);
          if (dentro > 0.) { float t = (sqrt(a * a + dentro) - a) * barra * cS[i] * smoothstep(-.06, .01, ao); transformed += cD[i] * t + cE[i] * t * .55 * cS[i]; } }`);
    };
    m.customProgramCacheKey = () => `barra${r.toFixed(4)}`;
  }
  const inv = new THREE.Matrix4(), j = new THREE.Vector3(), pares = ['E', 'D'].map((l) => [osso['coxa' + l], osso['perna' + l]]), matrizes = grupo.updateMatrixWorld.bind(grupo);
  grupo.updateMatrixWorld = (forca) => {
    matrizes(forca); inv.copy(grupo.matrixWorld).invert();
    pares.forEach(([c, p], i) => {
      const a = u.cA.value[i].setFromMatrixPosition(c.matrixWorld).applyMatrix4(inv), e = u.cE.value[i].copy(j.setFromMatrixPosition(p.matrixWorld).applyMatrix4(inv)).sub(a).normalize(), sobe = Math.min(1, Math.max(0, (e.z - .10) / .28));
      u.cS.value[i] = sobe * sobe * (3 - 2 * sobe); j.set(0, 1, 1); u.cD.value[i].copy(j).addScaledVector(e, -j.dot(e)).normalize();
    });
  };
}

// @vitest-environment node
import { afterAll, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { criarCenario } from '../src/bancada/cenario.js';

const { grupo, desligar } = criarCenario();
grupo.updateMatrixWorld(true);
afterAll(desligar);

function malhas(raiz) {
  const lista = [];
  raiz.traverse((no) => { if (no.isMesh) lista.push(no); });
  return lista;
}

// Projeção no plano XZ. Também detecta uma face que cobre o círculo inteiro
// e arestas que entram nele mesmo com os dois vértices do lado de fora.
function cruzaDisco(a, b, c, raio) {
  const lado = (p, q) => p.x * q.z - p.z * q.x;
  const ab = lado(a, b), bc = lado(b, c), ca = lado(c, a);
  if ((ab > 0 && bc > 0 && ca > 0) || (ab < 0 && bc < 0 && ca < 0)) return true;
  function perto(p, q) {
    const dx = q.x - p.x, dz = q.z - p.z;
    const d2 = dx * dx + dz * dz;
    const t = d2 ? THREE.MathUtils.clamp(-(p.x * dx + p.z * dz) / d2, 0, 1) : 0;
    return (p.x + t * dx) ** 2 + (p.z + t * dz) ** 2 <= raio * raio;
  }
  return perto(a, b) || perto(b, c) || perto(c, a);
}

describe('Bancada de costura', () => {
  it('mantém a zona de jogo livre até o raio 4,7 e a frente baixa', () => {
    const a = new THREE.Vector3(), b = a.clone(), c = a.clone();
    for (const mesh of malhas(grupo)) {
      const { index, attributes: { position } } = mesh.geometry;
      const ler = (v, i) => v.fromBufferAttribute(position, index ? index.getX(i) : i)
        .applyMatrix4(mesh.matrixWorld);
      for (let i = 0; i < (index?.count ?? position.count); i += 3) {
        ler(a, i); ler(b, i + 1); ler(c, i + 2);
        if (Math.max(a.y, b.y, c.y) < 0.02) continue;
        if (Math.max(a.z, b.z, c.z) > 4.7 || cruzaDisco(a, b, c, 4.7)) {
          throw new Error(mesh.name + ' invade a área livre, triângulo ' + i / 3);
        }
      }
    }
  });

  it('tem tampo de 24 × 16 nivelado em y=0 e objetos apoiados sobre a madeira', () => {
    const tampo = grupo.getObjectByName('Tampo');
    const limites = new THREE.Box3().setFromObject(tampo, true);
    expect(limites.max.y).toBeCloseTo(0, 6);
    expect(limites.getSize(new THREE.Vector3())).toMatchObject({ x: 24, z: 16 });
    const raio = new THREE.Raycaster(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0));
    const superficie = malhas(tampo);
    const ponto = new THREE.Vector3();
    const pecas = grupo.children.filter((o) => o !== tampo && o.name !== 'Ateliê');
    expect(pecas.length).toBeGreaterThan(20);
    for (const objeto of pecas) {
      const limitesObjeto = new THREE.Box3().setFromObject(objeto, true);
      expect(limitesObjeto.min.y, objeto.name).toBeCloseTo(0, 5);
      let apoiado = false;
      for (const mesh of malhas(objeto)) {
        const p = mesh.geometry.attributes.position;
        for (let i = 0; i < p.count && !apoiado; i++) {
          ponto.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
          if (Math.abs(ponto.y) > 1e-5) continue;
          raio.ray.origin.set(ponto.x, 1, ponto.z);
          const [hit] = raio.intersectObjects(superficie, false);
          apoiado = !!hit && Math.abs(hit.point.y) < 1e-5;
        }
      }
      expect(apoiado, objeto.name).toBe(true);
    }
  });

  it('respeita o orçamento sem depender do enquadramento ou de ocultação', () => {
    let triangulos = 0, chamadas = 0;
    grupo.traverse((no) => {
      if (no.isLight || no.isCamera) throw new Error(no.type);
      if (!no.isMesh) return;
      const g = no.geometry;
      triangulos += (g.index?.count ?? g.attributes.position.count) / 3 * (no.isInstancedMesh ? no.count : 1);
      chamadas += Array.isArray(no.material) ? g.groups.length : 1;
      expect(no.material.isMeshStandardMaterial).toBe(true);
      expect(no.receiveShadow).toBe(true);
      expect(no.material.map).toBeNull();
    });
    expect(triangulos).toBeLessThanOrEqual(150000);
    expect(chamadas).toBeLessThanOrEqual(90);
    expect(malhas(grupo).some((m) => m.castShadow)).toBe(true);
  });

  it('gera matrizes e atributos finitos e reproduzíveis sem DOM e sem contexto 2D', () => {
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
    let outra;
    try {
      outra = criarCenario();
      outra.grupo.updateMatrixWorld(true);
      const original = malhas(grupo), copia = malhas(outra.grupo);
      expect(copia).toHaveLength(original.length);
      original.forEach((mesh, i) => {
        expect(mesh.matrixWorld.elements.every(Number.isFinite)).toBe(true);
        expect(mesh.matrixWorld.equals(copia[i].matrixWorld)).toBe(true);
        for (const [nome, atributo] of Object.entries(mesh.geometry.attributes)) {
          const dados = atributo.array;
          expect(dados.every(Number.isFinite), mesh.name + ' / ' + nome).toBe(true);
          const outro = copia[i].geometry.getAttribute(nome).array;
          expect(dados.length).toBe(outro.length);
          expect(dados.every((n, j) => n === outro[j])).toBe(true);
        }
      });
    } finally {
      outra?.desligar();
      vi.unstubAllGlobals();
    }
  });

  it('desliga duas vezes e libera cada geometria, material e textura uma única vez', () => {
    // Contexto mínimo para exercitar a criação de CanvasTexture no Node, sem pacote nativo.
    const noop = () => {};
    const gradiente = () => ({ addColorStop: noop });
    const ctx = {
      beginPath: noop, rect: noop, clip: noop, stroke: noop, fill: noop, fillRect: noop,
      moveTo: noop, lineTo: noop, ellipse: noop, bezierCurveTo: noop, setLineDash: noop,
      save: noop, restore: noop, translate: noop, rotate: noop, scale: noop, fillText: noop,
      createRadialGradient: gradiente, createLinearGradient: gradiente, putImageData: noop,
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    };
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) });
    try {
      const cena = new THREE.Scene();
      const bancada = criarCenario({ anisotropia: 8 });
      cena.add(bancada.grupo);
      const recursos = new Set();
      const mapas = new Set();
      for (const { material, geometry } of malhas(bancada.grupo)) {
        recursos.add(geometry);
        recursos.add(material);
        for (const valor of Object.values(material)) {
          if (valor?.isTexture) mapas.add(valor);
        }
      }
      expect(mapas.size).toBeGreaterThan(0);
      for (const mapa of mapas) {
        expect(mapa.anisotropy).toBe(8);
        recursos.add(mapa);
      }
      const eventos = new Map();
      for (const r of recursos) {
        r.addEventListener('dispose', () => eventos.set(r, (eventos.get(r) ?? 0) + 1));
      }
      bancada.desligar();
      bancada.desligar();
      expect(cena.children).toHaveLength(0);
      expect(bancada.grupo.children).toHaveLength(0);
      expect(eventos.size).toBe(recursos.size);
      for (const n of eventos.values()) expect(n).toBe(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

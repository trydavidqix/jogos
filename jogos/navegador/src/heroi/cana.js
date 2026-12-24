import * as THREE from 'three';

const G = 5.5, N = 22;

/** Linha, boia e curvatura da cana. A malha da cana vem no modelo (ossos cana0..cana3). */
export function criarCana(cena, heroi) {
  const ossos = [0, 1, 2, 3].map((i) => heroi.ossos(`cana${i}`));
  const repouso = ossos.map((o) => o.quaternion.clone());
  const boia = new THREE.Group();
  const verniz = (cor) => new THREE.MeshPhysicalMaterial({ color: cor, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const peca = (g, m, y) => { const p = new THREE.Mesh(g, m); p.position.y = y; p.castShadow = false; boia.add(p); };
  peca(new THREE.SphereGeometry(0.026, 24, 12, 0, 6.2832, 0, Math.PI / 2), verniz('#cf3a28'), 0);
  peca(new THREE.SphereGeometry(0.026, 24, 12, 0, 6.2832, Math.PI / 2, Math.PI / 2), verniz('#f4ead6'), 0);
  peca(new THREE.CylinderGeometry(0.0035, 0.0045, 0.034, 10), verniz('#5b3a24'), 0.036);
  cena.add(boia);
  // fio: tubo fino que se recalcula a cada quadro
  const pts = Array.from({ length: N + 1 }, () => new THREE.Vector3());
  const L = 5, pos = new Float32Array((N + 1) * L * 3), idx = [];
  for (let i = 0; i < N; i++) for (let k = 0; k < L; k++) { const a = i * L + k, b = i * L + (k + 1) % L; idx.push(a, b, b + L, a, b + L, a + L); }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)).setIndex(idx);
  const fio = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#f2ead8', side: THREE.DoubleSide }));
  fio.frustumCulled = false; cena.add(fio);

  const p = new THREE.Vector3(), v = new THREE.Vector3(), ponta = new THREE.Vector3(), d = new THREE.Vector3(), alvo = new THREE.Vector3(), lado = new THREE.Vector3(), cima = new THREE.Vector3(), q = new THREE.Quaternion(), eixo = new THREE.Vector3();
  let fase = 'solta', t = 0, dobra = 0, vDobra = 0, comp = 0.24, nova = true, nivel = 0;
  const fimCana = new THREE.Vector3();

  return {
    get fase() { return fase; },
    /** Mostra ou esconde a linha e a boia (maos livres). */
    mostrar(sim) { boia.visible = fio.visible = sim; },
    boia,
    /** Solta a boia: voa em arco ate `alcance` a frente do heroi. `agua`: altura da agua. */
    largar(angulo, alcance, agua = 0) {
      const e = heroi.modelo.scale.x, chao = heroi.modelo.position;
      nivel = agua; alvo.set(chao.x + Math.sin(angulo) * alcance, nivel + 0.02, chao.z + Math.cos(angulo) * alcance);
      const T = 0.62; v.set((alvo.x - p.x) / T, (alvo.y - p.y + 0.5 * G * T * T) / T, (alvo.z - p.z) / T);
      fase = 'voa'; t = 0; vDobra = 6 * e;
    },
    recolher() { if (fase !== 'solta') { fase = 'recolhe'; t = 0; } },
    soltar() { fase = 'solta'; nova = true; },
    /** Depois de heroi.atualizar(). `forca` 0..1 dobra a cana. */
    atualizar(dt, forca = 0) {
      // mola da cana, no eixo que a verga para baixo
      vDobra += ((forca - dobra) * 160 - vDobra * 11) * dt; dobra += vDobra * dt;
      heroi.modelo.updateMatrixWorld(true);
      for (let i = 1; i < 4; i++) {
        ossos[i].quaternion.copy(repouso[i]);
        ossos[i].parent.getWorldQuaternion(q);
        d.copy(ossos[i].position).normalize(); // direcao da cana no osso pai
        lado.copy(p).sub(ossos[i].getWorldPosition(cima)).applyQuaternion(q.invert());
        eixo.crossVectors(d, lado); if (eixo.lengthSq() > 1e-8) ossos[i].quaternion.premultiply(q.setFromAxisAngle(eixo.normalize(), dobra * (0.10 + 0.10 * i)));
        ossos[i].updateMatrixWorld(true);
      }
      const ult = ossos[3];
      fimCana.copy(heroi.pontaCana); ponta.copy(fimCana).applyMatrix4(ult.matrixWorld);
      const e = heroi.modelo.scale.x; boia.scale.setScalar(0.75 + 0.25 * e);
      if (nova) { p.copy(ponta); p.y -= comp * e; v.set(0, 0, 0); nova = false; }
      t += dt;
      let folga = 0.01;
      if (fase === 'solta') {
        const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
        for (let i = 0; i < n; i++) {
          v.y -= G * h; v.multiplyScalar(1 - 1.6 * h); p.addScaledVector(v, h);
          d.subVectors(p, ponta); const l = d.length(), m = comp * e;
          if (l > m) { d.divideScalar(l); p.copy(ponta).addScaledVector(d, m); const vn = v.dot(d); if (vn > 0) v.addScaledVector(d, -vn); }
          if (p.y < nivel + 0.026) { p.y = nivel + 0.026; v.multiplyScalar(0.8); v.y = Math.max(0, v.y); }
        }
      } else if (fase === 'voa') {
        v.y -= G * dt; p.addScaledVector(v, dt); folga = 0.12;
        if (p.y <= nivel + 0.02) { p.y = nivel + 0.02; fase = 'pousada'; t = 0; }
      } else if (fase === 'pousada') {
        p.copy(alvo); p.y = nivel + 0.024 + Math.max(0, 0.05 * Math.exp(-t * 5) * Math.abs(Math.sin(t * 14))) - forca * 0.008; p.x += Math.sin(t * 23) * 0.012 * forca; p.z += Math.cos(t * 19) * 0.012 * forca; folga = 0.10 * (1 - forca);
      } else {
        d.subVectors(ponta, p); const l = d.length();
        if (l < comp * e + 0.05) { fase = 'solta'; v.set(0, 0, 0); } else { p.addScaledVector(d.divideScalar(l), Math.min(l, (2.2 + t * 3) * dt)); p.y = Math.max(p.y, nivel + 0.024); }
      }
      boia.position.copy(p);
      const tam = ponta.distanceTo(p); boia.rotation.set(fase === 'pousada' ? 0.35 : 0, 0, 0);
      cima.copy(p); cima.y += 0.050 * boia.scale.y;
      for (let i = 0; i <= N; i++) { const s = i / N; pts[i].lerpVectors(ponta, cima, s); pts[i].y = Math.max(nivel + 0.004, pts[i].y - 4 * s * (1 - s) * folga * tam); }
      const r = 0.0016;
      for (let i = 0; i <= N; i++) {
        d.subVectors(pts[Math.min(N, i + 1)], pts[Math.max(0, i - 1)]).normalize(); lado.set(d.z, 0, -d.x); if (lado.lengthSq() < 1e-4) lado.set(1, 0, 0); lado.normalize(); eixo.crossVectors(d, lado);
        for (let k = 0; k < L; k++) { const a = k / L * 6.2832, j = (i * L + k) * 3, c = Math.cos(a) * r, z = Math.sin(a) * r; pos[j] = pts[i].x + lado.x * c + eixo.x * z; pos[j + 1] = pts[i].y + lado.y * c + eixo.y * z; pos[j + 2] = pts[i].z + lado.z * c + eixo.z * z; }
      }
      geo.attributes.position.needsUpdate = true;
    },
    desligar() { cena.remove(boia, fio); geo.dispose(); fio.material.dispose(); boia.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); },
  };
}

import * as THREE from 'three';
import { carregarPecas, cor3, criarRoupa, F, R1, R2, relevo, rep, sarja, v2 } from './base.js';

/** Renda: leques e flores com furos, desenhados em transparencia. */
function renda() {
  const c = document.createElement('canvas'), L = 1024, A = 256; c.width = L; c.height = A; const g = c.getContext('2d'), n = 7, P = L / n; g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  const arco = (x, y, r, a, b, w) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); }, ponto = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); };
  g.fillRect(0, 0, L, 16); for (let x = 0; x < L; x += P / 10) { g.lineWidth = 7; g.beginPath(); g.moveTo(x, 12); g.lineTo(x + P / 20, 38); g.lineTo(x + P / 10, 12); g.stroke(); } g.fillRect(0, 36, L, 10);
  for (let k = -1; k <= n; k++) { const x = (k + .5) * P, y = 46, r = P * .66;
    for (const [q, w] of [[.30, 10], [.52, 8], [.98, 13]]) arco(x, y, r * q * 1.36, 0, Math.PI, w);
    for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; g.lineWidth = 7; g.beginPath(); g.moveTo(x + Math.cos(a) * r * .40, y + Math.sin(a) * r * .40); g.lineTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3); g.stroke(); }
    for (let i = 1; i < 12; i += 2) { const a = Math.PI * i / 12; ponto(x + Math.cos(a) * r * 1.02, y + Math.sin(a) * r * 1.02, 13); }
    for (let i = 0; i <= 9; i++) { const a = Math.PI * i / 9; arco(x + Math.cos(a) * r * 1.42, y + Math.sin(a) * r * 1.42, 13, 0, 6.3, 7); }
    ponto(x, y + 6, r * .26); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.flipY = true; t.anisotropy = 8; return t;
}

/** Roupa do circo (so a idade 2). Tudo fica dentro do modelo, por isso acompanha o heroi em qualquer cena.
 *  `atualizar(dt)` so marca o tempo: o pano e calculado quando a cena atualiza as matrizes, ja com a pose final (nado e inclinacao incluidos). */
export const carregar = () => carregarPecas('circo');
export function vestir(M, { gltf, dados: { casaco: grelha, chapeu } }) {
  const nSarja = relevo(sarja(16), 2.4), nMalha = relevo((x, y) => { const a = x * 12, u = a - Math.floor(a) - .5, b = y * 14 + Math.abs(u) * 1.1, w = b - Math.floor(b) - .5; return Math.cos(u * 3.1) * .7 + Math.cos(w * 3.1) * .5; }, 2), nFeltro = relevo((x, y) => R1(x, y, 40) * .5 + R2(x, y, 60) * .5 + R2(x, y, 16) * .5, 1.6), nCouro = relevo((x, y) => R1(x, y, 18) * .7 + R2(x, y, 44) * .35, 1.1);
  const VERM = '#9a0d17', mats = {
    casaco: F({ color: VERM, roughness: .82, normalMap: rep(nSarja, .030), normalScale: v2(.55), sheen: .35, sheenRoughness: .55, sheenColor: cor3('#d9584a'), specularIntensity: .35 }),
    forro: F({ color: '#7c0d18', roughness: .42, sheen: .5, sheenRoughness: .3, sheenColor: cor3('#ff8f80') }),
    preto: F({ color: '#17161b', roughness: .74, normalMap: rep(nSarja, .026), normalScale: v2(.6), sheen: .55, sheenRoughness: .45, sheenColor: cor3('#59586a'), side: THREE.DoubleSide }),
    ouro: F({ color: '#e0a62c', roughness: .34, metalness: .78, envMapIntensity: 2.4, sheen: 0 }),
    renda: F({ color: '#d9a640', roughness: .55, metalness: .35, envMapIntensity: 1.8, alphaMap: renda(), alphaTest: .42, side: THREE.DoubleSide }),
    malha: F({ color: '#efece6', roughness: .9, normalMap: rep(nMalha, .036), normalScale: v2(.5), sheen: .3, sheenRoughness: .7 }),
    calca: F({ color: '#1d1c23', roughness: .8, normalMap: rep(nSarja, .028), normalScale: v2(.7), sheen: .6, sheenRoughness: .5, sheenColor: cor3('#5d6078') }),
    couro: F({ color: '#231a18', roughness: .36, normalMap: rep(nCouro, .05), normalScale: v2(.22), clearcoat: .45, clearcoatRoughness: .28 }),
    sola: F({ color: '#8a5a34', roughness: .7, normalMap: rep(nCouro, .04), normalScale: v2(.3) }),
    cadarco: F({ color: '#c9b48c', roughness: .85, sheen: .3 }),
    feltro: F({ color: '#1b1a1f', roughness: .92, normalMap: rep(nFeltro, .05), normalScale: v2(.55), sheen: .8, sheenRoughness: .55, sheenColor: cor3('#5a5968') }),
    cetim: F({ color: '#8e1019', roughness: .34, sheen: .6, sheenRoughness: .3, sheenColor: cor3('#ff8a78') }),
  };
  const base = criarRoupa(M, gltf, mats, { semSombra: ['ouro', 'renda', 'cadarco', 'cetim', 'malha', 'forro'] }), { grupo, osso, pecas } = base; // detalhes: a sombra deles cai dentro da do casaco
  base.esconder(chapeu, (sn, cs) => .030 * sn ** 2.4 - .010 * cs * cs, [1.1, .42]);

  // ================= casaco: grelha unica C x R; de cima ate a cinta segue os ossos, dai para baixo e pano simulado
  const { C, R, s: linha, pos: rp, peso, ossos } = grelha, N = C * R, bones = ossos.map((n) => osso[n]), nb = bones.length, inv = [];
  const sk = pecas[0].skeleton, invDe = (n) => { for (const p of pecas) { const i = p.skeleton.bones.indexOf(osso[n]); if (i >= 0) return p.skeleton.boneInverses[i]; } }; for (const n of ossos) inv.push(invDe(n));
  const X = new Float64Array(N * 3), XA = new Float64Array(N * 3), alvo = new Float64Array(N * 3), MI = new THREE.Matrix4(), mt = new THREE.Matrix4(), E = bones.map(() => null);
  const PRESO = linha.findIndex((q) => q > .50), kp = new Float64Array(N), lin = new Float64Array(N);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const q = Math.max(0, (r - PRESO) / (R - 1 - PRESO)); lin[r * C + c] = r < PRESO ? 0 : q; kp[r * C + c] = r <= PRESO ? 1 : .30 * Math.exp(-q * 9) + .0075; }
  function pele() {
    MI.copy(M.matrixWorld).invert(); for (let k = 0; k < nb; k++) E[k] = mt.multiplyMatrices(MI, bones[k].matrixWorld).multiply(inv[k]).elements.slice();
    for (let i = 0; i < N; i++) { const x = rp[i * 3], y = rp[i * 3 + 1], z = rp[i * 3 + 2]; let a = 0, b = 0, d = 0; for (let k = 0; k < nb; k++) { const w = peso[i * nb + k]; if (!w) continue; const e = E[k]; a += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); b += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); d += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); } alvo[i * 3] = a; alvo[i * 3 + 1] = b; alvo[i * 3 + 2] = d; }
  }
  // ligacoes: trama, urdidura, diagonais e dobra
  const li = [], lk = []; const liga = (r, c, r2, c2, k) => { if (r2 < R && c2 >= 0 && c2 < C && r2 > PRESO) { li.push(r * C + c, r2 * C + c2); lk.push(k); } };
  for (let r = PRESO; r < R; r++) for (let c = 0; c < C; c++) { if (r > PRESO) liga(r, c, r, c + 1, .9); liga(r, c, r + 1, c, .95); liga(r, c, r + 1, c + 1, .35); liga(r, c, r + 1, c - 1, .35); if (r > PRESO) liga(r, c, r, c + 2, .16); liga(r, c, r + 2, c, .30); if (r > PRESO) liga(r, c, r, c + 4, .06); }
  const L = lk.length, l0 = new Float64Array(L); for (let k = 0; k < L; k++) { const i = li[2 * k] * 3, j = li[2 * k + 1] * 3; l0[k] = Math.hypot(rp[i] - rp[j], rp[i + 1] - rp[j + 1], rp[i + 2] - rp[j + 2]); }
  // corpo por baixo: capsulas presas aos ossos (pontos na pose de repouso)
  const caps = [], bi = {}; const cab = (n) => { bi[n] ??= invDe(n) ?? new THREE.Matrix4(); return new THREE.Vector3().setFromMatrixPosition(bi[n].clone().invert()); };
  M.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.bones.forEach((b, i) => { bi[b.name] ??= o.skeleton.boneInverses[i]; }); });
  const cap = (n, a, b, ra, rb, braco = false) => caps.push({ braco, n: new THREE.Vector3(), o: osso[n], a: a.clone().applyMatrix4(bi[n]), b: b.clone().applyMatrix4(bi[n]), ra, rb, p: new THREE.Vector3(), q: new THREE.Vector3() });
  for (const l of 'ED') { const s = l === 'E' ? 1 : -1; cap('mao' + l, cab('mao' + l), cab('mao' + l).lerp(cab('antebraco' + l), -.36), .034, .030, true); cap('antebraco' + l, cab('mao' + l).lerp(cab('antebraco' + l), .42), cab('mao' + l).lerp(cab('antebraco' + l), .10), .046, .054, true); }
  for (const l of 'ED') { cap('coxa' + l, cab('coxa' + l), cab('perna' + l), .069, .060); cap('perna' + l, cab('perna' + l), cab('pe' + l), .060, .056); }
  { const a = cab('anca'); cap('anca', a.clone().add(new THREE.Vector3(-.018, -.015, 0)), a.clone().add(new THREE.Vector3(.018, -.015, 0)), .096, .096); cap('tronco', cab('tronco').add(new THREE.Vector3(-.016, -.03, 0)), cab('tronco').add(new THREE.Vector3(.016, .05, 0)), .090, .086); }
  // `n` aponta do eixo do corpo para o braco. Pano que passe para la do braco volta para o lado do corpo; antes a mao ficava presa por tras dele.
  function paraFora(k) {
    const x = (k.p.x + k.q.x) / 2, y = (k.p.y + k.q.y) / 2, z = (k.p.z + k.q.z) / 2, i = eixo.length - 1; let a = 0; while (a < i - 1 && eixo[a + 1].y > y) a++;
    const e = eixo[a], f = eixo[a + 1], u = Math.max(0, Math.min(1, (e.y - y) / Math.max(e.y - f.y, 1e-6))); k.n.set(x - e.x - (f.x - e.x) * u, 0, z - e.z - (f.z - e.z) * u); if (k.n.lengthSq() < 1e-8) k.n.set(1, 0, 0); k.n.normalize();
  }
  const eixo = Array.from({ length: R }, () => new THREE.Vector3());
  function centros() { for (let r = 0; r < R; r++) { let x = 0, y = 0, z = 0; for (let c = 0; c < C; c++) { const a = (r * C + c) * 3; x += alvo[a]; y += alvo[a + 1]; z += alvo[a + 2]; } eixo[r].set(x / C, y / C, z / C); } }
  /** Afasta do casaco o braco que cairia dentro dele (o casaco e mais largo do que o corpo para que os gestos foram feitos). Corre antes de o heroi corrigir os ombros. */
  const LADOS = ['E', 'D'].map((l) => ({ b: osso['braco' + l], a: osso['antebraco' + l], m: osso['mao' + l], ang: 0, eixo: new THREE.Vector3(1, 0, 0), limpa: osso['braco' + l].quaternion.clone() })), pO = new THREE.Vector3(), pC = new THREE.Vector3(), pM = new THREE.Vector3(), pS = new THREE.Vector3(), nS = new THREE.Vector3(), eS = new THREE.Vector3(), qp = new THREE.Quaternion(), qr = new THREE.Quaternion();
  const PONTOS = [[.62, .044], [1, .038], [1.3, .032], [1.55, .022]], FOLGA = .012; // ao longo do antebraco e da mao, com a grossura; FOLGA: quanto o pano cede
  function afastarBracos(dt) {
    for (const L_ of LADOS) L_.limpa.copy(L_.b.quaternion);
    M.updateWorldMatrix(true, false); for (const b of bones) b.updateWorldMatrix(true, false); pele();
    const k = 1 - Math.exp(-22 * dt);
    for (const L_ of LADOS) {
      L_.m.updateWorldMatrix(true, false); const emM = (v, o) => v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(MI); emM(pO, L_.b); emM(pC, L_.a); emM(pM, L_.m); let quer = 0;
      for (const [u, grosso] of PONTOS) {
        pS.lerpVectors(pC, pM, u); let d = 1e9, i = 0; for (let j = 0; j < N; j++) { const a = j * 3, x = alvo[a] - pS.x, y = alvo[a + 1] - pS.y, z = alvo[a + 2] - pS.z, e = x * x + y * y + z * z; if (e < d) { d = e; i = j; } }
        const r = Math.max(1, Math.min(R - 2, (i / C) | 0)), c = i % C, borda = Math.min(1, Math.min(c, C - 1 - c) / 6) * Math.min(1, (R - 1 - ((i / C) | 0)) / 3); if (!borda) continue;
        const e = (r * C + Math.max(0, c - 1)) * 3, f = (r * C + Math.min(C - 1, c + 1)) * 3, g = ((r - 1) * C + c) * 3, h = ((r + 1) * C + c) * 3, a = i * 3;
        nS.set(alvo[f] - alvo[e], alvo[f + 1] - alvo[e + 1], alvo[f + 2] - alvo[e + 2]).cross(eS.set(alvo[h] - alvo[g], alvo[h + 1] - alvo[g + 1], alvo[h + 2] - alvo[g + 2])).normalize().multiplyScalar(SENTIDO);
        const falta = (grosso - FOLGA - ((pS.x - alvo[a]) * nS.x + (pS.y - alvo[a + 1]) * nS.y + (pS.z - alvo[a + 2]) * nS.z)) * borda; if (falta <= 0) continue;
        eS.subVectors(pS, pO); const ang = Math.min(.6, falta / Math.max(eS.length(), .05)); if (ang > quer) { quer = ang; nS.addScaledVector(eS, -nS.dot(eS) / eS.lengthSq()); L_.eixo.crossVectors(eS, nS).normalize(); }
      }
      L_.ang += (quer - L_.ang) * k; if (L_.ang < 1e-4) continue;
      // eixo no modelo -> espaco do pai do braco
      L_.b.parent.getWorldQuaternion(qp); M.getWorldQuaternion(qr); eS.copy(L_.eixo).applyQuaternion(qr).applyQuaternion(qp.invert()); L_.b.quaternion.premultiply(qr.setFromAxisAngle(eS, L_.ang));
    }
  }
  /** Antes do mixer: ele so escreve o que muda, e sem repor a pose limpa o afastamento acumulava-se. */
  function reporBracos() { for (const L_ of LADOS) L_.b.quaternion.copy(L_.limpa); }
  const SENTIDO = (() => { const i = (10 * C + (C >> 2)) * 3, j = i + 3, k = i + C * 3; const ux = rp[j] - rp[i], uy = rp[j + 1] - rp[i + 1], uz = rp[j + 2] - rp[i + 2], vx = rp[k] - rp[i], vy = rp[k + 1] - rp[i + 1], vz = rp[k + 2] - rp[i + 2]; return Math.sign((uy * vz - uz * vy) * rp[i] + (ux * vy - uy * vx) * rp[i + 2]) || 1; })();
  const HZ = 240, DT = 1 / HZ, vel = new THREE.Vector3(), pAnt = M.position.clone(), vAnt = new THREE.Vector3(), acS = new THREE.Vector3(), ve = new THREE.Vector3(), ac = new THREE.Vector3(), fo = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), qi = new THREE.Quaternion(), ta = new THREE.Vector3(), t0 = new THREE.Vector3(); let sobra = 0, yAnt = M.rotation.y, gira = 0, tempo = 0, pronto = false;
  const alvoA = new Float64Array(N * 3), est = { ms: 0, passos: 0, L, N };
  function simular(dt) {
    pele(); centros(); if (!pronto) { X.set(alvo); XA.set(alvo); alvoA.set(alvo); pronto = true; }
    vel.subVectors(M.position, pAnt).divideScalar(Math.max(dt, 1e-3)); const passou = pAnt.distanceTo(M.position), salto = passou > .6 && passou / Math.max(dt, 1e-3) > 45; // mudou de sitio (a voar tambem anda muito por quadro) pAnt.copy(M.position); if (salto) vel.set(0, 0, 0);
    ac.subVectors(vel, vAnt).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 14); vAnt.copy(vel); acS.lerp(ac, 1 - Math.exp(-18 * dt)); ve.lerp(vel, 1 - Math.exp(-10 * dt)); let dy = M.rotation.y - yAnt; dy = Math.atan2(Math.sin(dy), Math.cos(dy)) / Math.max(dt, 1e-3); yAnt = M.rotation.y; gira += (Math.max(-10, Math.min(10, dy)) - gira) * (1 - Math.exp(-10 * dt));
    fo.set(-.55 * acS.x - 2.1 * ve.x, -.22 * acS.y - .8 * ve.y, -.55 * acS.z - 2.1 * ve.z).clampLength(0, 8.5); fo.y -= 5.5; fo.applyQuaternion(qi.copy(M.quaternion).invert()); // peso sempre para o chao, tambem a nadar deitado
    for (const k of caps) { mt.multiplyMatrices(MI, k.o.matrixWorld); k.p.copy(k.a).applyMatrix4(mt); k.q.copy(k.b).applyMatrix4(mt); if (k.braco) paraFora(k); }
    sobra = Math.min(sobra + dt, .05); const n = Math.floor(sobra * HZ + 1e-6); sobra -= n * DT; est.passos = n; const i0 = PRESO * C;
    for (let p = 1; p <= n; p++) { tempo += DT; const f = p / n;
      for (let i = i0; i < N; i++) { const a = i * 3, q = lin[i], am = .982, tx = alvoA[a] + (alvo[a] - alvoA[a]) * f, ty = alvoA[a + 1] + (alvo[a + 1] - alvoA[a + 1]) * f, tz = alvoA[a + 2] + (alvo[a + 2] - alvoA[a + 2]) * f; const on = Math.sin(tempo * 2.1 + X[a] * 9 + X[a + 2] * 7) * .35 * q;
        const k = kp[i]; let x = X[a], y = X[a + 1], z = X[a + 2]; const vx = (x - XA[a]) * am, vy = (y - XA[a + 1]) * am, vz = (z - XA[a + 2]) * am; XA[a] = x; XA[a + 1] = y; XA[a + 2] = z;
        x += vx + (fo.x * q - gira * 2.2 * z * q + on) * DT * DT; y += vy + (fo.y * q) * DT * DT; z += vz + (fo.z * q + gira * 2.2 * x * q) * DT * DT;
        X[a] = x + (tx - x) * k; X[a + 1] = y + (ty - y) * k; X[a + 2] = z + (tz - z) * k; }
      for (let v = 0; v < 2; v++) for (let k = 0; k < L; k++) { const i = li[2 * k], j = li[2 * k + 1], a = i * 3, b = j * 3, wi = i < i0 + C ? 0 : 1, dx = X[b] - X[a], dy_ = X[b + 1] - X[a + 1], dz = X[b + 2] - X[a + 2], d = Math.sqrt(dx * dx + dy_ * dy_ + dz * dz) || 1e-9, e = (d - l0[k]) / d * lk[k] / (wi + 1); if (wi) { X[a] += dx * e; X[a + 1] += dy_ * e; X[a + 2] += dz * e; } X[b] -= dx * e; X[b + 1] -= dy_ * e; X[b + 2] -= dz * e; }
      for (const c of caps) { const ax = c.p.x, ay = c.p.y, az = c.p.z, bx = c.q.x - ax, by = c.q.y - ay, bz = c.q.z - az, bb = bx * bx + by * by + bz * bz || 1e-9;
        for (let i = i0 + C; i < N; i++) { const a = i * 3, px = X[a] - ax, py = X[a + 1] - ay, pz = X[a + 2] - az; let t = (px * bx + py * by + pz * bz) / bb; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = px - bx * t, dy_ = py - by * t, dz = pz - bz * t, r = c.ra + (c.rb - c.ra) * t + .0055, d2 = dx * dx + dy_ * dy_ + dz * dz;
          if (c.braco) { const m = dx * c.n.x + dz * c.n.z, l2 = d2 - m * m; if (m > 0 && m < .11 && l2 < r * r) { const e = -Math.sqrt(r * r - l2) - m; X[a] += c.n.x * e; X[a + 2] += c.n.z * e; XA[a] += (X[a] - XA[a]) * .5; XA[a + 2] += (X[a + 2] - XA[a + 2]) * .5; continue; } }
          if (d2 < r * r) { const d = Math.sqrt(d2) || 1e-6, e = (r - d) / d; X[a] += dx * e; X[a + 1] += dy_ * e; X[a + 2] += dz * e; XA[a] += (X[a] - XA[a]) * .25; XA[a + 1] += (X[a + 1] - XA[a + 1]) * .25; XA[a + 2] += (X[a + 2] - XA[a + 2]) * .25; } } }
    }
    for (let i = 0; i < i0 + C; i++) { const a = i * 3; X[a] = alvo[a]; X[a + 1] = alvo[a + 1]; X[a + 2] = alvo[a + 2]; if (i >= i0) { XA[a] = X[a]; XA[a + 1] = X[a + 1]; XA[a + 2] = X[a + 2]; } }
    if (salto) { X.set(alvo); XA.set(alvo); } alvoA.set(alvo);
  }
  // ---- desenho: colunas ao dobro, fora + forro + beira, tudo a partir da mesma grelha
  const K = 2 * C - 1, Q = K * R, P = new Float32Array(Q * 3), Nn = new Float32Array(Q * 3), ESP = .0034, GOLA = 5;
  const nv = Q * 2, vp = new Float32Array(nv * 3), vn = new Float32Array(nv * 3), vu = new Float32Array(nv * 2), vc = new Float32Array(nv * 3), fora = [], forro = [];
  let circ = 0; for (let c = 1; c < C; c++) { const r = PRESO * C; circ += Math.hypot(rp[(r + c) * 3] - rp[(r + c - 1) * 3], rp[(r + c) * 3 + 2] - rp[(r + c - 1) * 3 + 2]); } const compr = [0]; for (let r = 1; r < R; r++) { const m = C >> 1, a = (r * C + m) * 3, b = ((r - 1) * C + m) * 3; compr.push(compr[r - 1] + Math.hypot(rp[a] - rp[b], rp[a + 1] - rp[b + 1], rp[a + 2] - rp[b + 2])); }
  for (let r = 0; r < R; r++) for (let c = 0; c < K; c++) { const i = r * K + c, u = c / (K - 1) * circ, sombra = (1 - .42 * Math.exp(-(((linha[r] - .175) / .035) ** 2))) * (1 - .45 * Math.exp(-(((c - C + 1) / .7) ** 2)) * (linha[r] > .2 ? 1 : 0)); for (const o of [0, Q]) { vu[(i + o) * 2] = u; vu[(i + o) * 2 + 1] = -compr[r]; vc.fill(o ? .8 * sombra : sombra, (i + o) * 3, (i + o) * 3 + 3); } }
  for (let r = 0; r < R - 1; r++) for (let c = 0; c < K - 1; c++) { const a = r * K + c, b = a + 1, d = a + K, e = d + 1; fora.push(a, d, b, b, d, e); if (c % 2 === 0) forro.push(a + Q, b + 1 + Q, d + Q, b + 1 + Q, e + 1 + Q, d + Q); } // forro com metade das colunas: quase nao se ve
  for (let c = 0; c < K - 1; c++) { let a = c; fora.push(a, a + 1, a + Q, a + 1, a + 1 + Q, a + Q); a = (R - 1) * K + c; fora.push(a, a + Q, a + 1, a + 1, a + Q, a + 1 + Q); } for (let r = 0; r < R - 1; r++) { let a = r * K; fora.push(a, a + Q, a + K, a + K, a + Q, a + K + Q); a += K - 1; fora.push(a, a + K, a + Q, a + K, a + K + Q, a + Q); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(vp, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(vn, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(vu, 2)); geo.setAttribute('color', new THREE.BufferAttribute(vc, 3)); geo.setIndex([...fora, ...forro]); geo.addGroup(0, fora.length, 0); geo.addGroup(fora.length, forro.length, 1);
  const mC = mats.casaco.clone(); mC.vertexColors = true; const mF = mats.forro.clone(); mF.vertexColors = true; const casaco = new THREE.Mesh(geo, [mC, mF]);
  // posicao e normal num ponto qualquer da grelha (linha r, coluna c em unidades da grelha fina)
  function ler(r, c, h, o, k) { const i = Math.max(0, Math.min(R - 2, r | 0)), j = Math.max(0, Math.min(K - 2, c | 0)), u = c - j, v = r - i, a = (i * K + j) * 3, b = a + 3, d = a + K * 3, e = d + 3, wa = (1 - u) * (1 - v), wb = u * (1 - v), wd = (1 - u) * v, we = u * v; for (let q = 0; q < 3; q++) o[k + q] = P[a + q] * wa + P[b + q] * wb + P[d + q] * wd + P[e + q] * we + h * (Nn[a + q] * wa + Nn[b + q] * wb + Nn[d + q] * wd + Nn[e + q] * we); }
  // ziguezague dourado: desce a frente, contorna a barra e sobe do outro lado
  const larg = (r) => { const i = Math.round(Math.max(0, Math.min(R - 1, r))), a = (i * C + 1) * 3, b = (i * C + 3) * 3; return Math.hypot(rp[a] - rp[b], rp[a + 1] - rp[b + 1], rp[a + 2] - rp[b + 2]) / 4; }; // metros por coluna fina
  const linhaEm = (m) => { let i = 0; while (i < R - 2 && compr[i + 1] < m) i++; return i + (m - compr[i]) / (compr[i + 1] - compr[i]); }, TOT = compr[R - 1], D = .0105, CT = .016;
  const cam = []; { const dsc = (m) => [m, D], F1 = TOT - D - CT; for (let m = .006; m < F1; m += .0020) cam.push([m, D, 0, 1]); for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; cam.push([F1 + CT * Math.sin(a), D + CT * (1 - Math.cos(a)), -Math.sin(a), Math.cos(a)]); } }
  const meiaL = (K - 1) / 2, ida = cam.length, trilho = []; for (const [m, d, lm, ld] of cam) { const r = linhaEm(m), w = larg(r); trilho.push([r, d / w, lm * (R - 1 - linhaEm(TOT - .02)) / .02, ld / w]); }
  { const r = trilho[ida - 1][0], w = larg(R - 1), c0 = trilho[ida - 1][1], c1 = K - 1 - c0, n = Math.round((c1 - c0) * w / .0020), kr = (R - 1 - linhaEm(TOT - .02)) / .02; for (let i = 1; i < n; i++) trilho.push([r, c0 + (c1 - c0) * i / n, -kr, 0]); for (let i = ida - 1; i >= 0; i--) { const [a, b, x, y] = trilho[i]; trilho.push([a, K - 1 - b, x, -y]); } }
  const SE = [[-.0030, .0004], [-.0016, .0026], [.0016, .0026], [.0030, .0004]], zr = [], zi = []; trilho.forEach(([r, c, x, y], i) => { const s = Math.sin(i * .0020 / .0118 * 2 * Math.PI), o = .0034 * Math.sign(s) * Math.abs(s) ** .75; for (const [l, h] of SE) zr.push(r + x * (o + l), c + y * (o + l), h); if (i) for (let k = 0; k < 3; k++) { const a = (i - 1) * 4 + k, b = a + 1, d = a + 4; zi.push(a, d, b, b, d, d + 1); } });
  const zp = new Float32Array(zr.length), zg = new THREE.BufferGeometry(); zg.setAttribute('position', new THREE.BufferAttribute(zp, 3)); zg.setIndex(zi); const mz = mats.ouro.clone(); mz.side = THREE.DoubleSide; const zig = new THREE.Mesh(zg, mz);
  // botoes: duas filas
  const pf = [[0, 1], [.28, 1.02], [.52, .93], [.66, .74], [.64, .60], [.55, .44], [.58, .25], [.60, 0]].map(([h, r]) => new THREE.Vector2(Math.max(r, 1e-4) * .0092, h * .0098)), botoes = new THREE.InstancedMesh(new THREE.LatheGeometry(pf, 22), mats.ouro, 6), sit = []; for (const z of [.632, .572, .512]) { let r = 0; while (r < R - 1 && rp[(r * C + C - 4) * 3 + 1] > z) r++; const w = larg(r); sit.push([r - .5, .040 / w], [r - .5, K - 1 - .040 / w]); }
  const b0 = new Float32Array(3), b1 = new Float32Array(3), q = new THREE.Quaternion(), um = new THREE.Vector3(1, 1, 1);
  for (const o of [casaco, zig, botoes]) { o.frustumCulled = false; o.receiveShadow = true; o.castShadow = o === casaco; grupo.add(o); }
  function desenhar() {
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const a = (r * C + c) * 3, b = (r * K + 2 * c) * 3; P[b] = X[a]; P[b + 1] = X[a + 1]; P[b + 2] = X[a + 2]; if (c < C - 1) { const e = a + 3, p = c ? a - 3 : a, n = c < C - 2 ? a + 6 : e; for (let k = 0; k < 3; k++) P[b + 3 + k] = (9 * (X[a + k] + X[e + k]) - X[p + k] - X[n + k]) / 16; } }
    for (let r = 0; r < R; r++) for (let c = 0; c < K; c++) { const i = (r * K + c) * 3, a = (r * K + Math.min(K - 1, c + 1)) * 3, b = (r * K + Math.max(0, c - 1)) * 3, d = (Math.min(R - 1, r + 1) * K + c) * 3, e = (Math.max(0, r - 1) * K + c) * 3; const ux = P[a] - P[b], uy = P[a + 1] - P[b + 1], uz = P[a + 2] - P[b + 2], wx = P[d] - P[e], wy = P[d + 1] - P[e + 1], wz = P[d + 2] - P[e + 2]; const x = wy * uz - wz * uy, y = wz * ux - wx * uz, z = wx * uy - wy * ux, l = Math.hypot(x, y, z) || 1; Nn[i] = x / l; Nn[i + 1] = y / l; Nn[i + 2] = z / l; }
    for (let i = 0; i < Q * 3; i++) { vp[i] = P[i]; vn[i] = Nn[i]; vp[i + Q * 3] = P[i] - Nn[i] * ESP; vn[i + Q * 3] = -Nn[i]; } geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
    for (let i = 0; i < zr.length; i += 3) ler(zr[i], zr[i + 1], zr[i + 2], zp, i); zg.attributes.position.needsUpdate = true; zg.computeVertexNormals();
    sit.forEach(([r, c], i) => { ler(r, c, .0004, b0, 0); ler(r, c, 1.0004, b1, 0); q.setFromUnitVectors(Y, ta.set(b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]).normalize()); botoes.setMatrixAt(i, mt.compose(t0.fromArray(b0), q, um)); }); botoes.instanceMatrix.needsUpdate = true;
  }
  let espera = 0; const matrizes = grupo.updateMatrixWorld.bind(grupo);
  grupo.updateMatrixWorld = (forca) => { if (espera > 0) { const dt = espera, a = performance.now(); espera = 0; simular(dt); desenhar(); est.ms += (performance.now() - a - est.ms) * .04; } matrizes(forca); };
  const pronta = base.pronta([mC, mF, mz], ['renda']);
  return { ...pronta, est, afastarBracos, reporBracos, despir() { reporBracos(); pronta.despir(); }, atualizar(dt) { espera = Math.min(espera + dt, .05); } };
}

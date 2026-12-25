import * as THREE from 'three';

const T = 512, ABRE = 0.24; // abertura do queixo em radianos: o mesmo valor em `cara.py`
const rampa = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));

/** Cara com volume: formas de expressao da malha, globos com ossos e a iris pintada num quadro pequeno. */
export function criarRosto(modelo, renderer) {
  const tela = document.createElement('canvas'); tela.width = tela.height = T;
  const g = tela.getContext('2d'), tex = new THREE.CanvasTexture(tela);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); tex.flipY = false;
  const F = (o) => new THREE.MeshPhysicalMaterial(o), iris = new THREE.Color('#4a2614');
  const mats = {
    olho: F({ map: tex, roughness: 0.32, specularIntensity: 0.35, envMapIntensity: 0.35 }),
    boca: new THREE.MeshBasicMaterial({ color: '#3d1015', side: THREE.DoubleSide }), // sem luz, como os dentes: a de recorte azulava o fundo da boca
    dentes: new THREE.MeshBasicMaterial({ color: '#e6ddce', side: THREE.DoubleSide }), // sem luz: a de recorte entrava pela nuca e azulava-os
    lingua: F({ color: '#d4605c', roughness: 0.45 }),
    sobrancelha: F({ color: '#241d1b', roughness: 0.75 }),
    pestana: F({ color: '#1c1311', roughness: 0.6 }),
  };
  /** O quadro e visto de frente: o globo inteiro cabe nele, com a iris ao centro. */
  function pintar() {
    const c = T / 2, R = T * 38 / 128, disco = (x, y, r, cor) => { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fillStyle = cor; g.fill(); };
    const cor = (m, l) => `#${iris.clone().multiplyScalar(m).lerp(new THREE.Color('#ffb060'), l).getHexString()}`;
    g.fillStyle = '#f7f1ea'; g.fillRect(0, 0, T, T);
    const so = g.createLinearGradient(0, T * 0.26, 0, T * 0.50); so.addColorStop(0, 'rgba(112,78,72,.75)'); so.addColorStop(1, 'rgba(112,78,72,0)'); g.fillStyle = so; g.fillRect(0, 0, T, T); // sombra da palpebra no branco
    disco(c, c, R * 1.06, cor(0.22, 0));
    const q = g.createRadialGradient(c, c + R * 0.45, R * 0.1, c, c, R); q.addColorStop(0, cor(2.5, 0.26)); q.addColorStop(0.5, cor(1.5, 0.08)); q.addColorStop(1, cor(0.6, 0)); disco(c, c, R * 0.97, q);
    g.lineWidth = 1.6; for (let i = 0; i < 90; i++) { const a = i / 90 * 6.2832 + Math.sin(i * 7.3) * 0.03, r0 = R * (0.56 + 0.05 * Math.sin(i * 3.1)), r1 = R * (0.80 + 0.12 * Math.sin(i * 5.7)); g.strokeStyle = i % 2 ? 'rgba(255,190,120,.16)' : 'rgba(20,8,4,.20)'; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.stroke(); }
    disco(c, c, R * 0.60, '#0b0605');
    const ci = g.createLinearGradient(0, c - R, 0, c + R * 0.1); ci.addColorStop(0, 'rgba(10,4,3,.62)'); ci.addColorStop(1, 'rgba(10,4,3,0)'); disco(c, c, R * 1.06, ci);
    disco(c + R * 0.24, c - R * 0.44, R * 0.17, '#fff'); disco(c - R * 0.30, c + R * 0.44, R * 0.08, 'rgba(255,240,220,.35)');
    tex.needsUpdate = true;
  }
  pintar();

  const formas = [], olhos = [];
  modelo.updateMatrixWorld(true);
  modelo.traverse((o) => { if (o.morphTargetDictionary && !('ombroLadoE' in o.morphTargetDictionary)) formas.push(o); });
  for (const n of ['olhoE', 'olhoD']) {
    const o = modelo.getObjectByName(n), r = o.getWorldQuaternion(new THREE.Quaternion());
    olhos.push({ o, limpa: o.quaternion.clone(), r, inv: r.clone().invert() });
  }
  // queixo: o osso leva os dentes de baixo e a lingua; a pele desce com a forma `abrir`
  const gira = (n) => { const o = modelo.getObjectByName(n), r = o.getWorldQuaternion(new THREE.Quaternion()); return { o, limpa: o.quaternion.clone(), r, inv: r.clone().invert() }; };
  const queixo = gira('mandibula'), lingua = gira('linguaB');
  const rodar = ({ o, limpa, r, inv }, x) => o.quaternion.copy(limpa).multiply(qu.setFromEuler(eu.set(x, 0, 0)).premultiply(inv).multiply(r));
  const eu = new THREE.Euler(), qu = new THREE.Quaternion(), w = {};
  return {
    tex, mats,
    cor(chave, hex) {
      if (chave === 'olho') { iris.set(hex); pintar(); } else mats.sobrancelha.color.set(hex).multiplyScalar(0.85);
    },
    /** `e`: abrir, sorriso, triste, redonda, sobe, brava, riso, arregala (0..1), piscar, piscaE, piscaD (0..1) e olhar (x, y de -1 a 1). */
    desenhar(e) {
      for (const n of ['abrir', 'sorriso', 'triste', 'redonda', 'sobe', 'brava', 'riso', 'arregala']) w[n] = e[n] ?? 0;
      // a palpebra de cima acompanha o olhar para baixo
      const desce = Math.max(0, -e.olhar.y) * 0.45;
      for (const l of ['E', 'D']) {
        const p = Math.max(e.piscar, e[`pisca${l}`] ?? 0, desce);
        w[`pisca1${l}`] = p < 0.5 ? 2 * p : 2 - 2 * p; w[`pisca2${l}`] = rampa(p, 0.5, 1); // duas etapas: a palpebra segue a curva do globo
      }
      for (const m of formas) for (const n in m.morphTargetDictionary) m.morphTargetInfluences[m.morphTargetDictionary[n]] = w[n] ?? 0;
      rodar(queixo, ABRE * w.abrir); rodar(lingua, -0.35 * w.abrir + 0.25 * w.redonda);
      tex.offset.set(-e.olhar.x * 0.10, e.olhar.y * 0.07); // o olho segue a curva da cara: quem anda e a iris
    },
    desligar() { tex.dispose(); for (const m of Object.values(mats)) m.dispose(); },
  };
}

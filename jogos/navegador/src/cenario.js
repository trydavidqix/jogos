import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const { sin, cos, PI } = Math;
const mel = '#c58a53', nogueira = '#78452f', creme = '#f1dfb8', petroleo = '#316367';
const mostarda = '#ce9136', tijolo = '#af5040', latao = '#c69553', aco = '#b9c3c4';
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const caixa = (x, y, z, r) => new RoundedBoxGeometry(x, y, z, 2, r);
const esfera = (r) => new THREE.SphereGeometry(r, 16, 10);
const cilindro = (r, h, n = 24) => new THREE.CylinderGeometry(r, r, h, n);
const torno = (perfil, n = 40) => new THREE.LatheGeometry(
  perfil.map(([r, y]) => new THREE.Vector2(r, y)), n);
const aro = (r, fio, n = 40) => new THREE.TorusGeometry(r, fio, 8, n).rotateX(-PI / 2);
const tubo = (pontos, r, n = 32) => new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3(pontos), n, r, 6);

function gerador(semente) {
  return () => {
    semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
    return semente / 4294967296;
  };
}

function textura(w, h, anisotropia, pintar) {
  if (typeof document === 'undefined') return null;
  const tela = document.createElement('canvas');
  tela.width = w;
  tela.height = h;
  const ctx = tela.getContext?.('2d');
  if (!ctx) return null;
  pintar(ctx, w, h);
  const mapa = new THREE.CanvasTexture(tela);
  mapa.colorSpace = THREE.SRGBColorSpace;
  mapa.anisotropy = anisotropia;
  mapa.wrapS = mapa.wrapT = THREE.RepeatWrapping;
  return mapa;
}

// Atlas do tampo em coordenadas da bancada. Os veios contornam cada nó.
function madeira(c, w, h, contatos) {
  const rand = gerador(2701);
  c.fillStyle = '#c18a57';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 13; i++) {
    const altura = h / 13;
    const nos = Array.from({ length: 3 }, (_, j) => [
      (j + rand()) * w / 3, (0.18 + rand() * 0.64) * altura, 11 + 16 * rand(),
    ]);
    c.save();
    c.translate(0, altura * i);
    c.beginPath();
    c.rect(0, 0, w, altura);
    c.clip();
    for (let k = 0; k < 380; k++) {
      const base = rand() * (altura + 32) - 16;
      const inicio = rand() * (w + 1200) - 1200;
      const fim = inicio + 80 + rand() * 1400;
      c.beginPath();
      for (let x = inicio; x < fim; x += 6) {
        let y = base + 4 * sin(x / 175 + i + base / 58) + 1.8 * cos(x / 60 + base / 21);
        for (const [nx, ny, r] of nos) {
          const d = y - ny;
          y += Math.sign(d) * r * 0.54 * Math.exp(-Math.abs(d) / r - ((x - nx) / (r * 3)) ** 2);
        }
        c.lineTo(x, y + rand() * 0.65);
      }
      c.lineWidth = k % 9 ? 0.4 + rand() * 1.6 : rand() * 9;
      c.strokeStyle = k % 3 ? 'rgba(86,39,13,.105)' : 'rgba(255,235,185,.18)';
      c.stroke();
    }
    for (const [x, y, r] of nos) {
      for (let j = 14; j > 0; j--) {
        c.beginPath();
        c.ellipse(x + sin(j) * 2, y, r * j / 9, r * j / 29, 0.03, 0, TAU);
        c.fillStyle = 'rgba(91,44,19,.055)';
        c.fill();
        c.strokeStyle = 'rgba(97,48,20,.25)';
        c.lineWidth = rand() * 1.6;
        c.stroke();
      }
    }
    c.restore();
    const junta = altura * i;
    c.fillStyle = '#491e1070';
    c.fillRect(0, junta - 2.5, w, 5);
    c.fillStyle = '#391a0dd0';
    c.fillRect(0, junta - 1.4, w, 2.8);
    c.fillStyle = '#ffe1a164';
    c.fillRect(0, junta + 2.5, w, 1.2);
  }
  for (let i = 0; i < 1900; i++) {
    const x = rand() * w, y = rand() * h;
    c.strokeStyle = i % 2 ? '#60351b38' : '#ffecc46b';
    c.lineWidth = 0.3 + rand();
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + rand() ** 3 * 73, y + (rand() - 0.5) * 31);
    c.stroke();
  }
  c.translate(w / 2, h / 2);
  c.scale(w / 24, h / 16);
  // Giz de alfaiate, com margem de costura e pequenas marcas de alinhamento.
  c.strokeStyle = 'rgba(255,244,208,.65)';
  for (const margem of [0, 0.085]) {
    c.lineWidth = margem ? 0.012 : 0.019;
    c.setLineDash(margem ? [0.061, 0.04] : []);
    c.beginPath();
    c.moveTo(-2.77, -2.52 + margem);
    c.bezierCurveTo(-1.6, -2.62 + margem, -1.75, -1.22 + margem, -0.61, -1.34 + margem);
    c.lineTo(1.67, -1.83 + margem);
    c.stroke();
  }
  c.setLineDash([]);
  for (const [x, y] of [[-1.28, 0.83], [1.32, 0.38], [0.81, -1.64]]) {
    c.beginPath();
    c.moveTo(x - 0.075, y + 0.015); c.lineTo(x + 0.075, y - 0.015);
    c.moveTo(x - 0.015, y - 0.075); c.lineTo(x + 0.015, y + 0.075);
    c.stroke();
  }
  // O mapa de sombras acompanha apenas o herói. Oclusão de contato estática.
  for (const [x, z, ang, rx, rz] of contatos) {
    c.save();
    c.translate(x, z);
    c.rotate(-ang);
    c.scale(rx, rz);
    const sombra = c.createRadialGradient(0, 0, 0.4, 0, 0, 1.42);
    sombra.addColorStop(0, rx > 0.5 && rz < 0.4 ? '#35180850' : '#351808be');
    sombra.addColorStop(0.55, rx > 0.5 && rz < 0.4 ? '#35180825' : '#35180865');
    sombra.addColorStop(1, '#35180800');
    c.fillStyle = sombra;
    c.fillRect(-1.5, -1.5, 3, 3);
    c.restore();
  }
}

function trama(c, w, h, xadrez) {
  const rand = gerador(555);
  c.fillStyle = '#f7f3eb';
  c.fillRect(0, 0, w, h);
  for (let eixo = 0; eixo < 2; eixo++) {
    c.translate(w, 0);
    c.rotate(PI / 2);
    if (xadrez) {
      for (let x = 0; x < w; x += 64) {
        c.fillStyle = '#58352336';
        c.fillRect(x, 0, 27, h);
        c.fillStyle = '#58352355';
        c.fillRect(x + 35, 0, 3, h);
      }
    }
    for (let x = 0; x < w; x += 4) {
      c.fillStyle = 'rgba(61,41,20,' + (0.08 + rand() * 0.19) + ')';
      c.fillRect(x, 0, 1.25, h);
      for (let y = x % 8; y < h; y += 8) {
        c.fillStyle = '#ffffff83';
        c.fillRect(x + 1, y, 2, 4);
      }
    }
  }
}

// A mesma função controla o relevo da malha e o sentido das fibras no mapa UV.
function faixaDeLa({ x, y, z }) {
  const a = 0.8 * x + 0.6 * y;
  const b = 0.48 * x - 0.64 * y + 0.6 * z;
  if (Math.abs(a) < 0.32) return a;
  if (Math.abs(b) < 0.44) return b;
  return -0.36 * x + 0.48 * y + 0.8 * z;
}

function la(c, w, h) {
  const pixels = c.createImageData(w, h);
  const rand = gerador(833);
  const ponto = v(0, 0, 0);
  for (let j = 0; j < h; j++) {
    const t = PI * j / h;
    for (let i = 0; i < w; i++) {
      const a = TAU * i / w;
      const fase = faixaDeLa(ponto.set(-cos(a) * sin(t), cos(t), sin(a) * sin(t))) * 76;
      const fibra = sin(fase * 4 + 0.8 * sin(28 * a + t * 43));
      const tom = 230 - 62 * (0.5 - 0.5 * cos(fase)) ** 4 + 13 * fibra + 24 * (rand() - 0.5);
      const k = (j * w + i) * 4;
      pixels.data[k] = pixels.data[k + 1] = pixels.data[k + 2] = tom;
      pixels.data[k + 3] = 255;
    }
  }
  c.putImageData(pixels, 0, 0);
}

function escala(c, w, h) {
  c.fillStyle = '#f1cf80';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#493128';
  c.font = 'bold 29px sans-serif';
  c.textAlign = 'center';
  for (let i = 0; i <= 900; i++) {
    const x = w * i / 900;
    const tam = i % 10 === 0 ? 23 : i % 5 === 0 ? 16 : 9;
    c.fillRect(x, 0, 1.6, tam);
    c.fillRect(x, h - tam, 1.6, tam);
    if (i % 10 === 0 && i && i < 900) c.fillText(i / 10, x, h * 0.62);
  }
}

// Um lote por acabamento dentro de cada objeto. As cores ficam nos vértices.
function montar(raiz, nome, x, z, ang, construir) {
  const objeto = new THREE.Group();
  objeto.name = nome;
  objeto.position.set(x, 0, z);
  objeto.rotation.y = ang;
  const lotes = new Map();
  construir((geo, material, cor, dx = 0, y = 0, dz = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.translate(dx, y, dz);
    const tinta = new THREE.Color(cor);
    const cores = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < cores.length; i += 3) tinta.toArray(cores, i);
    g.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    if (!lotes.has(material)) lotes.set(material, []);
    lotes.get(material).push(g);
  });
  for (const [material, partes] of lotes) {
    const mesh = new THREE.Mesh(mergeGeometries(partes), material);
    mesh.name = nome + ' / ' + material.name;
    mesh.receiveShadow = true;
    mesh.castShadow = nome !== 'Tampo' && nome !== 'Ateliê' && nome !== 'Fita métrica';
    objeto.add(mesh);
  }
  raiz.add(objeto);
}

export function criarCenario({ anisotropia = 1 } = {}) {
  const grupo = new THREE.Group();
  grupo.name = 'Bancada de costura';
  const rand = gerador(1864);
  const contatos = [];
  function peca(nome, x, z, ang, rx, rz, construir) {
    contatos.push([x, z, ang, rx, rz]);
    montar(grupo, nome, x, z, ang, construir);
  }
  const mapa = (w, h, pintar) => textura(w, h, anisotropia, pintar);
  const material = (name, roughness, opcoes = {}) => new THREE.MeshStandardMaterial({
    name, vertexColors: true, roughness, ...opcoes,
  });
  const madeiraLisa = material('Madeira encerada', 0.51);
  const esmalte = material('Esmalte', 0.26);
  const metal = material('Metal polido', 0.28, { metalness: 0.78 });
  const papel = material('Papel', 0.81);
  const tecido = material('Linho', 0.94, { map: mapa(512, 512, trama) });
  const xadrez = material('Xadrez', 0.91, { map: mapa(512, 512, (...args) => trama(...args, true)) });
  const linha = material('Fio', 0.89);

  function carretel(x, z, r, altura, cor) {
    peca('Carretel', x, z, 0, r, r, (por) => {
      const a = altura / r;
      // Perfil fechado, com furo passante e abas arredondadas.
      const aba = [[0.21, 0.04], [0.25, 0], [0.94, 0], [1, 0.055], [1, 0.146],
        [0.95, 0.2], [0.49, 0.2], [0.45, 0.24]];
      const perfil = [...aba, ...aba.slice().reverse().map(([u, y]) => [u, a - y]), aba[0]];
      por(torno(perfil).scale(r, r, r), madeiraLisa, mel);
      por(aro(0.75 * r, 0.014 * r), madeiraLisa, nogueira, 0, altura);
      const fio = [[0.45, 0.24], [0.78, 0.24], [0.83, 0.28]];
      for (let j = 0; j < 32; j++) {
        const y = 0.28 + j * (a - 0.56) / 32;
        fio.push([0.88 + rand() * 0.028, y + (a - 0.56) / 64], [0.856, y + (a - 0.56) / 32]);
      }
      fio.push([0.79, a - 0.24], [0.45, a - 0.24]);
      por(torno(fio, 32).scale(r, r, r), tecido, cor);
    });
  }
  carretel(-3.65, -5.53, 0.45, 1.46, petroleo);
  carretel(-2.85, -4.78, 0.35, 1.08, tijolo);
  carretel(-3.78, -4.36, 0.32, 0.82, mostarda);
  carretel(-5.66, 0.32, 0.42, 1.17, creme);
  carretel(-6.48, -0.1, 0.34, 0.96, petroleo);

  peca('Caixa de costura', -5.96, -5.92, 0.16, 1.65, 1.09, (por) => {
    por(caixa(2.84, 1.12, 1.82, 0.055), madeiraLisa, nogueira, 0, 0.56);
    por(caixa(2.88, 0.26, 1.86, 0.048), madeiraLisa, '#995b37', 0, 1.25);
    por(caixa(2.58, 0.045, 1.56, 0.022), madeiraLisa, mel, 0, 1.4025);
    for (const lado of [-1, 1]) {
      por(caixa(0.115, 1.03, 0.025, 0.01), madeiraLisa, mel, lado * 1.18, 0.56, 0.9225);
    }
    por(caixa(0.28, 0.34, 0.036, 0.018), metal, latao, 0, 0.95, 0.928);
    por(caixa(0.22, 0.16, 0.032, 0.014), metal, latao, 0, 1.2, 0.946);
    por(cilindro(0.062, 0.05).rotateX(PI / 2), metal, nogueira, 0, 0.95, 0.971);
  });

  peca('Livros', 1.54, -6.59, -0.1, 1.54, 1.01, (por) => {
    let base = 0;
    for (const [w, d, h, ang, cor] of [
      [2.67, 1.65, 0.32, 0, petroleo], [2.44, 1.55, 0.28, 0.12, tijolo],
      [2.28, 1.47, 0.36, -0.08, '#78533d'],
    ]) {
      const livro = (g, m, tinta, x, y, z) =>
        por(g.translate(x, y, z).rotateY(ang), m, tinta, 0, base);
      for (const y of [0.022, h - 0.022]) {
        livro(caixa(w, 0.044, d, 0.017), tecido, cor, 0, y, 0);
      }
      livro(caixa(w - 0.09, h - 0.088, d - 0.14, 0.016), papel, creme, 0, h / 2, -0.02);
      livro(caixa(w, h - 0.088, 0.118, 0.04), tecido, cor, 0, h / 2, d / 2 - 0.031);
      for (const f of [-0.42, -0.393, 0.393, 0.42]) {
        livro(caixa(0.024, h - 0.099, 0.009, 0.004), metal, latao, f * w, h / 2, d / 2 + 0.0325);
      }
      base += h;
    }
  });

  peca('Caneca e pincéis', -0.05, -5.34, -0.28, 0.44, 0.44, (por) => {
    por(torno([[0, 0], [0.29, 0], [0.34, 0.02], [0.366, 0.07], [0.392, 0.81],
      [0.39, 0.833], [0.374, 0.842], [0.35, 0.83], [0.323, 0.12], [0.29, 0.085], [0, 0.085]]),
    esmalte, creme);
    por(tubo([v(-0.383, 0.68, 0), v(-0.62, 0.67, 0), v(-0.647, 0.415, 0),
      v(-0.493, 0.233, 0), v(-0.372, 0.218, 0)], 0.05), esmalte, creme);
    por(aro(0.39, 0.009), esmalte, petroleo, 0, 0.782);
    por(aro(0.387, 0.006), esmalte, petroleo, 0, 0.743);
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5;
      const h = [1.28, 1.48, 1.04, 1.23, 1.41][i];
      const inclinacao = 0.20 + rand() * 0.068;
      const pincel = (g, m, cor) => por(g.rotateZ(-inclinacao).translate(0.115,
        0.085 + 0.025 * sin(inclinacao), 0).rotateY(a), m, cor);
      pincel(cilindro(0.025, h, 12).translate(0, h / 2, 0), madeiraLisa, [tijolo, mel, petroleo, mel, nogueira][i]);
      pincel(new THREE.CylinderGeometry(0.043, 0.028, 0.18, 12).translate(0, h + 0.09, 0), metal, latao);
      pincel(torno([[0.041, 0], [0.05, 0.051], [0.045, 0.103], [0.023, 0.19], [0, 0.23]], 14)
        .translate(0, h + 0.18, 0), linha, i % 2 ? nogueira : '#b47c49');
    }
  });

  function botao(por, cor, ang, x, y, z, inclinado = false) {
    const disco = new THREE.Shape();
    // O perímetro acompanha os 40 segmentos do aro sem aumentar a malha dos furos.
    disco.moveTo(0.169, 0);
    for (let i = 1; i < 40; i++) {
      disco.lineTo(0.169 * cos(i * TAU / 40), 0.169 * sin(i * TAU / 40));
    }
    disco.closePath();
    for (const u of [-0.047, 0.047]) {
      for (const w of [-0.047, 0.047]) {
        const furo = new THREE.Path();
        furo.absarc(u, w, 0.022, 0, TAU, true);
        disco.holes.push(furo);
      }
    }
    const centro = new THREE.ExtrudeGeometry(disco, {
      depth: 0.028, curveSegments: 6, bevelSegments: 1, bevelSize: 0.003, bevelThickness: 0.003,
    }).rotateX(-PI / 2).translate(0, 0.016, 0).rotateY(ang);
    const borda = torno([[0.169, 0.013], [0.174, 0], [0.197, 0], [0.21, 0.012],
      [0.21, 0.045], [0.2, 0.06], [0.178, 0.06], [0.169, 0.047]]);
    if (inclinado) {
      // Apoio simultâneo no tampo e na face da caixa.
      centro.rotateX(1.17);
      borda.rotateX(1.17);
      borda.computeBoundingBox();
      y -= borda.boundingBox.min.y;
      z -= borda.boundingBox.min.z;
    }
    por(centro, esmalte, cor, x, y, z);
    por(borda, esmalte, cor, x, y, z);
  }
  peca('Pilha de botões', -2.1, -4.88, 0, 0.22, 0.22, (por) => {
    [creme, mostarda, petroleo, creme, tijolo, creme].forEach((cor, i) =>
      botao(por, cor, rand() * PI, sin(i) * 0.014, i * 0.06, 0));
  });
  montar(grupo, 'Botões encostados', -5.96, -5.92, 0.16, (por) => {
    botao(por, mostarda, 0.51, 0.41, 0, 0.91, true);
    botao(por, creme, 0.04, 0.89, 0, 0.91, true);
  });
  for (const [x, z, cor] of [[-1.72, -5.24, petroleo], [4.39, -2.66, mostarda], [-4.6, 2.11, tijolo]]) {
    peca('Botão', x, z, 0, 0.205, 0.205, (por) => botao(por, cor, rand() * PI, 0, 0, 0));
  }

  peca('Almofada de alfinetes', 3.28, -4.47, 0, 0.69, 0.69, (por) => {
    // Oito gomos franzidos, presos por um botão de tecido no topo.
    const almofada = torno([[0, 0], [0.31, 0], [0.485, 0.037], [0.59, 0.1],
      [0.652, 0.204], [0.67, 0.33], [0.645, 0.45], [0.56, 0.56],
      [0.42, 0.626], [0.28, 0.648], [0.16, 0.622], [0.089, 0.585], [0, 0.57]], 96);
    const p = almofada.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vinco = 1 - 0.105 * cos(4 * Math.atan2(p.getX(i), p.getZ(i))) ** 12;
      p.setXYZ(i, p.getX(i) * vinco, p.getY(i), p.getZ(i) * vinco);
    }
    almofada.computeVertexNormals();
    por(almofada, tecido, tijolo);
    por(esfera(0.103).scale(1, 0.48, 1), tecido, mostarda, 0, 0.618);
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4;
      const costura = [[0.08, 0.585], [0.148, 0.623], [0.26, 0.651], [0.39, 0.624],
        [0.513, 0.556], [0.584, 0.446], [0.604, 0.32], [0.584, 0.202], [0.53, 0.1], [0.43, 0.035]];
      por(tubo(costura.map(([r, y]) => v(r * sin(a), y, r * cos(a))), 0.008, 20), linha, mostarda);
      const b = a + 0.39;
      const r = 0.25 + 0.22 * rand();
      const h = 0.33 + rand() * 0.19;
      const incl = 0.15 + rand() * 0.47;
      por(cilindro(0.007, h, 8).translate(0, h / 2, 0).rotateZ(-incl).rotateY(b),
        metal, aco, r * cos(b), 0.53, -r * sin(b));
      const ponta = r + h * sin(incl);
      por(esfera(0.036), esmalte, [creme, mostarda, petroleo][i % 3],
        ponta * cos(b), 0.53 + h * cos(incl), -ponta * sin(b));
    }
  });

  peca('Tecidos dobrados', 5.94, -4.12, -0.19, 1.41, 0.99, (por) => {
    for (let i = 0; i < 4; i++) {
      const ang = [0, 0.056, -0.105, 0.02][i];
      const cor = [petroleo, creme, tijolo, mostarda][i];
      const w = 2.36 - 0.1 * i, d = 1.68 - i * 0.055;
      for (let j = 0; j < 2; j++) {
        const dobra = caixa(w - j * 0.032, 0.105, d - j * 0.044, 0.05);
        por(dobra.rotateY(ang), i % 2 ? xadrez : tecido, cor, 0, (i * 2 + j + 0.5) * 0.105);
      }
      const rolo = cilindro(0.105, w - 0.14).rotateZ(PI / 2).translate(0, 0, -d / 2 + 0.031);
      por(rolo.rotateY(ang), tecido, cor, 0, 0.105 + 0.21 * i);
    }
  });

  const laFiada = material('Lã', 0.98, { map: mapa(1024, 512, la) });
  function novelo(x, z, r, cor) {
    peca('Novelo', x, z, rand() * PI, r * 0.83, r * 0.83, (por) => {
      // Mechas em três direções. Cada faixa segue a curvatura da esfera.
      const bola = new THREE.SphereGeometry(1, 96, 64);
      const p = bola.attributes.position;
      const ponto = v(0, 0, 0);
      for (let i = 0; i < p.count; i++) {
        ponto.fromBufferAttribute(p, i);
        const { x: u, y: t, z: s } = ponto;
        const faixa = faixaDeLa(ponto);
        const raio = r * (0.985 + 0.01 * cos(faixa * 76) + 0.008 * sin(11 * faixa));
        p.setXYZ(i, raio * u, Math.max(0, raio * t + r * 0.945), raio * s);
      }
      bola.computeVertexNormals();
      por(bola, laFiada, cor);
    });
  }
  novelo(5.83, -1.99, 0.64, petroleo);
  novelo(5.32, -0.88, 0.49, mostarda);
  novelo(6.52, -0.95, 0.55, creme);

  peca('Tesoura', -5.57, -1.85, 1.14, 0.94, 0.21, (por) => {
    for (const lado of [-1, 1]) {
      const h = lado === 1 ? 0 : 0.027;
      const lamina = new THREE.Shape();
      lamina.moveTo(-0.385, lado * 0.117);
      lamina.lineTo(-0.06, -lado * 0.071);
      lamina.lineTo(0.94, -lado * 0.095);
      lamina.lineTo(0.11, lado * 0.069);
      lamina.lineTo(-0.372, lado * 0.173);
      lamina.closePath();
      por(new THREE.ExtrudeGeometry(lamina, { depth: 0.017, bevelSize: 0.005,
        bevelThickness: 0.005, bevelSegments: 2 }).rotateX(-PI / 2), metal, aco, 0, h + 0.005);
      const anel = aro(0.145, 0.035).scale(1.45, 1, 0.91);
      por(anel, metal, latao, -0.594, 0.035, -lado * 0.159);
    }
    por(cilindro(0.057, 0.017), metal, latao, 0, 0.0625);
    por(caixa(0.061, 0.003, 0.009, 0.001).rotateY(0.56), metal, nogueira, 0, 0.0725);
  });

  function lapis(x, z, ang, cor) {
    peca('Lápis', x, z, ang, 0.66, 0.045, (por) => {
      const corpo = new THREE.CylinderGeometry(0.033, 0.033, 0.93, 6);
      const y = 0.033 * cos(PI / 6);
      por(corpo.rotateZ(-PI / 2), madeiraLisa, cor, -0.015, y);
      por(new THREE.CylinderGeometry(0.008, 0.033, 0.122, 6).rotateZ(-PI / 2), madeiraLisa, creme, 0.511, y);
      por(new THREE.ConeGeometry(0.008, 0.028, 6).rotateZ(-PI / 2), papel, '#3c3030', 0.586, y);
      por(cilindro(y, 0.076).rotateZ(PI / 2), metal, latao, -0.518, y);
      por(cilindro(0.027, 0.044).rotateZ(PI / 2), linha, '#bc7461', -0.578, y);
    });
  }
  lapis(5.05, 1.89, 1.14, mostarda);
  lapis(-4.4, 3.28, -0.78, petroleo);

  // 90 cm de fita, amostrados por comprimento de arco. A largura é de 2 cm.
  montar(grupo, 'Fita métrica', -0.72, 2.98, 0.19, (por) => {
    const curva = new THREE.CatmullRomCurve3([
      v(-3, 0, 0), v(-2.2, 0, -0.23), v(-1.04, 0, 0.19), v(0, 0, 0.25),
      v(1.47, 0, -0.38), v(2.4, 0, -0.31), v(3, 0, 0.09),
    ]);
    const fator = 6 / curva.getLength();
    const fita = new THREE.BoxGeometry(6, 0.006, 2 / 15, 160);
    const p = fita.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getX(i) / 6 + 0.5;
      const centro = curva.getPointAt(t).multiplyScalar(fator);
      const dir = curva.getTangentAt(t);
      p.setXYZ(i, centro.x - dir.z * p.getZ(i), p.getY(i) + 0.003, centro.z + dir.x * p.getZ(i));
    }
    fita.computeVertexNormals();
    const lona = material('Fita graduada', 0.76, { map: mapa(4096, 96, escala) });
    por(fita, lona, lona.map ? '#ffffff' : mostarda);
    for (const t of [0, 1]) {
      const fim = curva.getPointAt(t).multiplyScalar(fator);
      const dir = curva.getTangentAt(t);
      fim.addScaledVector(dir, t ? -0.022 : 0.022);
      por(caixa(0.044, 0.006, 0.134, 0.003).rotateY(-Math.atan2(dir.z, dir.x)),
        metal, latao, fim.x, 0.009, fim.z);
    }
  });

  function retalho(x, z, ang, w, d, cor, pano) {
    montar(grupo, 'Retalho', x, z, ang, (por) => {
      const molde = new THREE.Shape();
      molde.moveTo(-w / 2, -d / 2);
      for (let i = 1; i <= 36; i++) molde.lineTo(w * (i / 36 - 0.5), -d / 2 + (i % 2) * 0.024);
      molde.lineTo(w / 2, d * 0.13);
      molde.quadraticCurveTo(0.12, d * 0.16, 0.078, d / 2);
      molde.lineTo(-w / 2, d / 2);
      molde.closePath();
      const g = new THREE.ExtrudeGeometry(molde, {
        depth: 0.006, bevelSize: 0.001, bevelThickness: 0.001, bevelSegments: 1,
      }).rotateX(-PI / 2);
      por(g, pano, cor, 0, 0.001);
      for (let i = 0; i < 15; i++) {
        por(cilindro(0.0025, w / 30, 6).rotateZ(PI / 2), linha, creme,
          (i - 7) * w / 16, 0.0105, d / 2 - 0.064);
      }
    });
  }
  retalho(-3.55, -0.93, -0.42, 1.48, 0.93, petroleo, tecido);
  retalho(2.65, -2.63, 0.47, 1.17, 0.68, mostarda, xadrez);
  retalho(3.43, 2.52, -0.63, 1.05, 0.83, tijolo, tecido);

  function fioSolto(cor, pontos) {
    montar(grupo, 'Linha solta', 0, 0, 0, (por) => {
      por(tubo(pontos.map(([x, z]) => v(x, 0.005, z)), 0.005, 96), linha, cor);
    });
  }
  fioSolto(tijolo, [[-3.86, 0.47], [-3, 0.65], [-2.76, 0.38], [-2.77, 0.07],
    [-2.46, 0.06], [-2.51, 0.32], [-2.22, 0.66], [-1.76, 0.56], [-1.45, 0.19]]);
  fioSolto(petroleo, [[1.05, -0.56], [1.73, -0.74], [2.28, -0.4], [2.78, -0.65],
    [3.09, -0.38], [2.66, 0.03], [2.17, 0.12], [2.47, 0.62], [3.14, 0.67]]);
  fioSolto(mostarda, [[-3.48, -3.69], [-3.61, -3.24], [-3.12, -2.96],
    [-2.72, -3.26], [-2.41, -3.17], [-2.49, -2.95]]);

  montar(grupo, 'Tampo', 0, 0, 0, (por) => {
    const tabuas = material('Carvalho', 0.64, {
      map: mapa(3072, 2048, (c, w, h) => madeira(c, w, h, contatos)),
    });
    const largura = 16 / 13;
    for (let i = 0; i < 13; i++) {
      const z = (i - 6) * largura;
      const g = caixa(24, 0.34, largura - 0.005, 0.012);
      const { position, uv } = g.attributes;
      for (let j = 0; j < position.count; j++) {
        uv.setXY(j, position.getX(j) / 24 + 0.5, 0.5 - (position.getZ(j) + z) / 16);
      }
      const tom = new THREE.Color(tabuas.map ? '#fff7ed' : '#cb935c').multiplyScalar(0.8 + rand() * 0.2);
      por(g, tabuas, tom, 0, -0.17, z);
    }
    por(caixa(24, 0.11, 16, 0.031), madeiraLisa, '#553225', 0, -0.395);
  });

  montar(grupo, 'Ateliê', -4.06, -9.45, 0, (por) => {
    const parede = material('Reboco', 0.97);
    por(caixa(48, 24, 0.28, 0.03), parede, '#593932', 4.06, 3, -0.14);
    const luz = mapa(512, 512, (c, w, h) => {
      const ceu = c.createLinearGradient(0, 0, 0, h);
      ceu.addColorStop(0, '#9bbac0');
      ceu.addColorStop(0.65, '#f8e6bf');
      ceu.addColorStop(1, '#c2aa80');
      c.fillStyle = ceu;
      c.fillRect(0, 0, w, h);
      const brilho = c.createRadialGradient(330, 290, 0, 330, 290, 225);
      brilho.addColorStop(0, '#fffde4cf');
      brilho.addColorStop(1, '#fffde400');
      c.fillStyle = brilho;
      c.fillRect(0, 0, w, h);
    });
    const vidro = material('Vidro fosco', 0.63, { emissive: '#ffefd7', emissiveIntensity: 0.65,
      emissiveMap: luz, map: luz });
    por(new THREE.PlaneGeometry(5.2, 5), vidro, '#efe6cf', 0, 3.28, 0.012);
    for (const x of [-2.69, 0, 2.69]) {
      por(caixa(x === 0 ? 0.09 : 0.18, 5, 0.16, 0.02), madeiraLisa, nogueira, x, 3.28, 0.092);
    }
    for (const y of [0.68, 5.88]) {
      por(caixa(5.89, 0.2, 0.38, 0.035), madeiraLisa, mel, 0, y, 0.19);
    }
    for (const x of [-1.3225, 1.3225]) {
      por(caixa(2.555, 0.09, 0.16, 0.018), madeiraLisa, nogueira, x, 3.28, 0.092);
    }
  });

  function desligar() {
    const materiais = new Set();
    const mapas = new Set();
    grupo.traverse((no) => {
      if (!no.isMesh) return;
      no.geometry.dispose();
      materiais.add(no.material);
    });
    for (const m of materiais) {
      if (m.map) mapas.add(m.map);
      m.dispose();
    }
    for (const t of mapas) t.dispose();
    grupo.clear();
    grupo.removeFromParent();
  }
  return { grupo, desligar };
}


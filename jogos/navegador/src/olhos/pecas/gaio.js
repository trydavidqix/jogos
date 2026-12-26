// O gaio: penugem em fios, máscara branca, colar preto e asas azuis. Frente = +z, pés em y = 0, cerca de 0,8 m do bico à cauda.
import { BancoOlhos, hexLin, mistCor, criarRng, criarMatOrganico, criarColetor, malha } from './base.js'
import { geoFios } from './fios.js'
const { sin, cos, max, min, PI, abs } = Math
const AZUL = hexLin(0x2f74cf), CLARO = hexLin(0x7fb7f2), NOITE = hexLin(0x14203a), BRANCO = hexLin(0xf4f1e8), CINZA = hexLin(0xc9ced6), BICO = hexLin(0x1b1d24)
const lerp = (a, b, k) => a + (b - a) * k
export function criarGaio(T) {
  const col = criarColetor(), grupo = new T.Group(), R = criarRng(88), corpo = new T.Group(), cabeca = new T.Group(); grupo.name = 'gaio-azul'; grupo.add(corpo); corpo.add(cabeca)
  const liso = col.m(criarMatOrganico(T, { roughness: .6, ruido: .06, escalaR: 30, chave: 'gaio-l' })), pena = col.m(criarMatOrganico(T, { side: T.DoubleSide, roughness: .7, ruido: .10, escalaR: 26, luzPassa: .3, chave: 'gaio-p' })), olhoM = col.m(new T.MeshStandardMaterial({ color: 0x07060a, roughness: .08 })), brilho = col.m(new T.MeshBasicMaterial({ color: 0xffffff }))
  const poe = (pai, geo, mat, nome) => { const m = malha(T, col.g(geo), mat, nome); pai.add(m); return m }
  // corpo gordo, inclinado
  const linha = [[0, -.045, -.19], [0, -.01, -.11], [0, 0, 0], [0, .02, .09], [0, .055, .15]], raios = [.035, .088, .118, .108, .062], b = new BancoOlhos(); b.addTubo(linha, raios.map((r) => r * .97), 24, () => CINZA); b.addElipsoide(0, .055, .15, .06, .06, .06, () => BRANCO, { segU: 18, segV: 12 }); poe(corpo, b.construirGeo(T), liso, 'gaio-corpo')
  poe(corpo, geoFios(T, linha.slice().reverse(), raios.slice().reverse(), { n: 3600, comp: .042, larg: .0042, abre: .16, sorte: R, cores: [BRANCO], cor: (p, N) => N[1] > .15 ? (R() < .3 ? CLARO : AZUL) : N[1] > -.15 ? (R() < .5 ? CLARO : CINZA) : BRANCO }), pena, 'gaio-penugem')
  // cabeça: máscara branca, risco preto, coroa azul e crista
  const crânio = [[0, 0, -.055], [0, .012, -.02], [0, .012, .03], [0, .002, .068]], rc = [.05, .076, .074, .036], c = new BancoOlhos(); c.addTubo(crânio, rc.map((r) => r * .96), 20, () => BRANCO); c.addElipsoide(0, .002, .068, .035, .035, .02, () => BRANCO, { segU: 14, segV: 8 }); c.addElipsoide(0, 0, -.055, .049, .049, .03, () => AZUL, { segU: 14, segV: 8 })
  c.addTubo([[0, .008, .078], [0, .004, .118], [0, -.012, .158]], [[.021, .020], [.015, .013], [.003, .003]], 12, () => BICO); c.addTubo([[0, -.012, .074], [0, -.014, .108], [0, -.017, .138]], [[.015, .010], [.010, .007], [.002, .002]], 10, () => BICO); poe(cabeca, c.construirGeo(T), liso, 'gaio-cabeca')
  poe(cabeca, geoFios(T, crânio.slice().reverse(), rc.slice().reverse(), { n: 2300, comp: .026, larg: .0030, abre: .14, sorte: R, cores: [BRANCO], cor: (p, N) => N[1] > .42 ? (R() < .25 ? CLARO : AZUL) : p[2] < -.022 && p[2] > -.05 ? NOITE : abs(N[1] - .2) < .11 && p[2] < .062 ? NOITE : BRANCO }), pena, 'gaio-cara')
  const cr = new BancoOlhos(); for (let i = 0; i < 9; i++) { const s = (i - 4) / 4; cr.addPetala(s * .018, .066 - abs(s) * .008, .02 - i % 3 * .022, PI + s * .28, -.75 + (i % 3) * .16, .13 - abs(s) * .025, .032, .004, -.12, AZUL, i % 3 ? CLARO : NOITE, null, 1) } const crista = poe(cabeca, cr.construirGeo(T), pena, 'gaio-crista')
  for (const l of [-1, 1]) { const o = poe(cabeca, new T.SphereGeometry(.0165, 18, 14), olhoM, 'gaio-olho'); o.position.set(l * .0645, .026, .038); const g = poe(cabeca, new T.SphereGeometry(.0048, 8, 6), brilho, 'gaio-brilho'); g.position.set(l * .0775, .034, .046) }
  // asas dobradas e asas abertas
  const dobra = [], aberta = []
  for (const l of [-1, 1]) {
    const w = new BancoOlhos(); for (let i = 0; i < 6; i++) w.addPetala((i - 2.5) * .017, -.002 * i, -.06 - i * .004, PI + (2.5 - i) * .035, 0, .25 - i * .012, .046, .004, .03, NOITE, i % 2 ? AZUL : CLARO, null, 1)
    for (let i = 0; i < 7; i++) w.addPetala((i - 3) * .019, .010, -.015, PI + (3 - i) * .05, 0, .13, .044, .005, .05, AZUL, BRANCO, NOITE, 1); for (let i = 0; i < 8; i++) w.addPetala((i - 3.5) * .017, .020, .045 - abs(i - 3.5) * .006, PI + (3.5 - i) * .06, 0, .095, .040, .005, .08, AZUL, i % 2 ? CLARO : NOITE, null, 1)
    const m = poe(corpo, w.construirGeo(T), pena, 'gaio-asa-dobrada'); m.position.set(l * .112, .035, .045); m.rotation.set(-.10, -l * .10, -l * 1.12, 'YXZ'); dobra.push(m)
    const a = new BancoOlhos(); for (let i = 0; i < 9; i++) { const f = i / 8; a.addPetala(l * (.04 + f * .27), 0, .03 - f * .03, PI - l * f * 1.05, 0, .20 + f * .05, .062, .004, .04, AZUL, i % 2 ? NOITE : BRANCO, null, 1) } for (let i = 0; i < 9; i++) { const f = i / 8; a.addPetala(l * (.02 + f * .27), .010, .05 - f * .02, PI - l * f * .8, 0, .11, .055, .005, .05, AZUL, CLARO, null, 1) } a.addTubo([[0, 0, .03], [l * .16, .012, .06], [l * .31, 0, .035]], [.022, .017, .006], 10, () => AZUL)
    const q = poe(corpo, a.construirGeo(T), pena, 'gaio-asa-aberta'); q.position.set(l * .07, .06, .05); q.visible = false; aberta.push(q)
  }
  const ca = new BancoOlhos(); for (let i = 0; i < 7; i++) { const s = (i - 3) / 3; ca.addPetala(s * .018, .004 - abs(s) * .008, 0, PI - s * .20, .02, .30 - abs(s) * .045, .044, .004, .03, AZUL, i % 2 ? BRANCO : NOITE, NOITE, 1) } const cauda = poe(corpo, ca.construirGeo(T), pena, 'gaio-cauda'); cauda.position.set(0, -.03, -.165)
  const pp = new BancoOlhos(); for (const l of [-1, 1]) { pp.addTubo([[l * .045, .15, -.01], [l * .048, .07, -.025], [l * .05, .012, .005]], [.016, .0075, .007], 8, () => BICO); for (const [dx, dz] of [[-.022, .045], [0, .055], [.022, .045], [0, -.04]]) pp.addTubo([[l * .05, .012, .005], [l * .05 + dx * .6, .014, .005 + dz * .6], [l * .05 + dx, .002, .005 + dz]], [.006, .0055, .002], 6, () => BICO) } const pes = poe(grupo, pp.construirGeo(T), liso, 'gaio-pes')
  let vira = 0
  function atualizar(t = 0, dt = 0, e = {}) {
    const o = max(0, min(1, e.olha ?? .5)), v = e.voa ? 1 : 0, alvo = o > .5 ? .06 * sin(t * 1.9) : 1.0 * sin(t * .9) + .25 * sin(t * 2.7); vira += (alvo - vira) * (1 - Math.exp(-dt * 7))
    corpo.position.y = .235 + v * .02 * sin(t * 26) + .004 * sin(t * 3); corpo.rotation.x = v ? -.05 : lerp(-.42, -.62, o)
    cabeca.position.set(0, lerp(.105, .125, o) - v * .03, lerp(.175, .165, o) + v * .02); cabeca.rotation.set((v ? .1 : lerp(.95, .60, o)) + (o < .5 ? .12 * sin(t * 6) : 0), vira, (1 - o) * .25 * sin(t * 1.3), 'YXZ')
    crista.rotation.x = lerp(-.16, .34, o); cauda.rotation.x = v ? 0 : .22 + .05 * sin(t * 2.3) + (1 - o) * .06 * sin(t * 9)
    pes.visible = !v; dobra.forEach((m) => { m.visible = !v }); aberta.forEach((m, i) => { m.visible = !!v; m.rotation.z = (i ? 1 : -1) * (.15 + .75 * sin(t * 26)) })
  }
  atualizar(); return { grupo, atualizar, desligar: () => col.desligar() }
}

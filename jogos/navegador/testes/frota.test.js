import { describe, it, expect } from 'vitest'
import * as T from 'three'
import { Frota, criarFrota, ORIGENS, PASSO, DIST_ENTRAR } from '../src/veiculos/frota.js'
import { piso as pisoReal, terreno as terrenoReal } from '../src/mapa/relevo.js'
import { construcoes, comCristal, ilhas, leitoCachoeira, partidas } from '../src/mapa/lugares.js'

function rodar(frota, seg, entrada = {}, fps = 60) {
  const dt = 1 / fps
  const passos = Math.round(seg * fps)
  for (let i = 0; i < passos; i++) frota.passo(dt, entrada)
}

function obstaculoMapa(x, z) {
  for (const c of construcoes) {
    if (Math.hypot(x - c.x, z - c.z) < 1.9) return true
  }
  return false
}

describe('Frota — regras puras no mapa (sem Three.js)', () => {
  it('entra e sai de cada veículo em chão firme e para o veículo no lugar', () => {
    const frota = new Frota({ piso: pisoReal, bloqueado: obstaculoMapa, onda: () => 0 })
    expect(frota.ativo).toBeNull()

    for (const id of ['kart', 'barco', 'nave']) {
      const v = frota.obter(id)
      expect(v).toBeDefined()
      // Perto do casco devolve o id (para o barco, testamos a partir da praia do Porto)
      const pontoPerto = id === 'barco'
        ? { x: v.x, y: 0.4, z: v.z - 1.5 }
        : { x: v.x + 0.9, y: v.y, z: v.z }
      expect(frota.perto(pontoPerto)).toBe(id)

      expect(frota.entrar(id)).toBe(v)
      expect(frota.ativo).toBe(v)

      const saida = frota.sair()
      expect(saida, `sair de ${id} deve encontrar chão firme`).not.toBeNull()
      expect(pisoReal(saida.x, saida.z), `saída de ${id} pisável`).not.toBeNull()
      expect(obstaculoMapa(saida.x, saida.z)).toBe(false)
      expect(frota.ativo).toBeNull()
      expect(v.velocidade).toBe(0)
    }

    // Longe de todos devolve null
    expect(frota.perto({ x: 50, y: 0, z: 35 })).toBeNull()
    expect(DIST_ENTRAR).toBe(1.6)
    expect(PASSO).toBeCloseTo(1 / 120, 8)
  })

  it('diz aos motores como está o veículo ativo, e só ele', () => {
    const frota = new Frota({ piso: pisoReal, bloqueado: obstaculoMapa, onda: () => 0 })
    expect(frota.som()).toBeNull()

    frota.entrar('kart')
    expect(frota.som()).toMatchObject({ velocidade: 0, velMax: 8.5, noChao: true, turbo: false })
    rodar(frota, .4, { z: 1, correr: true })
    expect(frota.som(1).velocidade).toBeGreaterThan(1)
    expect(frota.som(1)).toMatchObject({ acelerar: 1, turbo: true })
    frota.sair()

    frota.entrar('nave')
    expect(frota.som().pousada).toBe(true)
    rodar(frota, 1, { z: 1, segurarSalto: true })
    expect(frota.som(1)).toMatchObject({ pousada: false, noChao: false, velMax: 12.5 })

    frota.entrar('barco')
    expect(frota.som()).toMatchObject({ noMar: true, velMax: 7.2 })
  })

  it('sair no mar aberto, a voar alto ou a alta velocidade devolve null', () => {
    // Barco em alto mar (longe da praia)
    const fMar = new Frota({ piso: () => null, bloqueado: () => false, onda: () => 0 })
    fMar.entrar('barco')
    expect(fMar.sair()).toBeNull()
    expect(fMar.ativo?.id).toBe('barco')

    // Kart em alta velocidade
    const fVel = new Frota({ piso: () => 1, bloqueado: () => false, onda: () => 0 })
    fVel.entrar('kart')
    rodar(fVel, 1.0, { z: 1 })
    expect(fVel.ativo.velocidade).toBeGreaterThan(4)
    expect(fVel.sair()).toBeNull()

    // Nave voando alto
    const fAr = new Frota({ piso: () => 2, bloqueado: () => false, onda: () => 0 })
    fAr.entrar('nave')
    rodar(fAr, 1.2, { segurarSalto: true, z: 0.5 })
    expect(fAr.ativo.y).toBeGreaterThan(5)
    expect(fAr.sair()).toBeNull()
  })

  it('kart não cai na água (trava na margem e nunca sai de piso)', () => {
    // Ilha plana de raio 6 m cercada por água
    const pisoIlha = (x, z) => (Math.hypot(x, z) <= 6 ? 1.2 : null)
    const frota = new Frota({ piso: pisoIlha, bloqueado: () => false, onda: () => 0 })
    const kart = frota.entrar('kart')
    kart._fisica.repor(0, 0, 0)
    kart.x = 0; kart.z = 0; kart.y = 1.2; kart.angulo = 0

    // Acelera direto para a borda (+Z) com turbo por 3 segundos
    for (let i = 0; i < 180; i++) {
      frota.passo(1 / 60, { z: 1, correr: true })
      expect(pisoIlha(kart.x, kart.z), `kart entrou na água em z=${kart.z}`).not.toBeNull()
    }
    expect(kart.z).toBeGreaterThan(3)
    expect(pisoIlha(kart.x, kart.z + 0.75)).not.toBeNull()
    // Da margem ainda consegue recuar.
    const margem = kart.z
    for (let i = 0; i < 120; i++) frota.passo(1 / 60, { x: 0, z: -1 })
    expect(kart.z).toBeLessThan(margem - 1)
  })

  it('barco só anda na água e não sobe à terra', () => {
    // Praia para z <= 8, água aberta para z > 8
    const pisoPraia = (_x, z) => (z <= 8 ? 1.0 : null)
    const frota = new Frota({ piso: pisoPraia, bloqueado: () => false, onda: () => 0 })
    const barco = frota.entrar('barco')
    barco._fisica.repor(0, 12, Math.PI) // virado para -Z (direto para a praia!)
    barco.x = 0; barco.z = 12; barco.angulo = Math.PI

    for (let i = 0; i < 180; i++) {
      frota.passo(1 / 60, { z: 1, correr: true })
      expect(pisoPraia(barco.x, barco.z), `barco subiu à terra em z=${barco.z}`).toBeNull()
    }
    expect(barco.z).toBeGreaterThan(8.4)
    expect(barco.z).toBeLessThan(11.5)
  })

  it('nave voa entre 1,5 e 22 m sobre o chão e pousa em sítios planos (nunca sobre água)', () => {
    // Metade norte (z <= 0) é planalto a y=4; metade sul (z > 0) é água
    const pisoMeio = (_x, z) => (z <= 0 ? 4.0 : null)
    const frota = new Frota({ piso: pisoMeio, bloqueado: () => false, onda: () => 0 })
    const nave = frota.entrar('nave')
    nave._fisica.repor(0, -10, Math.PI, 4.0)
    nave._fisica.y = 4.0
    nave.x = 0; nave.z = -10; nave.y = 4.0; nave.angulo = Math.PI; nave.pousada = true

    // Decola e sobe no máximo por 5 segundos -> nunca ultrapassa chão + 22 m (26 m)
    for (let i = 0; i < 300; i++) {
      frota.passo(1 / 60, { segurarSalto: true, z: 0.2 })
      const solo = pisoMeio(nave.x, nave.z) ?? 0
      expect(nave.y).toBeLessThanOrEqual(solo + 22.01)
    }
    expect(nave.y).toBeGreaterThan(20)

    // Desce e pousa no planalto plano (Shift/correr sem acelerar à frente)
    rodar(frota, 5.0, { correr: true, z: 0 })
    expect(nave.pousada).toBe(true)
    expect(nave.y).toBeCloseTo(4.0, 2)
    expect(frota.sair()).not.toBeNull()

    // Sobre o mar (sem chão plano), descer segura no piso de segurança de 1,5 m!
    frota.entrar('nave')
    nave._fisica.repor(0, 15, 0, 6.0)
    nave._fisica.y = 6.0
    nave.x = 0; nave.z = 15; nave.y = 6.0; nave.pousada = false
    rodar(frota, 3.0, { correr: true, z: 0 })
    expect(nave.pousada).toBe(false)
    expect(nave.y).toBeGreaterThanOrEqual(1.49)
    expect(frota.sair()).toBeNull()
  })

  it('nenhum veículo atravessa bloqueado (kart, barco e nave)', () => {
    // Parede sólida bloqueando x em [-3..3], z em [3..5]
    const parede = (x, z) => Math.abs(x) <= 3 && z >= 3 && z <= 5

    // Kart
    const fk = new Frota({ piso: () => 1, bloqueado: parede, onda: () => 0 })
    const k = fk.entrar('kart')
    k._fisica.repor(0, 0, 0); k.x = 0; k.z = 0; k.angulo = 0
    rodar(fk, 2.0, { z: 1, correr: true })
    expect(k.z).toBeLessThan(3.0)

    // Barco
    const fb = new Frota({ piso: () => null, bloqueado: parede, onda: () => 0 })
    const b = fb.entrar('barco')
    b._fisica.repor(0, 0, 0); b.x = 0; b.z = 0; b.angulo = 0
    rodar(fb, 2.0, { z: 1, correr: true })
    expect(b.z).toBeLessThan(3.0)

    // Nave voando
    const fn = new Frota({ piso: () => 1, bloqueado: parede, onda: () => 0 })
    const n = fn.entrar('nave')
    n._fisica.repor(0, 0, 0, 5); n.x = 0; n.z = 0; n.y = 5; n.angulo = 0; n.pousada = false
    rodar(fn, 2.0, { z: 1, correr: true })
    expect(n.z).toBeLessThan(3.0)
  })

  it('simulação em passo fixo 1/120 s dá o mesmo resultado a 30 fps e a 144 fps', () => {
    const simular = (id, fps) => {
      const f = new Frota({
        piso: id === 'barco' ? () => null : () => 2,
        bloqueado: () => false,
        onda: (x, z, t) => 0.04 * Math.sin(x + z + t * 2),
      })
      const v = f.entrar(id)
      const ent = id === 'nave' ? { z: 1, x: 0.4, segurarSalto: true } : { z: 1, x: 0.4, correr: true }
      rodar(f, 1.5, ent, fps)
      return { x: v.x, y: v.y, z: v.z, angulo: v.angulo, vel: v.velocidade }
    }

    for (const id of ['kart', 'barco', 'nave']) {
      const r30 = simular(id, 30)
      const r144 = simular(id, 144)
      expect(r30.x, `${id} x`).toBeCloseTo(r144.x, 4)
      expect(r30.y, `${id} y`).toBeCloseTo(r144.y, 4)
      expect(r30.z, `${id} z`).toBeCloseTo(r144.z, 4)
      expect(r30.angulo, `${id} angulo`).toBeCloseTo(r144.angulo, 4)
      expect(r30.vel, `${id} vel`).toBeCloseTo(r144.vel, 4)
    }
  })

  it('lugares de origem estão livres, planos e seguros com o relevo verdadeiro do mapa', () => {
    const frota = new Frota({ piso: pisoReal, bloqueado: obstaculoMapa, onda: () => 0 })
    const partida = partidas.get('prado')

    // Kart no Porto das Velas: em chão firme, fora da partida (0, 2.4) e longe de construções/cristais
    const kart = frota.obter('kart')
    expect(pisoReal(kart.x, kart.z)).not.toBeNull()
    expect(Math.hypot(kart.x - partida.x, kart.z - partida.z)).toBeGreaterThan(4.0)
    expect(obstaculoMapa(kart.x, kart.z)).toBe(false)
    expect(leitoCachoeira(kart.x, kart.z)).toBe(false)

    // Barco encostado à praia do Porto: na água, mas a <= 2 m de areia pisável
    const barco = frota.obter('barco')
    expect(pisoReal(barco.x, barco.z)).toBeNull()
    expect(terrenoReal(barco.x, barco.z)).toBeLessThanOrEqual(0.08)
    expect(pisoReal(barco.x, barco.z - 1.6)).not.toBeNull()

    // Nave no Alto do Moinho: em chão firme e plano, longe do moinho e cristais
    const nave = frota.obter('nave')
    const hNave = pisoReal(nave.x, nave.z)
    expect(hNave).not.toBeNull()
    expect(hNave).toBeGreaterThan(5.5)
    expect(obstaculoMapa(nave.x, nave.z)).toBe(false)
    for (const idx of comCristal) {
      const [cx, cz] = ilhas[idx]
      expect(Math.hypot(nave.x - cx, nave.z - cz)).toBeGreaterThan(5)
    }

    // repor() devolve cada veículo exatamente à origem
    frota.entrar('kart')
    rodar(frota, 0.5, { z: 1 })
    frota.repor('kart')
    expect(kart.x).toBeCloseTo(ORIGENS.kart.x, 4)
    expect(kart.z).toBeCloseTo(ORIGENS.kart.z, 4)
    expect(kart.velocidade).toBe(0)
  })

  it('criarFrota expõe assento (+Z), câmera por veículo e desliga sem vazar objetos na cena', async () => {
    const cena = new T.Scene()
    const api = await criarFrota(cena, { piso: pisoReal, bloqueado: obstaculoMapa, onda: () => 0 })
    expect(api.frota).toBeInstanceOf(Frota)

    for (const id of ['kart', 'barco', 'nave']) {
      const a = api.assento(id)
      expect(a).toBeInstanceOf(T.Object3D)
      // Assento sem escala herdada e virado para +Z
      expect(a.scale.x).toBe(1)
      expect(a.rotation.y).toBe(0)
      const cam = api.camera(id)
      expect(cam.distancia).toBeGreaterThan(3)
      expect(cam.altura).toBeGreaterThan(1)
      expect(cam.avanco).toBeGreaterThan(1)
    }

    // Câmera longe (> 45 m) não dispara carregamento de GLB e oculta veículos distantes
    const camLonge = new T.PerspectiveCamera()
    camLonge.position.set(120, 10, 120)
    api.atualizar(1 / 60, 1.0, camLonge)

    api.desligar()
    expect(cena.children).toHaveLength(0)
  })
})

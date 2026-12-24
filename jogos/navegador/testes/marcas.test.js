import { readFileSync } from 'node:fs'
import { describe, test, expect } from 'vitest'
import { marcas, marca } from '../src/mapa/marcas.js'
import { catalogoDesvios } from '../src/mapa/desvios.js'

describe('marcas.js • doze marcas em SVG dos desvios S1 a S12', () => {
  test('módulo puro sem DOM nem Three.js', () => {
    const fonte = readFileSync(new URL('../src/mapa/marcas.js', import.meta.url), 'utf8')
    const codigo = fonte.replace(/\/\/.*$/gm, '')
    expect(codigo).not.toMatch(/from\s+['"]three/)
    expect(codigo).not.toMatch(/\b(document|window|localStorage)\b/)
  })

  test('todas as 12 marcas de S1 a S12 existem e batem com catalogoDesvios', () => {
    expect(Object.keys(marcas)).toHaveLength(12)
    for (const item of catalogoDesvios) {
      const svg = marca(item.id)
      expect(svg).toBe(marcas[item.id])
      expect(svg).toContain('viewBox="0 0 120 120"')
      expect(svg).toContain('role="img"')
      expect(svg).toMatch(/<title>[^<]+<\/title>/)
      expect(svg).toContain('var(--tinta,#23414a)')
      expect(svg).toContain('var(--ambar,#e08a2e)')
      expect(Buffer.byteLength(svg, 'utf8')).toBeLessThanOrEqual(4096)

      // Sem scripts, imagens externas, textos, href ou ids
      expect(svg).not.toMatch(/<script|<image|<text|\shref=|\sxlink:href=|\sid=/i)

      // Nenhuma marca revela antes de R8 quem pescou quem nem o título completo
      expect(svg).not.toMatch(/raposa que pescou|pescou o menino|foi ela que pescou|três anos/i)
    }
  })

  test('marca(id) devolve string vazia para ids desconhecidos ou inválidos', () => {
    for (const invalido of ['', 's0', 's13', 'toString', '__proto__', 'constructor', null, undefined, 1, {}]) {
      expect(marca(invalido)).toBe('')
    }
  })
})

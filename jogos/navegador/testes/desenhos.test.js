import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { desenhos, desenho } from '../src/mapa/desenhos.js'

const ILHAS = ['boia', 'remo', 'risco1', 'risco2', 'risco3', 'unha', 'farol', 'farolApagado']
const NOS = ['noApertado', 'noAberto']
const GUARDIOES = ['ficha', 'botas', 'maos', 'porta', 'pegadas', 'astrolabio', 'espelho', 'pata']
const VERSO = ['verso1', 'verso2', 'verso3']
const FIM = ['maoEPata', 'biscoito']
const TODOS = [...ILHAS, ...NOS, ...GUARDIOES, ...VERSO, ...FIM]

describe('desenhos.js — bilhete do Mar de Âmbar', () => {
  it('não importa módulos nem usa DOM', () => {
    const codigo = readFileSync(new URL('../src/mapa/desenhos.js', import.meta.url), 'utf8')
    expect(codigo).not.toMatch(/^\s*import\s/m)
    expect(codigo).not.toMatch(/\b(document|window)\b/)
  })

  it('exporta todos os 23 desenhos pedidos e devolve vazio quando o nome não existe', () => {
    expect(TODOS.length).toBeGreaterThanOrEqual(22)
    for (const nome of TODOS) {
      expect(typeof desenhos[nome], `falta ${nome}`).toBe('string')
      expect(desenho(nome)).toBe(desenhos[nome])
    }
    expect(desenho('naoExiste')).toBe('')
    expect(desenho('toString')).toBe('')
    expect(desenho(null)).toBe('')
  })

  it('cada SVG tem viewBox certo, role="img", <title> em português, <= 6 KB e nenhum elemento proibido', () => {
    for (const nome of TODOS) {
      const s = desenhos[nome]
      expect(s.startsWith('<svg '), `${nome}: inicia com <svg`).toBe(true)
      expect(s.endsWith('</svg>'), `${nome}: termina com </svg>`).toBe(true)

      const vbEsperado = NOS.includes(nome)
        ? '0 0 60 60'
        : VERSO.includes(nome)
          ? '0 0 320 200'
          : '0 0 200 140'
      expect(s, `${nome}: viewBox`).toContain(`viewBox="${vbEsperado}"`)
      expect(s, `${nome}: role="img"`).toContain('role="img"')

      const mTitulo = s.match(/<title>([^<]+)<\/title>/)
      expect(mTitulo, `${nome}: <title>`).not.toBeNull()
      expect(mTitulo[1].trim().length, `${nome}: título não vazio`).toBeGreaterThan(3)

      // Sem elementos ou atributos proibidos
      expect(s, `${nome}: sem <script>`).not.toMatch(/<script\b/i)
      expect(s, `${nome}: sem <image>`).not.toMatch(/<image\b/i)
      expect(s, `${nome}: sem <text>`).not.toMatch(/<text\b/i)
      expect(s, `${nome}: sem <tspan>`).not.toMatch(/<tspan\b/i)
      expect(s, `${nome}: sem href`).not.toMatch(/\b(?:xlink:)?href\s*=/i)
      expect(s, `${nome}: sem id`).not.toMatch(/\bid\s*=/i)

      // Limite de 6 KB por SVG
      expect(Buffer.byteLength(s, 'utf8'), `${nome}: <= 6 KB`).toBeLessThanOrEqual(6 * 1024)
    }
  })

  it('noApertado e noAberto distinguem-se pela forma, não só pela cor', () => {
    const formas = (s) => [...s.matchAll(/\bd="([^"]+)"/g)].map((m) => m[1]).join('|')
    expect(formas(desenhos.noApertado)).not.toBe(formas(desenhos.noAberto))
  })
})

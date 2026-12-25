import { readdirSync, statSync } from 'node:fs'
import { expect, it } from 'vitest'
import { PARTES } from '../src/sons/catalogo.js'

const arquivo = caminho => new URL('../public/mapa/' + caminho, import.meta.url)
const sons = PARTES.flatMap(p => p.sons)

it('as partes estão na ordem da escuta e os cartões são únicos', () => {
  expect(PARTES.map(p => p.id)).toEqual([
    'casa','luta','mar','montarias','fase11','fase12','final','olhos','ilha','reino',
    ...Array.from({ length: 10 }, (_, i) => 'fase' + (i + 1)), 'mapa','armas','veiculos',
  ])
  expect(new Set(sons.map(s => s.id)).size).toBe(sons.length)
  for (const p of PARTES) {
    expect(p.sons.length).toBeGreaterThan(0)
    expect(Array.isArray(p.acoes)).toBe(true)
    for (const s of p.sons) {
      expect(s.id.startsWith(p.id + '-')).toBe(true)
      expect(s.nome.trim() && s.quando.trim()).toBeTruthy()
      expect(['fundo','tocar'].filter(k => k in s),s.id).toHaveLength(1)
      if (s.fundo) expect(Object.keys(s.fundo).length).toBeGreaterThan(0)
      else expect(s.tocar).toBeTypeOf('function')
    }
  }
})

// Exercita inclusive a síntese sem navegador, com amostras reais em memória.
function bancada() {
  const fontes = []
  const param = () => ({ value:1, setValueAtTime(v){ this.value=v }, setTargetAtTime(v){ this.value=v } })
  function no() {
    return {
      gain:param(), playbackRate:param(), frequency:param(), Q:param(), pan:param(),
      connect(out){ return out }, disconnect(){}, stop(){}, start(){ fontes.push(this) },
    }
  }
  const real = { createOscillator:no, createBiquadFilter:no }
  const ctx = {
    state:'running', currentTime:0, sampleRate:48000, destination:{ context:real },
    createGain:no, createStereoPanner:no, createBufferSource:no,
    createBuffer(c,n) {
      const dados = new Float32Array(n)
      return { length:n, getChannelData:() => dados }
    },
  }
  return { fontes, saida:{ ctx, nivel:() => 1 } }
}

it('executa todas as prévias, confere os MP3 e os bancos de síntese', async () => {
  const { fontes, saida } = bancada()
  const usados = new Set()
  for (const p of PARTES) {
    for (const a of p.acoes) expect(statSync(arquivo('acoes/'+a+'.mp3')).size).toBeGreaterThan(0)
    for (const s of p.sons) {
      const nomes = new Set()
      fontes.length = 0
      function registrar(nome, volume, taxa=1) {
        expect(nome,s.id).toMatch(/^[\w-]+$/)
        expect(volume,s.id).toBeGreaterThan(0)
        expect(taxa,s.id).toBeGreaterThan(0)
        nomes.add(nome)
      }
      if (s.fundo) {
        for (const [nome,v] of Object.entries(s.fundo)) registrar(nome,v)
      } else {
        await s.tocar({ tocar:registrar, carregar:async nome => { nomes.add(nome); return null } },saida)
      }
      expect(nomes.size + fontes.length,s.id).toBeGreaterThan(0)
      for (const f of fontes) {
        if (!f.buffer || f.buffer.length===1) continue
        const a = f.buffer.getChannelData(0)
        expect(a.every(Number.isFinite) && a.some(v=>Math.abs(v)>.0001),s.id).toBe(true)
      }
      if (p.id==='veiculos' && !nomes.size) expect(fontes.length,s.id).toBeGreaterThan(4)
      for (const nome of nomes) {
        const pasta = p.acoes.includes(nome) ? 'acoes' : 'sons'
        const caminho = pasta+'/'+nome+'.mp3'
        expect(statSync(arquivo(caminho)).size,s.id).toBeGreaterThan(0)
        usados.add(caminho)
      }
    }
  }
  for (const pasta of ['acoes','sons']) {
    const faltam = readdirSync(arquivo(pasta+'/')).filter(f=>f.endsWith('.mp3') && !usados.has(pasta+'/'+f))
    expect(faltam,pasta).toEqual([])
  }
  console.log(PARTES.map(p => p.id+'='+p.sons.length).join(', '), sons.length, 'prévias,', usados.size, 'MP3 atuais')
})

it('as alternativas são isoladas e somam no máximo 2 MB', () => {
  const novos = new Set()
  for (const [i,p] of PARTES.entries()) for (const { novo } of p.sons) {
    if (!novo) continue
    expect(i).toBeLessThan(9)
    expect(novo.url).toMatch(/^\/mapa\/novos\/[\w-]+\.mp3$/)
    expect(novo.porque.trim()).toBeTruthy()
    expect(novo.volume).toBeGreaterThan(0)
    expect(novo.velocidade).toBeGreaterThan(0)
    novos.add(novo.url.slice('/mapa/'.length))
  }
  let bytes = 0
  for (const caminho of novos) {
    const n = statSync(arquivo(caminho)).size
    expect(n).toBeGreaterThan(0)
    bytes += n
  }
  expect(novos.size).toBeGreaterThan(0)
  expect(novos.size).toBeLessThanOrEqual(24)
  expect(bytes).toBeLessThanOrEqual(2_000_000)
  if (novos.size) expect(readdirSync(arquivo('novos/')).filter(f=>f.endsWith('.mp3')).sort())
    .toEqual([...novos].map(n=>n.slice(6)).sort())
  console.log(novos.size, 'alternativas,', bytes, 'bytes')
})


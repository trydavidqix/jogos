// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { Object3D, Scene } from 'three'
import { padrao, ler } from '../src/conforto/regras.js'
import { lugares } from '../src/mochila/lugares.js'
import { ligarMochila, TECLA } from '../src/mochila/ligar.js'
import { Coleta } from '../src/mochila/regras.js'

const fases = Array.from({length:12}, (_,i) => i+1)
const tecla = code => window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles:true, cancelable:true }))
const abertas = []
afterEach(() => {
  for (const m of abertas.splice(0)) m.liberar()
  document.body.replaceChildren()
  vi.restoreAllMocks()
  localStorage.clear()
})

async function simular(fase, continuar = false) {
  const plano = await import(`../src/fase${fase}/plano.js`)
  const Jogo = (await import(`../src/fase${fase}/jogo.js`))['JogoFase'+fase]
  const apoio = fase <= 6 ? await import(`../src/fase${fase}/ritmo.js`) : await import(`../src/fase${fase}/viagem.js`)
  const jogo = new Jogo(), cena = new Scene(), tela = document.createElement('canvas')
  const guia = new (apoio.Passeio ?? apoio.Viagem)(jogo, { ...padrao(), iniciado:true })
  const save = apoio.SAVE
  const retomou = continuar && apoio.retomar(guia, ler(save))

  guia.tela = ''
  let callbacks
  const painel = { aberto:false, abrir(d){ this.aberto = true;this.d = d },
    atualizar(d){this.d=d}, fechar(){this.aberto=false}, liberar:vi.fn() }
  const pecas = { criar:()=>new Object3D(), brilho:vi.fn(), liberar:vi.fn() }
  const m = await ligarMochila({ fase, jogo, cena, guia, plano, tela, save, retomou }, {
    criarPainelMochila(c) { callbacks=c; return painel },
    carregarItens:async()=>pecas,
  })
  abertas.push(m)
  const passo = () => m.passo(1/60)
  const ir = i => { Object.assign(jogo.mov.pos, lugares(fase,plano)[i]); passo() }
  return { m, retomou, jogo, cena, guia, save, painel, callbacks, passo, ir }
}

it.each(fases)('fase %i • retomada pelo guia real não duplica o item nem altera o inventário', async n => {
  const a = await simular(n)
  if (n <= 5) a.jogo[['argolas','lanternas','miudas','cataventos','conchinhas'][n-1]].add(0)
  a.ir(0); a.passo()
  expect(ler(a.save)?.coletas).toEqual([0])
  expect(a.guia.salvar()).toBe(true)
  a.m.liberar(); abertas.pop()
  const b = await simular(n,true)
  expect(b.retomou).toBe(true)
  b.ir(0)
  expect(b.cena.children[0].visible).toBe(false)
  expect(new Coleta(n).estado().cheia).toBe(1)
  if (n <= 6) {
    b.guia.recomecar()
    b.ir(0)
    expect(new Coleta(n).estado().cheia).toBe(2)
  }
})

it.each([1,2,3,4,5])('fase %i • recarregar antes do primeiro marco não duplica a coleta', async n => {
  const a = await simular(n)
  a.ir(0)
  a.m.liberar(); abertas.pop()
  const b = await simular(n,true)
  expect(b.retomou).toBe(false)
  b.ir(0)
  expect(b.cena.children[0].visible).toBe(false)
  expect(new Coleta(n).estado().cheia).toBe(1)
  b.guia.recomecar()
  b.ir(0)
  expect(new Coleta(n).estado().cheia).toBe(2)
})

it.each(fases)('fase %i • B deixa o quadro chegar à pausa de áudio, sem avançar a fase', async n => {
  const a=await simular(n)
  tecla(TECLA)
  expect(a.passo()).toBe(false)
  expect(a.guia.tela).toBe('mochila')
  a.guia.tempo(1/60)
  expect(a.guia.tela).toBe('mochila')
  tecla('Escape')
  expect(a.guia.tela).toBe('')
})

it('B pausa, fecha com B, Esc e botão, e não desvia as teclas de outros painéis', async () => {
  const a = await simular(1)
  a.ir(0)
  tecla(TECLA)
  expect(a.guia.tela).toBe('mochila')
  a.ir(1)
  expect(a.painel.d.apanhados).toBe(1)
  a.callbacks.aoComer('maca')
  expect(a.painel.d.cheia).toBe(0)
  tecla('Escape')
  expect(a.passo()).toBe(false)
  tecla(TECLA)
  expect(a.painel.d.apanhados).toBe(2)
  a.callbacks.aoGuardar('madeira')
  expect(a.painel.d.noBau).toBe(1)
  a.callbacks.aoFechar()
  expect(a.passo()).toBe(false)
  tecla(TECLA); tecla(TECLA)
  expect(a.passo()).toBe(false)
  a.guia.tela='menu'
  tecla(TECLA)
  expect(a.painel.aberto).toBe(false)
})

it('o terceiro só se revela perto da pista e a mensagem avisa do baú', async () => {
  localStorage.setItem('mochila-v1', JSON.stringify({mochila:{coco:24}}))
  const a=await simular(6)
  a.guia.duracao=0
  a.passo()
  expect(a.cena.children.map(o=>o.visible)).toEqual([true,true,false])
  a.ir(1)
  expect(a.guia.mensagem).toContain('baú')
  a.guia.duracao=0
  Object.assign(a.jogo.mov.pos, {x:1.8,z:11})
  a.passo()
  expect(a.cena.children[2].visible).toBe(true)
  a.ir(2)
  expect(a.cena.children[2].visible).toBe(false)
})

it('atualiza o painel ao voltar da casa ou receber uma mudança de outra aba', async () => {
  const a = await simular(1)
  a.ir(0)
  tecla(TECLA)
  new Coleta(1).comer('maca')
  window.dispatchEvent(new PageTransitionEvent('pageshow', {persisted:true}))
  expect(a.painel.d.itens).toEqual([])
  new Coleta(3).apanhar(1)
  window.dispatchEvent(new StorageEvent('storage', {key:'armas-v1'}))
  expect(a.painel.d.itens).toMatchObject([{tipo:'peixe',quantos:1}])
  expect(a.painel.d.apanhados).toBe(1)
})

it('com gravação bloqueada dá para apanhar, guardar e continuar', async () => {
  vi.spyOn(Storage.prototype,'getItem').mockImplementation(() => { throw Error() })
  vi.spyOn(Storage.prototype,'setItem').mockImplementation(() => { throw Error() })
  const a = await simular(12,true)
  a.ir(0); a.ir(0)
  tecla(TECLA)
  expect(a.painel.d.cheia).toBe(1)
  a.callbacks.aoGuardar('madeira')
  expect(a.painel.d.noBau).toBe(1)
  tecla('Escape')
  expect(a.passo()).toBe(false)
})

it('o último salvamento na saída da página preserva a coleta', async () => {
  const a = await simular(1)
  a.ir(0)
  window.addEventListener('pagehide',()=>a.guia.salvar(), {once:true})
  window.dispatchEvent(new PageTransitionEvent('pagehide'))
  abertas.pop()
  expect(ler(a.save).coletas).toEqual([0])
})

it('nenhuma fase ou comando comum reserva a tecla da mochila', () => {
  for (const pasta of [...fases.map(n=>'fase'+n),'conforto','heroi','batalha']) {
    const dir = 'src/'+pasta
    for (const nome of readdirSync(dir,{recursive:true}).filter(n=>n.endsWith('.js'))) {
      const texto=readFileSync(dir+'/'+nome,'utf8')
      expect(texto.includes(TECLA),dir+'/'+nome).toBe(false)
      expect(/\.key(?:\.toLowerCase\(\))?\s*===?\s*['"]b['"]/i.test(texto),dir+'/'+nome).toBe(false)
    }
    if (pasta.startsWith('fase')) {
      const pagina=readFileSync(dir+'/pagina.js','utf8')
      expect(pagina).toContain('await ligarMochila({ fase: '+pasta.slice(4)+',')
      expect(pagina).toContain('if (mochila.passo(dt)) return')
    }
  }
})

it('todos os sons usados existem no acervo aprovado', () => {
  const nomes = [...readFileSync('src/mochila/sons.js','utf8').matchAll(/\['([^']+)', \./g)]
  expect(nomes).toHaveLength(4)
  for(const [,nome] of nomes) expect(existsSync('public/mapa/sons/'+nome+'.mp3')).toBe(true)
})

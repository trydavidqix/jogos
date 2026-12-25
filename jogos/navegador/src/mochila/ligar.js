import { comando } from '../sistemas/comando.js'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { ler, gravar } from '../conforto/regras.js'
import { lugares } from './lugares.js'
import { CHAVE_STORAGE } from '../armas/inventario.js'
import { SAVE_MOCHILA } from '../casa/regras.js'
import { Coleta } from './regras.js'
import { sonsMochila } from './sons.js'

export const TECLA = 'KeyB'
const modulos = import.meta.glob('./p*.js')

// A cena e o painel são entregues juntos. Sem uma das peças, a fase
// continua jogável e não recolhe objetos invisíveis.
async function carregar() {
  if (!modulos['./painel.js'] || !modulos['./pecas.js']) return
  const [painel, pecas] = await Promise.all([modulos['./painel.js'](), modulos['./pecas.js']()])
  return { criarPainelMochila: painel.criarPainelMochila, carregarItens: pecas.carregarItens }
}

export async function ligarMochila({ fase, cena, jogo, plano, guia, tela, save, retomou }, partes = null) {
  partes ??= await carregar()
  if (!partes) return { passo: dt => comando(dt, jogo, guia) }
  const pecas = await partes.carregarItens(T, GLTFLoader)
  // Nas primeiras cinco fases, até o primeiro marco, retomar() ignora a
  // posição inicial. Um item recolhido antes desse marco ainda é da partida.
  const dados = ler(save)
  const inicio = fase <= 5 && guia.p.iniciado && dados?.feitos?.length === 0 &&
    ['x', 'y', 'z', 'rumo'].every(k => Number.isFinite(dados.pos?.[k]))
  const coleta = new Coleta(fase, { apanhados: retomou || inicio ? dados?.coletas : [] })
  const pontos = lugares(fase, plano)
  for (const p of pontos) {
    const o = p.objeto = pecas.criar(p.tipo)
    o.position.set(p.x, p.y + .22, p.z)
    o.visible = false
    cena.add(o)
  }

  const sons = sonsMochila(guia.p)
  const raiz = document.createElement('div')
  document.body.append(raiz)
  const avisos = []
  let tempo = 0, feitos = jogo.feitos, pista = false
  function fechar() {
    if (guia.tela === 'mochila') guia.tela = ''
    if (painel.aberto) painel.fechar()
    tela.focus()
    // Equilibra o blur da abertura para a leitura do controle voltar com o jogo.
    if (document.hasFocus()) window.dispatchEvent(new Event('focus'))
  }
  function mudar(acao, tipo) {
    if (!painel.aberto || !coleta[acao](tipo)) return
    sons.tocar(acao)
    if (!avisos.length) avisos.push(acao === 'comer' ? 'Hum! Que delícia!' : 'Guardado no baú de casa!')
    painel.atualizar(coleta.estado())
  }
  const painel = partes.criarPainelMochila({
    raiz, aoFechar: fechar, aoComer: t => mudar('comer', t), aoGuardar: t => mudar('guardar', t),
  })

  // A casa pode ter usado ingredientes em outra aba ou durante a visita
  // anterior, com esta fase preservada pelo navegador.
  function sincronizar(e) {
    if (e.type === 'pageshow' && !e.persisted) return
    if (e.key && e.key !== SAVE_MOCHILA && e.key !== CHAVE_STORAGE) return
    if (!e.key || e.key === SAVE_MOCHILA) coleta.bolsa.carregar()
    if (!e.key || e.key === CHAVE_STORAGE) coleta.bolsa.armas.carregar()
    if (painel.aberto) painel.atualizar(coleta.estado())
  }
  window.addEventListener('storage', sincronizar)
  window.addEventListener('pageshow', sincronizar)

  // Nas fases com reinício local, um novo conjunto de feitos marca a nova
  // partida. Repor no último apoio, abrir o menu ou morrer não troca esse conjunto.
  function conferirPartida() {
    if (feitos === jogo.feitos) return
    feitos = jogo.feitos
    coleta.reiniciar()
    avisos.length = 0
    pista = false
    for (const p of pontos) p.revelado = false
  }

  // Os guias reescrevem o checkpoint inteiro (também no pagehide).
  // Anexamos só os índices à mesma chave, sem guardar outra cópia da mochila.
  const salvar = guia.salvar
  guia.salvar = function () {
    conferirPartida()
    const ok = salvar.call(guia)
    if (!ok || jogo.terminada || !coleta.apanhados.size) return ok
    const d = ler(save)
    return !!d && gravar(save, { ...d, coletas: [...coleta.apanhados] })
  }

  function tecla(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || (guia.tela && !painel.aberto)) return
    if (e.code === TECLA || (painel.aberto && e.code === 'Escape')) {
      e.stopImmediatePropagation()
      e.preventDefault()
      if (e.repeat) return
      if (painel.aberto) return fechar()
      if (jogo.terminada || e.target.matches?.('input,textarea,select')) return
      if (document.pointerLockElement) document.exitPointerLock()
      window.dispatchEvent(new Event('blur'))
      painel.abrir(coleta.estado())
      guia.tela = 'mochila'
      sons.tocar('abrir')
    } else if (painel.aberto && (e.code === 'KeyO' || !(e.target instanceof Node && raiz.contains(e.target)))) {
      e.stopImmediatePropagation()
    }
  }
  // Botões recebem Tab, Enter e Espaço, mas a fase não recebe esses comandos.
  function bloquear(e) { if (painel.aberto) e.stopImmediatePropagation() }
  window.addEventListener('keydown', tecla, true)
  window.addEventListener('keydown', bloquear)

  function passo(dt) {
    if (comando(dt, jogo, guia)) return true
    // A pausa normal da fase também reduz o fundo, os motores e o vento.
    if (guia.tela) return false
    conferirPartida()
    tempo += dt
    const pos = jogo.mov.pos
    for (const p of pontos) {
      const o = p.objeto
      o.visible = !jogo.terminada && jogo.modo === p.modo && !coleta.apanhados.has(p.id)
      if (!o.visible) continue
      const d = Math.hypot(pos.x - p.x, pos.z - p.z, pos.y - p.y)
      if (p.pista && !p.revelado) {
        if (!pista && d < 14 && d > 1.65 && !avisos.length && !(guia.duracao > 0)) {
          avisos.push(p.pista)
          pista = true
        }
        if (d > 1.65) { o.visible = false; continue }
        p.revelado = true
      }
      pecas.brilho(o, tempo, d < 2)
      if (d < .82) {
        const item = coleta.apanhar(p.id)
        o.visible = false
        avisos.push(item.texto + '  ·  B Mochila')
        sons.tocar(item.bau ? 'guardar' : 'pegar')
        guia.salvar()
      }
    }
    if (avisos.length && !(guia.duracao > 0) && !jogo.emCombate) {
      guia.mensagem = avisos.shift()
      guia.duracao = 3.6
    }
    return false
  }

  function liberar(aoSair = false) {
    window.removeEventListener('keydown', tecla, true)
    window.removeEventListener('keydown', bloquear)
    window.removeEventListener('pagehide', sair)
    window.removeEventListener('storage', sincronizar)
    window.removeEventListener('pageshow', sincronizar)
    // O guia ainda grava no mesmo pagehide, depois deste ouvinte.
    if (!aoSair) guia.salvar = salvar
    for (const p of pontos) cena.remove(p.objeto)
    if (guia.tela === 'mochila') guia.tela = ''
    painel.liberar()
    raiz.remove()
    pecas.liberar()
    sons.desligar()
  }
  function sair(e) { if (!e.persisted) liberar(true) }
  window.addEventListener('pagehide', sair)
  return { passo, liberar }
}

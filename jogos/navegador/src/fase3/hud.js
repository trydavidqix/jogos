// Ecrã e sons da fase 3. Mesma linguagem das fases 1 e 2.
import '../fase1/hud.css'
import { criarMistura } from '../sistemas/mistura.js'
import { MIUDAS, PEROLA_NACAR, SALA, suave } from './plano.js'

const { PI, sin, cos, min, max, hypot, atan2, ceil } = Math
const boia = `<svg class="f1-boia" viewBox="0 0 74 84" fill="none" aria-hidden="true"><g transform="rotate(19 36 42)" stroke="#452e23" stroke-width="1.6"><path d="M37 -4q-9 10 0 20"/><circle cx="37" cy="18" r="3"/><rect x="34" y="21" width="6" height="56" rx="3" fill="#c16837"/><path fill="#fff3cd" d="M15 48a22 22 0 0 0 44 0L37 40Z"/><path fill="#dd5233" d="M15 48a22 22 0 0 1 44 0q-20 8-44 0Z"/><path stroke="#ffb16d" stroke-width="4" stroke-linecap="round" d="M23 41q2-6 8-8"/><path d="M19 54q17 7 36 0" stroke="#dcaa73"/><g stroke="#f8ac61" fill="#502d22"><ellipse cx="38" cy="42" rx="3.3" ry="5"/><ellipse cx="49" cy="40" rx="3.1" ry="4.7"/></g></g></svg>`
const falas = {
  inicio: ['O menino, para a raposa', 'Me espera lá em cima.'], nacar: ['O menino', 'Um. Tô aqui.'], fogo: ['O menino', 'Dois. Tô segurando. Mas ela é fria…'], portao: ['Inscrição', 'Quem traz as duas pode entrar.'],
  ar: ['O menino', 'Dá pra respirar aqui dentro!'], bomba: ['O menino', 'Tem um desenho debaixo dessa sujeira.'], raia: ['O menino', 'Ela acordou. Está fazendo um círculo.'], fim: ['Inscrição', 'Três. Pode soltar.'], voltar: ['O menino', 'Tudo bem. Eu começo de novo.'],
}
const mosaicos = ['Uma escuna, na noite da tempestade.', 'O farol deu a luz dele pra uma rede.', 'A raia no meio. E oito em volta, segurando.'], pulsos = ['', 'Uma volta. O anel espera.', 'Duas voltas. Ainda falta uma.', 'Três. A água abre caminho.']

function dica(j, o, d) {
  const m = j.mov; if (j.terminada || j.retorno) return ''
  if (j.modo === 'jato') return j.jato ? '' : 'Segure o botão do rato ou F  Lavar     ·     Mire com o rato'
  if (j.juntoBomba) return 'F  Pegar a mangueira'
  if (j.modo === 'altar') return j.altar.voltas < 3 ? 'F na faixa dourada. Espere a próxima volta.' : ''
  if (j.tempo < 10) return 'WASD  Nadar   ·   Espaço  Subir   ·   Q  Descer   ·   Shift  Rápido'
  if (o.id === 'nacar' && hypot(PEROLA_NACAR.x - m.pos.x, PEROLA_NACAR.z - m.pos.z) < 5 && j.concha < .5) return 'Espere a concha abrir'
  if (m.nadando && d < 5 && o.ny - m.pos.y > 1.2) return 'Espaço  Subir'
  if (m.nadando && d < 5 && m.pos.y - o.ny > 1.2) return 'Q  Descer'
  return ''
}
const arco = (a, b, r) => { const p = (t) => `${50 + r * sin(t)} ${50 - r * cos(t)}`; return `M${p(a)}A${r} ${r} 0 ${b - a > PI ? 1 : 0} 1 ${p(b)}` }

export function criarHud(raiz) {
  const el = document.createElement('div'); el.className = 'f1-guia f1-mordida'
  el.innerHTML = `<style>
    .f3-quadros{position:absolute;right:26px;top:24px;display:flex;gap:10px} .f3-quadros i{display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:conic-gradient(#f0bd52 var(--q),#18262ab8 0);box-shadow:0 2px 8px #0006} .f3-quadros i::after{content:attr(data-n);display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#18323a;color:#ffe3a4;font:600 13px system-ui} .f3-quadros i.ok::after{background:#f0bd52;color:#3a2410}
    .f3-mira{position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px;border:2px solid #fff3cfcc;border-radius:50%;box-shadow:0 0 0 1px #0005,inset 0 0 0 1px #0005} .f3-mira::after{content:"";position:absolute;inset:9px;border-radius:50%;background:#ffd27a}
    .f3-anel{position:absolute;right:7%;bottom:12%;width:230px;height:230px;filter:drop-shadow(0 3px 10px #0007)} .f3-perolas{position:absolute;left:26px;top:24px;display:flex;gap:9px} .f3-perolas b{width:26px;height:26px;border-radius:50%;background:#18262a99;border:2px solid #ffffff3a} .f3-perolas b.n{background:radial-gradient(circle at 35% 30%,#fff,#d9e6f2 45%,#a9b8dd)} .f3-perolas b.f{background:radial-gradient(circle at 35% 30%,#ffe2a0,#ff8a3a 50%,#a8300f)}</style>
    <div class="f1-rosa"><div class="f1-missao"><strong></strong><span></span></div><div class="f1-fio"><i></i><b></b></div></div>
    <div class="f3-perolas"><b></b><b></b></div><div class="f3-quadros" hidden><i data-n="1"></i><i data-n="2"></i><i data-n="3"></i></div><div class="f3-mira" hidden></div>
    <svg class="f3-anel" viewBox="0 0 100 100" hidden fill="none"><circle cx="50" cy="50" r="38" stroke="#13262ccc" stroke-width="13"/><circle cx="50" cy="50" r="38" stroke="#ffffff30" stroke-width="1"/><path class="faixa" stroke="#f0bd52" stroke-width="9"/><path class="agulha" stroke="#fff" stroke-width="3" stroke-linecap="round" d="M50 20V4"/><g class="tres" stroke="#ffe3a4" stroke-width="1.6"><circle cx="38" cy="50" r="4"/><circle cx="50" cy="50" r="4"/><circle cx="62" cy="50" r="4"/></g></svg>
    <div class="f1-papel" role="status" hidden>${boia}<div><small></small><p></p></div></div><div class="f1-teclas" hidden></div>
    <section class="f1-fim" hidden>${boia}<small>Santuário da Guardiã</small><h2>Três. A água abre caminho.</h2><p>A raia leva você para cima… até a Enseada da Lua.</p><p></p><button type="button">Jogar de novo</button></section>
    <div aria-hidden="true" style="position:absolute;inset:0;background:#0b3440;opacity:0"></div>`
  raiz.append(el); const $ = (s) => el.querySelector(s), escrever = (n, t) => { if (n.textContent !== t) n.textContent = t }
  const fim = $('.f1-fim'), rosa = $('.f1-rosa'), papel = $('.f1-papel'), teclas = $('.f1-teclas'), meta = $('strong'), metros = $('.f1-missao span'), agulha = $('.f1-fio b'), linha = $('.f1-fio i'), quadros = $('.f3-quadros'), mira = $('.f3-mira'), anel = $('.f3-anel'), bolas = [...el.querySelectorAll('.f3-perolas b')], tres = [...anel.querySelectorAll('.tres circle')], cortina = el.lastElementChild, sons = audioDaPagina()
  let atual, desligar, resta = 0, parado = 0; $('button').onclick = () => atual.reiniciar()
  function mostrar({ tipo, indice, certo }) { let f = falas[tipo]; if (tipo === 'mosaico') f = ['O mosaico', mosaicos[indice]]; if (tipo === 'pulso') f = certo && indice < 3 ? ['Inscrição', pulsos[indice]] : null; if (!f) return; escrever(papel.querySelector('small'), f[0]); escrever(papel.querySelector('p'), f[1]); resta = tipo === 'voltar' ? 2.8 : 6 }
  return {
    atualizar(j, dt, az = 0) {
      if (atual !== j) { desligar?.(); atual = j; desligar = j.ouvir(mostrar); mostrar({ tipo: 'inicio' }) }
      sons.atualizar(j, dt); cortina.style.opacity = suave(0, .19, min(j.retorno, .46 - j.retorno)); if (j.terminada && fim.hidden) escrever($('.f1-fim p:last-of-type'), j.miudas.size ? `Pérolas miúdas  ·  ${j.miudas.size}/${MIUDAS.length}` : '')
      fim.hidden = !j.terminada; rosa.hidden = j.terminada; resta -= dt; papel.hidden = j.terminada || resta <= 0
      const p = j.mov.pos, o = j.objetivo, d = hypot(o.x - p.x, o.y - p.y, o.z - p.z), q = atan2(o.x - p.x, p.z - o.z) + az, a = atan2(sin(q), cos(q)); agulha.style.left = 50 + 46 * max(-1, min(1, a / (PI * .56))) + '%'; agulha.style.transform = `translateX(-50%) rotate(${a}rad)`; linha.style.backgroundPositionX = az * 54 + 'px'; escrever(meta, o.texto); escrever(metros, ceil(d) + ' m')
      bolas[0].className = j.perolas.has('nacar') ? 'n' : ''; bolas[1].className = j.perolas.has('fogo') ? 'f' : ''
      quadros.hidden = j.terminada || !(j.feitos.has('ar') || p.z < SALA.z0) || j.altar.ativo; if (!quadros.hidden) j.mascaras.forEach((m, i) => { const n = quadros.children[i], k = min(1, m.progresso / .86); n.style.setProperty('--q', k * 360 + 'deg'); n.className = m.limpa ? 'ok' : '' }); mira.hidden = j.modo !== 'jato'
      const al = j.altar; anel.toggleAttribute('hidden', j.modo !== 'altar' || j.terminada); anel.style.display = j.modo !== 'altar' || j.terminada ? 'none' : ''
      if (j.modo === 'altar') { anel.querySelector('.faixa').setAttribute('d', arco(al.faixa[0], al.faixa[1], 38)); anel.querySelector('.agulha').setAttribute('transform', `rotate(${al.angulo * 180 / PI} 50 50)`); anel.querySelector('.agulha').setAttribute('stroke', al.trava ? '#e8664a' : '#fff'); tres.forEach((c, i) => c.setAttribute('fill', i < al.voltas ? '#f0bd52' : 'none')) }
      parado = j.mov.velocidade < .08 && !j.jato && j.modo !== 'altar' ? parado + dt : 0; const t = dica(j, o, hypot(o.x - p.x, o.z - p.z)) || (parado > 9 ? 'R  Voltar à margem segura' : ''); teclas.hidden = j.terminada || !t; escrever(teclas, t)
    },
    desligar() { desligar?.(); sons.desligar(); el.remove() },
  }
}

const acoes = ['expedition-complete', 'fall-return', 'ui-click', 'underwater-dive', 'surface-emerge', 'water-entry']
const preparar = ['mergulho', 'abismo', 'templo', 'riacho', 'bracada', 'perola', 'medusa', 'bronze', 'pedra', 'pulo',
  'jato', 'lodo', 'mosaico', 'portao', 'bolhas', 'raia-altar', ...acoes]

export function criarSonsFase3(mistura) {
  let atual, desligar, braco = 0, passo = 0, lado = 1, cada = 0, saltos = 0
  let jorrando = false, alvo = -1, removido = 0, espera = 0, sopro = 0, vez = 0
  const limpo = []
  function bolhas(volume) {
    mistura.tocar('bolhas', volume, .92 + .07 * (vez++ % 4))
    sopro = 2.8 + .6 * (vez % 3)
  }
  function efeito({ tipo, indice, certo }) {
    switch (tipo) {
      case 'inicio':
        braco = passo = cada = saltos = removido = espera = vez = 0
        limpo.length = 0
        alvo = -1
        sopro = 1.3
        mistura.tocar('underwater-dive', .5)
        break
      case 'nacar': mistura.tocar('perola', .8); break
      case 'fogo': mistura.tocar('perola', .8, .82); break
      case 'medusa': mistura.tocar('medusa', .5, 1 + (indice % 3) * .08); bolhas(.21); break
      case 'portao': mistura.tocar('portao', .63); break
      case 'ar': mistura.tocar('surface-emerge', .5); break
      case 'agua': mistura.tocar('water-entry', .45); bolhas(.29); break
      case 'bomba': mistura.tocar('ui-click', .32); bolhas(.31); break
      case 'mosaico': mistura.tocar('mosaico', .62, .96 + indice * .06); break
      case 'raia': mistura.tocar('raia-altar', .64); break
      case 'pulso': certo ? mistura.tocar('bronze', .5, 1 + indice * .12) : mistura.tocar('pedra', .35, .8); break
      case 'miuda': bolhas(.4); mistura.tocar('perola', .33, 1.1 + (indice % 4) * .06); break
      case 'voltar': mistura.tocar('fall-return', .36); break
      case 'fim': mistura.tocar('expedition-complete', .5); break
    }
  }

  // Só a área nova faz barulho. Acertar uma parte limpa mantém apenas a água.
  function lavar(j, dt) {
    espera = max(0, espera - dt)
    const i = j.jato?.mosaico ?? -1
    if (i !== alvo) { alvo = i; removido = 0 }
    if (i < 0) return
    const agora = j.mascaras[i].progresso
    const saiu = agora - (limpo[i] ?? 0)
    removido += max(0, saiu)
    limpo[i] = agora
    if (saiu > 0 && agora < 1 && removido >= .043 && !espera) {
      mistura.tocar('lodo', .43, .9 + .08 * (vez++ % 4), ((j.jato.u ?? .5) - .5) * .5)
      removido = 0
      espera = .32
    }
  }

  return {
    atualizar(j, dt) {
      const m = j.mov, p = m.pos
      if (atual !== j) {
        desligar?.(); atual = j; desligar = j.ouvir(efeito)
        efeito({ tipo: 'inicio' })
      }
      lavar(j, dt)
      const aberto = !!j.jato
      if ((cada -= dt) <= 0 || aberto !== jorrando) {
        cada = .09
        const seco = p.z < SALA.z0 ? 1 : 0, fenda = suave(6, -8, p.z) * (1 - seco)
        mistura.ajustar({
          mergulho: m.nadando ? .5 * (1 - .7 * fenda) : 0, abismo: .42 * fenda,
          templo: .4 * seco, riacho: .12 * seco, jato: aberto ? .45 : 0
        }, aberto !== jorrando)
        jorrando = aberto
      }
      if (m.nadando) {
        if (!j.retorno && (sopro -= dt * (m.velocidade > 3.6 ? 1.6 : 1)) <= 0) bolhas(.14)
        braco += min(.05, dt) * (m.velocidade > .5 ? .35 + m.velocidade * .17 : 0)
        if (braco > 1) { braco = 0; mistura.tocar('bracada', .26, .92 + .1 * Math.random()) }
      } else if (m.noChao) {
        if (m.saltos > saltos) mistura.tocar('pulo', .35)
        passo = m.velocidade < .12 ? 0 : passo + min(.05, dt) * m.velocidade / (.5 + .105 * m.velocidade)
        if (passo >= 1) { passo = 0; lado = -lado; mistura.tocar('pedra', .28, 1 + .04 * lado, lado * .08) }
      }
      saltos = m.saltos
    },
    desligar() { desligar?.(); mistura.ajustar({}) },
  }
}
function audioDaPagina() {
  let ctx, som, ultimo
  const ativar = () => { if (!window.AudioContext || document.hidden) return; if (!ctx) { try { ctx = new AudioContext() } catch { return } const mistura = criarMistura(ctx, (url) => { const n = url.split('/').pop().slice(0, -4); return fetch(acoes.includes(n) ? '/mapa/acoes/' + n + '.mp3' : url) }); som = criarSonsFase3(mistura); if (ultimo) som.atualizar(ultimo, 0); for (const n of preparar) mistura.carregar(n) } if (ctx.state === 'suspended') ctx.resume().catch(() => {}) }
  const ver = () => { if (ctx) document.hidden ? ctx.suspend().catch(() => {}) : ativar() }
  addEventListener('keydown', ativar); addEventListener('pointerdown', ativar); document.addEventListener('visibilitychange', ver)
  return { atualizar(j, dt) { ultimo = j; som?.atualizar(j, dt) }, desligar() { removeEventListener('keydown', ativar); removeEventListener('pointerdown', ativar); document.removeEventListener('visibilitychange', ver); som?.desligar(); ctx?.close().catch(() => {}) } }
}

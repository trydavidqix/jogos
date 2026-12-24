/* Controles de toque PROVISÓRIOS.
   Só reproduzem as teclas que o jogo de navegador já lê.
   O design ainda não definiu o esquema de toque. */
(function () {
  if (window.__toqueProvisorio) return;
  window.__toqueProvisorio = true;
  document.body.classList.add('ios-toque');

  const TECLAS = {
    KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd',
    ShiftLeft: 'Shift', Space: ' ', KeyC: 'c', KeyQ: 'q', KeyG: 'g',
    KeyF: 'f', KeyJ: 'j', KeyK: 'k', KeyM: 'm', KeyB: 'b', KeyT: 't',
    KeyV: 'v', KeyH: 'h', KeyN: 'n', KeyR: 'r', KeyX: 'x', KeyZ: 'z', KeyU: 'u',
    Digit1: '1', Digit2: '2', Digit3: '3', Escape: 'Escape',
  };
  const premidas = new Set();
  const entregues = new Set();
  let audioPronto = false;

  function menuCampanhaAberto() {
    const rotas = document.getElementById('rotas');
    return !!(rotas && !rotas.hidden);
  }

  function campoBloqueia(el) {
    return !!(el && typeof el.matches === 'function' && el.matches('input, select, button, textarea'));
  }

  function libertarCampo() {
    if (menuCampanhaAberto()) return;
    const ativo = document.activeElement;
    if (!campoBloqueia(ativo)) return;
    if (typeof ativo.blur === 'function') ativo.blur();
  }

  function tecladoBloqueado() {
    return campoBloqueia(document.activeElement);
  }

  function jogoPronto() {
    const aviso = document.getElementById('aviso');
    return !aviso || aviso.hidden;
  }

  function marcarEntregue(code) {
    // O aviso só some depois de o jogo registar o teclado. Antes disso o
    // keydown perde-se, e marcar a tecla como entregue impede o reenvio.
    if (jogoPronto() && !tecladoBloqueado()) entregues.add(code);
  }

  function enviar(tipo, code, repetir) {
    if (tipo === 'keydown') libertarCampo();
    window.dispatchEvent(new KeyboardEvent(tipo, {
      key: TECLAS[code] || code,
      code,
      repeat: !!repetir,
      bubbles: true,
      cancelable: true,
    }));
  }

  function apertar(code) {
    if (premidas.has(code)) return;
    premidas.add(code);
    enviar('keydown', code, false);
    marcarEntregue(code);
  }

  function soltar(code) {
    if (!premidas.has(code)) return;
    premidas.delete(code);
    entregues.delete(code);
    enviar('keyup', code, false);
  }

  function toqueCurto(code) {
    apertar(code);
    soltar(code);
  }

  function reenviarPremidas() {
    libertarCampo();
    // Só reenvia teclas que o jogo ainda não recebeu. Um keydown novo de KeyQ
    // conta como arrancada na fase forte; repetir a tecla já entregue não.
    Array.from(premidas).forEach(function (code) {
      if (entregues.has(code)) return;
      enviar('keydown', code, false);
      marcarEntregue(code);
    });
  }

  function soltarFoco() {
    libertarCampo();
  }

  function desbloquearAudio() {
    if (audioPronto) return;
    audioPronto = true;
    try {
      const audio = new Audio();
      audio.muted = true;
      const p = audio.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx();
        if (ctx.state === 'suspended') ctx.resume();
      }
    } catch (e) {}
  }

  const raiz = document.createElement('div');
  raiz.id = 'toque-provisorio';
  raiz.setAttribute('aria-label', 'Controles de toque provisórios');
  raiz.innerHTML =
    '<div id="toque-aviso">Toque provisório</div>' +
    '<div id="toque-stick" role="application" aria-label="Mover"><div id="toque-knob"></div></div>' +
    '<div id="toque-acoes"></div>' +
    '<div id="toque-mais" hidden></div>';
  document.body.appendChild(raiz);

  const acoes = raiz.querySelector('#toque-acoes');
  const mais = raiz.querySelector('#toque-mais');

  function botao(pai, rotulo, code, modo) {
    const b = document.createElement('button');
    b.type = 'button';
    b.tabIndex = -1;
    b.textContent = rotulo;
    b.dataset.code = code;
    let ativo = false;
    let ponteiro = null;
    function baixo(ev) {
      ev.preventDefault();
      ev.stopPropagation();
      desbloquearAudio();
      soltarFoco();
      b.classList.add('premido');
      if (modo === 'segurar') {
        if (ponteiro !== null) return;
        ponteiro = ev.pointerId;
        ativo = true;
        try { b.setPointerCapture(ev.pointerId); } catch (e) {}
        apertar(code);
      } else {
        toqueCurto(code);
      }
      soltarFoco();
      reenviarPremidas();
    }
    function cima(ev) {
      if (modo === 'segurar') {
        if (ponteiro === null || (ev && ev.pointerId !== ponteiro)) return;
      } else if (ev && ev.currentTarget === window) {
        return;
      }
      if (ev) {
        ev.preventDefault();
        ev.stopPropagation();
      }
      b.classList.remove('premido');
      if (ativo) {
        ativo = false;
        ponteiro = null;
        soltar(code);
      }
      soltarFoco();
    }
    b.addEventListener('pointerdown', baixo);
    b.addEventListener('pointerup', cima);
    b.addEventListener('pointercancel', cima);
    if (modo === 'segurar') {
      window.addEventListener('pointerup', cima);
      window.addEventListener('pointercancel', cima);
    }
    pai.appendChild(b);
    return b;
  }

  botao(acoes, 'Saltar', 'Space', 'segurar');
  botao(acoes, 'Arrancar', 'ShiftLeft', 'segurar');
  botao(acoes, 'Usar', 'KeyF', 'toque');
  botao(acoes, 'Atacar', 'KeyJ', 'segurar');
  const abrirMais = document.createElement('button');
  abrirMais.type = 'button';
  abrirMais.tabIndex = -1;
  abrirMais.textContent = 'Mais';
  abrirMais.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    ev.stopPropagation();
    desbloquearAudio();
    soltarFoco();
    mais.hidden = !mais.hidden;
  });
  acoes.appendChild(abrirMais);

  [
    ['Voar', 'KeyG', 'toque'],
    ['Mergulhar', 'KeyQ', 'segurar'],
    ['Deslizar', 'KeyC', 'segurar'],
    ['Defender', 'KeyK', 'toque'],
    ['Mapa', 'KeyM', 'toque'],
    ['Campanha', 'KeyB', 'toque'],
    ['Estação', 'KeyT', 'toque'],
    ['Clima', 'KeyV', 'toque'],
    ['Hora', 'KeyN', 'toque'],
    ['Ocultar', 'KeyH', 'toque'],
    ['Arma 1', 'Digit1', 'toque'],
    ['Arma 2', 'Digit2', 'toque'],
    ['Arma 3', 'Digit3', 'toque'],
    ['Trocar', 'KeyX', 'toque'],
    ['Isca', 'KeyZ', 'toque'],
    ['Melhorar', 'KeyU', 'toque'],
    ['Voltar', 'KeyR', 'toque'],
    ['Fechar', 'Escape', 'toque'],
  ].forEach(function (item) {
    botao(mais, item[0], item[1], item[2]);
  });

  const stick = raiz.querySelector('#toque-stick');
  const knob = raiz.querySelector('#toque-knob');
  let stickId = null;

  function moverStick(clientX, clientY) {
    const r = stick.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const max = r.width * 0.36;
    const mag = Math.hypot(dx, dy);
    if (mag > max) {
      dx *= max / mag;
      dy *= max / mag;
    }
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    const nx = dx / max;
    const ny = dy / max;
    const zona = 0.32;
    if (ny < -zona) apertar('KeyW'); else soltar('KeyW');
    if (ny > zona) apertar('KeyS'); else soltar('KeyS');
    if (nx < -zona) apertar('KeyA'); else soltar('KeyA');
    if (nx > zona) apertar('KeyD'); else soltar('KeyD');
  }

  function soltarStick(ev) {
    if (ev && stickId !== null && ev.pointerId !== stickId) return;
    stickId = null;
    knob.style.transform = '';
    ['KeyW', 'KeyA', 'KeyS', 'KeyD'].forEach(soltar);
  }

  stick.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    ev.stopPropagation();
    desbloquearAudio();
    soltarFoco();
    if (stickId !== null) return;
    stickId = ev.pointerId;
    try { stick.setPointerCapture(ev.pointerId); } catch (e) {}
    moverStick(ev.clientX, ev.clientY);
    reenviarPremidas();
  });
  stick.addEventListener('pointermove', function (ev) {
    if (stickId !== ev.pointerId) return;
    ev.preventDefault();
    moverStick(ev.clientX, ev.clientY);
  });
  stick.addEventListener('pointerup', soltarStick);
  stick.addEventListener('pointercancel', soltarStick);
  window.addEventListener('pointerup', soltarStick);
  window.addEventListener('pointercancel', soltarStick);

  function soltarTudo() {
    Array.from(premidas).forEach(soltar);
    soltarStick();
    mais.hidden = true;
  }

  window.addEventListener('blur', soltarTudo);
  const avisoCarga = document.getElementById('aviso');
  if (avisoCarga) {
    new MutationObserver(function () {
      if (avisoCarga.hidden) reenviarPremidas();
    }).observe(avisoCarga, {
      attributes: true,
      attributeFilter: ['hidden'],
    });
    if (avisoCarga.hidden) reenviarPremidas();
  }
  document.addEventListener('focusin', function (ev) {
    if (menuCampanhaAberto()) return;
    if (ev.target && raiz.contains(ev.target)) {
      soltarFoco();
      reenviarPremidas();
    }
  });

  const rotas = document.getElementById('rotas');
  function botaoDaCampanha(alvo) {
    return alvo && typeof alvo.closest === 'function' ? alvo.closest('#rotas button') : null;
  }
  function sincronizarMenu() {
    const aberto = !!(rotas && !rotas.hidden);
    raiz.hidden = aberto;
    if (aberto) soltarTudo();
  }
  if (rotas) {
    new MutationObserver(sincronizarMenu).observe(rotas, {
      attributes: true,
      attributeFilter: ['hidden'],
    });
    sincronizarMenu();
    // No WKWebView o toque pode ativar o cartão em foco, não o botão tocado.
    // Só vale o toque que começou e acabou no mesmo botão, sem arrastar.
    // Não chama preventDefault no pointerdown: isso impedia a lista de descer.
    let rotaGesto = null;
    let cliqueDaCampanha = false;
    let ponteiroNaCampanha = false;
    const LIMITE_ARRASTO = 12;
    document.addEventListener('pointerdown', function (ev) {
      ponteiroNaCampanha = false;
      if (!menuCampanhaAberto()) {
        rotaGesto = null;
        return;
      }
      const noMenu = !!(ev.target && rotas.contains(ev.target));
      const botao = botaoDaCampanha(ev.target) ||
        botaoDaCampanha(document.elementFromPoint(ev.clientX, ev.clientY));
      if (!noMenu && !botao) {
        rotaGesto = null;
        return;
      }
      ponteiroNaCampanha = true;
      rotaGesto = {
        id: ev.pointerId,
        botao: botao,
        x: ev.clientX,
        y: ev.clientY,
        arrastou: false,
      };
    }, true);
    document.addEventListener('pointermove', function (ev) {
      if (!rotaGesto || ev.pointerId !== rotaGesto.id) return;
      if (Math.hypot(ev.clientX - rotaGesto.x, ev.clientY - rotaGesto.y) > LIMITE_ARRASTO) {
        rotaGesto.arrastou = true;
      }
    }, true);
    function cancelarRota(ev) {
      if (rotaGesto && (!ev || ev.pointerId === rotaGesto.id)) rotaGesto = null;
    }
    document.addEventListener('pointercancel', cancelarRota, true);
    document.addEventListener('pointerup', function (ev) {
      if (!rotaGesto || ev.pointerId !== rotaGesto.id) return;
      const gesto = rotaGesto;
      rotaGesto = null;
      if (!menuCampanhaAberto() || gesto.arrastou || !gesto.botao || gesto.botao.disabled) return;
      const alvo = document.elementFromPoint(ev.clientX, ev.clientY);
      const botao = botaoDaCampanha(alvo);
      if (!botao || botao !== gesto.botao || botao.disabled) return;
      ev.preventDefault();
      ev.stopPropagation();
      const ativo = document.activeElement;
      if (ativo && ativo !== botao && typeof ativo.blur === 'function') ativo.blur();
      cliqueDaCampanha = true;
      botao.click();
      cliqueDaCampanha = false;
    }, true);
    document.addEventListener('click', function (ev) {
      if (!menuCampanhaAberto()) return;
      const botao = botaoDaCampanha(ev.target);
      if (!botao) return;
      if (cliqueDaCampanha) return;
      if (ev.detail === 0) return;
      if (!ponteiroNaCampanha) return;
      // Clique nativo do toque: no WKWebView pode ir para o cartão em foco.
      // Depois de um arrasto, o clique também não deve escolher a fase.
      ev.preventDefault();
      ev.stopImmediatePropagation();
      ponteiroNaCampanha = false;
    }, true);
  }
})();

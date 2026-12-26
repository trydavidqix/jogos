/* Controlos de toque do app iOS.
   Só reproduzem as teclas que o jogo de navegador já lê. */
(function () {
  if (window.__toqueIos) return;
  window.__toqueIos = true;
  document.body.classList.add('ios-toque');

  const TECLAS = {
    KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd',
    ShiftLeft: 'Shift', Space: ' ', KeyC: 'c', KeyQ: 'q', KeyG: 'g',
    KeyF: 'f', KeyJ: 'j', KeyK: 'k', KeyL: 'l', KeyI: 'i', KeyO: 'o', KeyB: 'b',
    Digit1: '1', Digit2: '2', Digit3: '3',
  };
  const IDADES = [
    { id: 1, nome: 'Pequeno', xp: 0 },
    { id: 2, nome: 'Menino', xp: 100 },
    { id: 3, nome: 'Rapaz', xp: 300 },
    { id: 4, nome: 'Mestre', xp: 700 },
  ];
  const premidas = new Set();
  const entregues = new Set();
  let audioPronto = false;

  function pagina() {
    const caminho = location.pathname;
    const fase = caminho.match(/fase([1-7])\.html$/);
    if (fase) return 'fase' + fase[1];
    return 'mundo';
  }

  const atual = pagina();
  const botoesDaPagina = {
    fase1: { saltar: true, correr: true, interagir: false, fase: false },
    fase2: { saltar: true, correr: true, interagir: true, fase: false },
    fase3: { saltar: true, correr: true, interagir: true, fase: true },
    fase4: { saltar: true, correr: true, interagir: true, fase: true },
    fase5: { saltar: true, correr: true, interagir: true, fase: true },
    fase6: { saltar: true, correr: true, interagir: true, fase: false },
    fase7: { saltar: true, correr: true, interagir: true, fase: false },
    mundo: { saltar: true, correr: true, interagir: true, fase: true },
  }[atual];
  const acaoDaFase = {
    fase3: { rotulo: 'Descer', code: 'KeyQ', modo: 'segurar' },
    fase4: { rotulo: 'Planar', code: 'KeyG', modo: 'toque' },
    fase5: { rotulo: 'Deslizar', code: 'KeyC', modo: 'segurar' },
    mundo: { rotulo: 'Atacar', code: 'KeyJ', modo: 'segurar' },
  }[atual];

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
    // O jogo ignora letras e Espaço enquanto um botão está focado.
    if (!campoBloqueia(ativo)) return;
    if (typeof ativo.blur === 'function') ativo.blur();
  }

  function tecladoBloqueado() {
    return campoBloqueia(document.activeElement);
  }

  function jogoPronto() {
    const aviso = document.getElementById('aviso');
    if (aviso && !aviso.hidden) return false;
    const abre = document.getElementById('abre');
    if (abre && !abre.classList.contains('sai')) return false;
    return true;
  }

  function marcarEntregue(code) {
    if (jogoPronto() && !tecladoBloqueado()) entregues.add(code);
  }

  function enviar(tipo, code, repetir) {
    if (tipo === 'keydown') libertarCampo();
    window.dispatchEvent(new KeyboardEvent(tipo, {
      key: TECLAS[code] || code,
      code: code,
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
    Array.from(premidas).forEach(function (code) {
      if (entregues.has(code)) return;
      enviar('keydown', code, false);
      marcarEntregue(code);
    });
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
  raiz.id = 'toque';
  raiz.setAttribute('aria-label', 'Controlos de toque');
  raiz.innerHTML =
    '<div id="toque-olhar" aria-hidden="true"></div>' +
    '<div id="toque-estado"><strong></strong><span></span></div>' +
    '<div id="toque-mapa" aria-hidden="true"><i id="toque-agulha"></i></div>' +
    '<div id="toque-missao" hidden><b></b><small></small></div>' +
    '<div id="toque-stick" role="application" aria-label="Mover"><div id="toque-knob"></div></div>' +
    '<div id="toque-itens" hidden></div>' +
    '<div id="toque-acoes"></div>' +
    '<div id="toque-golpes" hidden aria-label="Golpes"></div>' +
    '<div id="toque-atalhos"></div>';
  document.body.appendChild(raiz);

  const acoes = raiz.querySelector('#toque-acoes');
  const golpes = raiz.querySelector('#toque-golpes');
  const itens = raiz.querySelector('#toque-itens');
  const atalhos = raiz.querySelector('#toque-atalhos');

  function botao(pai, rotulo, code, modo, papel) {
    const b = document.createElement('button');
    b.type = 'button';
    b.tabIndex = -1;
    b.textContent = rotulo;
    b.dataset.code = code;
    if (papel) b.dataset.papel = papel;
    let ativo = false;
    let ponteiro = null;
    function baixo(ev) {
      ev.preventDefault();
      ev.stopPropagation();
      desbloquearAudio();
      libertarCampo();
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
      if (typeof b.blur === 'function') b.blur();
      libertarCampo();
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

  if (botoesDaPagina.saltar) botao(acoes, 'Saltar', 'Space', 'segurar', 'saltar');
  if (botoesDaPagina.correr) botao(acoes, 'Correr', 'ShiftLeft', 'segurar', 'correr');
  if (botoesDaPagina.interagir) botao(acoes, 'Usar', 'KeyF', 'segurar', 'interagir');
  if (botoesDaPagina.fase && acaoDaFase) {
    botao(acoes, acaoDaFase.rotulo, acaoDaFase.code, acaoDaFase.modo, 'fase');
  }

  if (atual === 'fase7') {
    [['J', 'KeyJ', 'j'], ['K', 'KeyK', 'k'], ['L', 'KeyL', 'l'], ['I', 'KeyI', 'i']].forEach(function (golpe) {
      const b = botao(golpes, golpe[0], golpe[1], 'toque', 'golpe');
      b.dataset.golpe = golpe[2];
      b.setAttribute('aria-label', golpe[0]);
    });
  }

  if (atual === 'mundo') {
    itens.hidden = false;
    botao(itens, '1', 'Digit1', 'toque');
    botao(itens, '2', 'Digit2', 'toque');
    botao(itens, '3', 'Digit3', 'toque');
    botao(atalhos, 'Voar', 'KeyG', 'toque');
    botao(atalhos, 'Mergulhar', 'KeyQ', 'segurar');
    botao(atalhos, 'Defender', 'KeyK', 'toque');
    botao(atalhos, 'Rotas', 'KeyB', 'toque');
  } else {
    itens.hidden = true;
    atalhos.hidden = true;
  }

  const voltar = document.createElement('button');
  voltar.type = 'button';
  voltar.tabIndex = -1;
  voltar.dataset.voltar = '1';
  voltar.textContent = 'Ilhas';
  voltar.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    ev.stopPropagation();
    location.href = '/inicio.html';
  });
  raiz.appendChild(voltar);

  const comConforto = atual === 'fase1' || atual === 'fase2' || atual === 'fase7';
  if (comConforto) {
    const conforto = document.createElement('button');
    conforto.type = 'button';
    conforto.tabIndex = -1;
    conforto.dataset.conforto = '1';
    conforto.textContent = 'Conforto';
    conforto.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      desbloquearAudio();
      libertarCampo();
      toqueCurto('KeyO');
      if (typeof conforto.blur === 'function') conforto.blur();
    });
    raiz.appendChild(conforto);
  }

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
    libertarCampo();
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

  const olhar = raiz.querySelector('#toque-olhar');
  let olharId = null;
  let olharX = 0;
  let olharY = 0;

  function telaJogo() {
    return document.querySelector('canvas');
  }

  function eventoOlhar(tipo, ev, dx, dy) {
    const tela = telaJogo();
    if (!tela) return;
    const evento = new PointerEvent(tipo, {
      bubbles: true,
      cancelable: true,
      pointerId: ev.pointerId,
      pointerType: 'touch',
      clientX: ev.clientX,
      clientY: ev.clientY,
      button: 0,
      buttons: tipo === 'pointerup' || tipo === 'pointercancel' ? 0 : 1,
    });
    try {
      Object.defineProperty(evento, 'movementX', { value: dx || 0 });
      Object.defineProperty(evento, 'movementY', { value: dy || 0 });
    } catch (e) {}
    tela.dispatchEvent(evento);
  }

  olhar.addEventListener('pointerdown', function (ev) {
    if (ev.target !== olhar) return;
    ev.preventDefault();
    desbloquearAudio();
    olharId = ev.pointerId;
    olharX = ev.clientX;
    olharY = ev.clientY;
    try { olhar.setPointerCapture(ev.pointerId); } catch (e) {}
    eventoOlhar('pointerdown', ev, 0, 0);
  });
  olhar.addEventListener('pointermove', function (ev) {
    if (olharId !== ev.pointerId) return;
    const dx = ev.clientX - olharX;
    const dy = ev.clientY - olharY;
    olharX = ev.clientX;
    olharY = ev.clientY;
    eventoOlhar('pointermove', ev, dx, dy);
  });
  function soltarOlhar(ev) {
    if (olharId === null || (ev && ev.pointerId !== olharId)) return;
    olharId = null;
    if (ev) eventoOlhar('pointerup', ev, 0, 0);
  }
  olhar.addEventListener('pointerup', soltarOlhar);
  olhar.addEventListener('pointercancel', soltarOlhar);

  function xpGuardado() {
    try {
      const xp = JSON.parse(localStorage.getItem('heroi-xp-v1') || '100');
      return Number.isFinite(xp) && xp >= 0 ? xp : 100;
    } catch (e) {
      return 100;
    }
  }

  function idadeDe(xp) {
    let atualIdade = IDADES[0];
    IDADES.forEach(function (faixa) {
      if (xp >= faixa.xp) atualIdade = faixa;
    });
    return atualIdade;
  }

  const estado = raiz.querySelector('#toque-estado');
  const missao = raiz.querySelector('#toque-missao');
  const agulha = raiz.querySelector('#toque-agulha');

  function textoMissao() {
    const fase = document.querySelector('.f1-missao');
    if (fase && fase.textContent.trim()) {
      return {
        titulo: (fase.querySelector('strong') || fase).textContent.trim(),
        detalhe: (fase.querySelector('span') || {}).textContent || '',
      };
    }
    const expedicao = document.getElementById('expedicao');
    if (expedicao && !expedicao.hidden) {
      return {
        titulo: (document.getElementById('meta-expedicao') || {}).textContent || '',
        detalhe: (document.getElementById('nome-expedicao') || {}).textContent || '',
      };
    }
    const rota = document.getElementById('rota');
    if (rota && rota.textContent.trim()) return { titulo: rota.textContent.trim(), detalhe: '' };
    return null;
  }

  function anguloMissao() {
    const marca = document.querySelector('.f1-fio b');
    const giro = marca && /rotate\(([-\d.]+)rad\)/.exec(marca.style.transform || '');
    if (giro) return Number(giro[1]);
    const seta = document.getElementById('seta');
    const giroMundo = seta && /rotate\(([-\d.]+)rad\)/.exec(seta.style.transform || '');
    if (giroMundo) return Number(giroMundo[1]);
    return 0;
  }

  function atualizarHud() {
    const idade = idadeDe(xpGuardado());
    const vida = document.getElementById('vida-expedicao');
    const expedicao = document.getElementById('expedicao');
    const vidaVisivel = !!(expedicao && !expedicao.hidden && vida && vida.textContent.trim());
    estado.querySelector('strong').textContent = vidaVisivel ? vida.textContent.trim() : idade.nome;
    estado.querySelector('span').textContent = 'Nível ' + idade.id;
    const lida = textoMissao();
    missao.hidden = !lida || !lida.titulo;
    if (lida) {
      missao.querySelector('b').textContent = lida.titulo;
      missao.querySelector('small').textContent = lida.detalhe;
    }
    agulha.style.transform = 'rotate(' + anguloMissao() + 'rad)';
    if (atual !== 'mundo') {
      const guia = document.querySelector('.f1-missao');
      if (guia) missao.hidden = true;
    }
    if (atual === 'mundo') atualizarItens();
    atualizarBatalha();
  }

  function atualizarBatalha() {
    const combate = document.querySelector('.combate');
    const luta = atual === 'fase7' && jogoPronto() && !!(combate && !combate.hidden);
    golpes.hidden = !luta;
    raiz.classList.toggle('em-batalha', luta);
  }

  function atualizarItens() {
    const barra = document.querySelectorAll('#armas b');
    const botoes = itens.querySelectorAll('button');
    botoes.forEach(function (b, i) {
      const caixa = barra[i];
      if (!caixa) {
        b.textContent = String(i + 1);
        b.classList.remove('ativa');
        return;
      }
      const nome = (caixa.textContent || '').replace(/^\s*\d+\s*/, '').replace(/★+/g, '').trim();
      b.textContent = nome || String(i + 1);
      b.classList.toggle('ativa', caixa.classList.contains('ativa'));
    });
  }

  setInterval(atualizarHud, 250);
  atualizarHud();

  // Amostra o ritmo dos quadros para a medição no simulador. Não aparece no ecrã.
  (function medirQuadros() {
    let quadros = 0;
    let inicio = performance.now();
    let anterior = inicio;
    let pior = 0;
    function amostra(agora) {
      const dt = agora - anterior;
      anterior = agora;
      if (dt > 0 && dt < 250) {
        quadros += 1;
        if (dt > pior) pior = dt;
      }
      if (agora - inicio >= 2000) {
        const tela = document.querySelector('canvas');
        const medida = {
          pagina: location.pathname,
          fps: Math.round(quadros * 1000 / (agora - inicio)),
          picoMs: Math.round(pior),
          canvas: tela ? [tela.width, tela.height] : null,
          vista: [innerWidth, innerHeight],
          dpr: window.devicePixelRatio,
        };
        try {
          if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.iosMedida) {
            window.webkit.messageHandlers.iosMedida.postMessage(medida);
          }
        } catch (e) {}
        quadros = 0;
        pior = 0;
        inicio = agora;
      }
      requestAnimationFrame(amostra);
    }
    requestAnimationFrame(amostra);
  })();

  function soltarTudo() {
    Array.from(premidas).forEach(soltar);
    soltarStick();
    olharId = null;
  }

  window.addEventListener('blur', soltarTudo);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) return;
    soltarTudo();
    window.dispatchEvent(new Event('pagehide'));
  });

  function cartaoAberto() {
    const nevoa = document.querySelector('.conforto .nevoa');
    return !!(nevoa && !nevoa.hidden);
  }

  function sincronizarCartao() {
    const aberto = cartaoAberto();
    const estava = raiz.classList.contains('com-cartao');
    raiz.classList.toggle('com-cartao', aberto);
    if (aberto && !estava) soltarTudo();
  }

  new MutationObserver(sincronizarCartao).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['hidden'],
  });
  sincronizarCartao();
  const avisoCarga = document.getElementById('aviso') || document.getElementById('abre');
  if (avisoCarga) {
    new MutationObserver(function () {
      if (jogoPronto()) reenviarPremidas();
    }).observe(avisoCarga, {
      attributes: true,
      attributeFilter: ['hidden', 'class'],
    });
    if (jogoPronto()) reenviarPremidas();
  }
  document.addEventListener('focusin', function (ev) {
    if (menuCampanhaAberto()) return;
    if (ev.target && raiz.contains(ev.target)) {
      libertarCampo();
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
      ev.preventDefault();
      ev.stopImmediatePropagation();
      ponteiroNaCampanha = false;
    }, true);
  }
})();

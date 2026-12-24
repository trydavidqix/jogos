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
    KeyV: 'v', KeyH: 'h', KeyR: 'r', KeyX: 'x', KeyZ: 'z', KeyU: 'u',
    Digit1: '1', Digit2: '2', Digit3: '3', Escape: 'Escape',
  };
  const premidas = new Set();

  function enviar(tipo, code) {
    window.dispatchEvent(new KeyboardEvent(tipo, {
      key: TECLAS[code] || code,
      code,
      bubbles: true,
      cancelable: true,
    }));
  }

  function apertar(code) {
    if (premidas.has(code)) return;
    premidas.add(code);
    enviar('keydown', code);
  }

  function soltar(code) {
    if (!premidas.has(code)) return;
    premidas.delete(code);
    enviar('keyup', code);
  }

  function toqueCurto(code) {
    apertar(code);
    soltar(code);
  }

  function desbloquearAudio() {
    try {
      const audio = new Audio();
      audio.muted = true;
      const p = audio.play();
      if (p && p.catch) p.catch(function () {});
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
    b.textContent = rotulo;
    b.dataset.code = code;
    let ativo = false;
    function baixo(ev) {
      ev.preventDefault();
      ev.stopPropagation();
      desbloquearAudio();
      b.classList.add('premido');
      if (modo === 'segurar') {
        ativo = true;
        apertar(code);
      } else {
        toqueCurto(code);
      }
    }
    function cima(ev) {
      ev.preventDefault();
      ev.stopPropagation();
      b.classList.remove('premido');
      if (ativo) {
        ativo = false;
        soltar(code);
      }
    }
    b.addEventListener('pointerdown', baixo);
    b.addEventListener('pointerup', cima);
    b.addEventListener('pointercancel', cima);
    b.addEventListener('pointerleave', function (ev) {
      if (ativo) cima(ev);
    });
    pai.appendChild(b);
    return b;
  }

  botao(acoes, 'Saltar', 'Space', 'segurar');
  botao(acoes, 'Arrancar', 'ShiftLeft', 'segurar');
  botao(acoes, 'Usar', 'KeyF', 'toque');
  botao(acoes, 'Atacar', 'KeyJ', 'segurar');
  const abrirMais = document.createElement('button');
  abrirMais.type = 'button';
  abrirMais.textContent = 'Mais';
  abrirMais.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    ev.stopPropagation();
    desbloquearAudio();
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

  function soltarStick() {
    stickId = null;
    knob.style.transform = '';
    ['KeyW', 'KeyA', 'KeyS', 'KeyD'].forEach(soltar);
  }

  stick.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    ev.stopPropagation();
    desbloquearAudio();
    stickId = ev.pointerId;
    stick.setPointerCapture(ev.pointerId);
    moverStick(ev.clientX, ev.clientY);
  });
  stick.addEventListener('pointermove', function (ev) {
    if (stickId !== ev.pointerId) return;
    ev.preventDefault();
    moverStick(ev.clientX, ev.clientY);
  });
  stick.addEventListener('pointerup', soltarStick);
  stick.addEventListener('pointercancel', soltarStick);

  window.addEventListener('blur', function () {
    Array.from(premidas).forEach(soltar);
    soltarStick();
  });
})();

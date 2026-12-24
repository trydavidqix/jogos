/* Ajuste de desempenho só no app iOS. O jogo de navegador no PC não lê este ficheiro. */
(function () {
  if (window.__qualidadeIos) return;
  window.__qualidadeIos = true;

  // A travessia já tem um modo leve: sem o acabamento da imagem e sem o reflexo da água.
  if (/\/mundo\.html$/.test(location.pathname) && !/(?:^|[?&])leve(?:[=&]|$)/.test(location.search)) {
    const busca = location.search ? location.search + '&leve' : '?leve';
    location.replace(location.pathname + busca + location.hash);
    return;
  }

  const ladoCurto = Math.min(window.innerWidth || 0, window.innerHeight || 0);
  const teto = ladoCurto > 0 && ladoCurto < 500 ? 1.1 : 1.25;
  try {
    Object.defineProperty(window, 'devicePixelRatio', {
      configurable: true,
      get: function () { return teto; },
    });
  } catch (e) {}
})();

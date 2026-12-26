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
  const ecraPequeno = ladoCurto > 0 && ladoCurto < 500;
  const teto = ecraPequeno ? 1.1 : 1;
  // As fases 6 e 7 desenham no tamanho da vista. No iPad isso pesa; no iPhone já cabe.
  window.__escalaIos = !ecraPequeno && /\/fase[67]\.html$/.test(location.pathname) ? 0.62 : 1;
  try {
    Object.defineProperty(window, 'devicePixelRatio', {
      configurable: true,
      get: function () { return teto; },
    });
  } catch (e) {}
})();

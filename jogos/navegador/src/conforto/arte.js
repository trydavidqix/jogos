// Desenhos compartilhados entre as fichas e o caminho.
const formas={
  raposa:'<path fill="#d65b2b" d="M7 6l16 9q9-4 18 0L56 6l-3 24 6 8-27 21L5 38l6-8Z"/><path fill="#fff2c2" d="M5 38q18-4 27 9 10-13 27-9L32 59Z"/><path fill="none" stroke="#432e2b" stroke-width="3" d="M16 31q4 6 8 0m16 0q4 6 8 0"/><path fill="#432e2b" d="M26 45h12l-6 7Z"/>',
  folha:'<path fill="#598744" d="M12 52Q-1 16 53 6q6 53-41 46"/><path fill="#b9cf58" d="M12 52Q-1 16 53 6Z"/><path d="M7 57 43 20m-16 17-2-12m3 13 13-1"/>',
  gota:'<path fill="#3ba7bd" d="M32 4Q-7 54 32 59 71 54 32 4Z"/><path d="M24 28q-8 12-2 17" stroke="white"/>',
  flor:Array.from({length:6},(_,i)=>`<ellipse fill="#d96a6a" transform="rotate(${60*i} 32 32)" cx="32" cy="17" rx="10" ry="14"/>`).join('')+'<circle cx="32" cy="32" r="11" fill="#ffc854"/>',
  sol:'<circle cx="32" cy="32" r="18" fill="#ffb02f"/><path d="M32 3v6m0 46v6M3 32h6m46 0h6M11 11l4 4m34 34 4 4m0-42-4 4M15 49l-4 4"/>',
  lua:'<path fill="#e7ac38" d="M42 6C-4 1-3 62 37 58q17-1 23-19C29 54 17 17 42 6Z"/>',
  fruto:'<path fill="#e85340" d="M32 21C-3 6 6 60 26 57l6-2 6 2c20 3 29-51-6-36"/><path fill="#509856" d="M32 21Q30 3 51 6q-5 15-19 15M32 21l-7-15"/>',
  caixa:'<path fill="#e1a557" d="M7 18 31 7l26 11v30L32 59 7 47Z"/><path d="m7 18 25 11 25-11M32 29v30M20 13l26 10v12"/><path fill="#fff7cf" d="m12 30 12 5v8l-12-5Z"/>',
  trilha:'<path stroke="#647947" stroke-width="9" d="M17 57c72-34-48-21 25-49"/><circle fill="#ffd65d" cx="44" cy="10" r="7"/>',
  cog:'<path fill="#fff0b6" d="m24 28-5 26q14 6 26 0l-5-26"/><path fill="#e4593f" d="M5 34C4-3 60-3 59 34q-27 7-54 0Z"/><g fill="#ffefd7" stroke="none"><circle cx="22" cy="20" r="5"/><circle cx="43" cy="24" r="6"/></g>',
  peixe:'<path fill="#59b4ab" d="M4 33q18-25 43-7l13-10v32L47 38Q21 59 4 33Z"/><circle cx="17" cy="30" r="3" fill="#402b29"/>',
  arco:'<path fill="#6ba781" d="M8 57V31a24 24 0 0 1 48 0v26H43V31a11 11 0 0 0-22 0v26Z"/><path fill="#ffbc47" d="M24 7h16l-3 15H27Z"/>',
  chifre:'<path stroke-width="5" d="M11 9q-2 20 17 26L26 16m27-7q2 20-17 26l2-19M17 24 4 20m43 4 13-4"/><path fill="#aa7134" d="M17 35q15-9 30 0L32 59Z"/>',
  certo:'<path stroke="#14745c" stroke-width="8" d="m10 33 14 14 30-32"/>',
  sino:'<path fill="#f3b443" d="M8 46q9-5 9-21a15 15 0 0 1 30 0q0 16 9 21Z"/><path d="M26 52q6 12 12 0M32 10V4"/>'
}
export function icone(i){
  return `<svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="#45352a" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.6">${formas[i]||formas.folha}</svg>`
}
export function lago(){
  return `<div class="lago">
    <svg viewBox="0 0 900 390" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="tarde" x2="0" y2="1"><stop stop-color="#648d96"/><stop offset="1" stop-color="#ffd38d"/></linearGradient>
      <linearGradient id="lago" x2="0" y2="1"><stop stop-color="#62aaa6"/><stop offset="1" stop-color="#16515e"/></linearGradient></defs>
      <path fill="url(#tarde)" d="M0 0h900v230H0Z"/><circle cx="660" cy="145" r="48" fill="#ffe39e"/>
      <path fill="#578483" d="M0 180Q210 40 410 166T900 90V244H0Z"/>
      <path fill="#285753" d="M0 124Q140 120 380 205T900 151V228H0Z"/>
      <path fill="url(#lago)" d="M0 216h900v174H0Z"/>
      ${Array.from({length:36},(_,i)=>`<path stroke="${i%2?'#fed78e':'#c6ebce'}" opacity=".53" stroke-width="3" stroke-linecap="round" d="M${i%2?642+30*Math.cos(i*13):i*79%865} ${223+i*47%165}h${8+i*23%53}"/>`).join('')}
      <path fill="#1e423d" d="M0 265Q272 223 420 390H0Z"/>
      <g transform="translate(114 178)"><path fill="#ce592b" d="M54 68q18 155-97 34Q50 136 54 68"/><path fill="#ffefc2" d="M-43 102q28 10 54 8l-14 25Z"/>
      <ellipse cx="70" cy="89" rx="32" ry="52" fill="#e57032"/><ellipse cx="76" cy="98" rx="17" ry="35" fill="#fff1ce"/><g transform="translate(21 -24) scale(1.7)">${formas.raposa}</g></g>
      <path fill="none" stroke="#583321" stroke-width="6" d="M255 299q155-184 315-203"/><path stroke="#ffefbc" d="M570 95v187"/>
      <circle cx="570" cy="282" r="10" fill="#ec7147"/></svg>
    <div class="circulo"></div><span class="ar"></span>
    <span class="peixinho">${icone('peixe')}</span></div>`
}

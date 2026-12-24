// Doze marcas em SVG para as histórias de desvio (S1 a S12) de "Mar de Âmbar".
// Mesmo traço e variáveis CSS de `src/mapa/desenhos.js`: tinta var(--tinta,#23414a),
// realce var(--ambar,#e08a2e) e aguada var(--aguada,#7aa9b2). Sem DOM, sem <text>, sem ids.
// Nenhuma marca revela quem pescou quem antes de R8 vencida.

const T = 'var(--tinta,#23414a)'
const A = 'var(--ambar,#e08a2e)'
const G = 'var(--aguada,#7aa9b2)'

const svg = (titulo, corpo) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" fill="none" stroke="${T}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><title>${titulo}</title>${corpo}</svg>`

export const marcas = Object.freeze({
  // S1 • Pesca de precisão: dois furinhos na cortiça
  s1: svg(
    'Boia de cortiça com dois furinhos de dentes',
    `<circle cx="60" cy="22" r="5" stroke-width="3.2"/>` +
    `<path d="M60 27 L60 35"/>` +
    `<path d="M60 35 C82 35 90 50 88 64 Q60 72 32 64 C30 50 38 35 60 35 Z" fill="${A}" fill-opacity=".42" stroke="none"/>` +
    `<path d="M32 64 Q60 72 88 64 C85 82 74 94 60 96 C46 94 35 82 32 64 Z" fill="${G}" fill-opacity=".2" stroke="none"/>` +
    `<path d="M60 35 C82 35 90 50 88 64 C85 82 74 94 60 96 C46 94 35 82 32 64 C30 50 38 35 60 35 Z"/>` +
    `<path d="M32 64 Q60 72 88 64" stroke-width="3"/>` +
    `<path d="M60 96 L60 105"/>` +
    `<path d="M67 44 L76 41 L73 53 Z M76 52 L85 52 L79 62 Z" fill="${T}" stroke-width="2"/>` +
    `<path d="M90 38 L96 32 M93 48 L100 46" stroke="${A}" stroke-width="3"/>`,
  ),

  // S2 • Caça às lanternas: três lanternas acesas num fio curvo como um bigode
  s2: svg(
    'Três lanternas acesas penduradas num fio curvo como um bigode',
    `<path d="M6 24 C22 18 28 46 60 36 C92 46 98 18 114 24"/>` +
    `<g transform="translate(26 56) scale(0.82)"><path d="M0 -26 V-18 M-9 -18 H9"/><path d="M-12 -13 H12 L15 14 H-15 Z" fill="${G}" fill-opacity=".28"/><path d="M-17 19 H17"/><path d="M0 10 C-9 5 -5 -3 0 -9 C5 -3 9 5 0 10 Z" fill="${A}" fill-opacity=".68" stroke="${A}" stroke-width="3"/></g>` +
    `<g transform="translate(60 68) scale(1.15)"><path d="M0 -26 V-18 M-9 -18 H9"/><path d="M-12 -13 H12 L15 14 H-15 Z" fill="${G}" fill-opacity=".28"/><path d="M-17 19 H17"/><path d="M0 10 C-9 5 -5 -3 0 -9 C5 -3 9 5 0 10 Z" fill="${A}" fill-opacity=".68" stroke="${A}" stroke-width="3"/></g>` +
    `<g transform="translate(94 56) scale(0.82)"><path d="M0 -26 V-18 M-9 -18 H9"/><path d="M-12 -13 H12 L15 14 H-15 Z" fill="${G}" fill-opacity=".28"/><path d="M-17 19 H17"/><path d="M0 10 C-9 5 -5 -3 0 -9 C5 -3 9 5 0 10 Z" fill="${A}" fill-opacity=".68" stroke="${A}" stroke-width="3"/></g>`,
  ),

  // S3 • Travessia flutuante: cinco tábuas desenhadas
  s3: svg(
    'Cinco tábuas de madeira em arco sobre a água',
    `<rect x="14" y="68" width="16" height="10" rx="2" transform="rotate(-12 22 73)" fill="${G}" fill-opacity=".28"/>` +
    `<rect x="33" y="54" width="16" height="10" rx="2" transform="rotate(-5 41 59)" fill="${G}" fill-opacity=".28"/>` +
    `<rect x="52" y="48" width="16" height="10" rx="2" fill="${A}" fill-opacity=".48" stroke="${A}"/>` +
    `<rect x="71" y="54" width="16" height="10" rx="2" transform="rotate(5 79 59)" fill="${G}" fill-opacity=".28"/>` +
    `<rect x="90" y="68" width="16" height="10" rx="2" transform="rotate(12 98 73)" fill="${G}" fill-opacity=".28"/>` +
    `<path d="M12 88 Q36 82 60 88 Q84 94 108 87" stroke-width="3"/>` +
    `<path d="M22 100 Q60 95 98 100" stroke="${G}" stroke-width="2.8"/>`,
  ),

  // S4 • Corrida aérea: três círculos que viram a lente do farol
  s4: svg(
    'Três círculos concêntricos formando a lente do farol',
    `<circle cx="60" cy="60" r="36" fill="${G}" fill-opacity=".16"/>` +
    `<circle cx="60" cy="60" r="24" stroke="${A}"/>` +
    `<circle cx="60" cy="60" r="11" fill="${A}" fill-opacity=".58" stroke="${A}"/>` +
    `<path d="M60 12 L60 20 M60 100 L60 108 M12 60 L20 60 M100 60 L108 60" stroke="${A}"/>` +
    `<path d="M26 26 L32 32 M94 26 L88 32 M26 94 L32 88 M94 94 L88 88" stroke="${A}" stroke-width="3"/>`,
  ),

  // S5 • Arremesso ao alvo: focinho no alvo
  s5: svg(
    'Focinho desenhado no centro de um alvo',
    `<circle cx="60" cy="60" r="42" fill="${G}" fill-opacity=".14"/>` +
    `<circle cx="60" cy="60" r="28" stroke="${A}"/>` +
    `<path d="M42 64 Q60 44 78 64 Q60 76 42 64 Z" fill="${A}" fill-opacity=".3" stroke="none"/>` +
    `<path d="M52 54 Q60 51 68 54 Q66 63 60 64 Q54 63 52 54 Z" fill="${T}" stroke-width="2.4"/>` +
    `<path d="M60 64 L60 69 M54 69 Q60 74 66 69" stroke-width="3"/>` +
    `<path d="M40 60 L28 57 M41 66 L30 68 M80 60 L92 57 M79 66 L90 68" stroke-width="2.8"/>`,
  ),

  // S6 • Seis cabides de maré: três pares de meias de tamanhos absurdos
  s6: svg(
    'Três pares de meias de tamanhos diferentes pendurados no varal',
    `<path d="M12 28 Q60 32 108 28 M12 24 L12 32 M108 24 L108 32" stroke-width="3.2"/>` +
    `<path d="M14 29 L21 29 L21 41 L25 45 Q23 49 17 47 L14 42 Z" fill="${G}" fill-opacity=".28" stroke-width="3"/>` +
    `<path d="M27 29 L34 29 L34 41 L38 45 Q36 49 30 47 L27 42 Z" fill="${G}" fill-opacity=".28" stroke-width="3"/>` +
    `<path d="M42 30 L49 30 L49 54 L55 60 Q52 66 45 63 L42 55 Z" fill="${A}" fill-opacity=".38" stroke-width="3.2"/>` +
    `<path d="M57 30 L64 30 L64 54 L70 60 Q67 66 60 63 L57 55 Z" fill="${A}" fill-opacity=".38" stroke-width="3.2"/>` +
    `<path d="M74 29 L82 29 L82 78 L90 88 Q86 96 77 92 L74 80 Z" fill="${G}" fill-opacity=".32" stroke-width="3.2"/>` +
    `<path d="M92 29 L100 29 L100 78 L108 88 Q104 96 95 92 L92 80 Z" fill="${G}" fill-opacity=".32" stroke-width="3.2"/>`,
  ),

  // S7 • Corrida de quatro patas: dois rastros de pneus e uma patinha cruzando a chegada
  s7: svg(
    'Dois rastros de pneus e uma patinha cruzando a linha de chegada',
    `<path d="M76 18 L76 104" stroke-dasharray="7 6" stroke-width="3.2"/>` +
    `<path d="M14 40 L68 40 M22 36 L22 44 M34 36 L34 44 M46 36 L46 44 M58 36 L58 44" stroke-width="3.2"/>` +
    `<path d="M14 80 L68 80 M22 76 L22 84 M34 76 L34 84 M46 76 L46 84 M58 76 L58 84" stroke-width="3.2"/>` +
    `<path d="M96 58 C103 58 107 66 105 72 C102 76 90 76 87 72 C85 66 89 58 96 58 Z" fill="${A}" fill-opacity=".55" stroke="${A}" stroke-width="3"/>` +
    `<circle cx="85" cy="53" r="3.2" fill="${A}" stroke="none"/>` +
    `<circle cx="92" cy="46" r="3.2" fill="${A}" stroke="none"/>` +
    `<circle cx="100" cy="46" r="3.2" fill="${A}" stroke="none"/>` +
    `<circle cx="107" cy="53" r="3.2" fill="${A}" stroke="none"/>`,
  ),

  // S8 • Correio de garrafa: garrafa com bilhete e selo de volta
  s8: svg(
    'Garrafa com bilhete enrolado e selo curvo de volta',
    `<rect x="42" y="18" width="12" height="10" rx="2" fill="${A}" fill-opacity=".55"/>` +
    `<path d="M41 28 L41 42 C30 48 26 58 26 70 L26 92 C26 98 32 102 48 102 C64 102 70 98 70 92 L70 70 C70 58 66 48 55 42 L55 28 Z" fill="${G}" fill-opacity=".22"/>` +
    `<rect x="41" y="58" width="14" height="28" rx="4" fill="${A}" fill-opacity=".35" stroke-width="2.8"/>` +
    `<path d="M41 72 L55 72" stroke-width="2.6"/>` +
    `<path d="M98 74 A16 16 0 1 1 102 52" stroke="${A}" stroke-width="4"/>` +
    `<path d="M104 43 L103 54 L92 52" stroke="${A}" stroke-width="4"/>`,
  ),

  // S9 • Contagem pelo alto: as oito pontes ligando as cinco ilhas como fios de rede
  s9: svg(
    'Cinco ilhas ligadas por oito pontes como fios de rede vistas de cima',
    `<path d="M60 98 L24 62 M60 98 L96 62 M60 98 L60 56 M24 62 L60 56 M96 62 L60 56 M24 62 L60 20 M96 62 L60 20 M60 56 L60 20" stroke="${A}" stroke-width="3.2"/>` +
    `<circle cx="60" cy="20" r="8" fill="#fff9e6"/>` +
    `<circle cx="60" cy="56" r="8" fill="#fff9e6"/>` +
    `<circle cx="24" cy="62" r="8" fill="#fff9e6"/>` +
    `<circle cx="96" cy="62" r="8" fill="#fff9e6"/>` +
    `<circle cx="60" cy="98" r="8" fill="#fff9e6"/>`,
  ),

  // S10 • A porta que falta: porta encaixada no casco da escuna
  s10: svg(
    'Casco de escuna de madeira com a porta encaixada na lateral',
    `<path d="M36 54 L36 30 M36 36 L54 42" stroke-width="3.4"/>` +
    `<path d="M14 54 L106 54 L94 86 C86 92 34 92 26 86 Z" fill="${G}" fill-opacity=".24"/>` +
    `<rect x="49" y="58" width="24" height="28" rx="2" fill="${A}" fill-opacity=".46" stroke="${A}" stroke-width="3.2"/>` +
    `<path d="M61 58 L61 86" stroke="${A}" stroke-width="2.4"/>` +
    `<circle cx="67" cy="72" r="2.6" fill="${T}" stroke="none"/>` +
    `<path d="M12 96 Q36 90 60 96 Q84 102 108 95" stroke="${G}" stroke-width="2.8"/>`,
  ),

  // S11 • O troco de Mira: recibo da feira com um dente de leite
  s11: svg(
    'Recibo da feira com um dente de leite apoiado no canto',
    `<path d="M20 20 L76 20 L76 96 L67 90 L58 96 L48 90 L38 96 L29 90 L20 96 Z" fill="${G}" fill-opacity=".18"/>` +
    `<path d="M30 36 L64 36 M30 48 L58 48 M30 60 L52 60" stroke-width="3"/>` +
    `<path d="M72 64 C72 52 80 50 85 54 C90 50 98 52 98 64 C98 76 94 92 89 92 C86 92 86 82 85 82 C84 82 84 92 81 92 C76 92 72 76 72 64 Z" fill="${A}" fill-opacity=".42"/>` +
    `<path d="M102 48 L106 43 M105 58 L110 57" stroke="${A}" stroke-width="2.8"/>`,
  ),

  // S12 • Remendo de luar: concha remendando a linha sob a lua crescente
  s12: svg(
    'Concha remendando uma linha de pesca sob a lua crescente',
    `<path d="M92 18 A14 14 0 1 0 100 40 A11 11 0 1 1 92 18 Z" fill="${A}" fill-opacity=".45" stroke="${A}" stroke-width="3"/>` +
    `<path d="M14 78 Q32 74 44 76 M62 76 Q78 78 104 72" stroke="${A}" stroke-width="3"/>` +
    `<path d="M52 92 L24 68 C22 50 36 42 52 42 C68 42 82 50 80 68 Z" fill="${G}" fill-opacity=".28"/>` +
    `<path d="M42 92 L62 92 L58 98 L46 98 Z" fill="${G}" fill-opacity=".28"/>` +
    `<path d="M52 92 L34 52 M52 92 L46 44 M52 92 L58 44 M52 92 L70 52" stroke-width="2.6"/>` +
    `<path d="M48 72 L56 80 M56 72 L48 80" stroke="${A}" stroke-width="3.2"/>`,
  ),
})

export function varal(pousos) {
  const n = new Set(Array.isArray(pousos) ? pousos.filter(i=>Number.isInteger(i)&&i>=0&&i<6) : []).size
  if (!n) return ''
  let linha = 0
  return marcas.s6.replace(/<title>.*?<\/title>/, '<title>Meias no varal</title>')
    .replace(/<path [^>]+>/g, caminho => linha++ <= n ? caminho : '')
}

export function marca(id) {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(marcas, id)
    ? marcas[id]
    : ''
}

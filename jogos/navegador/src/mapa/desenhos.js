// Desenhos do bilhete de papel molhado de "Mar de Âmbar".
// SVGs escritos à mão: tinta principal var(--tinta,#23414a), realce var(--ambar,#e08a2e)
// e aguada suave var(--aguada,#7aa9b2). Fundo transparente, sem ids, sem <text>, sem DOM.

const T = 'var(--tinta,#23414a)'
const A = 'var(--ambar,#e08a2e)'
const G = 'var(--aguada,#7aa9b2)'

const svg = (vb, titulo, corpo) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" fill="none" stroke="${T}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><title>${titulo}</title>${corpo}</svg>`

// Puxão vibrante numa linha de pesca na coordenada x (reaproveitado em risco1..3 e biscoito)
const puxao = (x, y = 74, h = 15) =>
  `<path d="M${x - 10} ${y} L${x - 3} ${y - h} L${x + 4} ${y + h - 2} L${x + 11} ${y}" stroke="${A}" stroke-width="3.6"/>` +
  `<path d="M${x - 2} ${y - h - 7} L${x - 4} ${y - h - 13} M${x + 6} ${y - h - 5} L${x + 10} ${y - h - 10} M${x + 4} ${y + h + 5} L${x + 6} ${y + h + 11}" stroke="${A}" stroke-width="2.4"/>`

// Espaço vazio onde falta puxão na linha (linha lisa + pequena marca pontilhada)
const vazio = (x, y = 74) =>
  `<path d="M${x - 10} ${y} Q${x} ${y + 1} ${x + 11} ${y}"/>` +
  `<circle cx="${x}" cy="${y}" r="8" stroke="${G}" stroke-width="2" stroke-dasharray="3 4"/>`

// Base comum da torre de farol (idêntica em farol e farolApagado)
const torreFarol =
  `<path d="M38 122 Q64 106 88 108 Q112 106 136 122" fill="${G}" fill-opacity=".22"/>` +
  `<path d="M22 126 Q58 120 92 126 Q128 131 174 124" stroke="${G}" stroke-width="2.6"/>` +
  `<path d="M74 112 L79 54 L99 54 L104 112 Z" fill="${G}" fill-opacity=".14"/>` +
  `<path d="M76 92 Q89 94 102 92 M78 72 Q89 74 100 72" stroke-width="2.8"/>` +
  `<path d="M84 112 L84 99 Q89 94 94 99 L94 112" fill="${T}" fill-opacity=".2"/>` +
  `<path d="M71 54 L107 54 M75 54 L75 49 M103 54 L103 49" stroke-width="3"/>` +
  `<path d="M80 54 L80 35 L98 35 L98 54" stroke-width="3"/>` +
  `<path d="M76 35 Q89 19 102 35 Z" fill="${G}" fill-opacity=".28"/>` +
  `<circle cx="89" cy="20" r="2.6" fill="${T}"/>`

// O menino de três anos na porta, com a vara: igual em verso1 e verso2
const meninoNaPorta =
  // Porta de madeira à deriva (mesma porta com tábuas, dobradiças e maçaneta âmbar)
  `<path d="M74 132 L226 126 L232 154 L80 160 Z" fill="${G}" fill-opacity=".28" stroke-width="3.4"/>` +
  `<path d="M77 146 L229 140 M102 131 L103 138 M156 129 L157 136" stroke-width="2.4"/>` +
  `<circle cx="208" cy="140" r="5" fill="${A}" fill-opacity=".85" stroke-width="2.4"/>` +
  // Menino de 3 anos sentado na porta, perninhas curtas e pés descalços fechados
  `<path d="M150 127 C163 127 177 128 184 132 C188 135 186 140 180 140 L150 135 Z" fill="${G}" fill-opacity=".18" stroke-width="3"/>` +
  `<path d="M144 133 C158 136 174 139 183 142 C188 144 186 149 179 148 L142 139 Z" fill="${G}" fill-opacity=".18" stroke-width="3"/>` +
  // Corpo pequeno (túnica curta ligada à base da cabeça em y = 92)
  `<path d="M126 92 C122 108 122 124 126 136 L156 135 C160 122 158 106 154 92 Z" fill="${G}" fill-opacity=".26" stroke-width="3.2"/>` +
  // Cabeça grande e redonda + cabelo escuro curto com topete
  `<circle cx="142" cy="70" r="23" stroke-width="3.4"/>` +
  `<path d="M119 67 C118 48 134 41 151 45 C160 47 166 55 165 65 C158 58 148 56 138 58 C130 60 124 64 119 67 Z" fill="${T}" stroke-width="2.6"/>` +
  `<path d="M148 44 Q153 38 158 44 M136 45 Q139 39 144 44" stroke-width="2.6"/>` +
  // Rosto de espanto (olhos grandes abertos, sobrancelhas erguidas, boquinha em 'o' — nunca sofrimento)
  `<circle cx="148" cy="70" r="2.8" fill="${T}"/><circle cx="158" cy="70" r="2.8" fill="${T}"/>` +
  `<path d="M144 63 Q148 60 152 63 M154 63 Q158 60 162 63" stroke-width="2.2"/>` +
  `<circle cx="153" cy="80" r="3.2" stroke-width="2.4"/>` +
  // Dois braços segurando exatamente sobre a curva da vara em (168,108) e (177,102)
  `<path d="M148 99 L176 102 M134 101 L167 108" stroke-width="3.4"/>` +
  `<circle cx="177" cy="102" r="4" fill="${A}" fill-opacity=".3" stroke-width="2.6"/>` +
  `<circle cx="168" cy="108" r="4" fill="${A}" fill-opacity=".3" stroke-width="2.6"/>` +
  // Vara de pesca curvada + linha âmbar descendo até a boia no mar
  `<path d="M160 114 Q212 78 264 46" stroke-width="3.8"/>`

export const desenhos = Object.freeze({
  // ==================== PISTAS DAS ILHAS (200x140) ====================
  boia: svg(
    '0 0 200 140',
    'Boia de cortiça com dois furinhos de dentes',
    // Linha de pesca presa na argola superior
    `<path d="M28 24 Q64 12 96 24" stroke-width="2.6"/>` +
    `<circle cx="100" cy="25" r="4.5" stroke-width="2.8"/>` +
    `<path d="M100 29.5 L100 37"/>` +
    // Metade superior pintada em âmbar + metade inferior de cortiça clara
    `<path d="M100 37 C124 37 134 55 131 73 Q100 81 69 73 C66 55 76 37 100 37 Z" fill="${A}" fill-opacity=".42" stroke="none"/>` +
    `<path d="M69 73 Q100 81 131 73 C127 94 115 110 100 113 C85 110 73 94 69 73 Z" fill="${G}" fill-opacity=".18" stroke="none"/>` +
    `<path d="M100 37 C124 37 134 55 131 73 C127 94 115 110 100 113 C85 110 73 94 69 73 C66 55 76 37 100 37 Z" stroke-width="3.6"/>` +
    `<path d="M69 73 Q100 81 131 73" stroke-width="3"/>` +
    `<path d="M100 113 L100 123"/>` +
    // Duas marcas de dentes, juntas e de lado, para não parecerem olhos
    `<path d="M106 47 L115 44 L113 58 Z M119 54 L128 54 L121 66 Z" fill="${T}" stroke-width="2"/>` +
    `<path d="M133 38 L140 31 M138 48 L147 45" stroke="${A}" stroke-width="3"/>` +
    // Ondinha de água
    `<path d="M40 126 Q70 120 100 126 Q130 132 160 125" stroke="${G}" stroke-width="2.6"/>`,
  ),

  remo: svg(
    '0 0 200 140',
    'Remo amarrado num pano de vela',
    // Pano de vela pendurado no meio do remo
    `<path d="M114 63 C136 62 158 67 167 74 C159 94 156 108 158 122 C132 117 108 119 88 124 C95 104 102 82 114 63 Z" fill="${G}" fill-opacity=".24" stroke-width="3.2"/>` +
    `<path d="M126 74 Q122 96 116 113 M145 78 Q143 96 142 112" stroke="${G}" stroke-width="2.2"/>` +
    // Pá larga e cabo contínuo do remo em diagonal
    `<path d="M74 84 C54 88 33 100 22 113 C26 123 44 126 62 118 C75 111 84 99 87 89 Z" fill="${G}" fill-opacity=".3" stroke-width="3.4"/>` +
    `<path d="M36 113 L72 95" stroke-width="2.2"/>` +
    `<path d="M78 86 L176 31" stroke-width="5.2"/>` +
    `<path d="M170 28 L180 35" stroke-width="4.2"/>` +
    // Amarração de corda em âmbar prendendo o pano ao remo
    `<path d="M107 61 L117 75 M113 57 L123 71 M119 54 L128 67" stroke="${A}" stroke-width="3.6"/>` +
    `<path d="M115 73 Q106 84 102 95 M122 71 Q129 82 125 91" stroke="${A}" stroke-width="2.8"/>`,
  ),

  risco1: svg(
    '0 0 200 140',
    'Um puxão na linha de pesca com dois espaços vazios',
    `<path d="M12 94 L30 75" stroke-width="4.2"/>` +
    `<path d="M30 75 Q44 73 58 74 M79 74 Q92 75 104 74 M125 74 Q138 73 150 74 M171 74 L188 74" stroke-width="2.8"/>` +
    puxao(68, 74) +
    vazio(114, 74) +
    vazio(160, 74),
  ),

  risco2: svg(
    '0 0 200 140',
    'Dois puxões na linha de pesca com um espaço vazio',
    `<path d="M12 94 L30 75" stroke-width="4.2"/>` +
    `<path d="M30 75 Q44 73 58 74 M79 74 Q92 75 104 74 M125 74 Q138 73 150 74 M171 74 L188 74" stroke-width="2.8"/>` +
    puxao(68, 74) +
    puxao(114, 74) +
    vazio(160, 74),
  ),

  risco3: svg(
    '0 0 200 140',
    'Três puxões seguidos na linha de pesca',
    `<path d="M12 94 L30 75" stroke-width="4.2"/>` +
    `<path d="M30 75 Q44 73 58 74 M79 74 Q92 75 104 74 M125 74 Q138 73 150 74 M171 74 L188 74" stroke-width="2.8"/>` +
    puxao(68, 74) +
    puxao(114, 74) +
    puxao(160, 74),
  ),

  unha: svg(
    '0 0 200 140',
    'Arranhão de garra com uma unha torta',
    // Três riscos afiados; o do meio, em âmbar, faz um cotovelo: é a unha torta
    `<path d="M62 22 C70 54 66 88 46 120 C54 86 56 54 62 22 Z" fill="${T}" stroke-width="3"/>` +
    `<path d="M102 16 C108 40 106 56 92 70 C108 82 104 102 88 126 C94 102 94 88 78 72 C94 58 100 42 102 16 Z" fill="${A}" stroke="${A}" stroke-width="3"/>` +
    `<path d="M142 22 C150 54 146 88 126 120 C134 86 136 54 142 22 Z" fill="${T}" stroke-width="3"/>`,
  ),

  farol: svg(
    '0 0 200 140',
    'Torre de farol com facho de luz aceso',
    // Facho luminoso em âmbar saindo da lanterna
    `<path d="M98 40 L188 18 L188 72 L98 48 Z" fill="${A}" fill-opacity=".28" stroke="none"/>` +
    `<path d="M104 39 L182 23 M105 44 L184 45 M104 49 L182 66" stroke="${A}" stroke-width="3"/>` +
    torreFarol +
    `<rect x="82" y="37" width="14" height="15" rx="2" fill="${A}" fill-opacity=".75" stroke="none"/>`,
  ),

  farolApagado: svg(
    '0 0 200 140',
    'Torre de farol apagada à noite',
    torreFarol +
    // Vidro escuro/apagado + lua crescente calma no céu
    `<rect x="82" y="37" width="14" height="15" rx="2" fill="${T}" fill-opacity=".35" stroke="none"/>` +
    `<path d="M89 36 L89 53 M81 44 L97 44" stroke-width="2"/>` +
    `<path d="M158 26 A13 13 0 1 0 168 48 A10 10 0 1 1 158 26 Z" fill="${G}" fill-opacity=".3" stroke-width="2.8"/>`,
  ),

  // ==================== NÓS DA BORDA (60x60) ====================
  noApertado: svg(
    '0 0 60 60',
    'Nó apertado e fechado',
    // Corda esticada entrando pelos dois lados
    `<path d="M4 30 L18 30 M42 30 L56 30" stroke-width="4.2"/>` +
    // Miolo fechado e tenso com duas voltas cruzadas bem apertadas
    `<ellipse cx="30" cy="30" rx="12" ry="11" fill="${A}" fill-opacity=".36" stroke-width="4"/>` +
    `<path d="M22 22 C28 28 32 32 38 38 M38 22 C32 28 28 32 22 38" stroke-width="3.6"/>` +
    `<path d="M30 19 L30 41" stroke="${A}" stroke-width="3.4"/>` +
    // Tracinhos curtos indicando corda puxada
    `<path d="M10 22 L13 25 M10 38 L13 35 M50 22 L47 25 M50 38 L47 35" stroke="${A}" stroke-width="2.4"/>`,
  ),

  noAberto: svg(
    '0 0 60 60',
    'Nó aberto e desfeito',
    // O mesmo fio, agora numa laçada larga e frouxa
    `<path d="M3 42 C20 44 45 42 44 24 C43 10 19 9 17 23 C15 37 38 43 57 41" stroke-width="4.2"/>`,
  ),

  // ==================== PISTAS DOS GUARDIÕES (200x140) ====================
  ficha: svg(
    '0 0 200 140',
    'Ficha de feira presa numa pinça de caranguejo',
    // Ficha redonda de feira com aro âmbar e estrela (sem letras)
    `<circle cx="132" cy="66" r="32" fill="${A}" fill-opacity=".28" stroke-width="3.6"/>` +
    `<circle cx="132" cy="66" r="24" stroke="${A}" stroke-width="2.6" stroke-dasharray="5 4"/>` +
    `<path d="M132 50 L136 61 L147 61 L138 68 L141 79 L132 72 L123 79 L126 68 L117 61 L128 61 Z" fill="${A}" fill-opacity=".65" stroke-width="2.4"/>` +
    // Pinça de caranguejo vindo da esquerda segurando firme a borda da ficha
    `<path d="M24 114 C40 100 50 92 64 84" stroke-width="5"/>` +
    `<path d="M62 84 C60 54 84 34 111 43 C99 52 96 60 102 65 C88 68 82 76 80 82 Z" fill="${G}" fill-opacity=".3" stroke-width="3.4"/>` +
    `<path d="M64 86 C76 106 98 109 115 92 C104 90 98 85 102 78 C90 82 80 84 64 86 Z" fill="${G}" fill-opacity=".3" stroke-width="3.4"/>`,
  ),

  botas: svg(
    '0 0 200 140',
    'Duas botinhas infantis vazias',
    // Bota esquerda (em pé, virada à frente-esquerda)
    `<path d="M54 44 L80 44 L82 88 C92 92 96 102 94 112 L46 112 C42 104 45 94 52 88 Z" fill="${G}" fill-opacity=".24" stroke-width="3.4"/>` +
    `<ellipse cx="67" cy="44" rx="13" ry="4.5" fill="${T}" fill-opacity=".28" stroke-width="3"/>` +
    `<path d="M46 106 L94 106" stroke-width="3"/>` +
    `<path d="M77 62 L85 62 M78 72 L86 72" stroke="${A}" stroke-width="3"/>` +
    // Bota direita (ligeiramente voltada para o outro lado)
    `<path d="M118 48 L144 48 L146 90 C156 94 160 104 158 114 L110 114 C106 106 109 96 116 90 Z" fill="${G}" fill-opacity=".24" stroke-width="3.4"/>` +
    `<ellipse cx="131" cy="48" rx="13" ry="4.5" fill="${T}" fill-opacity=".28" stroke-width="3"/>` +
    `<path d="M110 108 L158 108" stroke-width="3"/>` +
    `<path d="M141 66 L149 66 M142 76 L150 76" stroke="${A}" stroke-width="3"/>` +
    // Linha de chão
    `<path d="M32 118 Q100 115 170 119" stroke="${G}" stroke-width="2.4"/>`,
  ),

  maos: svg(
    '0 0 200 140',
    'Duas mãos pequenas segurando uma vara de pesca',
    // Vara de pesca em diagonal + ponta da linha
    `<path d="M24 122 L172 24" stroke-width="4.8"/>` +
    `<path d="M172 24 Q182 54 176 92" stroke="${A}" stroke-width="2.4"/>` +
    // Mão esquerda (mais abaixo na vara)
    `<path d="M46 118 L62 104 C56 96 60 85 69 84 C73 79 81 80 84 85 C89 82 96 86 95 93 C98 99 93 107 86 108 L70 120" fill="${A}" fill-opacity=".26" stroke-width="3.2"/>` +
    `<path d="M69 84 L77 95 M78 83 L85 93 M86 86 L92 95" stroke-width="2.4"/>` +
    // Mão direita (mais acima, centrada exatamente sobre a vara em (122,57))
    `<path d="M98 80 L110 68 C105 60 108 49 117 48 C121 43 129 44 132 49 C137 46 144 50 143 57 C146 63 141 71 134 72 L116 86" fill="${A}" fill-opacity=".26" stroke-width="3.2"/>` +
    `<path d="M117 48 L125 59 M126 47 L133 57 M134 50 L140 59" stroke-width="2.4"/>`,
  ),

  porta: svg(
    '0 0 200 140',
    'Porta de madeira a boiar no mar calmo',
    // Porta de madeira (mesma forma usada no verso)
    `<path d="M38 66 L156 54 L164 94 L46 106 Z" fill="${G}" fill-opacity=".26" stroke-width="3.6"/>` +
    `<path d="M41 79 L159 67 M43 92 L161 80" stroke-width="2.4"/>` +
    // Duas dobradiças na borda superior
    `<path d="M66 63 L68 72 M122 57 L124 66" stroke-width="4.2"/>` +
    // Maçaneta redonda em âmbar
    `<circle cx="142" cy="76" r="6" fill="${A}" fill-opacity=".82" stroke-width="2.8"/>` +
    // Mar calmo ao redor
    `<path d="M18 106 Q54 99 92 106 Q130 113 182 103" stroke-width="2.8"/>` +
    `<path d="M32 119 Q76 113 118 119 Q152 124 176 117" stroke="${G}" stroke-width="2.6"/>`,
  ),

  pegadas: svg(
    '0 0 200 140',
    'Dois pés descalços de criança e quatro patas de raposa na areia',
    // Pé descalço 1 (esquerda, baixo — 5 dedinhos)
    `<path d="M52 108 C47 94 50 78 60 76 C68 75 72 86 68 98 C66 108 57 114 52 108 Z" fill="${G}" fill-opacity=".28" stroke-width="2.8"/>` +
    `<circle cx="51" cy="69" r="3.2" fill="${T}"/><circle cx="57" cy="67" r="2.5" fill="${T}"/><circle cx="62" cy="68" r="2.2" fill="${T}"/><circle cx="67" cy="70" r="2" fill="${T}"/><circle cx="71" cy="74" r="1.8" fill="${T}"/>` +
    // Pé descalço 2 (esquerda-centro, acima — 5 dedinhos)
    `<path d="M74 62 C69 48 72 32 82 30 C90 29 94 40 90 52 C88 62 79 68 74 62 Z" fill="${G}" fill-opacity=".28" stroke-width="2.8"/>` +
    `<circle cx="73" cy="23" r="3.2" fill="${T}"/><circle cx="79" cy="21" r="2.5" fill="${T}"/><circle cx="84" cy="22" r="2.2" fill="${T}"/><circle cx="89" cy="24" r="2" fill="${T}"/><circle cx="93" cy="28" r="1.8" fill="${T}"/>` +
    // Quatro patas de raposa em âmbar seguindo ao lado
    // Pata 1
    `<ellipse cx="122" cy="112" rx="6.5" ry="5.5" fill="${A}" fill-opacity=".55" stroke="${A}" stroke-width="2.2"/>` +
    `<circle cx="114" cy="103" r="2.4" fill="${A}" stroke="none"/><circle cx="120" cy="100" r="2.5" fill="${A}" stroke="none"/><circle cx="127" cy="101" r="2.5" fill="${A}" stroke="none"/><circle cx="132" cy="105" r="2.3" fill="${A}" stroke="none"/>` +
    // Pata 2
    `<ellipse cx="144" cy="88" rx="6.5" ry="5.5" fill="${A}" fill-opacity=".55" stroke="${A}" stroke-width="2.2"/>` +
    `<circle cx="136" cy="79" r="2.4" fill="${A}" stroke="none"/><circle cx="142" cy="76" r="2.5" fill="${A}" stroke="none"/><circle cx="149" cy="77" r="2.5" fill="${A}" stroke="none"/><circle cx="154" cy="81" r="2.3" fill="${A}" stroke="none"/>` +
    // Pata 3
    `<ellipse cx="126" cy="60" rx="6.5" ry="5.5" fill="${A}" fill-opacity=".55" stroke="${A}" stroke-width="2.2"/>` +
    `<circle cx="118" cy="51" r="2.4" fill="${A}" stroke="none"/><circle cx="124" cy="48" r="2.5" fill="${A}" stroke="none"/><circle cx="131" cy="49" r="2.5" fill="${A}" stroke="none"/><circle cx="136" cy="53" r="2.3" fill="${A}" stroke="none"/>` +
    // Pata 4
    `<ellipse cx="148" cy="36" rx="6.5" ry="5.5" fill="${A}" fill-opacity=".55" stroke="${A}" stroke-width="2.2"/>` +
    `<circle cx="140" cy="27" r="2.4" fill="${A}" stroke="none"/><circle cx="146" cy="24" r="2.5" fill="${A}" stroke="none"/><circle cx="153" cy="25" r="2.5" fill="${A}" stroke="none"/><circle cx="158" cy="29" r="2.3" fill="${A}" stroke="none"/>`,
  ),

  astrolabio: svg(
    '0 0 200 140',
    'Astrolábio com seta virada',
    // Argola de pendurar + anéis do astrolábio
    `<circle cx="100" cy="21" r="6" stroke-width="3"/>` +
    `<circle cx="100" cy="74" r="46" fill="${G}" fill-opacity=".14" stroke-width="3.6"/>` +
    `<circle cx="100" cy="74" r="35" stroke-width="2.6"/>` +
    `<path d="M100 28 L100 39 M100 109 L100 120 M54 74 L65 74 M135 74 L146 74" stroke-width="2.6"/>` +
    `<path d="M69 60 Q100 44 131 60 M69 88 Q100 104 131 88" stroke="${G}" stroke-width="2"/>` +
    // Seta virada em curva (dando meia-volta) em âmbar
    `<path d="M124 88 A26 26 0 1 1 120 56" stroke="${A}" stroke-width="4.4"/>` +
    `<path d="M122 44 L123 59 L108 57" stroke="${A}" stroke-width="4.4"/>` +
    `<circle cx="100" cy="74" r="4.5" fill="${T}"/>`,
  ),

  espelho: svg(
    '0 0 200 140',
    'Folha dobrada com garatuja espelhada ao contrário',
    // Duas metades da folha de papel dobrada no eixo x = 100
    `<path d="M26 30 L100 22 L100 116 L26 122 Z" fill="${G}" fill-opacity=".12" stroke-width="3.2"/>` +
    `<path d="M100 22 L174 30 L174 122 L100 116 Z" fill="${G}" fill-opacity=".24" stroke-width="3.2"/>` +
    `<path d="M100 22 L100 116" stroke-width="2.6" stroke-dasharray="5 4"/>` +
    // Garatuja original à esquerda (sem letras)
    `<path d="M46 92 C44 68 58 50 76 54 C86 56 84 72 72 74 C60 76 62 94 82 94" stroke-width="3.6"/>` +
    `<circle cx="52" cy="52" r="4" fill="${T}"/>` +
    // Mesma garatuja espelhada ao contrário à direita (simétrica em x = 100), em âmbar
    `<path d="M154 92 C156 68 142 50 124 54 C114 56 116 72 128 74 C140 76 138 94 118 94" stroke="${A}" stroke-width="3.6"/>` +
    `<circle cx="148" cy="52" r="4" fill="${A}" stroke="none"/>`,
  ),

  pata: svg(
    '0 0 200 140',
    'Marca de pata de raposa como assinatura',
    // Almofada central
    `<path d="M100 68 C114 68 126 84 122 98 C118 108 107 104 100 104 C93 104 82 108 78 98 C74 84 86 68 100 68 Z" fill="${A}" fill-opacity=".38" stroke-width="3.6"/>` +
    // Quatro dedinhos em arco
    `<ellipse cx="67" cy="64" rx="9" ry="12" transform="rotate(-24 67 64)" fill="${A}" fill-opacity=".38" stroke-width="3.2"/>` +
    `<ellipse cx="88" cy="44" rx="9" ry="13" transform="rotate(-8 88 44)" fill="${A}" fill-opacity=".38" stroke-width="3.2"/>` +
    `<ellipse cx="112" cy="44" rx="9" ry="13" transform="rotate(8 112 44)" fill="${A}" fill-opacity=".38" stroke-width="3.2"/>` +
    `<ellipse cx="133" cy="64" rx="9" ry="12" transform="rotate(24 133 64)" fill="${A}" fill-opacity=".38" stroke-width="3.2"/>` +
    // Traço suave de assinatura embaixo
    `<path d="M58 122 Q100 116 142 122" stroke-width="2.6"/>`,
  ),

  // ==================== VERSO — A REVELAÇÃO (320x200) ====================
  verso1: svg(
    '0 0 320 200',
    'Menino de três anos descalço sentado na porta à deriva segurando a vara de pesca com ar de espanto',
    // Horizonte e mar calmo
    `<path d="M16 126 Q66 123 116 125 M168 126 Q230 129 304 125" stroke="${G}" stroke-width="2.2"/>` +
    `<path d="M14 156 Q72 149 130 156 Q192 163 250 155 Q282 151 306 156" stroke-width="2.8"/>` +
    `<path d="M30 176 Q104 170 176 177 Q244 183 294 175" stroke="${G}" stroke-width="2.4"/>` +
    meninoNaPorta +
    // Linha âmbar descendo até a boia no mar
    `<path d="M264 46 Q272 94 274 134" stroke="${A}" stroke-width="2.6"/>` +
    // Mesma boia de cortiça flutuando à direita
    `<path d="M274 134 C282 134 285 142 283 149 C280 154 274 156 274 156 C274 156 268 154 265 149 C263 142 266 134 274 134 Z" fill="${A}" fill-opacity=".55" stroke-width="2.6"/>`,
  ),

  verso2: svg(
    '0 0 320 200',
    'Linha contínua da vara até a praia onde a raposa puxa a boia com os dentes',
    // Praia à direita e mar calmo à esquerda
    `<path d="M176 197 C180 176 194 165 218 163 L314 160 L314 197 Z" fill="${G}" fill-opacity=".2" stroke="none"/>` +
    `<path d="M176 197 C180 176 194 165 218 163 L314 160" stroke-width="3"/>` +
    `<path d="M4 154 Q70 148 126 154 Q154 158 184 152" stroke-width="2.6"/>` +
    `<path d="M16 174 Q84 169 158 175" stroke="${G}" stroke-width="2.4"/>` +
    `<g transform="translate(-45 33) scale(.75)">${meninoNaPorta}</g>` +
    // Cauda farta, com a ponta marcada
    `<path d="M268 126 C292 134 318 110 306 72 C288 78 268 94 262 116 Z" fill="${A}" fill-opacity=".5" stroke-width="3.2"/>` +
    `<path d="M285 85 L294 92 L300 86 L309 94" stroke-width="2.4"/>` +
    // Patas de trás e da frente, fincadas na areia
    `<path d="M262 138 L273 149 L265 162 M250 140 L259 150 L250 163 M232 138 L216 163 M224 134 L203 165" stroke-width="5"/>` +
    // Corpo inclinado para trás
    `<path d="M216 112 C234 106 260 108 272 120 C280 132 272 146 256 145 L230 144 C218 140 212 126 216 112 Z" fill="${A}" fill-opacity=".5" stroke-width="3.2"/>` +
    // Orelhas grandes, cabeça e focinho fino
    `<path d="M205 88 L203 62 L219 84 Z M219 84 L232 61 L233 94 Z" fill="${A}" fill-opacity=".5" stroke-width="3.2"/>` +
    `<path d="M176 108 L200 92 C208 82 226 82 233 93 C238 106 232 119 220 122 L198 119 Z" fill="${A}" fill-opacity=".5" stroke-width="3.2"/>` +
    `<circle cx="177" cy="107" r="3.6" fill="${T}" stroke="none"/>` +
    `<circle cx="207" cy="101" r="3" fill="${T}" stroke="none"/>` +
    // Linha contínua da ponta da vara até a boia presa nos dentes
    `<path d="M153 67.5 Q156 98 171 116" stroke="${A}" stroke-width="3.4"/>` +
    `<ellipse cx="180" cy="121" rx="11" ry="7.5" transform="rotate(24 180 121)" fill="${A}" fill-opacity=".9" stroke-width="2.8"/>` +
    // Força do puxão
    `<path d="M246 94 L254 86 M252 101 L262 96" stroke="${A}" stroke-width="2.6"/>`,
  ),

  verso3: svg(
    '0 0 320 200',
    'Vara caída na areia e o menino abraçando a raposa',
    // Fundo calmo de praia e mar suave à esquerda
    `<path d="M12 144 Q52 139 92 145" stroke="${G}" stroke-width="2.4"/>` +
    `<path d="M16 164 Q156 156 304 166" stroke="${G}" stroke-width="2.6"/>` +
    // Vara de pesca caída na areia + linha solta ligada na lateral da boia
    `<path d="M24 176 L108 164" stroke-width="3.8"/>` +
    `<path d="M108 164 C116 168 112 178 121 172" stroke="${A}" stroke-width="2.4"/>` +
    `<ellipse cx="128" cy="171" rx="7" ry="5" fill="${A}" fill-opacity=".62" stroke-width="2.4"/>` +
    // Menino ajoelhado na areia (mesmo cabelo escuro curto, cabeça grande ligada ao corpo em y = 107, descalço)
    `<path d="M142 158 C138 153 142 146 154 144 L174 148 L170 162 L148 161 Z" fill="${G}" fill-opacity=".22" stroke-width="3"/>` +
    `<path d="M154 107 C148 122 148 140 154 154 L182 154 C186 140 186 121 180 107 Z" fill="${G}" fill-opacity=".26" stroke-width="3.2"/>` +
    `<circle cx="174" cy="86" r="22" stroke-width="3.4"/>` +
    `<path d="M152 84 C152 65 166 59 183 63 C192 65 196 73 196 81 C188 74 176 73 166 76 C158 78 154 81 152 84 Z" fill="${T}" stroke-width="2.6"/>` +
    `<path d="M180 62 Q185 56 190 62" stroke-width="2.4"/>` +
    // Olhinho fechado feliz e sorriso doce
    `<path d="M178 86 Q183 82 188 86 M180 96 Q185 100 190 95" stroke-width="2.6"/>` +
    // Raposa sentada aconchegada no abraço (cauda farta ligada ao flanco, orelhas grandes, focinho fino)
    `<path d="M248 156 C278 156 298 134 294 108 C280 107 264 122 250 140 Z" fill="${A}" fill-opacity=".44" stroke-width="3.4"/>` +
    `<path d="M282 117 Q288 120 291 126" stroke-width="2.2"/>` +
    `<path d="M202 118 C216 114 238 116 248 132 C254 144 252 156 244 162 L200 162 C194 150 195 130 202 118 Z" fill="${A}" fill-opacity=".38" stroke-width="3.2"/>` +
    `<path d="M198 162 L198 144 M213 162 L213 148" stroke-width="3"/>` +
    // Cabeça da raposa encostada no ombro do menino + orelhas grandes
    `<path d="M192 104 L208 94 C222 92 232 102 228 114 C222 122 208 122 196 114 Z" fill="${A}" fill-opacity=".44" stroke-width="3.2"/>` +
    `<path d="M208 94 L206 72 L219 92 M219 94 L228 74 L230 98" fill="${A}" fill-opacity=".44" stroke-width="3"/>` +
    `<circle cx="192" cy="107" r="2.6" fill="${T}"/>` +
    `<path d="M204 106 Q209 102 214 106" stroke-width="2.4"/>` +
    // Braços do menino abraçando a raposa por cima
    `<path d="M174 114 C190 116 206 122 222 124" stroke-width="4.2"/>` +
    `<path d="M168 126 C186 132 202 134 216 132" stroke-width="3.6"/>` +
    // Brilhinhos suaves de carinho acima do abraço
    `<path d="M198 54 L200 44 M212 58 L218 50 M184 56 L180 48" stroke="${A}" stroke-width="2.8"/>`,
  ),

  // ==================== FIM (200x140) ====================
  maoEPata: svg(
    '0 0 200 140',
    'Marca de mão de criança e marca de pata de raposa lado a lado se tocando',
    // Dois carimbos no papel: a mão do menino e a pata da raposa
    `<g opacity=".85" stroke="${T}" stroke-width="13"><path d="M46 72 L34 46 M60 66 L55 32 M74 66 L77 33 M87 73 L97 45 M88 98 L106 84"/><path d="M52 82 C60 76 78 76 84 84 C88 96 82 110 68 111 C54 110 47 96 52 82 Z" fill="${T}"/></g>` +
    `<g fill="${A}" stroke="${A}" stroke-width="3"><ellipse cx="121" cy="79" rx="8" ry="11" transform="rotate(-24 121 79)"/><ellipse cx="137" cy="61" rx="8.5" ry="12" transform="rotate(-8 137 61)"/><ellipse cx="157" cy="61" rx="8.5" ry="12" transform="rotate(8 157 61)"/><ellipse cx="173" cy="79" rx="8" ry="11" transform="rotate(24 173 79)"/><path d="M147 80 C160 80 170 94 169 104 C167 114 156 111 147 111 C138 111 127 114 125 104 C124 94 134 80 147 80 Z"/></g>`,
  ),

  biscoito: svg(
    '0 0 200 140',
    'Quatro puxõezinhos na linha de pesca ao lado de um biscoito',
    // Linha de pesca em cima com quatro puxões contáveis
    `<path d="M16 48 Q28 46 36 47 M57 47 Q66 48 72 47 M93 47 Q102 46 108 47 M129 47 Q138 48 144 47 M165 47 L186 47" stroke-width="2.8"/>` +
    puxao(46, 47, 11) +
    puxao(82, 47, 11) +
    puxao(118, 47, 11) +
    puxao(154, 47, 11) +
    // Biscoito redondo crocante embaixo
    `<path d="M68 104 C66 88 80 78 100 78 C120 78 134 88 132 104 C130 119 116 126 100 126 C84 126 70 119 68 104 Z" fill="${A}" fill-opacity=".38" stroke-width="3.4"/>` +
    `<path d="M74 103 C74 92 84 85 100 85 C116 85 126 92 126 103" stroke="${A}" stroke-width="2.2" stroke-dasharray="4 5"/>` +
    // Gotinhas / furinhos do biscoito
    `<circle cx="88" cy="96" r="2.8" fill="${T}"/><circle cx="104" cy="93" r="2.6" fill="${T}"/><circle cx="116" cy="102" r="2.8" fill="${T}"/><circle cx="96" cy="109" r="2.8" fill="${T}"/><circle cx="83" cy="109" r="2.4" fill="${T}"/><circle cx="111" cy="114" r="2.4" fill="${T}"/>`,
  ),
})

export function desenho(nome) {
  return typeof nome === 'string' && Object.prototype.hasOwnProperty.call(desenhos, nome)
    ? desenhos[nome]
    : ''
}

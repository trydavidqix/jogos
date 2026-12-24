// Desenhos do caderno: o mesmo lugar em quatro tintas, a folha dobrada e o verso do bilhete.
const TINTA={
  1:{ceu:['#b9a5dd','#ffd3a8'],sol:'#fff3b0',serra:'#8d86b8',mar:'#6fa5c4',chao:'#a3b255',rio:'#7cc0d8',casa:'#fff0dc',telha:'#d9684a',copa:'#5f8c46',tronco:'#7a5238',vela:'#fff8e6',traco:'none',w:0,filtro:'url(#f12pincel)'},
  2:{ceu:['#f3e6c6','#f0b98f'],sol:'#cb2f22',serra:'#5f8a9a',mar:'#2c5a7c',chao:'#c5c493',rio:'#4f8ba5',casa:'#f5ead0',telha:'#5d6d78',copa:'#4c7358',tronco:'#33424f',vela:'#f5ead0',traco:'#1d3047',w:1.5,filtro:''},
  3:{ceu:['#27b3ee','#ffe14a'],sol:'#ff8a1f',serra:'#6a5be0',mar:'#1484e8',chao:'#72d636',rio:'#19c2f0',casa:'#fff',telha:'#f0283c',copa:'#12a34a',tronco:'#8a3a12',vela:'#fff',traco:'#0b0710',w:3,filtro:''},
  4:{ceu:['#20332c','#20332c'],sol:'none',serra:'none',mar:'none',chao:'none',rio:'none',casa:'none',telha:'none',copa:'none',tronco:'none',vela:'none',traco:'#f1f0e6',w:1.8,filtro:'url(#f12giz)'}
}
let n=0
export function pintura({sol,serra,casa,rio,arvores,barco},e){
  const c=TINTA[e],id='q12'+(n=(n+1)%90),l=casa?122:38,r=rio?131:29,s=`stroke="${c.traco}" stroke-width="${c.w}" stroke-linejoin="round" stroke-linecap="round"`
  const picos=Array.from({length:serra},(_,i)=>{const x=80+(i-(serra-1)/2)*38,h=i%2?25:33;return `<path d="M${x-25} 58L${x-5} ${58-h} ${x+2} ${61-h} ${x+25} 58Z" fill="${c.serra}" ${s}/>`}).join('')
  const arv=Array.from({length:arvores},(_,i)=>{const x=80+(i-(arvores-1)/2)*14.5,y=88+(i%2)*5;return `<path d="M${x} ${y+9}V${y}" stroke="${c.traco==='none'||e===3?c.tronco:c.traco}" stroke-width="3"/><circle cx="${x}" cy="${y-5}" r="6.2" fill="${c.copa}" ${s}/>`}).join('')
  return `<svg class="quadro12 e${e}" viewBox="0 0 160 112" preserveAspectRatio="xMidYMid slice"><defs>
   <linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${c.ceu[0]}"/><stop offset=".6" stop-color="${c.ceu[1]}"/></linearGradient>
   <pattern id="${id}p" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="3" cy="3" r="1.35" fill="#e83a2e" opacity=".5"/></pattern>
   <filter id="f12pincel" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".07 .16" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter>
   <filter id="f12giz" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="2.4"/></filter></defs>
   <rect width="160" height="112" fill="url(#${id})"/><g filter="${c.filtro}">
   <circle cx="${[24,80,136][sol]}" cy="15" r="9" fill="${c.sol}" ${s}/>${picos}
   <path d="M-6 58H166V73H-6Z" fill="${c.mar}" ${s}/><path d="M-6 73Q80 66 166 73V120H-6Z" fill="${c.chao}" ${s}/>
   <path d="M${r-4} 71Q${r+8} 84 ${r-6} 93T${r-2} 118H${r+15}Q${r+18} 104 ${r+9} 95T${r+8} 71Z" fill="${c.rio}" ${s}/>
   ${barco?`<path d="M72 65H92L88 70H76Z" fill="${c.casa}" ${s}/><path d="M82 64V48L93 62Z" fill="${c.vela}" ${s}/>`:''}
   <g transform="translate(${l+(casa===rio?(casa?-21:21):0)} 78)"><path d="M-10 14V-2H10V14Z" fill="${c.casa}" ${s}/><path d="M-13 -1L0 -12 13 -1Z" fill="${c.telha}" ${s}/><path d="M-3 14V5H3V14Z" fill="${c.telha}" ${s}/></g>${arv}
   ${e===3?`<rect y="80" width="160" height="32" fill="url(#${id}p)"/>`:''}${e===2?'<path d="M0 6H160M0 12H160M0 20H160M0 29H160" stroke="#7c5a35" stroke-width=".7" opacity=".28"/>':''}</g></svg>`
}
const pata=(x,y)=>`<g transform="translate(${x} ${y})"><ellipse cy=".13" rx=".22" ry=".17"/><circle cx="-.24" cy="-.06" r=".085"/><circle cx="-.09" cy="-.22" r=".09"/><circle cx=".09" cy="-.22" r=".09"/><circle cx=".24" cy="-.06" r=".085"/></g>`
const linhas=k=>Array.from({length:k-1},(_,i)=>`<path d="M${i+1} 0V${k}M0 ${i+1}H${k}"/>`).join('')
export const aberta=g=>{const k=g.length;return `<svg class="folha12" viewBox="-.15 -.15 ${k+.3} ${k+.3}"><rect width="${k}" height="${k}" rx=".12" class="papel"/><g class="grade">${linhas(k)}</g>${g.flatMap((l,i)=>l.map((v,j)=>v?pata(j+.5,i+.5):'')).join('')}</svg>`}
export function dobrada({n:k,dobras,marcas}){
  const w=dobras.includes('v')?k/2:k,h=dobras.includes('h')?k/2:k
  // O pedaço que ficou por baixo aparece só em tracejado, com a seta da dobra.
  return `<svg class="folha12 mestre" viewBox="-.2 -.2 ${k+.4} ${k+.4}"><rect width="${k}" height="${k}" rx=".12" class="sombra"/><rect width="${w}" height="${h}" rx=".12" class="papel"/>
   <g class="grade"><svg x="0" y="0" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${linhas(k)}</svg></g>${marcas.map(([l,c])=>pata(c+.5,l+.5)).join('')}
   ${dobras.includes('v')?`<path class="vinco" d="M${k/2} 0V${h}"/><path class="seta" d="M${k*.82} ${h*.5}Q${k*.66} ${h*.5-k*.16} ${k*.55} ${h*.5}m0 ${-k*.05}v${k*.05}h${k*.05}"/>`:''}
   ${dobras.includes('h')?`<path class="vinco" d="M0 ${k/2}H${w}"/><path class="seta" d="M${w*.5} ${k*.82}Q${w*.5-k*.16} ${k*.66} ${w*.5} ${k*.55}m${-k*.05} 0h${k*.05}v${k*.05}"/>`:''}</svg>`
}
const M='fill="none" stroke="#4a3320" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"'
const menino=(x,y,b)=>`<g transform="translate(${x} ${y})" ${M}><circle cy="-40" r="11" fill="#ffe9c4"/><path d="M-12 -44Q0 -60 12 -44M0 -29V-10M0 -10L-7 4M0 -10L7 4M0 -24${b}"/></g>`
const raposa=(x,y,k=1)=>`<g transform="translate(${x} ${y}) scale(${k} 1)" ${M}><path fill="#ff9d57" d="M-22 -14Q-22 -27 -4 -26L6 -30 9 -41 16 -33 23 -41 26 -28 34 -22 20 -16 14 -13H-16Z"/><path fill="#fff3dc" d="M-22 -16Q-45 -18 -42 -38 -30 -36 -20 -24"/><path d="M-14 -13V2M-4 -13V2M8 -14V2M15 -15V2"/><circle cx="24" cy="-28" r="1.6" fill="#4a3320"/></g>`
export const verso=[
  `<svg viewBox="0 0 200 130"><path d="M18 112H112L104 122H26Z" fill="#b98350" stroke="#4a3320" stroke-width="3"/>${menino(62,108,'L18 -26M0 -22L14 -30')}<path ${M} d="M66 88L132 22"/><path d="M132 22Q150 60 152 112" fill="none" stroke="#c0453a" stroke-width="2"/><path d="M0 116Q25 108 50 116T100 116 150 116 200 116" ${M} stroke="#3f86a5"/></svg>`,
  `<svg viewBox="0 0 200 130"><path d="M0 26Q90 10 130 84" fill="none" stroke="#c0453a" stroke-width="2.4"/><circle cx="133" cy="92" r="10" fill="#ff7f6a" stroke="#4a3320" stroke-width="3"/><path d="M123 92H143" stroke="#fff" stroke-width="4"/>${raposa(178,116,-1)}<path d="M0 118H200" ${M} stroke="#c9a15e"/></svg>`,
  `<svg viewBox="0 0 200 130">${menino(84,116,'L20 -22M0 -20L20 -16')}${raposa(126,116,-1)}<path d="M22 122L62 104" ${M}/><path d="M36 44v22M50 44v22" ${M} stroke="#c0453a"/><g transform="translate(166 46) scale(40)" fill="#c0453a">${pata(0,0)}</g><path d="M0 124H200" ${M} stroke="#c9a15e"/></svg>`
]

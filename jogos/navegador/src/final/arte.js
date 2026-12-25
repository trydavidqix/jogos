// Desenhos do caderno: as chapas da lente, a rede embaraçada e o último bilhete.
import {seguir} from './enigmas.js'
const quad=(g,aberta,fechada,extra='')=>{const n=g.length;return `${g.map((l,y)=>l.map((v,x)=>`<rect x="${x+.09}" y="${y+.09}" width=".82" height=".82" rx=".16" fill="${v?aberta:fechada}"/>`).join('')).join('')}${extra}`}
/** Chapa de latão com janelas abertas (claras) e fechadas (escuras). `gira` mostra a volta que ela vai dar. */
export function chapa(g,gira=0,espaco=gira){
  const n=g.length
  const seta=gira?`<g class="volta" transform="translate(${n/2-.5} ${n+1.0})"><path d="${gira===90?'M-.55 .12A.55 .5 0 0 1 .1 -.36':'M-.55 .12A.55 .5 0 1 1 .5 .22'}" fill="none"/><path class="bico" d="${gira===90?'M.02 -.62L.42 -.34 -.02 -.10Z':'M.22 .16L.52 .52 .76 .10Z'}"/><text x="1.0" y=".28">${gira}°</text></g>`:''
  return `<svg class="chapa" viewBox="-.35 -.35 ${n+.7} ${n+.7+(espaco?1.25:0)}"><rect x="-.28" y="-.28" width="${n+.56}" height="${n+.56}" rx=".3" class="latao"/>${quad(g,'#fff3c4','#6b4a1c')}<circle cx=".02" cy=".02" r=".12" class="prego"/>${seta}</svg>`
}
/** O desenho de luz na parede. */
export const claridade=g=>`<svg class="claridade" viewBox="-.2 -.2 ${g.length+.4} ${g.length+.4}"><rect x="-.2" y="-.2" width="${g.length+.4}" height="${g.length+.4}" rx=".25" fill="#0d1a36"/>${quad(g,'#ffd873','#1b2c52')}</svg>`
const cores=['#f3e6c8','#e9d3a6','#f7efdc','#dcc79c','#efe0bd']
/** A rede: linhas que se cruzam. Só a ponta de partida tem cor; `ate` pinta a linha certa até essa coluna. */
export function rede(c,ate=0){
  const col=c.trocas.length,L=54,H=34,w=col*L+90,h=(c.n-1)*H+44,y=i=>22+i*H,x=k=>45+k*L
  const linhas=Array.from({length:c.n},(_,i)=>{
    const s=seguir(c,i);let d=`M10 ${y(i)}H${x(0)}`;for(let k=0;k<col;k++)d+=`C${x(k)+L*.5} ${y(s[k])} ${x(k)+L*.5} ${y(s[k+1])} ${x(k+1)} ${y(s[k+1])}`;return {i,s,d:d+`H${w-34}`}
  })
  const parte=()=>{const s=linhas[c.de].s;let d=`M10 ${y(c.de)}H${x(0)}`;for(let k=0;k<ate;k++)d+=`C${x(k)+L*.5} ${y(s[k])} ${x(k)+L*.5} ${y(s[k+1])} ${x(k+1)} ${y(s[k+1])}`;return d}
  return `<svg class="rede14" viewBox="0 0 ${w} ${h}">${linhas.map(({i,d})=>`<path d="${d}" class="sombra"/><path d="${d}" stroke="${cores[i]}"/>`).join('')}<path d="${parte()}" class="minha"/>
   <circle cx="12" cy="${y(c.de)}" r="9" class="ponta"/>${Array.from({length:c.n},(_,i)=>`<g transform="translate(${w-20} ${y(i)})"><circle r="13" class="fim"/><text y="5">${i+1}</text></g>`).join('')}</svg>`
}
export const poste=i=>`<svg class="poste" viewBox="0 0 60 64"><path d="M20 60V22Q20 12 30 12T40 22V60Z" fill="#a8743f" stroke="#4a2e18" stroke-width="3"/><path d="M17 34H43M17 40H43" stroke="#f1dfb4" stroke-width="5"/><circle cx="30" cy="22" r="13" fill="#fff3d0" stroke="#4a2e18" stroke-width="3"/><text x="30" y="28">${i+1}</text></svg>`
const mao='<g fill="#c0593a"><ellipse cx="0" cy="8" rx="9" ry="8"/><path d="M-10 4L-15 -4M-6 -1L-8 -13M0 -2V-15M6 -1L8 -13" stroke="#c0593a" stroke-width="5" stroke-linecap="round"/></g>'
const pata='<g fill="#4a3320"><ellipse cy="7" rx="11" ry="8.5"/><circle cx="-12" cy="-3" r="4.4"/><circle cx="-4.5" cy="-11" r="4.8"/><circle cx="4.5" cy="-11" r="4.8"/><circle cx="12" cy="-3" r="4.4"/></g>'
export const marcas=`<svg class="marcas14" viewBox="0 0 150 60"><path d="M44 34Q75 52 106 34" fill="none" stroke="#c0453a" stroke-width="2.5" stroke-dasharray="1 0"/><g transform="translate(34 30)">${mao}</g><g transform="translate(116 30) rotate(-8)">${pata}</g></svg>`

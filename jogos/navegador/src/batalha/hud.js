import { GOLPES,CARGA } from './golpes.js'
import './hud.css'
const icones=[
  '<path d="M5 31 30 5Q42 29 18 35M27 8Q18 20 30 23"/>',
  '<path d="M7 16Q6 2 22 9C45 21 9 40 7 24Q7 16 21 16Q40 16 28 36"/>',
  '<path d="m6 31 13-16 5 4 9-12-5 18-6-4-16 10ZM8 9v8m-4-4h8"/>',
  Array.from({length:6},(_,i)=>'<ellipse cx="20" cy="10" rx="4" ry="7" transform="rotate('+60*i+' 20 20)"/>').join('')
]
export function criarPainel(pai,enviar){
  const el=document.createElement('section')
  el.className='combate'
  el.innerHTML=`
    <div class="energia"><b>Mil flores</b><div><i></i></div></div>
    <div class="placar"><strong>0</strong> brotos</div>
    <div class="serie"><strong></strong><small> seguidos</small></div>
    <div class="centena"></div><div class="nomeGolpe"></div>
    <div class="golpes">${GOLPES.map((g,i)=>`<button class="g${i}" aria-label="${g.tecla} · ${g.nome}" data-g="${i}"><svg viewBox="0 0 40 40">${icones[i]}</svg><span>${g.tecla}</span><b>${g.nome}</b></button>`).join('')}</div>`
  pai.append(el)
  const $=n=>el.querySelector(n)
  el.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(b)enviar(Number(b.dataset.g))
  })
  let ult=''
  return (b,ativa)=>{
    el.hidden=!ativa||b.foco
    if(el.hidden)return
    const letra=b.ataque?.id,centena=b.placa?.n
    const chave=[b.total,b.sequencia,b.carga,centena,letra,b.espera>0].join()
    if(chave===ult)return
    ult=chave
    $('.placar strong').textContent=b.total
    $('.serie').hidden=!b.sequencia
    $('.serie strong').textContent=b.sequencia
    $('.energia i').style.width=(100*b.carga/CARGA)+'%'
    $('.g3').classList.toggle('pronta',b.carga===CARGA)
    $('.energia b').textContent=b.carga===CARGA?'I · Mil flores!':'Mil flores'
    $('.centena').hidden=!centena
    if(centena)$('.centena').textContent='✦  '+centena+' brotos livres!  ✦'
    $('.nomeGolpe').textContent=GOLPES[letra]?.nome??(b.espera>0?'Junte luz com J, K ou L':'')
  }
}

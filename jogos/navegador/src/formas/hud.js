import './hud.css'

// Silhuetas desenhadas à mão numa grelha de 24, só com curvas simples.
export const DESENHOS={
  menino:'<path d="M12 3.2a4 4 0 0 1 4 4 4 4 0 0 1-8 0 4 4 0 0 1 4-4ZM4.8 7.4c0-1 3.2-1.1 7.2-1.1s7.2.1 7.2 1.1-14.4 1-14.4 0ZM12 12.4c4 0 6.6 2.7 6.6 8.1H5.4c0-5.4 2.6-8.1 6.6-8.1Z"/>',
  urso:'<path fill-rule="evenodd" d="M5.9 3.4c1.5 0 2.5.7 3 1.8a9.600 9.600 0 0 1 6.200 0c.5-1.100 1.500-1.800 3-1.800a3 3 0 0 1 1.700 5.500 8 8 0 0 1 .7 3.300c0 5-3.700 8.400-8.500 8.400s-8.500-3.400-8.500-8.400a8 8 0 0 1 .7-3.300A3 3 0 0 1 5.900 3.400ZM8.600 9.600a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400Zm6.800 0a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400ZM12 12.600c-1.900 0-3.300 1.300-3.300 2.900s1.400 2.700 3.300 2.700 3.300-1.100 3.300-2.700-1.400-2.900-3.300-2.900Z"/>',
  raposa:'<path fill-rule="evenodd" d="M3.200 2.600 9 6.800a11 11 0 0 1 6 0l5.800-4.200c.9 4.700.6 8.300-.9 11.200L12 21.400l-7.900-7.600C2.600 10.900 2.300 7.300 3.200 2.600Zm4.900 8.300a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400Zm7.800 0a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400ZM12 16.600l-1.700 1.300 1.700 1.700 1.700-1.700Z"/>',
  golfinho:'<path d="M2 14.200c2-5.500 6-8.500 10.600-8.700.4-1.500 1.500-2.600 3.300-3-.3 1.300-.2 2.500.4 3.600 3 1.200 5 3.600 5.700 6.700-1.700-.9-3.600-1.200-5.600-1-3.100.3-5.200 1.500-6.800 3.900.6 1.300.6 2.700-.1 4.300-1-1.300-2.100-2.200-3.500-2.700-1.400 1-2.900 1.400-4.500 1.200.9-1 1.500-2.500.5-4.300Z"/>',
  falcao:'<path d="M12 6.200c.9 0 1.600.6 1.900 1.500C16.500 5.500 20 5 23.200 6.400c-1 4.200-4 6.900-8.200 7.700l1.700 5.300-4.700-2.100-4.700 2.100L9 14.100C4.800 13.300 1.800 10.600.8 6.400 4 5 7.500 5.500 10.100 7.700c.3-.9 1-1.500 1.900-1.500Z"/>'
}
const ORDEM=['menino','urso','raposa','golfinho','falcao']
const NOMES={menino:'Menino',urso:'Urso',raposa:'Raposa',golfinho:'Golfinho',falcao:'Falcão'}
const GUIAS={
  menino:'',
  urso:'F parte pedras rachadas',
  raposa:'Siga o faro  ·  F cava',
  golfinho:'Shift nada depressa  ·  Espaço salta fora da água',
  falcao:'S mergulha  ·  passe rente ao mar para ganhar velocidade'
}

export function criarHud(total=12,raiz=document.body){
  const caixa=document.createElement('div'),carta=document.createElement('aside')
  caixa.id='formas';carta.id='adivinha';carta.hidden=true;carta.setAttribute('role','status')
  caixa.innerHTML='<div class="penas" hidden>'+'<b></b>'.repeat(8)+'</div><div class="faro" hidden role="meter" aria-label="Faro" aria-valuemin="0" aria-valuemax="100"><b></b></div>'+
    '<small></small><div class="roda"><kbd>Tab</kbd>'+ORDEM.map(id=>`<i data-forma="${id}" title="${NOMES[id]}"><svg viewBox="0 0 24 24" aria-hidden="true">${DESENHOS[id]}</svg></i>`).join('')+'<small class="conta"></small></div>'
  carta.innerHTML='<small></small><p></p><em></em>'
  raiz.append(caixa,carta)
  const penas=caixa.querySelector('.penas'),faro=caixa.querySelector('.faro'),guia=caixa.querySelector(':scope > small')
  const icones=[...caixa.querySelectorAll('i')],conta=caixa.querySelector('.conta')
  let ate=0,visto=''
  const escrever=(o,t)=>{if(o.textContent!==t)o.textContent=t}
  return {
    caixa,carta,
    adivinha(forma,texto,dica,tempo){
      escrever(carta.children[0],'Totem  ·  '+NOMES[forma])
      escrever(carta.children[1],texto)
      escrever(carta.children[2],dica);carta.children[2].hidden=!dica
      carta.hidden=false;ate=tempo+12
    },
    fechar(){carta.hidden=true;ate=0},
    atualizar(f,tempo,{oculto=false,serve='menino'}={}){
      caixa.hidden=oculto
      if(tempo>ate||oculto)carta.hidden=true
      if(oculto)return
      const estado=[f.forma,serve,f.feitas.size].join()
      if(estado!==visto){
        visto=estado
        for(const i of icones){
          const id=i.dataset.forma
          i.classList.toggle('agora',id===f.forma)
          i.classList.toggle('serve',id===serve&&id!==f.forma)
          i.classList.toggle('ouro',id!=='menino'&&f.dourada(id))
        }
        escrever(conta,f.feitas.size+'/'+total)
        escrever(guia,GUIAS[f.forma]);guia.hidden=!GUIAS[f.forma]
      }
      const cheira=f.forma==='raposa'
      if(faro.hidden===cheira)faro.hidden=!cheira
      if(cheira){
        const n=Math.round(f.faro*100)
        faro.firstChild.style.width=n+'%';faro.setAttribute('aria-valuenow',n)
      }
      const passada=!!f.penas
      if(penas.hidden===passada)penas.hidden=!passada
      if(passada)[...penas.children].forEach((b,i)=>b.classList.toggle('sim',f.penas.apanhadas.has(i)))
    }
  }
}

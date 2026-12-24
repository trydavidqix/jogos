import {dicaDoLugar} from '../mapa/lugares.js'
import {desenho} from '../mapa/desenhos.js'

// Textos sobre a imagem: nome do lugar, contagem, dica, velocidade e teclas.
export function criarTextos(){
  const [local,placar,dica,ajuda,visor,guia]=['#local strong','#placar','#dica','#ajuda','#velocidade','#guia'].map(s=>document.querySelector(s))
  let anterior='',aviso='',ate=0,voava=false
  const papel = document.querySelector('#bilhete')
  const pista = papel.querySelector('.pista-rota')
  const corda = papel.querySelector('.corda')
  corda.querySelector('span').innerHTML = desenho('noApertado') + desenho('noAberto')
  let exibido = null
  addEventListener('keydown',e=>{
    if(e.code==='KeyH' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) document.body.classList.toggle('limpo')
  })
  const situacao={puxar:'F agora!',lancar:'Aguarde a fisgada…',esperar:'Aguarde a fisgada…'}
  return {
    bilhete(cartao) {
      if (cartao === exibido) return
      exibido = cartao
      papel.hidden = !cartao
      if (!cartao) return
      const solto = cartao.no === 'noAberto'
      papel.classList.toggle('pisada', !!cartao.pisada)
      papel.classList.toggle('com-no', !!cartao.no)
      papel.classList.toggle('solto', solto)
      corda.hidden = !solto
      pista.hidden = !cartao.no
      pista.innerHTML = desenho(cartao.desenho ?? cartao.no)
      if (papel.dataset.tipo !== cartao.tipo) papel.dataset.tipo = cartao.tipo
      for (const [tag, texto] of [['strong', cartao.titulo], ['p', cartao.texto], ['small', cartao.dica ?? '']]) {
        const linha = papel.querySelector(tag)
        if (linha.textContent !== texto) linha.textContent = texto
      }
    },
    // Mensagem curta que passa à frente das outras durante 3 segundos.
    dizer(texto,tempo){aviso=texto;ate=tempo+3},
    lugar(texto){
      if(anterior===texto) return
      anterior=texto
      const [nome,...progresso]=texto.split('  ·  ')
      local.textContent=nome
      placar.textContent=progresso.join('   ·   ')
    },
    atualizar({x,y,z,tempo,voo,travar,pesca,margem,acao}){
      const mensagem=acao??(tempo<ate?aviso:
        voo.ativo?(travar?'Pouse sobre uma trilha livre':voo.corrente>.22?'Corrente ascendente':''):
        situacao[pesca]??(margem?'F para pescar':dicaDoLugar(x,z)))
      if(dica.textContent!==mensagem)dica.textContent=mensagem
      const velocidade=voo.ativo?Math.round(voo.velocidade*3.6)+' km/h  ·  '+Math.round(y)+' m':''
      if(visor.textContent!==velocidade)visor.textContent=velocidade
      if(voava!==voo.ativo){voava=voo.ativo;ajuda.hidden=voava;guia.hidden=!voava}
    }
  }
}

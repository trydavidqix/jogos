import {dicaDoLugar} from '../mapa/lugares.js'
import {desenho} from '../mapa/desenhos.js'
import {htmlVerso,htmlFinal,htmlGesto,htmlLembrancas} from '../mapa/folhaVerso.js'
import '../mapa/folhaVerso.css'

function criarLembrancas(){
  const botao=document.querySelector('#abrir-lembrancas'), livro=document.querySelector('#lembrancas')
  let folha, tesouros, revisao
  function selecionar(id){
    for(const aba of livro.querySelectorAll('[data-aba]')) aba.setAttribute('aria-pressed',String(aba.dataset.aba===id))
    for(const pagina of livro.querySelectorAll('[data-folha]')) pagina.hidden=pagina.dataset.folha!==id
  }
  function preencher(){
    const aba=livro.querySelector('[data-aba][aria-pressed=true]')?.dataset.aba
    const verso=livro.querySelector('.fv-virar[aria-pressed=true]')
    livro.innerHTML=htmlLembrancas({...folha.desvios.estado(),tesouros,vitorias:folha.vitorias})
    revisao=folha.desvios.revisao
    if(aba)selecionar(aba)
    if(verso)livro.querySelector('.fv-virar').click()
  }
  function alternar(){
    livro.hidden=!livro.hidden
    document.body.classList.toggle('lendo-lembrancas',!livro.hidden)
    botao.setAttribute('aria-expanded',String(!livro.hidden))
    botao.querySelector('span').textContent=livro.hidden?'Lembranças':'Voltar ao mapa'
    if(!livro.hidden)preencher()
    else livro.replaceChildren()
  }
  botao.onclick=()=>{botao.blur();alternar()}
  livro.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    b.blur()
    if(b.dataset.aba)selecionar(b.dataset.aba)
    if(b.classList.contains('fv-virar')){
      const verso=b.getAttribute('aria-pressed')!=='true'
      b.setAttribute('aria-pressed',String(verso))
      b.textContent=verso?'Ler a frente':'Ler o verso'
    }
  }
  addEventListener('keydown',e=>{
    if(botao.hidden||e.repeat||e.ctrlKey||e.altKey||e.metaKey||document.body.classList.contains('limpo'))return
    if(e.code==='KeyL'||(!livro.hidden && e.code==='Escape'))alternar()
  })
  return (aberto,f,t)=>{
    if(botao.hidden===aberto)botao.hidden=!aberto
    if(!aberto){
      if(!livro.hidden)alternar()
      return
    }
    folha=f
    tesouros=t
    if(!livro.hidden && revisao!==f.desvios.revisao)preencher()
  }
}

// Textos sobre a imagem: nome do lugar, contagem, dica, velocidade e teclas.
export function criarTextos(aoAlternarInterface){
  const [local,placar,dica,ajuda,visor,guia]=['#local strong','#placar','#dica','#ajuda','#velocidade','#guia'].map(s=>document.querySelector(s))
  let anterior='',aviso='',ate=0,voava=false
  const papel = document.querySelector('#bilhete')
  const verso = document.querySelector('#verso'), luzes = document.querySelector('#verso-resumo')
  const pagina = document.querySelector('#pagina-final')
  const lembrar = criarLembrancas()
  let anteriorVerso, folhaAberta
  const pista = papel.querySelector('.pista-rota')
  const corda = papel.querySelector('.corda')
  corda.querySelector('span').innerHTML = desenho('noApertado') + desenho('noAberto')
  let exibido = null
  addEventListener('keydown',e=>{
    if(e.code!=='KeyH' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !document.querySelector('#rotas').hidden)return
    const corpo=document.body.classList
    if(e.shiftKey||ajuda.hidden||corpo.contains('limpo')||corpo.contains('templo')||corpo.contains('em-rota')){
      corpo.remove('mais-teclas')
      corpo.toggle('limpo')
    }else corpo.toggle('mais-teclas')
    aoAlternarInterface?.()
  })
  const situacao={puxar:'F agora!',lancar:'Aguarde a fisgada…',esperar:'Aguarde a fisgada…'}
  return {
    historia(folha, cartao, resumo = false, diario = false, tesouros = 0) {
      lembrar(diario,folha,tesouros)
      const {final, vitorias, fase} = folha
      const origem = cartao && cartao === folha.falaFinal ? final.origem : null
      const lendo = origem === 'verso'
      const alvo = resumo && vitorias === 8 ? luzes : lendo ? verso : null
      if (folhaAberta !== alvo) {
        if (folhaAberta) folhaAberta.hidden = true
        anteriorVerso = null
        folhaAberta = alvo
      }
      if (alvo) {
        const passo = final.versoVisto ? 4 : final.indice
        if (anteriorVerso !== passo) {
          alvo.innerHTML = htmlVerso({vitorias, p6:fase.tem('guardia'), p8:fase.completa, passo, resumo})
          alvo.hidden = false
          anteriorVerso = passo
        }
      }
      if (diario && final.concluido) {
        if (pagina.hidden) {
          pagina.innerHTML = htmlFinal({...final.estado(), vitorias, p8:true})
          pagina.hidden = false
        }
      } else if (!pagina.hidden) pagina.hidden = true
      this.bilhete(alvo ? null : cartao, origem)
    },
    bilhete(cartao, origem) {
      if (cartao === exibido) return
      exibido = cartao
      papel.hidden = !cartao
      if (!cartao) return
      const solto = cartao.no === 'noAberto'
      papel.classList.toggle('pisada', !!cartao.pisada)
      const facho = cartao.id === 'luz'
      const arte = facho ? desenho('farol') : origem ? htmlGesto(origem, cartao) : desenho(cartao.desenho ?? cartao.no)
      papel.dataset.cena = facho ? 'farol' : origem ?? ''
      papel.classList.toggle('com-no', !!arte)
      papel.classList.toggle('solto', solto)
      corda.hidden = !solto
      pista.hidden = !arte
      pista.innerHTML = arte
      if (papel.dataset.tipo !== cartao.tipo) papel.dataset.tipo = cartao.tipo
      for (const [tag, texto] of [['strong', cartao.titulo], ['p', cartao.texto], ['small', cartao.dica ?? '']]) {
        const linha = papel.querySelector(tag)
        if (linha.textContent !== texto) linha.textContent = texto
      }
    },
    // Mensagem curta que passa à frente das outras durante 3 segundos.
    dizer(texto,tempo){aviso=texto;ate=tempo+3},
    emAviso(tempo){return tempo<ate},
    lugar(texto){
      if(anterior===texto) return
      anterior=texto
      const [nome,...progresso]=texto.split('  ·  ')
      local.textContent=nome
      placar.textContent=progresso.join('   ·   ')
    },
    atualizar({x,y,z,tempo,voo,travar,pesca,margem,acao,conduzindo}){
      const mensagem=acao??(tempo<ate?aviso:
        conduzindo?'F para sair do veículo':
        voo.ativo?(travar?'Pouse sobre uma trilha livre':voo.corrente>.22?'Corrente ascendente':''):
        situacao[pesca]??(margem?'F para pescar':dicaDoLugar(x,z)))
      if(dica.textContent!==mensagem)dica.textContent=mensagem
      const velocidade=voo.ativo?Math.round(voo.velocidade*3.6)+' km/h  ·  '+Math.round(y)+' m':''
      if(visor.textContent!==velocidade)visor.textContent=velocidade
      if(voava!==voo.ativo){voava=voo.ativo;ajuda.hidden=voava;guia.hidden=!voava}
    }
  }
}

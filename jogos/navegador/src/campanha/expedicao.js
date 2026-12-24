import {regioes,vigilia} from '../mapa/lugares.js'
import {Confronto,Jornada} from './confronto.js'
import {Conversa,mira} from './falas.js'
import {criarTerras} from './terras.js'
import './expedicao.css'

const id=s=>document.getElementById(s)
const d=(p,v)=>Math.hypot(p.x-v.x,p.z-v.z)
const texto=(el,s)=>{if(el.textContent!==s)el.textContent=s}
export function criarExpedicao({mov,cena,mapas,marcos,seguimento,renderer,camera,preparar,heroi,livre,dados}){
  const progresso=new Jornada(dados,!!livre)
  const menu=id('rotas'),lista=id('escolha'),titulo=id('titulo-rotas'),nota=id('nota-rotas')
  const hud=id('expedicao'),batalha=id('batalha'),nome=id('nome-chefe'),saude=id('saude-chefe')
  const comando=id('acao-expedicao'),tituloFase=id('nome-expedicao'),legenda=id('meta-expedicao')
  const lente=camera.clone(),direcao=id('direcao-expedicao'),vida=id('vida-expedicao')
  const teclas=new Set()
  const recibo=id('recibo-mira')
  const caderno=id('falas-guardadas'),anotadas=new Set()
  function anotar(destino,fala){
    if(!fala||anotadas.has(fala))return
    anotadas.add(fala)
    const linha=document.createElement('p'),voz=document.createElement('b')
    voz.textContent=fala.titulo
    linha.append(voz,' — '+fala.texto)
    destino.append(linha)
    destino.hidden=false
  }
  // Só para releitura nesta sessão. Nunca prende a saída pelo arco.
  function guardarPistas(){
    if(!conversa)return
    for(const fala of conversa.guardadas)anotar(caderno,fala)
    if(jogo.estado===3){
      anotar(caderno,conversa.roteiro.queda)
      anotar(caderno,conversa.roteiro.arco)
    }
  }
  let jogo,mundo,conversa,volta,abrir=false,defesa=false,final=false,troca=null,escolhida=0
  function moverHeroi(){
    const h=heroi()
    if(jogo)mundo.cena.add(h.modelo)
    else cena.add(h.modelo)
    h.cana(!jogo)
  }
  function transicao(i,ponto=0){
    guardarPistas()
    menu.hidden=true
    teclas.clear()
    defesa=false
    const camada=id('nevoa')
    camada.hidden=false;camada.style.opacity='0'
    troca={i,ponto,tempo:0,carregou:false}
    if(i){
      const destino=troca
      destino.espera=true
      const carregar=i===1?import('./valdora.js').then(v=>v.carregarVila()):
        i===3?import('./brasa.js').then(b=>b.carregarBrasa()):
        import('./criaturas.js').then(c=>c.carregarCriaturas(i))
      carregar.then(modelo=>{destino.modelo=modelo})
        .catch(erro=>console.warn(regioes[i].nome+' usará o visual simples',erro))
        .finally(()=>{destino.espera=false})
    }
  }
  function mudar(i){
    preparar(i!=null)
    if(!jogo){
      // A pedra pode estar em outro ponto quando o arquipélago voltar.
      const base=mov.plataforma?mov.seguro:mov.pos
      volta={x:base.x,z:base.z,angulo:mov.angulo}
    }
    const anterior=mundo
    if(i!=null){
      const proximo=new Confronto(progresso,i,troca.ponto)
      mundo=criarTerras(proximo,mapas,cena.environment,troca.modelo)
      jogo=proximo
      conversa=new Conversa(i,jogo)
      mov.mudarArea(jogo,{...jogo.partida},Math.PI)
    }else{
      jogo=mundo=conversa=null
      mov.mudarArea(null,{x:volta.x,z:volta.z},volta.angulo)
      seguimento.chegar(false)
    }
    moverHeroi()
    anterior?.liberar()
    document.body.classList.toggle('em-rota',!!jogo)
    hud.hidden=!jogo
    id('comando-luz').hidden=!!jogo?.soPisada
    id('comando-forte').hidden=!jogo?.forte
    id('conquista').hidden=true
    id('diario').hidden=id('pulso').hidden=true
    final=false
  }
  // Uma viagem iniciada na água, na asa, no templo ou em um veículo
  // precisa de um retorno seguro no Porto, sem carregar o modo anterior.
  let partirDoPorto=false
  function escolher(i){
    if(livre&&partirDoPorto){
      location.assign('?livre&fase='+(i+1)+'&ponto='+livre.ponto)
      return
    }
    transicao(i,livre?.ponto)
  }
  function explorar(){
    if(livre.abrir)apresentar()
    else if(livre.fase!==null)escolher(livre.fase)
  }
  function apresentar(fim=false){
    final=fim
    guardarPistas()
    recibo.open=caderno.open=false
    if(progresso.completa&&!recibo.hidden)anotar(recibo,mira.posR8)
    menu.hidden=false
    document.body.classList.remove('limpo')
    escolhida=jogo?.r.i??progresso.ultima
    titulo.textContent=fim?'As oito luzes de Âmbar':'Rotas de Âmbar'
    nota.textContent=(fim?'Ínfera soltou a ponta. ':'')+progresso.vitorias+'/8 nós soltos   ·   '+progresso.total+'/8 relíquias   ·   Farol '+(marcos.fase.completa?'aceso':'apagado')
    if(livre){
      escolhida=jogo?.r.i??0
      titulo.textContent='Para onde vamos?'
      nota.textContent='B abre este mapa de viagens. Explore à vontade, sem alterar a campanha.'
    }
    lista.replaceChildren()
    regioes.forEach((r,i)=>{
      const item=document.createElement('button')
      item.disabled=i>progresso.ultima
      const pos=document.createElement('b'),rotulo=document.createElement('span'),resumo=document.createElement('small')
      pos.textContent=!livre&&i<progresso.vitorias?'✓':'0'+(i+1)
      rotulo.textContent=r.nome
      resumo.textContent=(item.disabled?'Bloqueado':r.chefe)+(progresso.tesouros&(1<<i)?'   ◆':'')
      rotulo.append(resumo)
      item.append(pos,rotulo)
      item.addEventListener('focus',()=>{escolhida=i})
      item.addEventListener('click',()=>escolher(i))
      lista.append(item)
    })
    lista.children[escolhida].focus({preventScroll:true})
    id('voltar-rotas').textContent=jogo?'Voltar ao arquipélago':'Continuar no arquipélago'
  }
  id('voltar-rotas').onclick=()=>{if(jogo)transicao(null);else menu.hidden=true}
  function fechar(){
    if(final)transicao(null)
    else menu.hidden=true
    teclas.clear()
  }
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||troca)return
    if(!menu.hidden){
      if(e.repeat)return
      const k=e.code
      if(['Escape','KeyB','KeyM'].includes(k))fechar()
      else if(k==='KeyF')escolher(escolhida)
      else if(k.startsWith('Digit')&&Number(k.slice(-1))>=1&&Number(k.slice(-1))<=progresso.ultima+1)escolher(Number(k.slice(-1))-1)
      else if(k.startsWith('Arrow')){
        escolhida=(escolhida+(['ArrowRight','ArrowDown'].includes(k)?1:progresso.ultima))%(progresso.ultima+1)
        lista.children[escolhida].focus()
      }
      if(k!=='Enter'&&k!=='Tab'){e.preventDefault();e.stopImmediatePropagation()}
      return
    }
    if(!e.repeat&&(e.code==='KeyB'||jogo&&e.code==='KeyM'))abrir=true
    if(!jogo)return
    if(jogo.forte&&e.code==='KeyQ'&&!e.repeat)teclas.add('arrancada')
    if(e.code==='KeyK'&&!e.repeat)defesa=true
    if(['KeyG','KeyM','KeyT','KeyC','KeyV','KeyQ','KeyR'].includes(e.code))e.stopImmediatePropagation()
  },true)
  addEventListener('keyup',e=>teclas.delete(e.code))
  addEventListener('blur',()=>{teclas.clear();defesa=false})
  function controle(dt,e,podeAbrir){
    const arrancada=teclas.delete('arrancada')
    if(abrir){
      if((podeAbrir||jogo||livre)&&!troca){
        partirDoPorto=!podeAbrir&&!jogo
        apresentar()
      }
      abrir=false
    }
    if(!menu.hidden)return true
    if(jogo?.forte&&!troca)e.arrancada=arrancada
    if(troca){
      troca.tempo+=dt
      if(troca.espera)troca.tempo=Math.min(troca.tempo,.51)
      const t=troca.tempo/.51
      if(!troca.carregou&&t>=1&&!troca.espera){
        try{mudar(troca.i)}
        catch(erro){
          console.error('Não foi possível abrir a região',erro)
          preparar(!!jogo)
          troca=null
          id('nevoa').hidden=true
          apresentar()
          nota.textContent='Não foi possível embarcar. Escolha uma rota para tentar novamente.'
          return true
        }
        troca.carregou=true
      }
      id('nevoa').style.opacity=String(Math.max(0,1-Math.abs(1-t)))
      if(t>=2){id('nevoa').hidden=true;troca=null}
      if(!jogo)return !!troca
      Object.assign(e,{x:0,z:0,pescar:false,saltar:false})
    }
    if(!jogo&&podeAbrir&&marcos.fase.completa&&d(mov.pos,vigilia)<2&&e.pescar&&!marcos.fase.mira){
      apresentar();return true
    }
    return false
  }
  function passo(dt,e){
    const j=jogo,r=j.r,p=mov.pos
    // Os ataques vêm das armas (`criarArmas`).
    e.atacar=false
    e.defender=defesa;defesa=false
    const resultado=j.passo(mov,dt,e)
    if(j.mercador&&recibo.hidden)for(const fala of mira.recibo)anotar(recibo,fala)
    if(!troca&&resultado==='seguir')transicao(r.i+1)
    if(!troca&&resultado==='final')apresentar(!livre)
    const [objetivo,v]=j.objetivo(p),perto=d(p,v)
    texto(tituloFase,r.nome)
    texto(vida,'♥ '.repeat(j.vida)+'♡ '.repeat(6-j.vida))
    texto(id('numero-rota'),'MAPA 1    /    FASE 0'+(r.i+1)+'    ·    '+(j.reliquia?'◆  '+r.reliquia:'◇  Relíquia oculta'))
    texto(legenda,objetivo+'   ·   '+Math.ceil(perto)+' m')
    direcao.style.transform='rotate('+Math.atan2(v.x-p.x,p.z-v.z)+'rad)'
    const preparando=j.todos.find(a=>a.vida&&a.fase==='aviso')
    let instrucao=''
    if(j.estado===3&&perto<2.6)instrucao=r.i===7?'F   ·   Concluir o Mapa 1':'F   ·   Viajar para '+regioes[r.i+1].nome
    else if(j.noMercado&&d(p,r.vendedor)<2)instrucao=mira.chamada
    else if(mov.emRecuo)instrucao=j.aviso
    else if(j.queimadura>0)instrucao='Em chamas! Pule para apagar o fogo'
    else if(j.lentidao>0)instrucao='Passos lentos  ·  Use K para se proteger'
    else if((v===r.baixa||v===r.alta)&&perto<2.25)instrucao=mov.noChao?'F   ·   '+objetivo:'Solte Espaço para pousar no disco'
    else if(j.pisada&&j.tempo-j.pisada.t<.55)instrucao=j.aviso
    else if(preparando)instrucao=preparando.raio>=8?'Onda a caminho  ·  Salte ou defenda com K':jogo.soPisada?'Salte sobre o inimigo ou defenda com K':'Ataque, salte por cima ou defenda com K'
    else if(j.duracao>0)instrucao=j.aviso
    else if(j.estado===1&&p.z>=-25&&r.vao)instrucao='Shift + Espaço   ·   Salte na borda de cada ilha'
    else if(j.estado===1&&p.z>=-25)instrucao=j.gelo?'Ponte congelada  ·  Freie antes da borda':'Siga as lanternas da ponte'
    else if(j.estado!==3)instrucao=j.mola(p)?'Segure Espaço ao cair no disco para quicar':j.soPisada?'Segure Espaço e caia por cima. Encostar de lado machuca!':'Segure Espaço perto do inimigo e caia sobre ele'
    texto(comando,instrucao)
    texto(id('defesa-expedicao'),(j.escudo?'Defendendo':j.recarga?'Escudo em '+j.recarga.toFixed(1)+' s':'Escudo pronto')+(j.pulso?'  ·  ◆ Amuleto':''))
    hud.classList.toggle('ferido',j.efeitoDano>0)
  }
  function perigo(){
    return jogo.queimadura>0||jogo.lentidao>0||mov.emRecuo||jogo.efeitoDano>0
  }
  // Depois das armas, para a barra e a pista lerem o mesmo último golpe.
  function cartao(dt,oculto){
    const j=jogo,r=j.r,o=j.boss,p=mov.pos
    const naArena=j.estado===2&&d(p,r.arena)<13
    if(batalha.hidden===naArena)batalha.hidden=!naArena
    if(naArena){
      texto(nome,r.chefe+'   ·   '+Math.ceil(o.vida)+'/'+o.max)
      saude.style.transform='scaleX('+o.vida/o.max+')'
    }else texto(nome,'')
    return conversa.passo(dt,{
      estado:j.estado,naArena,noArco:j.estado===3&&d(p,r.marco)<2.6,
      mercador:j.mercador,reliquia:j.reliquia,inimigos:j.todos,
      oculto:oculto||!menu.hidden||!!troca,
      perigo:perigo()
    })
  }
  function renderizar(){
    lente.aspect=camera.aspect
    lente.fov=52;lente.updateProjectionMatrix()
    mundo.pintar(mov,lente)
    renderer.info.reset()
    renderer.render(mundo.cena,lente)
  }
  return {controle,passo,cartao,renderizar,moverHeroi,explorar,get ativo(){return !!jogo},get transicao(){return !!troca},
    get resumo(){return final&&!menu.hidden},
    get ultimoNo(){return jogo?.r.i===7&&jogo.estado===3},
    get inicioLivre(){return jogo?.estado===0&&!perigo()&&!jogo.guardas.some(o=>o.vida&&o.fase==='persegue')},
    get vitorias(){return progresso.vitorias},
    get jogo(){return jogo}}
}

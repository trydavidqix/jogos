import * as T from 'three'
import {Fase,provas} from '../campanha/fase.js'
import {selos} from './historia.js'
import {desenho} from './desenhos.js'
import {lanternas,aros,lancamento,santuario,farol,portas,partidas,entradaCripta,enseadaSegura,cavernas} from './lugares.js'
import {terreno} from './relevo.js'
const {sin,cos,hypot,PI}=Math

function cenografia(cena,mundo){
  const ouro=new T.MeshBasicMaterial({color:0xffd278})
  const verde=new T.MeshBasicMaterial({color:0x68ffcf})
  const anel=new T.TorusGeometry(1,.031,7,64),bola=new T.SphereGeometry(1,16,12)
  function criar(g,mat,x,y,z,k,camada=1){
    const m=new T.Mesh(g,mat)
    m.position.set(x,y,z);m.scale.setScalar(k);m.layers.set(camada);cena.add(m)
    return m
  }
  const lampadas=lanternas.map(([x,z])=>{
    const m=criar(new T.CylinderGeometry(.123,.14,.32,9),ouro,x,mundo.solo(x,z)+1.15,z,1)
    for(const s of [-1,1]){
      const tampa=new T.Mesh(new T.CylinderGeometry(.1,.17,.08,9),new T.MeshStandardMaterial({color:0x754723}))
      tampa.position.y=s*.18;tampa.layers.set(1);m.add(tampa)
    }
    return m
  })
  const pista=aros.map(a=>criar(anel,ouro,a.x,a.y,a.z,3.15))
  const {x,z}=lancamento,y=mundo.solo(x,z)
  const alvo=[.89,.64,.41,.19].map((r,i)=>criar(new T.CircleGeometry(r,36),i%2?ouro:
    new T.MeshBasicMaterial({color:0xb12e28}),x,y+2,z-4+.01*i,r))
  const pedra=criar(bola,verde,x,y,z,.135)
  const local=criar(anel,ouro,x,y+.05,z,.88)
  local.rotation.x=-PI/2
  const tocha=criar(new T.CylinderGeometry(.87,.87,1.09,24),
    new T.MeshBasicMaterial({color:new T.Color(3.2,1.83,.52)}),farol.x,farol.y+9.27,farol.z,1)
  const luz=new T.Mesh(new T.CylinderGeometry(3,.19,30,26,1,true),
    new T.MeshBasicMaterial({color:0xffdd94,transparent:true,opacity:.23,depthWrite:false,blending:T.AdditiveBlending}))
  luz.geometry.translate(0,15,0).rotateX(PI/2);luz.layers.set(1)
  luz.position.copy(tocha.position);cena.add(luz)
  const altar=criar(anel,verde,santuario.x,santuario.y,santuario.z-4,2.4,2)
  const onda=criar(anel,ouro,santuario.x,santuario.y,santuario.z-3.98,2,2)
  const portal=criar(anel,verde,entradaCripta.x,terreno(entradaCripta.x,entradaCripta.z)+1.25,entradaCripta.z,1.05)
  return (m,f)=>{
    const p=m.pos,t=m.tempo
    lampadas.forEach((v,i)=>{
      v.visible=!f.tem('prova1')&&i>=f.lanterna&&hypot(p.x+23,p.z+15)<18
      v.material=i===f.lanterna?ouro:verde;v.rotation.y=t
    })
    pista.forEach((v,i)=>{
      v.visible=!f.tem('prova3')&&p.z< -22 && p.y>6
      v.material=i<f.aereo?verde:ouro
    })
    portal.visible=hypot(p.x-entradaCripta.x,p.z-entradaCripta.z)<12
    local.visible=hypot(p.x-x,p.z-z)<12
    for(const v of alvo)v.visible=local.visible&&(f.mira||!!f.tiro)
    pedra.visible=!!f.tiro
    if(f.tiro){
      const k=Math.min(1,(t-f.tiro.inicio)/.79)
      pedra.position.set(x+f.tiro.erro*k,y+1+k+5*k*(1-k),z-4*k)
    }
    tocha.visible=luz.visible=f.completa;luz.rotation.y=t*.66
    altar.visible=onda.visible=hypot(p.x-santuario.x,p.z-santuario.z)<22
    onda.scale.setScalar(2.4+f.sinal(t)*.83)
    onda.material=Math.abs(f.sinal(t))<.42?verde:ouro
  }
}

const dicas={
  farol:'F  ·  Acender o farol',cripta:'F  ·  Descer pela fenda secreta',
  atalho:'F  ·  Pegar a corrente para o leste',saida:'F  ·  Subir para a Enseada da Lua',
  alvo:'F  ·  Arremesso ao alvo'
}
export function criarMarcos(cena,mundo,mov,seguimento,dizer,dados){
  const f=new Fase(dados),desenhar=cenografia(cena,mundo)
  const elem=id=>document.getElementById(id)
  const hud=elem('rumo'),rota=elem('rota'),seta=elem('seta'),nome=elem('capitulo')
  const barra=elem('pulso'),ponteiro=elem('agulha'),diario=elem('diario')
  const fim=elem('conquista'),batidas=elem('batidas')
  const premios=[...mundo.luzes,...mundo.segredos]
  const id=i=>i<3?'cristal'+i:'segredo'+(i-3)
  premios.forEach((p,i)=>{if(f.tem(id(i)))p.m.visible=false})
  const objetivo={texto:'',feito:0,total:8}
  let acao,anterior='',ate=0
  function usar(){
    if(!acao)return false
    f.usar(acao,mov)
    if(acao==='cripta'||acao==='atalho'){
      mov.mergulharEm(portas[acao==='cripta'?2:0],partidas.get('bosque'))
      seguimento.chegar(false)
    }
    if(acao==='saida'){
      mov.mudarArea(null,enseadaSegura,PI)
      seguimento.chegar(false)
    }
    if(acao==='farol'){fim.hidden=false;ate=mov.tempo+7}
    return true
  }
  function passo(voo,mapa,az,vitorias,final){
    const p=mov.pos,t=mov.tempo
    const qtd=f.medalhas
    if(!mov.galeria){
      premios.forEach(({m},i)=>{if(!m.visible)f.marcar(id(i))})
      f.passo(mov,voo)
      desenhar(mov,f)
    }
    if(ate && t>ate)fim.hidden=true
    if(f.medalhas>qtd)dizer('Medalha conquistada  ·  '+f.medalhas+'/5')
    acao=f.acao(mov,voo)
    let [texto,destino,alvo]=f.objetivo(mov,vitorias)
    if(alvo==='porto' && final?.concluido){
      texto='Aventura livre'
      destino=null
    }else if(alvo==='porto' && !voo && mov.noChao && !mov.nadando && hypot(p.x,p.z)<15){
      texto=final?.gestos.size?'Dê um passo com sua amiga':'Porto das Velas'
      destino=null
    }
    const titulo='FASE 1   /   '+(f.completa?'CONCLUÍDA':'LUZ DA ENSEADA')+'    '+f.selos+'/8'
    if(nome.textContent!==titulo)nome.textContent=titulo
    seta.hidden=!destino
    let d=''
    if(destino){
      const dx=destino.x-p.x,dz=destino.z-p.z
      seta.style.transform='rotate('+(Math.atan2(dx,-dz)+az)+'rad)'
      d='   ·   '+Math.round(hypot(dx,dz))+' m'
    }
    objetivo.texto=texto+d
    objetivo.x=destino?.x
    objetivo.z=destino?.z
    objetivo.feito=f.selos
    if(rota.textContent!==objetivo.texto)rota.textContent=objetivo.texto
    if(hud.hidden!==mapa)hud.hidden=mapa
    if(diario.hidden===mapa)diario.hidden=!mapa
    if(mapa){
      const estado=[f.feitos.size,vitorias,alvo,texto,final?.concluido].join('/')
      if(anterior!==estado){
        anterior=estado
        const total=mundo.segredos.filter(l=>!l.m.visible).length+Number(f.tem('perola2'))
        montarDiario(diario,f,vitorias,alvo,texto,total+'/'+(mundo.segredos.length+1))
        if(final?.concluido){
          diario.querySelector('.pista span').textContent='A aventura continua. Explore as ilhas ou repita uma rota.'
        }
      }
    }
    const ocultar=mapa||!(acao==='pulso'||f.mira)
    if(barra.hidden!==ocultar)barra.hidden=ocultar
    if(!barra.hidden){
      const sinal=f.sinal(t)
      ponteiro.style.left=(50+49*sinal)+'%'
      batidas.hidden=acao!=='pulso'
      if(!batidas.hidden){
        if(batidas.dataset.contagem!==String(f.pulsos)){
          batidas.dataset.contagem=String(f.pulsos)
          for(let i=0;i<3;i++)batidas.children[i].classList.toggle('aceso',i<f.pulsos)
        }
        batidas.classList.toggle('agora',Math.abs(sinal)<.42 && t>f.limite)
      }
      return acao==='pulso'?'Guardiã das marés   ·   F na faixa dourada   ·   '+f.pulsos+'/3':'F na faixa dourada para arremessar'
    }
    if(acao)return dicas[acao]
    if(mov.galeria)return
    if(mov.nadando){
      const c=cavernas.find(c=>Math.abs(p.x-c.x)<6 && p.z<c.inicio+3 && p.z>c.fim-2)
      if(c)return c.nome+'   ·   '+mov.imersao.toFixed(1)+' m   ·   '+(p.y> -5?'Desça com Q pela entrada':'Siga a luz   ·   R para a margem')
      if(hypot(p.x-santuario.x,p.z-santuario.z)<5&&!f.tem('guardia'))return 'A guardiã pede as duas pérolas do leste'
      return
    }
    if(!f.tem('prova1')&&hypot(p.x+23,p.z+15)<4&&!voo)
      return 'Caça às lanternas   ·   Toque a luz dourada   '+f.lanterna+'/3'+(f.lanterna?'   ·   '+Math.ceil(f.ateLanterna-t)+' s':'')
    if(!f.tem('prova2')&&Math.abs(p.x-24)<3&&p.z> -11&&p.z<5)return 'Travessia flutuante   ·   Salte nas cinco pedras   '+f.saltos+'/5'
    if(!f.tem('prova3')&&Math.abs(p.x)<7&&p.z< -28&&p.z>(voo?-52:-37))return voo?
      'Corrida aérea   ·   '+f.aereo+'/3'+(f.aereo?'   ·   '+Math.ceil(f.ateVoo-t)+' s':''):'Salte da borda e abra a asa na queda'
  }
  function enquadrar(lente){
    if(fim.hidden)return
    // O movimento cancela a tomada final e devolve a câmera ao jogador.
    if(mov.velocidade>.15||!mov.noChao){fim.hidden=true;return}
    const a=.18+.067*(ate-mov.tempo)
    lente.position.set(farol.x+sin(a)*18,farol.y+10,farol.z+cos(a)*18)
    lente.lookAt(farol.x,farol.y+4.4,farol.z)
    lente.updateMatrixWorld()
  }
  return {fase:f,objetivo,passo,usar,enquadrar,get acao(){return acao}}
}

// Somente os desenhos da frente entram no DOM. O verso fica para outra etapa.
const destinos = {
  perola2: 'Cripta das Estrelas', saida: 'Guardiã', porto: 'Porto das Velas',
  rotas: 'Rotas de Âmbar'
}
const acoes = {
  cristal1: 'Toque o cristal no centro da ilha.',
  cristal0: 'Toque o cristal no centro da ilha.',
  templo: 'Atravesse a cachoeira e procure o arco.',
  guardia: 'Acerte os três pulsos na faixa dourada.',
  saida: 'Use F para subir à Enseada da Lua.',
  farol: 'Use F junto à vigília para acender o farol.',
  rotas: 'Feche o mapa e aperte B para abrir as rotas.',
  porto: 'Volte ao Porto das Velas.'
}

function carimbo(id, arte, feito, proximo, f) {
  if (!feito && id !== 'farol') return proximo ? '◆' : '?'
  if (id === 'farol' && !feito) return desenho('farolApagado')
  // Os riscos são cumulativos. Se a Fenda veio primeiro, sobrepor ao primeiro
  // risco o círculo vazio que fica 46 unidades à direita em risco1.
  if (id === 'perola1' && !f.tem('perola0')) {
    const fio = desenho('risco2').replace(/<title>.*?<\/title>/, '<title>Só o segundo puxão</title>')
    const vazio = desenho('risco1').replace('0 0 200 140','46 0 200 140').replace(/<title>.*?<\/title>/, '')
    return '<span class="segundo-risco">'+fio+vazio+'</span>'
  }
  return desenho(arte)
}

export function montarDiario(diario, f, vitorias, alvo, texto, segredos) {
  const local = selos.find(([id]) => id === alvo)?.[3] ?? destinos[alvo]
  const faltouTemplo = !f.tem('templo') && f.tem('perola0') && f.tem('perola1')
  const nos = Array.from({length:8}, (_,i) => desenho(i < vitorias ? 'noAberto' : 'noApertado'))
  const marcas = selos.map(([id,nome,arte]) => {
    const feito = f.tem(id), proximo = id === alvo
    const estado = feito ? 'selado' : proximo ? 'proximo' : 'pendente'
    return `<li data-selo="${id}" class="${estado}" aria-label="${nome}, ${feito ? 'concluído' : proximo ? 'próximo' : 'pendente'}">
      <b aria-hidden="true">${carimbo(id,arte,feito,proximo,f)}</b>${nome}</li>`
  })
  const lista = provas.map((nome,i) => {
    const ganhou = f.tem('prova'+i)
    return `<li class="${ganhou ? 'ganha' : ''}">${ganhou ? '✓' : '○'} &nbsp;${nome}</li>`
  })
  // Todos os fragmentos vêm de constantes do jogo. Nenhum texto do save vira HTML.
  diario.innerHTML = `<article class="folha">
    <header><div><small>Luz da Enseada &nbsp;·&nbsp; ${f.selos}/8</small>
      <h2>O bilhete molhado</h2></div>${desenho(f.completa ? 'farol' : 'farolApagado')}</header>
    <div class="pista"><b aria-hidden="true">${alvo === 'rotas' ? 'B' : '◆'}</b>
      <div><strong></strong><span></span></div></div>
    ${faltouTemplo ? '<p class="lembrete">Falta atravessar o templo atrás da cachoeira do Bosque.</p>' : ''}
    <ol class="selos">${marcas.join('')}</ol>
    <div class="fio"><strong>Nós soltos &nbsp; ${vitorias}/8</strong><span>Rotas de Âmbar</span></div>
    <div class="nos">${nos.join('')}</div>
    <div class="contas"><strong>Medalhas &nbsp; ${f.medalhas}/5</strong><strong>Segredos &nbsp; ${segredos}</strong></div>
    <ul class="provas">${lista.join('')}</ul>
    </article>`
  diario.querySelector('.pista strong').textContent = local
  diario.querySelector('.pista span').textContent = acoes[alvo] ?? texto
  for (const etiqueta of diario.ownerDocument.querySelectorAll('#atlas span')) {
    etiqueta.dataset.lugar = etiqueta.textContent
    etiqueta.classList.toggle('destino', etiqueta.textContent === local)
  }
}

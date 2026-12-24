import * as T from 'three'
import {Fase,provas} from '../campanha/fase.js'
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
export function criarMarcos(cena,mundo,mov,seguimento,dizer){
  const f=new Fase(),desenhar=cenografia(cena,mundo)
  const elem=id=>document.getElementById(id)
  const hud=elem('rumo'),rota=elem('rota'),seta=elem('seta'),nome=elem('capitulo')
  const barra=elem('pulso'),ponteiro=elem('agulha'),diario=elem('diario')
  const fim=elem('conquista')
  const premios=[...mundo.luzes,...mundo.segredos]
  const id=i=>i<3?'cristal'+i:'segredo'+(i-3)
  premios.forEach((p,i)=>{if(f.tem(id(i)))p.m.visible=false})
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
  function passo(voo,mapa,az,vitorias){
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
    const [texto,destino]=f.objetivo(mov,vitorias)
    const titulo='FASE 1   /   '+(f.completa?'CONCLUÍDA':'LUZ DA ENSEADA')+'    '+f.selos+'/8'
    if(nome.textContent!==titulo)nome.textContent=titulo
    seta.hidden=!destino
    let d=''
    if(destino){
      const dx=destino.x-p.x,dz=destino.z-p.z
      seta.style.transform='rotate('+(Math.atan2(dx,-dz)+az)+'rad)'
      d='   ·   '+Math.round(hypot(dx,dz))+' m'
    }
    if(rota.textContent!==texto+d)rota.textContent=texto+d
    hud.hidden=mapa
    diario.hidden=!mapa
    const estado=mapa?[...f.feitos].join(','):''
    if(mapa && anterior!==estado+'!'){
      anterior=estado+'!'
      diario.textContent='Luz da Enseada   ·   '+f.selos+'/8\n'+
        ['Jardim','Bosque','Enseada','Templo','Nácar','Fenda','Guardiã','Farol'].map((l,i)=>
          (f.tem(['cristal0','cristal1','cristal2','templo','perola0','perola1','guardia','farol'][i])?'✓  ':'○  ')+l).join('\n')+
        '\n\nMedalhas   ·   '+f.medalhas+'/5\n'+provas.map((v,i)=>(f.tem('prova'+i)?'✓  ':'○  ')+v).join('\n')+
        '\n\nSegredos   ·   '+(mundo.segredos.filter(l=>!l.m.visible).length+Number(f.tem('perola2')))+'/'+(mundo.segredos.length+1)
    }
    barra.hidden=mapa||!(acao==='pulso'||f.mira)
    if(!barra.hidden){
      ponteiro.style.left=(50+49*f.sinal(t))+'%'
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
      'Corrida aérea   ·   '+f.aereo+'/3'+(f.aereo?'   ·   '+Math.ceil(f.ateVoo-t)+' s':''):'G   ·   Voe pelos três aros em direção ao farol'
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
  return {fase:f,passo,usar,enquadrar,get acao(){return acao}}
}

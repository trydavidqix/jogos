import { comando } from '../sistemas/comando.js'
import * as T from 'three'
import {criarLuz} from './luz.js'
import {carregarMateriais,uni} from '../fase1/materiais.js'
import {carregarHeroi,VISUAL} from '../heroi/heroi.js'
import {criarArticulacao} from '../heroi/articula.js'
import {criarCana} from '../heroi/cana.js'
import {carregarRaposa} from '../companheiro/raposa.js'
import {ligarEntradas} from '../heroi/controlo.js'
import {JogoFinal} from './jogo.js'
import {criarCamera,posicao,virada} from './camera.js'
import {criarImagem} from '../fase1/luz.js'
import {criarCenario} from './cenario.js'
import {criarHud} from './hud.js'
import {criarSons} from './sons.js'
import {preferencias,ler} from '../conforto/regras.js'
import {painel} from '../conforto/painel.js'
import {Viagem,retomar,SAVE} from './viagem.js'
import {especial,missao} from './caderno.js'
import * as P from './plano.js'

const tela=document.querySelector('#tela'),abre=document.querySelector('#abre')
function progresso(texto,n){document.querySelector('#passo').textContent=texto;abre.style.setProperty('--p',n+'%')}
const renderer=new T.WebGLRenderer({canvas:tela,antialias:false,powerPreference:'high-performance'})
renderer.outputColorSpace=T.LinearSRGBColorSpace
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
renderer.info.autoReset=false
const jogo=new JogoFinal(),cena=new T.Scene(),luz=criarLuz(cena,renderer)
const vista=criarCamera(),cam=vista.cam,imagem=criarImagem(renderer,cena,cam)
let larg,alt,pronto=false
const pintar=t=>{imagem.desenhar(t,vista.dist)}
function medir(){
  larg=innerWidth;alt=innerHeight;renderer.setSize(larg,alt,false)
  cam.aspect=larg/alt;cam.updateProjectionMatrix();imagem.tamanho(larg,alt)
  if(pronto&&viagem.tela)pintar(jogo.tempo)
}
progresso('Remando para casa',14)
const [heroi,raposa,mats]=await Promise.all([carregarHeroi(renderer,4),carregarRaposa(),carregarMateriais(renderer)])
cena.add(heroi.modelo);heroi.cana(false);heroi.modelo.traverse(o=>{if(o.isMesh)o.castShadow=true})
const corpo=criarArticulacao(heroi),cana=criarCana(cena,heroi);cana.mostrar(false)
progresso('Pendurando as lanternas',46)
const cenario=await criarCenario(cena,mats,renderer)
const m=jogo.mov,pressionadas=new Set(),pref=preferencias(),viagem=new Viagem(jogo,pref)
medir();addEventListener('resize',medir)
if(pref.iniciado)retomar(viagem,ler(SAVE))
let entradas=ligarEntradas(),repor=false,rato=false,clique=false
const hud=criarHud(document.querySelector('#hud')),sons=criarSons(viagem)
const conforto=painel(viagem,tela,especial,missao,()=>{entradas.desligar();entradas=ligarEntradas();pressionadas.clear();rato=clique=repor=false})
addEventListener('pagehide',()=>{if(pref.iniciado)viagem.salvar()})
addEventListener('keydown',e=>{if(e.target.closest?.('button'))return;pressionadas.add(e.code);if(!e.repeat&&e.code==='KeyR')repor=true})
addEventListener('keyup',e=>pressionadas.delete(e.code))
addEventListener('blur',()=>{pressionadas.clear();repor=rato=clique=false})
tela.addEventListener('pointerdown',e=>{if(e.button===0)rato=clique=true})
addEventListener('pointerup',()=>{rato=false})
const guia={
  get pos(){return m.pos},get angulo(){return m.angulo},get noChao(){return m.noChao},get velocidade(){return m.velocidade},
  get vy(){return m.vy},get vx(){return m.vx},get vz(){return m.vz},get estado(){return m.estado},
  agil:null,nadando:false,piso:(x,z)=>P.piso(x,z),galeria:{bloqueado:()=>false}
}
// Na praia a raposa anda por si: vai para o sítio dela, senta, e depois segue ao lado dele.
const r0=raposa.guia,seguir=r0.passo.bind(r0),praia=()=>['volta','gesto','fim'].includes(jogo.modo)
r0.passo=(dt,mov,oculto)=>{
  if(!praia())return seguir(dt,mov,oculto)
  r0.tempo+=dt;r0.visivel=true;r0.presenca=Math.min(1,r0.presenca+dt*3);r0.subida=0;r0.base=null;r0.salto=null
  const q=jogo.raposa,senta=jogo.sentada&&!jogo.veio
  if(P.distancia(r0.pos,q)>14)Object.assign(r0.pos,{x:P.RAPOSA.x+2.4,z:P.RAPOSA.z+3.2})
  const dx=q.x-r0.pos.x,dz=q.z-r0.pos.z,d=Math.hypot(dx,dz),v=Math.min(d*2.4,jogo.veio?2.6:1.5),anda=d>.06&&v>.12
  if(anda){r0.pos.x+=dx/d*Math.min(d,v*dt);r0.pos.z+=dz/d*Math.min(d,v*dt)}
  // Sentada olha o mar ao lado dele; antes disso olha para onde anda.
  const rumo=anda?Math.atan2(dx,dz):jogo.modo==='fim'?.35+Math.PI:senta?Math.atan2(m.pos.x-r0.pos.x,m.pos.z-r0.pos.z)*.6:r0.angulo
  r0.angulo+=Math.atan2(Math.sin(rumo-r0.angulo),Math.cos(rumo-r0.angulo))*(1-Math.exp(-dt*5))
  r0.pos.y=P.piso(r0.pos.x,r0.pos.z);r0.estado=anda?'andar':senta||jogo.modo==='fim'?'sentar':'parado';r0.ritmo=anda?v:0
}
let anterior=m.angulo,previo=0,triangulos=0,chamadas=0,segura=0,olhar=0,pescou=0,acena=0
function quadro(dt,desenhar=true){
  if (comando(dt, jogo, viagem)) return
  dt=P.limitar(dt,0,.05)
  viagem.tempo(dt);conforto()
  if(viagem.tela&&triangulos){sons.atualizar(jogo,dt,true);return}
  const e=entradas.ler();e.agir=e.pescar||clique;e.segura=pressionadas.has('KeyF')||rato;e.repor=repor
  if(virada(jogo)){e.x*=-1;e.z*=-1}
  repor=clique=false
  corpo.restaurar()
  jogo.eventos.length=0
  viagem.passo(dt,e);conforto()
  const p=m.pos,t=jogo.tempo,r=jogo.rede,fim=jogo.modo==='fim'
  acena=jogo.eventos.includes('aceno')?2.2:Math.max(0,m.velocidade>.3?0:acena-dt)
  // A pesca usa a cana de verdade: lança, espera a boia e puxa.
  const pesca=jogo.modo==='gesto'&&jogo.pesca.fase!=='livre';pescou=jogo.eventos.includes('peixe')?1.6:Math.max(0,pescou-dt)
  const comCana=pesca||pescou>0;heroi.cana(comCana);cana.mostrar(comCana)
  if(jogo.eventos.includes('lanca'))cana.largar(Math.PI-.2,3.4,P.MAR);if(jogo.eventos.includes('peixe')||jogo.eventos.includes('escapou'))cana.recolher();if(!comCana)cana.soltar()
  const puxa=jogo.modo==='rede'&&r.fase==='segura';segura+=((puxa?1:0)-segura)*(1-Math.exp(-dt*10))
  const nome=fim?jogo.etapa>5&&jogo.etapa<7.4?'acenar':'parado':acena>0?'acenar':jogo.eventos.includes('lanca')?'lancar':pesca?'parado':m.estado
  const passo=VISUAL[4].passo[nome],giro=Math.atan2(Math.sin(m.angulo-anterior),Math.cos(m.angulo-anterior))/Math.max(.001,dt)
  heroi.estado(nome,nome==='saltar'&&m.saltos!==previo);anterior=m.angulo;previo=m.saltos
  heroi.modelo.position.set(p.x,p.y,p.z)
  const pose=heroi.atualizar(dt,passo?P.limitar(m.velocidade/passo,.55,1.7):1,null,{velocidade:m.velocidade,giro,noChao:m.noChao,vy:m.vy,fracaoSalto:m.fracaoSalto,acelera:m.acelera,derrapa:m.derrapa,aterrou:m.impacto})
  // Vira-se para a estaca, para o mar ou para a raposa.
  const est=P.ESTACAS[Math.min(7,r.i)],rumo=puxa?Math.atan2(est.x-p.x,est.z-p.z):comCana?Math.PI-.2:acena>0?Math.atan2(jogo.raposa.x-p.x,jogo.raposa.z-p.z):fim?Math.PI+.25:null
  const falta=rumo===null?0:Math.atan2(Math.sin(rumo-m.angulo),Math.cos(rumo-m.angulo));olhar+=(falta-olhar)*(1-Math.exp(-dt*9))
  heroi.modelo.rotation.set(pose.inclinaX,m.angulo+olhar,pose.inclinaZ,'YXZ')
  heroi.modelo.scale.set(1-pose.achata*.5,1+pose.achata,1-pose.achata*.5)
  if(segura>.02&&!comCana){
    // Agarra o molinete com as duas mãos e deita o corpo para trás em cada puxão.
    const forca=segura*(.5+.5*r.pulso);corpo.guardar()
    corpo.inclinar(corpo.tronco,-.20*forca);corpo.inclinar(corpo.pescoco,.14*forca)
    for(const l of corpo.lados){corpo.apontar(l.braco,-l.s*.20,-.34+.1*r.pulso,1,segura,l.manga);corpo.apontar(l.cotovelo,-l.s*.26,.05,1,segura);corpo.inclinar(l.coxa,(l.s>0?.26:-.22)*forca);corpo.inclinar(l.joelho,.24*forca)}
  }
  if(comCana)cana.atualizar(dt,jogo.pesca.fase==='morde'?.8+.2*Math.sin(t*18):pescou>0?.7:.12)
  raposa.atualizar(dt,guia,heroi,false)
  uni.t.value=t;uni.eu.value.copy(heroi.modelo.position)
  vista.atualizar(dt,jogo)
  cenario.atualizar(t,dt,jogo,cam,heroi)
  luz.atualizar(t,dt,posicao(jogo),cam,jogo,cenario.farol)
  hud.atualizar(jogo,dt);sons.atualizar(jogo,dt)
  imagem.fim.forca.value=pref.calmo||fim?0:pref.desfoque/100
  imagem.fim.tinta.value.copy(luz.at.tinta).multiplyScalar(.78+.22*pref.brilho/100)
  if(!desenhar)return
  renderer.info.reset();pintar(t)
  triangulos=renderer.info.render.triangles;chamadas=renderer.info.render.calls
}
progresso('Chamando os amigos',88)
// Desenha cada cena uma vez antes de abrir, para não haver soluços ao chegar lá.
function preparar(){
  const previa=new JogoFinal(),camera=criarCamera(),q=cam.quaternion
  for(const modo of ['fim','volta','rede','farol','cais','praca']){
    previa.mudar(modo);previa.acendeu=previa.no=modo!=='praca'&&modo!=='cais';previa.rede.feitos.fill(modo==='fim');previa.eventos.length=0
    camera.atualizar(1,previa);cam.position.copy(camera.cam.position);q.copy(camera.cam.quaternion);cam.updateMatrixWorld()
    cenario.atualizar(0,0,previa,cam,heroi);luz.atualizar(0,0,posicao(previa),cam,previa,0);imagem.desenhar(0,6)
  }
}
await renderer.compileAsync(cena,cam)
preparar();quadro(1/60)
pronto=true;abre.classList.add('sai');setTimeout(()=>abre.remove(),1250)
if(!viagem.tela)tela.focus()
let ant=performance.now(),media=16
renderer.setAnimationLoop(t=>{
  const d=t-ant;ant=t
  if(window.jogo?.pausa||document.hidden)return
  quadro(d/1000);media+=(d-media)*.03
})
if(import.meta.env.DEV)window.jogo={jogo,viagem,quadro,cam,vista,imagem,renderer,cena,cenario,luz,heroi,raposa,sons,P,T,pausa:false,
  get medida(){return {larg,alt,fps:1000/media,triangulos,chamadas}}}

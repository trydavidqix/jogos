import * as T from 'three'
import { criarImagem } from '../fase1/luz.js'
import { carregarMateriais, uni } from '../fase1/materiais.js'
import { carregarHeroi, VISUAL } from '../heroi/heroi.js'
import { carregarRaposa } from '../companheiro/raposa.js'
import { ligarEntradas } from '../heroi/controlo.js'
import { JogoFase9 } from './jogo.js'
import { criarCamera } from './camera.js'
import { criarLuz } from './luz.js'
import { criarCenario } from './cenario.js'
import { criarHud } from './hud.js'
import { criarSons } from './sons.js'
import { preferencias,ler } from '../conforto/regras.js'
import { painel } from '../conforto/painel.js'
import { Viagem,retomar,SAVE } from './viagem.js'
import { especial,missao,eco } from './caderno.js'
import * as P from './plano.js'
import { ligarMochila } from '../mochila/ligar.js'

const tela=document.querySelector('#tela'),abre=document.querySelector('#abre')
function progresso(texto,n){
  document.querySelector('#passo').textContent=texto
  abre.style.setProperty('--p',n+'%')
}
const renderer=new T.WebGLRenderer({canvas:tela,antialias:false,powerPreference:'high-performance'})
renderer.outputColorSpace=T.LinearSRGBColorSpace
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.info.autoReset=false
renderer.transmissionResolutionScale=.65
const jogo=new JogoFase9(),cena=new T.Scene()
const vista=criarCamera(),cam=vista.cam,luz=criarLuz(cena,renderer)
const imagem=criarImagem(renderer,cena,cam)
let larg,alt,pronto=false
function medir(){
  larg=innerWidth;alt=innerHeight
  renderer.setSize(larg,alt,false)
  cam.aspect=larg/alt;cam.updateProjectionMatrix()
  imagem.tamanho(larg,alt)
  if(pronto&&viagem.tela)imagem.desenhar(jogo.tempo,vista.dist)
}
medir()
addEventListener('resize',medir)
progresso('Abrindo a trilha',16)
const [heroi,raposa,mats]=await Promise.all([carregarHeroi(renderer,3),carregarRaposa(),carregarMateriais(renderer)])
cena.add(heroi.modelo)
heroi.cana(false)
heroi.modelo.traverse(o=>{if(o.isMesh)o.castShadow=true})
progresso('Aquecendo a cabana',56)
const cenario=await criarCenario(cena,mats)
const m=jogo.mov,pressionadas=new Set(),pref=preferencias()
const viagem=new Viagem(jogo,pref)
const retomou = pref.iniciado && retomar(viagem, ler(SAVE))
const mochila = await ligarMochila({ fase: 9, cena, jogo, plano: P, guia: viagem, tela, save: SAVE, retomou })
let entradas=ligarEntradas()
let repor=false,toque=null
const hud=criarHud(document.querySelector('#hud'),i=>{toque=i;tela.focus()})
const sons=criarSons(viagem)
addEventListener('keydown',e=>{
  if(e.code==='KeyF'&&viagem.tela==='mesa'&&viagem.id===0&&!e.repeat)viagem.repetir()
},true)
const conforto=painel(viagem,tela,especial,missao,()=>{
  entradas.desligar();entradas=ligarEntradas()
  pressionadas.clear();toque=null;repor=false
})
addEventListener('pagehide',()=>{if(pref.iniciado)viagem.salvar()})
const teclas=['KeyJ','KeyK','KeyL','KeyI']
addEventListener('keydown',e=>{
  if(e.target.closest?.('button'))return
  pressionadas.add(e.code)
  if(!e.repeat&&e.code==='KeyR')repor=true
  if(teclas.includes(e.code)&&!e.repeat)toque=teclas.indexOf(e.code)
})
addEventListener('keyup',e=>pressionadas.delete(e.code))
addEventListener('blur',()=>{pressionadas.clear();repor=false;toque=null})
tela.addEventListener('pointerdown',e=>{if(e.button===0)toque=0})
const guia={
  get pos(){return m.pos}, get angulo(){return m.angulo},get noChao(){return m.noChao},
  get velocidade(){return m.velocidade},get vy(){return m.vy},get vx(){return m.vx},get vz(){return m.vz},
  get estado(){return m.estado},agil:null,nadando:false,piso:P.piso,galeria:{bloqueado:()=>false}
}
let anterior=m.angulo,previo=0,triangulos=0,chamadas=0
function quadro(dt,desenhar=true){
  if (mochila.passo(dt)) return
  dt=P.limitar(dt,0,.05)
  viagem.tempo(dt)
  conforto();eco(viagem)
  if(viagem.tela&&triangulos){
    sons.atualizar(jogo,dt,true)
    return
  }
  const e=entradas.ler()
  e.agir=e.pescar;e.repor=repor
  e.golpe=toque??teclas.findIndex(k=>pressionadas.has(k))
  toque=null;repor=false
  jogo.eventos.length=0
  viagem.passo(dt,e)
  conforto()
  const p=m.pos,t=jogo.tempo,g=jogo.batalha.ataque
  const dirige=jogo.modo==='mini'||jogo.modo==='voo',foco=jogo.batalha.foco
  const nome=dirige?'parado':jogo.terminada?'festejar':foco?'parado':g?'lancar':m.estado
  const passo=VISUAL[3].passo[nome]
  const giro=Math.atan2(Math.sin(m.angulo-anterior),Math.cos(m.angulo-anterior))/Math.max(.001,dt)
  heroi.cana(jogo.emCombate)
  heroi.estado(nome,nome==='saltar'&&m.saltos!==previo||jogo.eventos.some(n=>n.startsWith('golpe')))
  anterior=m.angulo;previo=m.saltos
  heroi.modelo.position.set(p.x,p.y,p.z)
  const pose=heroi.atualizar(dt,passo?P.limitar(m.velocidade/passo,.55,1.5):1,null,
    {velocidade:m.velocidade,giro,noChao:m.noChao,vy:m.vy,fracaoSalto:m.fracaoSalto,acelera:m.acelera,derrapa:m.derrapa,aterrou:m.impacto})
  const arco=g&&!foco?Math.sin(Math.min(1,g.t*2.15)*Math.PI*2)*1.48:0
  heroi.modelo.rotation.set(pose.inclinaX,m.angulo+arco,pose.inclinaZ,'YXZ')
  const k=dirige?.84:1
  heroi.modelo.scale.set(k*(1-pose.achata*.5),k*(1+pose.achata),k*(1-pose.achata*.5))
  const oculto=dirige||jogo.naArena||jogo.modo==='ponte'
  raposa.atualizar(dt,guia,heroi,oculto)
  if(oculto)raposa.modelo.visible=false
  if(jogo.giroRaposa!=null&&jogo.tempo-jogo.giroRaposa<1)
    raposa.modelo.rotation.y+=Math.PI*2*(jogo.tempo-jogo.giroRaposa)
  uni.t.value=t;uni.eu.value.copy(heroi.modelo.position)
  jogo.aceso=viagem.pronta(1)
  vista.atualizar(dt,jogo)
  cenario.atualizar(t,dt,jogo,cam,heroi)
  luz.atualizar(t,heroi.modelo.position,cam,jogo)
  hud.atualizar(jogo,dt)
  sons.atualizar(jogo,dt)
  imagem.fim.forca.value=pref.calmo?0:pref.desfoque/100
  imagem.fim.tinta.value.setScalar(.78+.22*pref.brilho/100)
  if(!desenhar)return
  renderer.info.reset()
  imagem.desenhar(t,vista.dist)
  triangulos=renderer.info.render.triangles
  chamadas=renderer.info.render.calls
}
progresso('Afinando os sinos',90)
// O primeiro desenho de cada material envia dados e variantes de shader à GPU.
// Inclui pista, multidão, golpes e arco antes de abrir o jogo.
function prepararMateriais(){
  const previa=new JogoFase9(),camera=criarCamera()
  const ver=()=>{
    camera.atualizar(1,previa)
    cam.position.copy(camera.cam.position);cam.quaternion.copy(camera.cam.quaternion)
    cam.updateMatrixWorld()
    luz.atualizar(0,new T.Vector3().copy(previa.mov.pos),cam,previa)
    cenario.atualizar(0,0,previa,cam,heroi)
    imagem.desenhar(0,camera.dist)
  }

  previa.mov.colocar({x:0,z:-65})
  previa.onda()
  heroi.cana(true)
  ver()
  previa.batalha.ataque={id:3,t:1.55,rumo:Math.PI,...previa.mov.pos}
  ver()
  previa.batalha.ataque=null
  previa.chamar();ver()
  previa.modo='arco';previa.abertura=1;previa.etapa=2;ver()
  previa.modo='sinos';previa.aceso=true;previa.mov.colocar({x:0,z:-6});ver()
  previa.modo='mini'
  for(const s of [0,34,65,108]){previa.patim.s=s;ver()}
  heroi.cana(false)
}
await renderer.compileAsync(cena,cam)
prepararMateriais()
quadro(1/60)
pronto=true
abre.classList.add('sai')
setTimeout(()=>abre.remove(),1250)
if(!viagem.tela)tela.focus()
let ant=performance.now(),media=16
renderer.setAnimationLoop(t=>{
  const d=t-ant;ant=t
  if(window.jogo?.pausa || document.hidden)return
  quadro(d/1000)
  media+=(d-media)*.03
})
if(import.meta.env.DEV)window.jogo={jogo,viagem,quadro,cam,vista,imagem,renderer,cena,cenario,heroi,raposa,sons,P,T,pausa:false,
  get medida(){return {larg,alt,fps:1000/media,triangulos,chamadas,visiveis:cenario.visiveis}}}

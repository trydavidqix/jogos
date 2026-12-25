import * as T from 'three'
import { criarImagem } from '../fase1/luz.js'
import { carregarMateriais, uni } from '../fase1/materiais.js'
import { carregarHeroi, VISUAL } from '../heroi/heroi.js'
import { carregarRaposa } from '../companheiro/raposa.js'
import { ligarEntradas } from '../heroi/controlo.js'
import { JogoFase7 } from './jogo.js'
import { criarCamera } from './camera.js'
import { criarLuz } from './luz.js'
import { criarFloresta } from './floresta.js'
import { criarHud } from './hud.js'
import { criarSons } from './sons.js'
import { preferencias,ler } from '../conforto/regras.js'
import { painel } from '../conforto/painel.js'
import { Viagem,retomar,SAVE } from './viagem.js'
import { especial,missao } from './caderno.js'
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
const jogo=new JogoFase7(),cena=new T.Scene()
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
const [heroi,raposa,mats]=await Promise.all([carregarHeroi(renderer,2),carregarRaposa(),carregarMateriais(renderer)])
cena.add(heroi.modelo)
heroi.cana(false)
heroi.modelo.traverse(o=>{if(o.isMesh)o.castShadow=true})
progresso('Espalhando as sementes',56)
const floresta=await criarFloresta(cena,mats)
const m=jogo.mov,pressionadas=new Set(),pref=preferencias()
const viagem=new Viagem(jogo,pref)
const retomou = pref.iniciado && retomar(viagem, ler(SAVE))
const mochila = await ligarMochila({ fase: 7, cena, jogo, plano: P, guia: viagem, tela, save: SAVE, retomou })
let entradas=ligarEntradas()
let repor=false,toque=null
const hud=criarHud(document.querySelector('#hud'),i=>{toque=i;tela.focus()})
const sons=criarSons()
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
  conforto()
  if(viagem.tela&&triangulos){
    sons.atualizar(jogo,dt,viagem,true)
    return
  }
  const e=entradas.ler()
  e.agir=e.pescar;e.repor=repor;e.corda=pressionadas.has('KeyF')
  e.golpe=toque??teclas.findIndex(k=>pressionadas.has(k))
  toque=null;repor=false
  jogo.eventos.length=0
  viagem.passo(dt,e)
  conforto()
  const p=m.pos,t=jogo.tempo,g=jogo.batalha.ataque
  const dirige=jogo.modo==='correio',foco=jogo.batalha.foco
  const nome=jogo.terminada?'festejar':foco?'parado':g?'lancar':m.estado
  const passo=VISUAL[2].passo[nome]
  const giro=Math.atan2(Math.sin(m.angulo-anterior),Math.cos(m.angulo-anterior))/Math.max(.001,dt)
  heroi.cana(jogo.emCombate)
  heroi.estado(nome,nome==='saltar'&&m.saltos!==previo||jogo.eventos.some(n=>n.startsWith('golpe')))
  anterior=m.angulo;previo=m.saltos
  heroi.modelo.position.set(p.x,p.y,p.z)
  const pose=heroi.atualizar(dt,passo?P.limitar(m.velocidade/passo,.55,1.5):1,null,
    {velocidade:m.velocidade,giro,noChao:m.noChao,vy:m.vy,fracaoSalto:m.fracaoSalto,acelera:m.acelera,derrapa:m.derrapa,aterrou:m.impacto})
  const arco=g&&!foco?Math.sin(Math.min(1,g.t*2.15)*Math.PI*2)*1.48:0
  heroi.modelo.rotation.set(pose.inclinaX,m.angulo+arco,pose.inclinaZ,'YXZ')
  const k=jogo.pequeno?.215:dirige?.73:1
  heroi.modelo.scale.set(k*(1-pose.achata*.5),k*(1+pose.achata),k*(1-pose.achata*.5))
  const oculto=dirige||jogo.pequeno||jogo.naArena
  raposa.atualizar(dt,guia,heroi,oculto)
  if(oculto)raposa.modelo.visible=false
  if(jogo.giroRaposa!=null&&jogo.tempo-jogo.giroRaposa<1)
    raposa.modelo.rotation.y+=Math.PI*2*(jogo.tempo-jogo.giroRaposa)
  uni.t.value=t;uni.eu.value.copy(heroi.modelo.position)
  vista.atualizar(dt,jogo)
  luz.atualizar(t,heroi.modelo.position,cam,jogo)
  floresta.atualizar(t,dt,jogo,cam,heroi)
  hud.atualizar(jogo,dt)
  sons.atualizar(jogo,dt,viagem)
  imagem.fim.forca.value=pref.calmo?0:pref.desfoque/100
  imagem.fim.tinta.value.setScalar(.78+.22*pref.brilho/100)
  if(!desenhar)return
  renderer.info.reset()
  imagem.desenhar(t,vista.dist)
  triangulos=renderer.info.render.triangles
  chamadas=renderer.info.render.calls
}
progresso('Acendendo a clareira',90)
// O primeiro desenho de cada material envia dados e variantes de shader à GPU.
// Prepare também as instâncias e a refração, atrás da tela de abertura.
function prepararMateriais(){
  const previa=new JogoFase7(),camera=criarCamera()
  const ver=()=>{
    camera.atualizar(1,previa)
    cam.position.copy(camera.cam.position);cam.quaternion.copy(camera.cam.quaternion)
    cam.updateMatrixWorld()
    luz.atualizar(0,previa.mov.pos,cam,previa)
    floresta.atualizar(0,0,previa,cam,heroi)
    imagem.desenhar(0,camera.dist)
  }
  previa.modo='correio'
  previa.correio.s=P.FIM_TRILHA-7
  previa.mov.colocar(previa.correio)
  ver()
  // O contraluz usa passes extras quando o sol entra no enquadramento.
  previa.modo='ponte'
  previa.mov.colocar({x:0,z:-114.4})
  ver()
  previa.mov.colocar({x:0,z:P.CLAREIRA.z+8})
  previa.onda()
  heroi.cana(true)
  ver()
  previa.batalha.ataque={id:3,t:1.55,rumo:Math.PI,...previa.mov.pos}
  ver()
  previa.batalha.ataque=null
  previa.chamar()
  ver()
  previa.modo='arco';previa.abertura=1;previa.etapa=2
  Object.assign(previa.cervo,{x:-2.8,z:-157,fase:'respira'})
  ver()
  // Na cena da semente o broto fica fora do enquadramento. Prepare
  // também a vista em que ele nasce (abertura > .35), antes do corte.
  previa.etapa=.91;previa.abertura=.364
  previa.mov.colocar({x:0,z:-151})
  ver()
  previa.mov.colocar({x:0,z:-161})
  previa.modo='fim'
  ver()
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
if(import.meta.env.DEV)window.jogo={jogo,viagem,quadro,cam,vista,imagem,renderer,cena,floresta,heroi,raposa,sons,P,T,pausa:false,
  get medida(){return {larg,alt,fps:1000/media,triangulos,chamadas,visiveis:floresta.visiveis}}}

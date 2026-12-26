import * as T from 'three'
import { carregarMateriais, uni } from '../fase1/materiais.js'
import { carregarHeroi, VISUAL } from '../heroi/heroi.js'
import { carregarRaposa } from '../companheiro/raposa.js'
import { ligarEntradas } from '../heroi/controlo.js'
import { JogoFase12 } from './jogo.js'
import { criarCamera,posicao } from './camera.js'
import { criarLuz } from './luz.js'
import { criarImagem } from '../fase1/luz.js'
import { criarEstilos } from './estilos.js'
import { criarCenario } from './cenario.js'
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
const jogo=new JogoFase12(),cena=new T.Scene()
const vista=criarCamera(),cam=vista.cam,luz=criarLuz(cena,renderer)
const imagem=criarImagem(renderer,cena,cam),estilos=criarEstilos(renderer,imagem,cam)
const pintar=(t,j)=>estilos.desenhar(t,vista.dist,j,i=>j.aberto(i))
let larg,alt,pronto=false
function medir(){
  larg=innerWidth;alt=innerHeight
  renderer.setSize(larg,alt,false)
  cam.aspect=larg/alt;cam.updateProjectionMatrix()
  imagem.tamanho(larg,alt);estilos.tamanho(larg,alt)
  if(pronto&&viagem.tela)pintar(jogo.tempo,jogo)
}
medir()
addEventListener('resize',medir)
progresso('Apontando os pincéis',16)
const [heroi,raposa,mats]=await Promise.all([carregarHeroi(renderer,4),carregarRaposa(),carregarMateriais(renderer)])
cena.add(heroi.modelo)
heroi.cana(false)
heroi.modelo.traverse(o=>{if(o.isMesh)o.castShadow=true})
progresso('Pintando a costa',56)
const cenario=await criarCenario(cena,mats)
const m=jogo.mov,pressionadas=new Set(),pref=preferencias()
const viagem=new Viagem(jogo,pref)
const retomou = pref.iniciado && retomar(viagem, ler(SAVE))
const mochila = await ligarMochila({ fase: 12, cena, jogo, plano: P, guia: viagem, tela, save: SAVE, retomou })
let entradas=ligarEntradas()
let repor=false,toque=null
const hud=criarHud(document.querySelector('#hud'),i=>{toque=i;tela.focus()})
const sons=criarSons(viagem)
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
  get estado(){return m.estado},agil:null,nadando:false,piso:()=>0,galeria:{bloqueado:()=>false}
}
let anterior=m.angulo,previo=0,triangulos=0,chamadas=0
function quadro(dt,desenhar=true){
  if (mochila.passo(dt)) return
  dt=P.limitar(dt,0,.05)
  viagem.tempo(dt)
  conforto()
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
  const corre=jogo.modo==='giz',foco=jogo.batalha.foco
  const nome=corre?(m.noChao?m.velocidade>.2?'correr':'parado':'saltar'):jogo.terminada?'festejar':foco?'parado':g?'lancar':m.estado
  const passo=VISUAL[4].passo[nome]
  const giro=Math.atan2(Math.sin(m.angulo-anterior),Math.cos(m.angulo-anterior))/Math.max(.001,dt)
  heroi.cana(jogo.emCombate)
  heroi.estado(nome,nome==='saltar'&&m.saltos!==previo||jogo.eventos.some(n=>n.startsWith('golpe')))
  anterior=m.angulo;previo=m.saltos
  heroi.modelo.position.set(p.x,p.y,p.z)
  const pose=heroi.atualizar(dt,passo?P.limitar(m.velocidade/passo,.55,1.5):1,null,
    {velocidade:m.velocidade,giro,noChao:m.noChao,vy:m.vy,fracaoSalto:m.fracaoSalto,acelera:m.acelera,derrapa:m.derrapa,aterrou:m.impacto})
  const arco=g&&!foco?Math.sin(Math.min(1,g.t*2.15)*Math.PI*2)*1.48:0
  heroi.modelo.rotation.set(pose.inclinaX,m.angulo+arco,pose.inclinaZ,'YXZ')
  const k=corre?1.42:1 // o desenho dele é maior do que ele
  heroi.modelo.scale.set(k*(1-pose.achata*.5),k*(1+pose.achata),k*(1-pose.achata*.5))
  const oculto=corre||jogo.naArena
  raposa.atualizar(dt,guia,heroi,oculto)
  if(oculto)raposa.modelo.visible=false
  uni.t.value=t;uni.eu.value.copy(heroi.modelo.position)

  vista.atualizar(dt,jogo)
  cenario.atualizar(t,dt,jogo,cam,heroi)
  luz.atualizar(t,posicao(jogo),cam,jogo,dt)
  hud.atualizar(jogo,dt)
  sons.atualizar(jogo,dt)
  estilos.U.apaga.value=cenario.apagador;estilos.U.calmo.value=pref.calmo?1:0
  imagem.fim.forca.value=pref.calmo||jogo.modo==='galeria'||corre?0:pref.desfoque/100
  imagem.fim.tinta.value.setScalar(.78+.22*pref.brilho/100)
  if(!desenhar)return
  renderer.info.reset()
  pintar(t,jogo)
  triangulos=renderer.info.render.triangles
  chamadas=renderer.info.render.calls
}
progresso('Acendendo as estrelas',90)
// O primeiro desenho de cada material envia dados e variantes de shader à GPU.
// Inclui pista, multidão, golpes e arco antes de abrir o jogo.
function prepararMateriais(){
  const previa=new JogoFase12(),camera=criarCamera()
  const ver=()=>{
    camera.atualizar(1,previa)
    cam.position.copy(camera.cam.position);cam.quaternion.copy(camera.cam.quaternion)
    cam.updateMatrixWorld()
    luz.atualizar(0,posicao(previa),cam,previa)
    cenario.atualizar(0,0,previa,cam,heroi)
    estilos.desenhar(0,camera.dist,previa,()=>true)
  }

  previa.mudar('batalha')
  previa.batalha.iniciar(P.ARENA,336,280,previa.ritmo)
  heroi.cana(true)
  ver()
  previa.batalha.ataque={id:3,t:1.55,rumo:Math.PI,...previa.mov.pos}
  ver()
  previa.batalha.ataque=null
  for(const modo of ['vigia','infera','arco','dobra','giz','galeria']){
    previa.mudar(modo)
    previa.abertura=1;previa.etapa=2;ver()
  }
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
if(import.meta.env.DEV)window.jogo={jogo,viagem,quadro,cam,vista,imagem,estilos,renderer,cena,cenario,heroi,raposa,sons,P,T,pausa:false,
  get medida(){return {larg,alt,fps:1000/media,triangulos,chamadas,visiveis:cenario.visiveis}}}

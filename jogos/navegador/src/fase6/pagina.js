import * as T from 'three'
import { criarImagem } from '../fase1/luz.js'
import { carregarMateriais, uni } from '../fase1/materiais.js'
import { carregarHeroi, VISUAL } from '../heroi/heroi.js'
import { carregarRaposa } from '../companheiro/raposa.js'
import { ligarEntradas } from '../heroi/controlo.js'
import { JogoFase6 } from './jogo.js'
import { criarCamera } from './camera.js'
import { criarLuz } from './luz.js'
import { criarFeira } from './feira.js'
import { criarHud } from './hud.js'
import { criarSons } from './sons.js'
import { preferencias,ler } from '../conforto/regras.js'
import { ligarGuia } from '../conforto/ligar.js'
import { Passeio,retomar,SAVE } from './ritmo.js'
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
const jogo=new JogoFase6(),cena=new T.Scene()
const pref=preferencias(),passeio=new Passeio(jogo,pref)
const retomou = pref.iniciado && retomar(passeio, ler(SAVE))
let congelado=false,tempo=0
const vista=criarCamera(),cam=vista.cam,luz=criarLuz(cena,renderer)
const imagem=criarImagem(renderer,cena,cam),tinta=imagem.fim.tinta.value.clone()
let larg,alt
function medir(){
  larg=innerWidth;alt=innerHeight
  renderer.setSize(larg,alt,false)
  cam.aspect=larg/alt;cam.updateProjectionMatrix()
  imagem.tamanho(larg,alt)
  if(congelado)imagem.desenhar(tempo,vista.dist)
}
medir()
addEventListener('resize',medir)
progresso('Abrindo as barracas',16)
const [heroi,raposa,mats]=await Promise.all([carregarHeroi(renderer,2),carregarRaposa(),carregarMateriais(renderer)])
cena.add(heroi.modelo)
heroi.cana(false)
heroi.modelo.traverse(o=>{if(o.isMesh)o.castShadow=true})
progresso('Preparando a chamada',56)
const feira=await criarFeira(cena,mats)
const mochila = await ligarMochila({ fase: 6, cena, jogo, plano: P, guia: passeio, tela, save: SAVE, retomou })
let entradas=ligarEntradas()
const fila=[]
const mandar=e=>fila.push(e)
const hud=criarHud(document.querySelector('#hud'),mandar)
const sons=criarSons(pref)
const conforto=ligarGuia(passeio,tela,()=>{
  entradas.desligar();entradas=ligarEntradas()
  fila.length=0
},()=>location.reload())
const chaves={
  ArrowLeft:{dx:-1},ArrowRight:{dx:1},ArrowUp:{dz:-1},ArrowDown:{dz:1},
  KeyA:{dx:-1},KeyD:{dx:1},KeyW:{dz:-1},KeyS:{dz:1},
  KeyQ:{girar:true},KeyE:{carinho:true},KeyH:{dica:true},KeyR:{repor:true},
  KeyF:{agir:true},Enter:{confirmar:true},Tab:{proximo:true},Space:{confirmar:true}
}
addEventListener('keydown',e=>{
  if(e.target.closest?.('button') && ['Enter','Space'].includes(e.code))return
  const puzzle=['mesa','gatos','cheia'].includes(jogo.modo)
  if(e.code==='Tab'&&puzzle)e.preventDefault()
  if(e.repeat)return
  if(puzzle&&/^Digit[1-7]$/.test(e.code))mandar({gato:Number(e.code.at(-1))-1})
  else if(chaves[e.code]&&(puzzle||e.code==='KeyR'))mandar(chaves[e.code])
})
addEventListener('blur',()=>fila.length=0)
tela.addEventListener('pointerdown',e=>{
  tela.focus()
  const i=vista.celula(e,jogo,tela)
  if(i!=null)mandar({casa:i})
})
const m=jogo.mov
const guia={
  get pos(){return m.pos}, get angulo(){return m.angulo},get noChao(){return m.noChao},
  get velocidade(){return m.velocidade},get vy(){return m.vy},get vx(){return m.vx},get vz(){return m.vz},
  get estado(){return m.estado},agil:null,nadando:false,piso:P.piso,galeria:{bloqueado:(x,z)=>m.bloqueado(x,z)}
}
let anterior=m.angulo,previo=0,triangulos=0,chamadas=0
function quadro(dt,desenhar=true){
  if (mochila.passo(dt)) return
  dt=Math.min(.05,dt)
  passeio.tempo(dt);conforto()
  jogo.calmo=pref.calmo
  congelado=!!passeio.tela&&triangulos>0
  if(congelado){
    sons.congelar(passeio.som,passeio.tela==='lago');passeio.som=''
    return
  }
  const e=entradas.ler()
  e.agir=e.pescar
  Object.assign(e,fila.shift())
  const modo=jogo.modo
  jogo.passo(dt,e)
  passeio.observar(dt)
  if(passeio.festa){
    passeio.festa=false
    heroi.expressao('feliz');setTimeout(()=>heroi.expressao(null),2600)
  }
  if(modo!==jogo.modo)fila.length=0
  tempo+=dt
  const p=m.pos,nome=jogo.terminada?'festejar':m.estado,passo=VISUAL[2].passo[nome]
  const giro=Math.atan2(Math.sin(m.angulo-anterior),Math.cos(m.angulo-anterior))/Math.max(.001,dt)
  heroi.estado(nome,nome==='saltar'&&m.saltos!==previo)
  anterior=m.angulo;previo=m.saltos
  heroi.modelo.position.set(p.x,p.y,p.z)
  const pose=heroi.atualizar(dt,passo?Math.max(.55,Math.min(1.5,m.velocidade/passo)):1,null,
    {velocidade:m.velocidade,giro,noChao:m.noChao,vy:m.vy,fracaoSalto:m.fracaoSalto,acelera:m.acelera,derrapa:m.derrapa,aterrou:m.impacto})
  heroi.modelo.rotation.set(pose.inclinaX,m.angulo,pose.inclinaZ,'YXZ')
  heroi.modelo.scale.set(1-pose.achata*.5,1+pose.achata,1-pose.achata*.5)
  const naCaixa=jogo.modo==='gatos'||jogo.modo==='cheia'
  heroi.modelo.visible=!naCaixa
  raposa.atualizar(dt,guia,heroi,jogo.modo==='mesa'||naCaixa)
  if(naCaixa)raposa.modelo.visible=false
  uni.t.value=tempo;uni.eu.value.copy(heroi.modelo.position)
  vista.atualizar(dt,jogo)
  luz.atualizar(tempo,heroi.modelo.position,cam)
  feira.atualizar(tempo,dt,jogo,cam)
  hud.atualizar(jogo,dt)
  sons.atualizar(jogo,dt)
  if(passeio.som){sons.tocar(passeio.som);passeio.som=''}
  imagem.fim.tinta.value.copy(tinta).multiplyScalar(.78+.22*pref.brilho/100)
  imagem.fim.forca.value=pref.calmo?0:pref.desfoque/100
  if(!desenhar)return
  renderer.info.reset()
  imagem.desenhar(tempo,vista.dist)
  triangulos=renderer.info.render.triangles
  chamadas=renderer.info.render.calls
}
progresso('Chamando os feirantes',90)
quadro(1/60)
await renderer.compileAsync(cena,cam)
abre.classList.add('sai')
setTimeout(()=>abre.remove(),1250)
if(!passeio.tela)tela.focus()
let ant=performance.now(),media=16
renderer.setAnimationLoop(t=>{
  const d=t-ant;ant=t
  if(window.jogo?.pausa || document.hidden)return
  quadro(d/1000)
  if(congelado)return
  media+=(d-media)*.03
})
if(import.meta.env.DEV)window.jogo={jogo,quadro,passeio,cam,vista,imagem,renderer,cena,feira,heroi,raposa,P,T,pausa:false,
  get medida(){return {larg,alt,fps:1000/media,triangulos,chamadas}}}


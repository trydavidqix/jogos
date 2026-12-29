import { comando } from '../sistemas/comando.js'
import * as T from 'three'
import { carregarHeroi, VISUAL } from '../heroi/heroi.js'
import { carregarRaposa } from '../companheiro/raposa.js'
import { ligarEntradas } from '../heroi/controlo.js'
import { criarLuz } from '../fase6/luz.js'
import { criarImagem } from '../fase1/luz.js'
import { preferencias } from '../conforto/regras.js'
import { ligarGuia } from '../conforto/ligar.js'
import * as P from './plano.js'
import { criarCamera } from './camera.js'
import { JogoBrinquedo } from './jogo.js'
import { criarGuia, criarHud } from './hud.js'
import { criarSons } from './sons.js'

const tela=document.querySelector('#tela'), abre=document.querySelector('#abre'), corte=document.querySelector('#corte')
function progresso(texto,n) {
  document.querySelector('#passo').textContent=texto
  abre.style.setProperty('--p',n+'%')
}
const renderer=new T.WebGLRenderer({canvas:tela,antialias:false,powerPreference:'high-performance'})
renderer.outputColorSpace=T.LinearSRGBColorSpace
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.info.autoReset=false
const cena=new T.Scene(), vista=criarCamera(), {cam}=vista
const luz=criarLuz(cena,renderer), imagem=criarImagem(renderer,cena,cam)
let larg,alt,redesenhar=true
function medir(){
  larg=innerWidth;alt=innerHeight
  renderer.setSize(larg,alt,false)
  cam.aspect=larg/alt; cam.updateProjectionMatrix()
  imagem.tamanho(larg,alt)
  redesenhar=true
}
medir()
addEventListener('resize',medir)
progresso('Montando o caminho',18)
const arte=import.meta.glob(['./cenar*.js','./pedra*.js'])
const [cen,ped,heroi,raposa]=await Promise.all([
  arte['./cenario.js']?.() ?? import('./provisorio.js'),
  arte['./pedras.js']?.() ?? import('./provisorio.js'),
  carregarHeroi(renderer,2),carregarRaposa(),
])
const provisorio=!cen.criarCenario || !ped.criarPedras
const cenario=await (cen.criarCenario ?? cen.tabuleiro)(T,cena,P)
const pedras=(ped.criarPedras ?? ped.seixos)(T,cena,12)
const jogo=new JogoBrinquedo({casas:cenario.casas}), m=jogo.mov, pref=preferencias()
const guia=criarGuia(jogo,pref), sons=criarSons(guia), hud=criarHud(document.querySelector('#hud'))
progresso('Chamando a raposa',65)
heroi.cana(false)
heroi.modelo.traverse(o=>{if(o.isMesh)o.castShadow=true})
cena.add(heroi.modelo)
const aro=new T.Mesh(new T.RingGeometry(.95,1,80),new T.MeshBasicMaterial({
  transparent:true,depthWrite:false,color:0xffdc79,side:T.DoubleSide,
}))
aro.rotation.x=-Math.PI/2
cena.add(aro)
let entradas=ligarEntradas(), golpe=false, repor=false
function largar(){
  entradas.desligar(); entradas=ligarEntradas()
  golpe=repor=false
}
const conforto=ligarGuia(guia,tela,largar)
document.querySelector('.f1-fim button').onclick=()=>{
  guia.recomecar(); largar(); tela.focus()
}
addEventListener('keydown',e=>{
  if(guia.tela || e.repeat || e.target.closest?.('button')) return
  if(e.code==='KeyR') repor=true
  if(e.code==='KeyJ') golpe=true
})
tela.addEventListener('pointerdown',e=>{ if(e.button===0 && !guia.tela) golpe=true })
addEventListener('blur',()=>{golpe=repor=false})
let anterior=m.angulo,previo=0,triangulos=0,chamadas=0
function quadro(dt){
  if (comando(dt, jogo, guia)) return
  dt=T.MathUtils.clamp(dt,0,.05)
  guia.tempo(dt)
  conforto()
  const pausa=!!guia.tela
  if(pausa){
    sons.atualizar(jogo,dt)
    if(!redesenhar)return
    dt=0
  }else{
    jogo.passo(dt,{...entradas.ler(),golpe,repor})
    golpe=repor=false
    guia.observar(dt)
    conforto()
    sons.atualizar(jogo,dt)
  }
  const p=m.pos,t=jogo.tempo
  vista.atualizar(dt,jogo,pref.calmo)
  corte.style.opacity=vista.escurece
  const nome=jogo.terminada?'festejar':jogo.golpe?'lancar':m.estado
  const giro=Math.atan2(Math.sin(m.angulo-anterior),Math.cos(m.angulo-anterior))/Math.max(.001,dt)
  heroi.estado(nome,nome==='saltar' && m.saltos!==previo || jogo.eventos.includes('golpe'))
  anterior=m.angulo;previo=m.saltos
  heroi.modelo.position.copy(p)
  const passo=VISUAL[2].passo[nome]
  const pose=heroi.atualizar(dt,passo?T.MathUtils.clamp(m.velocidade/passo,.55,1.5):1,null,
    {velocidade:m.velocidade,giro,noChao:m.noChao,vy:m.vy,fracaoSalto:m.fracaoSalto,acelera:m.acelera,derrapa:m.derrapa,aterrou:m.impacto})
  const u=1-jogo.golpe/.57
  heroi.modelo.rotation.set(pose.inclinaX,m.angulo+u*u*(3-2*u)*Math.PI*2,pose.inclinaZ,'YXZ')
  heroi.modelo.scale.set(1-pose.achata*.5,1+pose.achata,1-pose.achata*.5)
  aro.visible=!!jogo.golpe || jogo.pronto
  aro.position.set(p.x,.16,p.z)
  aro.scale.setScalar(jogo.golpe ? .45+jogo.ritmo.alcance*(1-(1-u)**3):1.24)
  aro.material.opacity=jogo.golpe ? (pref.claro ? .83 : .44)*(1-u*.85) : .65
  raposa.atualizar(dt,m,heroi)
  cenario.atualizar(dt,t,{modo:jogo.modo,placa:jogo.placa,portao:jogo.portao,
    passadico:jogo.passadico,range:jogo.range,calmo:pref.calmo,menino:p})
  pedras.mostrar(jogo.pedras.filter(b=>b.modo!=='fixa'),t,dt)
  luz.atualizar(t,heroi.modelo.position,cam)
  hud(jogo,guia)
  imagem.fim.forca.value=pref.calmo?0:pref.desfoque/100*(jogo.modo==='mapa' ? .23 : .7)
  imagem.fim.tinta.value.setScalar(.78+.22*pref.brilho/100)
  renderer.info.reset()
  imagem.desenhar(t,vista.dist)
  triangulos=renderer.info.render.triangles
  chamadas=renderer.info.render.calls
  redesenhar=false
}
progresso('Colando as últimas folhas',92)
vista.atualizar(0,jogo,pref.calmo)
await renderer.compileAsync(cena,cam)
quadro(1/60)
abre.classList.add('sai')
setTimeout(()=>abre.remove(),900)
if(!guia.tela)tela.focus()
let ant=performance.now(),media=16
renderer.setAnimationLoop(t=>{
  const d=t-ant; ant=t
  if(window.jogo?.pausa || document.hidden)return
  quadro(d/1000)
  media+=(d-media)*.03
})
addEventListener('pagehide',e=>{
  if(e.persisted)return
  renderer.setAnimationLoop(null)
  sons.desligar();entradas.desligar();pedras.liberar();cenario.liberar()
})
if(import.meta.env.DEV)window.jogo={jogo,guia,quadro,cam,vista,renderer,cena,cenario,heroi,raposa,provisorio,pausa:false,
  get medida(){return {larg,alt,fps:1000/media,triangulos,chamadas}}}

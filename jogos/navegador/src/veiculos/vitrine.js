// Vitrine do kart: terreno de teste com rampas e lombas, câmera atrás, dois jogadores no mesmo teclado ou com dois comandos.
import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {Kart} from './kart.js'
import {criarKart} from './kartModelo.js'

const {sin,cos,abs,min,max,exp,hypot,atan2,PI}=Math
const suave=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}

// ---------- Terreno de teste ----------
const rampas=[ // [x, z, comprimento, largura, altura]: sobem em +Z e caem no fim
  [0,25,12,7,2.6],[35,0,9,6,1.8],[-30,-25,14,8,3.2],[0,-45,8,6,1.2],
]
const lombas=[[12,-10,3.5,.6],[-14,8,4,.7],[20,35,3,.5],[-8,-52,5,.9],[28,-30,4,.7]]
export function altura(x,z){
  let h=.5*sin(x*.06+1)*sin(z*.05)
  for(const [cx,cz,len,larg,alto] of rampas){
    const u=z-cz,w=abs(x-cx)/(larg/2)
    if(u>0&&u<len+1.2)h+=alto*(u/len)*(1-suave(.8,1,w))*(1-suave(len,len+1.2,u))
  }
  for(const [cx,cz,r,alto] of lombas){const d=hypot(x-cx,z-cz);if(d<r)h+=alto*.5*(1+cos(PI*d/r))}
  const d=hypot(x+40,z-40)
  if(d<20)h+=5*.5*(1+cos(PI*d/20))
  return h
}

// ---------- Cena ----------
const tela=document.getElementById('tela')
const renderer=new T.WebGLRenderer({antialias:true,canvas:tela})
renderer.setPixelRatio(min(devicePixelRatio,2))
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.0
renderer.outputColorSpace=T.SRGBColorSpace
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const cena=new T.Scene()
cena.background=new T.Color(0x8fd0e6)
cena.fog=new T.Fog(0x8fd0e6,60,150)
const camera=new T.PerspectiveCamera(65,1,.1,400)
cena.environment=new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture
cena.environmentIntensity=.5
cena.add(new T.HemisphereLight(0xcfeaff,0x6b8a4a,.8))
const sol=new T.DirectionalLight(0xfff0d6,2.6)
sol.castShadow=true
sol.shadow.mapSize.set(2048,2048)
Object.assign(sol.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:120})
sol.shadow.bias=-.0004
cena.add(sol,sol.target)

// Pista oval passando pela largada (0, -12) e pela rampa principal (0, 25) + textura procedural de asfalto/grama/zebras
function pistaDist(x,z){
  // Oval com reta principal em x = 0 (-35 <= z <= 42) e curva de retorno ao redor de x = 28
  const cz=max(-35,min(42,z)), cx=14, r=14
  const d1=hypot(x,z-cz)
  const qx=x-28,qz=max(-35,min(42,z)), d2=hypot(qx,z-qz)
  const top=hypot(x-14,z-42)-14, bot=hypot(x-14,z+35)-14
  const arco=(z>42)?abs(top):((z<-35)?abs(bot):1e9)
  return min(d1,d2,arco)
}
const LADO=200,SEG=128
const chaoGeo=new T.PlaneGeometry(LADO,LADO,SEG,SEG)
chaoGeo.rotateX(-PI/2)
{
  const p=chaoGeo.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,altura(p.getX(i),p.getZ(i)))
  chaoGeo.computeVertexNormals()
}
function texturaPista(){
  const N=1024, c=document.createElement('canvas'); c.width=c.height=N
  const g=c.getContext('2d'), img=g.createImageData(N,N), d=img.data
  for(let py=0;py<N;py++){
    const z=(py/N-.5)*LADO
    for(let px=0;px<N;px++){
      const x=(px/N-.5)*LADO
      const grao=sin(x*.18+z*.13)*.5+sin(x*.43-z*.37)*.3+((Math.imul(px*374761393+py*668265263,1274126177)>>>24)/255-.5)*.8
      let R=88+14*grao, G=158+16*grao, B=76+10*grao
      const dp=pistaDist(x,z)
      if(dp<4.6){
        if(dp>3.9){
          const seg=Math.floor((x+z)*1.2)&1
          R=seg?232:245; G=seg?42:246; B=seg?34:250
        }else{
          const asf=48+10*((Math.imul(px*668265263+py*374761393,1274126177)>>>24)/255-.5)
          R=asf; G=asf+2; B=asf+7
          // Faixa central tracejada + quadriculado da largada em z ~ -13.5
          if(abs(x)<.14&&sin(z*1.4)>0){R=242;G=236;B=210}
          if(abs(x)<3.8&&z>-14.6&&z<-13.2){
            const q=(Math.floor((x+4)*1.6)+Math.floor((z+15)*1.6))&1
            R=q?245:24; G=q?246:26; B=q?250:32
          }
        }
      }
      // Rampa de areia dourada
      const rampa=rampas.some(([cx,cz,len,larg])=>z>cz-.3&&z<cz+len+1.2&&abs(x-cx)<larg/2+.3)
      if(rampa){R=228+10*grao;G=194+8*grao;B=126+6*grao}
      const idx=(py*N+px)*4
      d[idx]=R;d[idx+1]=G;d[idx+2]=B;d[idx+3]=255
    }
  }
  g.putImageData(img,0,0)
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=8
  return tex
}
const chao=new T.Mesh(chaoGeo,new T.MeshStandardMaterial({map:texturaPista(),roughness:.92}))
chao.receiveShadow=true
cena.add(chao)

// Árvores e cones (instâncias: poucas chamadas de desenho)
{
  let s=7
  const rnd=()=>(s=(s*16807)%2147483647)/2147483647
  const troncoG=new T.CylinderGeometry(.25,.35,2,6),copaG=new T.ConeGeometry(1.8,4.5,8)
  const N=60
  const troncos=new T.InstancedMesh(troncoG,new T.MeshStandardMaterial({color:0x6b4a2b}),N)
  const copas=new T.InstancedMesh(copaG,new T.MeshStandardMaterial({color:0x2f7d46,roughness:.9}),N)
  const m=new T.Matrix4()
  for(let i=0;i<N;i++){
    const a=rnd()*PI*2,r=55+rnd()*35,x=cos(a)*r,z=sin(a)*r,y=altura(x,z),e=.8+rnd()*.7
    m.makeScale(e,e,e).setPosition(x,y+e,z);troncos.setMatrixAt(i,m)
    m.makeScale(e,e,e).setPosition(x,y+2*e+2.2*e,z);copas.setMatrixAt(i,m)
  }
  troncos.castShadow=copas.castShadow=true
  cena.add(troncos,copas)
  const cones=new T.InstancedMesh(new T.ConeGeometry(.22,.6,10),new T.MeshStandardMaterial({color:0xff7a1a}),14)
  for(let i=0;i<14;i++){
    const x=-22+(i%2?2.5:-2.5),z=-50+i*6
    m.identity().setPosition(x,altura(x,z)+.3,z);cones.setMatrixAt(i,m)
  }
  cones.castShadow=true
  cena.add(cones)
}

// ---------- Carro e jogadores ----------
const carro=new Kart({altura,raio:90,x:0,z:-12,angulo:0})
let modelo=null

const teclas=new Set()
let camModo=0,camYaw=0,camPitch=.32,arrasto=null
addEventListener('keydown',e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault()
  if(e.code==='KeyR'){carro.repor(0,-12,0);camModo=0;camYaw=0;camPitch=.32}
  if(e.code==='KeyC'){camModo=(camModo+1)%2;camYaw=camModo?2.6:0;camPitch=camModo?.26:.32}
  teclas.add(e.code);buzina.verificar()
})
tela.addEventListener('pointerdown',e=>{arrasto={x:e.clientX,y:e.clientY};tela.setPointerCapture?.(e.pointerId)})
tela.addEventListener('pointermove',e=>{
  if(!arrasto)return
  camModo=1
  camYaw-=(e.clientX-arrasto.x)*.008
  camPitch=max(.08,min(1.2,camPitch+(e.clientY-arrasto.y)*.006))
  arrasto={x:e.clientX,y:e.clientY}
})
addEventListener('pointerup',()=>{arrasto=null})
addEventListener('keyup',e=>{teclas.delete(e.code);buzina.verificar()})
addEventListener('blur',()=>{teclas.clear();buzina.verificar()})

const zona=(v,z=.18)=>abs(v)<z?0:v
function comandos(){
  const l=navigator.getGamepads?[...navigator.getGamepads()].filter(Boolean):[]
  return [l[0],l[1]]
}
function ler(){
  const [p1,p2]=comandos()
  const k=c=>teclas.has(c)?1:0
  let acelerar=k('KeyW')-k('KeyS'),direcao=k('KeyD')-k('KeyA'),travar=!!k('Space')
  let turbo=!!k('ArrowUp'),buzinar=!!(k('ArrowDown')||k('Enter'))
  if(p1){
    const gas=(p1.buttons[7]?.value??0)-(p1.buttons[6]?.value??0)
    if(gas)acelerar=gas
    const x=zona(p1.axes[0]??0);if(x)direcao=x
    if(p1.buttons[0]?.pressed)travar=true
    if(p1.buttons[2]?.pressed)buzinar=true
  }
  if(p2){
    if(p2.buttons[0]?.pressed)turbo=true
    if(p2.buttons[1]?.pressed)buzinar=true
  }
  return {acelerar,direcao,travar,turbo,buzina:buzinar}
}

// Buzina em duas notas; só toca enquanto alguém segura o botão.
const buzina={
  ctx:null,osc:[],ganho:null,
  verificar(){ler().buzina?this.ligar():this.desligar()},
  ligar(){
    if(this.osc.length)return
    this.ctx??=new (window.AudioContext||window.webkitAudioContext)()
    this.ctx.resume?.()
    this.ganho=this.ctx.createGain();this.ganho.gain.value=.07;this.ganho.connect(this.ctx.destination)
    this.osc=[392,494].map(f=>{const o=this.ctx.createOscillator();o.type='square';o.frequency.value=f;o.connect(this.ganho);o.start();return o})
  },
  desligar(){this.osc.forEach(o=>o.stop());this.osc=[];this.ganho?.disconnect()},
}

// ---------- Ciclo ----------
const hud={vel:document.getElementById('vel'),turbo:document.getElementById('turbo'),ar:document.getElementById('ar')}
let camA=carro.angulo,ultimo=performance.now(),fov=65
function ajustar(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',ajustar);ajustar()

function quadro(dt){
  const e=ler()
  carro.passo(dt,e)
  modelo?.atualizar(carro,dt)
  const dif=atan2(sin(carro.angulo-camA),cos(carro.angulo-camA))
  camA+=dif*(1-exp(-3*dt))
  const ang=camA+camYaw, dist=camModo?3.6:4.8
  const fx=sin(ang),fz=cos(ang)
  const cx=carro.x-fx*dist*cos(camPitch),cz=carro.z-fz*dist*cos(camPitch)
  const cy=max(carro.y+(camModo?1.1+dist*sin(camPitch):2.3),altura(cx,cz)+1.1)
  camera.position.lerp(new T.Vector3(cx,cy,cz),1-exp(-8*dt))
  camera.lookAt(carro.x+(camModo?0:sin(camA)*3),carro.y+(camModo?.55:1.1),carro.z+(camModo?0:cos(camA)*3))
  fov+=(65+min(1,carro.rapidez/20)*14+(carro.turbo?6:0)-fov)*(1-exp(-4*dt))
  camera.fov=fov;camera.updateProjectionMatrix()
  sol.position.set(carro.x+20,carro.y+35,carro.z+12);sol.target.position.set(carro.x,carro.y,carro.z)
  hud.vel.textContent=Math.round(carro.rapidez*3.6)
  hud.turbo.style.width=`${Math.round(carro.energia*100)}%`
  hud.turbo.classList.toggle('on',carro.turbo)
  renderer.render(cena,camera)
}
function ciclo(agora){
  const dt=min(.05,(agora-ultimo)/1000);ultimo=agora
  quadro(dt)
  requestAnimationFrame(ciclo)
}
camera.position.set(carro.x,carro.y+2.3,carro.z-4.8)
criarKart().then(m=>{
  modelo=m;cena.add(m.raiz)
  if(import.meta.env.DEV)window.jogo={quadro,carro,modelo,teclas,altura,camera,renderer}
  requestAnimationFrame(ciclo)
})

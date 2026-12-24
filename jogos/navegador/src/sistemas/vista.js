import * as THREE from 'three'
import {ilhas,recife,cavernas,santuario} from '../mapa/lugares.js'

// Vista de cima do arquipélago (tecla M ou ?mapa), com uma marca sobre o herói.
export function criarVista(cena,aberta){
  const marca=new THREE.Mesh(new THREE.OctahedronGeometry(1.37),new THREE.MeshBasicMaterial({color:0xff5334,depthTest:false,transparent:true}))
  marca.renderOrder=50;cena.add(marca)
  const nevoa=new THREE.FogExp2(cena.fog.color,.0025)
  const camera=new THREE.PerspectiveCamera(47,1,.1,220)
  camera.layers.enable(1)
  camera.position.set(0,152,-3)
  const nomes=ilhas.map(([x,z,,,nome])=>[x,z,nome])
  nomes.push([recife.x,recife.z,'Recife do Coral'],[santuario.x,santuario.z,'Guardiã'])
  for(const c of cavernas)nomes.push([c.x,(c.inicio+c.fim)*.5,c.nome])
  const legenda=document.createElement('div')
  legenda.id='atlas';legenda.hidden=true;document.body.append(legenda)
  const etiquetas=nomes.map(([x,z,nome])=>{
    const texto=document.createElement('span')
    texto.textContent=nome;legenda.append(texto)
    if(Math.abs(x)>35)texto.className='submarino'
    return {texto,p:new THREE.Vector3(x,0,z)}
  })
  const ponto=new THREE.Vector3()
  const noTemplo=()=>document.body.matches('.templo,.em-rota')
  addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat && !noTemplo()) aberta=!aberta})
  return {
    get aberta(){return aberta},
    marcar(x,y,z){
      if(aberta&&noTemplo())aberta=false
      legenda.hidden=!aberta
      marca.visible=aberta;marca.position.set(x,Math.max(1,y+2),z)
    },
    fotografar(fotografar,aspecto){
      camera.aspect=aspecto
      camera.position.y=158/Math.min(1,aspecto)
      camera.far=camera.position.y+190
      camera.lookAt(0,0,-19)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      for(const {texto,p} of etiquetas){
        ponto.copy(p).project(camera)
        texto.style.left=(50+50*ponto.x)+'%'
        texto.style.top=(50-50*ponto.y)+'%'
      }
      nevoa.density=.25/camera.position.y
      const original=cena.fog
      cena.fog=nevoa
      fotografar(cena,camera,0,true)
      cena.fog=original
    }
  }
}

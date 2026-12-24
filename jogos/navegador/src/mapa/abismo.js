import * as T from 'three'
import {cavernas,perolas,santuario,pilares} from './lugares.js'
import {secao,abobada,terreno} from './relevo.js'
import {sementes,oficina} from './ornamentos.js'
import {criarVisitantes} from './visitantes.js'
import {criarPelagicos} from '../fauna/pelagicos.js'
import {revestir} from '../visual/materiais.js'
import {calcario} from '../fauna/recife.js'

const {sin,cos,PI}=Math
// Cada fatia é um arco maciço com intradorso, dorso e duas paredes.
// Fechar só o material entre os contornos deixa as duas bocas abertas.
export function galeriaNatural(c){
  const pos=[],uv=[],cores=[],idx=[]
  const n=48,m=96
  function unir(a,b,k,l){idx.push(a,b,k,k,b,l)}
  for(let i=0;i<=m;i++){
    const z=c.inicio+(c.fim-c.inicio)*i/m
    const {centro,raio}=secao(c,z)
    for(let j=0;j<=n;j++){
      const u=T.MathUtils.clamp((j-12)/12-1,-1,1)
      const h=Math.max(0,Math.abs(j-24)-12)/12
      const teto=abobada(z,u)
      const ruido=.11*sin(41*u+z*2.7)+.09*sin(11*h+z*4.3)+.043*cos(z*12-j*7)
      for(let f=0;f<=1;f++){
        const x=centro+(raio+1.86*f+ruido)*u
        const y=T.MathUtils.lerp(f?-1.57-.56*u*u:teto,-12.1,h)+ruido
        const k=pos.length/3,antes=k-2*(n+1)
        pos.push(x,y,z)
        uv.push((x+y*.76)*.23,z*.23+.042*sin(x*3))
        const b=.36+.19*cos(y*3.1+z*.8)+ruido*.62
        cores.push(.54+b,.76+b,.8+b)
        if(i&&j)unir(antes-2,k-2,antes,k)
        if(f&&j&&(i===0||i===m))unir(k-3,k-1,k-2,k)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(cores,3))
  geo.setIndex(idx);geo.computeVertexNormals()
  return geo
}

function ruinas(cena,mapas,tempo){
  const sala=new T.Group()
  const {peca,construir}=oficina(sala,mapas,tempo)
  const {x,y,z}=santuario
  for(const p of pilares){
    const h=p.topo+11.8
    for(let i=0;i<6;i++)peca('laje',0x648889,p.x,-11.8+(i+.5)*h/6,p.z,.86,h/6,.86,.06*sin(i+p.x))
    for(const v of [p.topo-.14,p.topo-.57,-9.6]){
      peca('laje',0x99a881,p.x,v,p.z,1.1,.23,1.1)
      peca('bronze',0xffbf4f,p.x,v-.14,p.z,1.09,.052,1.09)
    }
    peca('cristal',0x4af5ed,p.x,p.topo+.26,p.z,.39,.66,.36)
  }
  for(let i=0;i<44;i++){
    const a=2*PI*i/44,k=i%4===0
    const u=x+2.86*cos(a),v=y+2.86*sin(a)
    peca('disco',0xa46e36,u,v,z-4,.44,.47,.44,0,PI/2)
    peca('luz',k?0xffbe5b:0x9fe5d6,u,v,z-3.74,k?.21:.07,k?.21:.07,.08)
  }
  for(const r of [2.67,3.04])peca('anel',0xffb646,x,y,z-4,r,r,.51)
  construir()
  sala.traverse(m=>{m.layers.set(2);m.castShadow=false})
  cena.add(sala)
  return sala
}
export function criarAbismo(cena,mapas){
  const rand=sementes(458),tempo={value:0}
  const rocha=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.78,emissive:0x071921})
  revestir(rocha,'gruta',mapas,tempo)
  const obj=new T.Object3D()
  function por(m,x,y,z,w,h,d,cor,az=0,inclinacao=0){
    obj.rotation.set(0,az,inclinacao,'YXZ');obj.position.set(x,y,z);obj.scale.set(w,h,d)
    obj.updateMatrix();m.setMatrixAt(m.count,obj.matrix);m.setColorAt(m.count++,new T.Color(cor))
  }
  // Manter a contagem de luzes constante evita recompilar os shaders a cada boca.
  const luz=new T.PointLight(0xffffff,49,10),entrada=new T.PointLight(0xffffff,36,11)
  for(const l of [luz,entrada]){l.layers.set(2);cena.add(l)}
  const regioes=cavernas.map((c,id)=>{
    const grupo=new T.Group(),casco=new T.Mesh(galeriaNatural(c),rocha)
    const blocos=new T.InstancedMesh(calcario(),rocha,520)
    const agulha=new T.ConeGeometry(1,1,8,7)
    const pontos=agulha.attributes.position
    for(let i=0;i<pontos.count;i++){
      const y=pontos.getY(i),f=1+.22*sin(y*37+pontos.getZ(i)*3)
      pontos.setXYZ(i,pontos.getX(i)*f+.17*y,y,pontos.getZ(i)*f)
    }
    agulha.computeVertexNormals()
    const colunas=new T.InstancedMesh(agulha,rocha,460)
    const polipos=new T.InstancedMesh(new T.SphereGeometry(1,7,5),
      new T.MeshStandardMaterial({emissive:c.cor,emissiveIntensity:.48,roughness:.23}),1300)
    const esponjas=new T.InstancedMesh(new T.CylinderGeometry(.74,1,1,11,3,true),
      new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.86,emissive:0x280b08}),520)
    polipos.count=colunas.count=esponjas.count=blocos.count=0
    const cor=new T.Color(c.cor)
    for(let i=0;i<176;i++){
      const z=T.MathUtils.lerp(c.inicio,c.fim,rand()),s=rand()<.5?1:-1
      const {raio,centro}=secao(c,z)
      const u=(.75+.27*rand())*s,x=centro+raio*u
      const fundo=terreno(x,z),teto=abobada(z,u),k=.19+.83*rand()
      por(colunas,x,fundo+k*.51,z,k*.43,k*1.61,k*.48,0xcacdd0,rand()*6,.12*s)
      por(colunas,x,teto-k*.29,z,k*.39,k*1.21,k*.46,0xfff2d3,rand()*6,PI+.12*s)
      const borda=centro+s*(raio+.15)
      por(blocos,borda,-5-rand()*5,z,.45+rand()*.92,k*1.45,.32+1.63*k,0x849987,rand()*.8,.31*rand())
      por(blocos,x,fundo+.24*k,z,k*1.63,k,k*1.85,0xab9c7e,rand(),.14*s)
      const a=centro+s*(raio-.14),b=-5.4-4.1*rand()
      for(let j=0;j<6;j++){
        const d=.014+rand()**3*.066
        por(polipos,a-s*rand()*.16,b+.24*sin(j),z+.21*cos(j),d,d*.74,d,
          cor.clone().multiplyScalar(.52+rand()*1.17))
      }
      if(i%2===0)for(let j=0;j<5;j++){
        const h=.14+rand()*.64,w=.044+.11*rand(),p=x-s*(.47+.37*cos(j)),q=z+.26*sin(j)
        por(esponjas,p,terreno(p,q)+h*.41,q,w,h,w,id===1?0xff653b:0xfea056,rand()*6,.45*cos(j))
      }
    }
    // Blocos desmoronados ao redor das bocas, com passagem pelo centro.
    for(const z of [c.inicio,c.fim]){
      const {raio,centro}=secao(c,z)
      for(let j=0;j<68;j++){
        const u=(rand()-.5)*2
        const x=centro+u*(raio+1)
        const h=Math.abs(u)>.77?-2.4-rand()*8:-2.34-.82*u*u+rand()*.26
        const k=.48+.92*rand()
        por(blocos,x,h,z,1.42*k,1.25*k,1.62*k,0x7d745b,rand()*.81,.38*sin(j))
      }
    }
    const p=perolas[id]
    const perola=new T.Mesh(new T.SphereGeometry(.31,36,22),new T.MeshStandardMaterial({
      color:0xfff6d5,emissive:0xffe699,emissiveIntensity:2.1,metalness:.43,roughness:.16}))
    perola.position.set(p.x,p.y,p.z)
    const aro=new T.Mesh(new T.TorusGeometry(.61,.047,8,66),new T.MeshBasicMaterial({color:0xffb536}))
    perola.add(aro)
    grupo.add(casco,colunas,blocos,polipos,esponjas,perola)
    grupo.traverse(m=>m.layers.set(2));cena.add(grupo)
    return {grupo,perola,c}
  })
  const visitantes=mapas?.acervo?criarVisitantes(cena,mapas):null
  const animais=criarPelagicos(cena,tempo),sala=ruinas(cena,mapas,tempo)
  return (m,fase,abaixo)=>{
    tempo.value=m.tempo
    const {x,z}=m.pos
    let menor=Infinity
    for(const [i,{c,grupo,perola}] of regioes.entries()){
      grupo.visible=abaixo && Math.abs(x-c.x)<28 && z<c.inicio+25 && z>c.fim-25
      if(!grupo.visible)continue
      perola.visible=!fase.tem('perola'+i)
      perola.rotation.y=.6*sin(tempo.value)
      perola.position.y=perolas[i].y+.14*sin(tempo.value*1.72)
      const d=Math.hypot(x-c.x,z-perolas[i].z)
      if(d<menor){
        menor=d
        // Luz alta e lateral para não cruzar o rosto de quem recolhe a pérola.
        luz.position.set(perola.position.x+1.23,-4.32,perola.position.z)
        luz.color.set(c.cor);entrada.color.set(c.cor)
        entrada.position.set(c.x-1.42,-4.56,c.inicio-1)
      }
    }
    luz.intensity=menor<24?36+4*sin(tempo.value*1.6):0
    entrada.intensity=menor<24?26:0
    const distancia=Math.hypot(x-santuario.x,z-santuario.z)
    sala.visible=abaixo && distancia<27
    if(sala.visible && distancia<10){
      entrada.color.set(0x67fdef)
      entrada.position.set(santuario.x,santuario.y+1,santuario.z-2)
      entrada.intensity=(fase.tem('guardia')?88:42)+20*satPulso(fase.sinal(m.tempo))
    }
    visitantes?.(m.pos,m.tempo,abaixo)
    if(abaixo)animais(m.pos,santuario,fase.tem('guardia'))
  }
}
function satPulso(s){return 1-Math.abs(s)}

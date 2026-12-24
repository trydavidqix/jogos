import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {alturaRota} from '../mapa/relevo.js'
import {centroCorpo} from './confronto.js'
import {liberarVisao} from '../visual/materiais.js'

const {sin,cos,PI}=Math
const ouro=0xf6b846,osso=0xffe6aa,ferro=0x203046
// Peças rígidas agrupadas por articulação. Todas as cores são por vértice.
function segmento(pai,mat,x=0,y=0,z=0){
  const partes=[]
  function parte(g,c,x,y,z,w,h,d,az=0,rx=0,rz=0){
    const geo=g.index?g.toNonIndexed():g
    geo.deleteAttribute('uv')
    const cor=new T.Color(c),p=geo.attributes.position
    const cores=new Float32Array(p.count*3)
    for(let i=0;i<p.count;i++){
      const peso=.87+.23*p.getY(i)
      cores[i*3]=cor.r*peso;cores[i*3+1]=cor.g*peso;cores[i*3+2]=cor.b*peso
    }
    geo.setAttribute('color',new T.BufferAttribute(cores,3))
    geo.scale(w,h,d).rotateZ(rz).rotateX(rx).rotateY(az).translate(x,y,z)
    partes.push(geo)
  }
  return {
    oval:(...a)=>parte(new T.SphereGeometry(.5,16,10),...a),
    dente:(...a)=>parte(new T.ConeGeometry(.5,1,7),...a),
    placa:(...a)=>parte(new T.BoxGeometry(),...a),
    fechar(){
      const m=new T.Mesh(mergeGeometries(partes),mat)
      m.castShadow=m.receiveShadow=true
      m.position.set(x,y,z)
      pai.add(m)
      return m
    }
  }
}

function corpo(o,r,pai,mat,olhos){
  const {tipo,chefe}=o
  const casco=chefe?[0xb94125,0x327385,0x70422d,0x4c2633,0xbbd8ed,0x4974ad,0x177380,0x392753][r.i]:0x633759
  const inseto=['caranguejo','escorpiao','besouro','vespa'].includes(tipo)
  const ave=['serpe','dragao','vespa'].includes(tipo)
  const cavaleiro=tipo==='sentinela'||tipo==='vigia'
  const b=segmento(pai,mat),e=segmento(pai,olhos),juntas=[]
  const face=inseto?.36:cavaleiro?.97:.66
  b.oval(ferro,0,.03,0,1.3,1,1.41)
  b.oval(casco,0,.21,0,inseto?1.88:1.35,1.1,inseto?1.55:1.84)
  b.oval(ouro,0,.23,.44,1.05,.95,1.09)
  b.oval(casco,0,face,.74,1,.92,1)
  if(!inseto&&!cavaleiro){
    b.oval(osso,0,face-.2,1.13,.61,.41,.69)
    b.oval(ferro,0,face-.13,1.41,.4,.24,.25)
    for(let j=0;j<7;j++)b.dente(j%2?ouro:casco,0,.75-j*.065,.36-.25*j,.32,.52,.34,0,-.66)
  }
  if(cavaleiro){
    b.oval(ferro,0,face,.82,1.04,.68,1.01)
    b.oval(ouro,0,face+.25,.72,1.15,.42,1.1)
    b.dente(r.cor,0,face+.73,.51,.27,1.1,.71,0,-.58)
    b.placa(ouro,0,face,1.305,.09,.63,.1)
    b.placa(r.cor,0,.16,-.6,1.37,2,.1,0,.24)
    b.placa(ouro,-1.03,.22,.85,.11,2.7,.11)
    b.dente(osso,-1.03,1.8,.85,.48,.93,.17)
    b.oval(ferro,.9,.03,.77,1.26,1.55,.38)
    b.oval(ouro,.9,.03,.88,1.11,1.4,.33)
    b.oval(casco,.9,.03,.93,1,1.27,.34)
    b.placa(ouro,.9,.03,1.11,.41,.41,.1,0,0,.785)
  }
  for(const s of [-1,1]){
    e.oval(0xffffff,s*.213,face+.02,1.226,.215,.106,.114,0,0,.21*s)
    b.dente(ouro,s*.31,face+.195,1.102,.15,.55,.18,0,0,-1.12*s)
    if(!inseto&&!cavaleiro){
      b.dente(casco,s*.35,face+.52,.57,.45,.69,.32,0,-.21,-.37*s)
      b.dente(osso,s*.215,face-.36,1.28,.116,.34,.11,0,PI)
      if(tipo==='cervo'){
        for(let j=0;j<5;j++){
          const x=s*(.39+j*.22),y=1.29+j*.285
          b.oval(ouro,x,y,.6,.16,.51,.15,0,0,-.65*s)
          if(j)b.dente(osso,x-s*.09,y+.19,.62,.155,.62,.14,0,0,.26*s)
        }
      }
    }
    if(inseto){
      for(let j=0;j<4;j++)b.dente(ouro,s*(.29+j*.17),.74-j*.08,.1,.18,.36,.19,0,0,-s*.44)
      const g=segmento(pai,mat,s*.72,.19,.3)
      g.oval(ferro,s*.29,0,.2,.96,.29,.34,-s*.7)
      g.oval(casco,s*.51,.17,.62,.69,.76,.81)
      g.dente(ouro,s*.69,.21,1.06,.36,.78,.34,0,1.23,s*.28)
      g.dente(osso,s*.29,.16,1.03,.29,.72,.28,0,1.65,-s*.34)
      juntas.push([g.fechar(),s,'garra'])
    }
    if(ave){
      const g=segmento(pai,mat,s*.5,.53,-.17)
      for(let j=0;j<9;j++){
        g.oval(j%2?casco:r.cor,s*(1.16-j*.07),.13,-j*.148,2.83-j*.14,.12,.57,s*j*.053,0,s*.22)
      }
      g.dente(ouro,s*1.11,.28,.05,.22,2.74,.22,0,0,-1.34*s)
      juntas.push([g.fechar(),s,'asa'])
    }
    const n=cavaleiro?1:inseto?4:2
    for(let j=0;j<n;j++){
      const g=segmento(pai,mat,s*(cavaleiro?.32:.44),-.12,n===1?0:.51-j/(n-1))
      const x=inseto?.55:.085
      g.oval(casco,s*x,-.05,0,inseto?1.21:.4,.41,.42,0,0,s*.13)
      g.oval(ferro,s*(x*2),-.38,0,.24,.72,.28,0,0,s*(inseto?.62:.08))
      g.oval(ouro,s*(x*2.28),-.67,.09,.25,.16,.43)
      juntas.push([g.fechar(),s*(j%2?-1:1),'perna'])
    }
  }
  if(tipo==='escorpiao'||tipo==='dragao'||tipo==='serpe'){
    const g=segmento(pai,mat,0,.03,-.57)
    for(let j=0;j<10;j++)g.oval(j%2?ouro:casco,0,1.14-1.14*cos(.258*j),-1.33*sin(.258*j),.49-j*.02,.5,.5)
    g.dente(osso,0,2.06,-.55,.47,.94,.46,0,1.87)
    juntas.push([g.fechar(),1,'cauda'])
  }
  b.fechar();e.fechar()
  return (t,fase)=>{
    const ataque=fase==='ataque'
    for(const [m,s,tipo] of juntas){
      if(tipo==='asa')m.rotation.z=s*(.33+.53*sin(t*8))
      if(tipo==='garra')m.rotation.x=-.19+.23*sin(t*3+s)-(ataque?.82:0)
      if(tipo==='perna')m.rotation.x=s*sin(t*8)*(fase==='persegue'?.58:.19)
      if(tipo==='cauda')m.rotation.y=.35*sin(t*3)
    }
  }
}

export function feirante(cena,r){
  const m=new T.MeshStandardMaterial({roughness:.7,vertexColors:true})
  const grupo=new T.Group()
  const corpo=segmento(grupo,m),pele=0xbd7546,tecido=0x187577
  corpo.dente(tecido,0,.61,0,.81,1.05,.74)
  corpo.oval(tecido,0,.85,0,.54,.66,.41)
  corpo.oval(ouro,0,.7,0,.51,.12,.43)
  corpo.oval(0x513228,0,1.31,-.07,.59,.65,.59)
  corpo.oval(pele,0,1.3,.04,.5,.56,.52)
  corpo.oval(0xe4ac62,0,1.54,0,1.01,.095,.85)
  corpo.oval(0xffcb70,0,1.62,0,.65,.29,.58)
  corpo.oval(0xac4837,0,1.59,0,.7,.12,.62)
  corpo.oval(0x703227,0,1.195,.272,.075,.016,.018)
  for(const s of [-1,1]){
    corpo.oval(ferro,s*.094,1.32,.283,.052,.082,.046)
    corpo.oval(osso,s*.086,1.333,.3,.021,.029,.017)
    corpo.oval(0x472722,s*.14,.12,.047,.186,.23,.36)
    corpo.oval(osso,s*.297,.923,0,.21,.45,.24,0,.23,.42*s)
    corpo.oval(pele,s*.38,.817,.12,.17,.18,.18)
    corpo.oval(ouro,s*.26,1.228,.077,.071,.104,.067)
  }
  corpo.fechar()
  const v=r.vendedor
  grupo.position.set(v.x,alturaRota(r,v.x,v.z),v.z)
  cena.add(grupo)
  const sinal=new T.Mesh(new T.OctahedronGeometry(.14),new T.MeshBasicMaterial({color:0xffdd76}))
  grupo.add(sinal)
  return (t,p,ativo)=>{
    grupo.rotation.y=Math.atan2(p.x-v.x,p.z-v.z)
    sinal.visible=ativo
    sinal.position.y=2.13+.08*Math.sin(3*t)
    sinal.rotation.y=t*2
  }
}
export function criatura(cena,o,r,mapas,brasa,bicho){
  const g=bicho?.grupo??new T.Group()
  const mat=brasa?.material??new T.MeshStandardMaterial({roughness:.45,metalness:.31,vertexColors:true})
  if(o.chefe){if(bicho)bicho.vestir(mapas);else liberarVisao(mat,mapas,false,22)}
  const mover=bicho?bicho.mover:brasa?brasa.montar(g,o,cena):corpo(o,r,g,mat,new T.MeshBasicMaterial({color:0xffe479,vertexColors:true}))
  const escala=o.escala
  if(!bicho)g.scale.setScalar(escala)
  cena.add(g)
  const sinal=new T.Mesh(new T.RingGeometry(.93,1,72),new T.MeshBasicMaterial({color:0xff452e,side:T.DoubleSide,transparent:true,opacity:.94}))
  sinal.rotation.x=-PI/2
  const perigo=new T.Mesh(new T.CircleGeometry(1,64),new T.MeshBasicMaterial({color:0xff3322,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide}))
  sinal.add(perigo)
  cena.add(sinal)
  return t=>{
    const aviso=o.fase==='aviso',golpe=o.fase==='ataque'
    sinal.visible=!!o.vida&&(aviso||golpe)
    if(sinal.visible){
      const circular=o.raio>=8
      let x=circular?o.x:o.mira.x,z=circular?o.z:o.mira.z
      let w=golpe&&circular?o.onda:o.raio,h=w
      if(o.golpe==='carga'&&aviso){
        x=(x+o.x)/2;z=(z+o.z)/2
        h=Math.hypot(x-o.x,z-o.z)+1
        sinal.rotation.z=o.angulo
      }else sinal.rotation.z=0
      if(o.golpe==='carga'&&golpe){x=o.impacto.x;z=o.impacto.z}
      sinal.position.set(x,alturaRota(r,x,z)+.13,z)
      sinal.scale.set(w,h,1)
      perigo.visible=!circular
      perigo.material.opacity=golpe?.55:.2+.09*sin(t*18)
      const cor={gelo:0x8feaff,vento:0xe8feff,areia:0xffca65,'raízes':0xa7fb71,brasas:0xff530c}[o.golpe]??0xff452e
      perigo.material.color.set(cor)
      sinal.material.color.set(golpe?cor:0xffba57)
    }
    if(bicho){mover(t,r);return}
    g.visible=o.vida>0||o.brilho>0
    if(brasa){
      g.position.set(o.x,alturaRota(r,o.x,o.z),o.z)
      mover(t)
      return
    }
    if(!g.visible)return
    g.position.set(o.x,centroCorpo(o,r,t),o.z)
    g.rotation.set(aviso?-.27:golpe?.27:0,o.angulo,o.fase==='atordoado'?.49:0,'YXZ')
    g.scale.setScalar(escala*(o.vida?1:o.brilho/.18))
    if(o.fase==='atordoado'&&o.brilho>0){
      const peso=o.brilho/.18
      g.scale.y*=1-.32*peso
      g.scale.x*=1+.17*peso
    }
    mat.emissive.set(o.brilho>0?0xffe575:aviso?0x9f2814:o.fase==='atordoado'?0x05677b:0)
    if(o.brilho>0)mat.emissive.multiplyScalar(.47*o.brilho/.18)
    mover(t,o.fase)
  }
}

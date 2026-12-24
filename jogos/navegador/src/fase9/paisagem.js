import * as T from 'three'
import {GELO} from './plano.js'
export function criarOficina(pai){
  const lotes=new Map(),obj=new T.Object3D()
  let s=7139
  const r=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
  const geos={
    bloco:new T.BoxGeometry(),rocha:new T.DodecahedronGeometry(1,0),
    bola:new T.SphereGeometry(1,12,8),pico:new T.ConeGeometry(1,1,9),
    poste:new T.CylinderGeometry(1,1,1,12),lasca:new T.OctahedronGeometry(1)
  }
  // Contorno serrilhado das saias dos pinheiros e gelo quebrado nas encostas.
  function saia(aneis,pontas,irregular){
    const v=[],idx=[]
    for(let i=0;i<=aneis;i++)for(let k=0;k<pontas;k++){
      const a=k*Math.PI*2/pontas,t=i/aneis
      const w=(1-t)*(1+irregular*Math.sin(5*a+2*t)+irregular*.45*Math.cos(9*a-3*t))
      v.push(w*Math.sin(a)+irregular*Math.sin(4*t),t-.5-(k%2?0:.062)*(1-t),w*Math.cos(a))
      if(i){
        const p=i*pontas+k,b=i*pontas+(k+1)%pontas
        idx.push(p-pontas,b-pontas,p,p,b-pontas,b)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
    geo.setIndex(idx);geo.computeVertexNormals()
    return geo
  }
  geos.ramos=saia(3,24,.11)
  geos.montanha=saia(7,18,.13)
  function por(tipo,cor,x,y,z,w,h,d,rx=0,ry=0,rz=0,brilho=0){
    const chave=tipo+'-'+brilho
    if(!lotes.has(chave))lotes.set(chave,{tipo,brilho,lista:[]})
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz)
    obj.updateMatrix()
    lotes.get(chave).lista.push([obj.matrix.clone(),new T.Color(cor)])
  }
  const caixa=(...a)=>por('bloco',...a)
  function fechar(){
    for(const {tipo,brilho,lista} of lotes.values()){
      const mat=new T.MeshStandardMaterial({roughness:.82,flatShading:['ramos','montanha','pico','rocha'].includes(tipo),side:tipo==='ramos'?T.DoubleSide:T.FrontSide,
        emissive:brilho,emissiveIntensity:1.05})
      if(tipo==='bloco'&&!brilho){
        mat.onBeforeCompile=s=>{
          s.vertexShader='varying vec3 vLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLocal=(instanceMatrix*vec4(transformed,1.)).xyz;')
          s.fragmentShader='varying vec3 vLocal;\n'+s.fragmentShader.replace('#include <color_fragment>',`
            #include <color_fragment>
            vec3 q=vLocal;
            float veios=sin(22.*q.z+19.*q.y+sin(q.x*1.14)+.45*sin(q.x*2.7+q.z));
            float grao=sin(q.x*47.+q.z*61.)*sin(q.z*55.-q.x*22.);
            float calor=step(diffuseColor.b,diffuseColor.r);
            diffuseColor.rgb*=1.+.021*grao+calor*.085*veios+.035*sin(q.x*2.2+sin(q.z*2.))*.5;
          `)
        }
      }
      const g=new T.InstancedMesh(geos[tipo],mat,lista.length)
      lista.forEach(([m,c],i)=>{g.setMatrixAt(i,m);g.setColorAt(i,c)})
      g.castShadow=!brilho;g.receiveShadow=true;pai.add(g)
    }
    lotes.clear()
  }
  function peca(o,x,y,z,k=1,ry=0){
    pai.add(o.grupo);o.grupo.position.set(x,y,z);o.grupo.scale.setScalar(k);o.grupo.rotation.y=ry
    return o
  }
  return {r,por,caixa,fechar,peca}
}
const neve=0xb3cde0,mel=0xf5ae4d,pinho=0x663827
function pinheiro({por,r},x,y,z,h){
  por('poste',0x563732,x,y+h*.32,z,h*.045,h*.7,h*.045)
  for(let i=0;i<5;i++){
    const w=h*(.244-i*.03),a=y+h*(.33+i*.129),k=r()
    por('ramos',0x164254,x,a,z,w,h*.385,w,0,k)
    por('ramos',i%2?0xaac7db:neve,x,a+h*.032,z,w*.94,h*.37,w*.94,-.024,k,.033)
  }
}
function agulhas({por,r},x,y,z,h){
  for(let i=-1;i<=1;i++){
    const a=h*(i?.52+r()*.3:1)
    por('lasca',0x5bbade,x+i*h*.16,y+a*.3,z+r()*.8,a*.18,a*.68,a*.24,0,.36,-i*.38,0x174d71)
    por('lasca',0x72deff,x+i*h*.16,y+a*.4,z+.55,a*.088,a*.5,a*.14,0,.36,-i*.38,0x35718f)
  }
}
export function fundo(of,mini=false){
  const {por,r}=of
  for(let i=0;i<68;i++){
    const x=(r()-.5)*208,z=mini?-164-r()*41:-117-r()*56
    const h=14+r()*36
    const incl=(r()-.5)*.39
    por('montanha',0x535f83,x,-3,z,h*.69,h*2,h*.61,.02,i,incl)
    por('montanha',0xa8c1d9,x-h*.68*Math.sin(incl),h*.68*Math.cos(incl)-3,z,h*.235,h*.68,h*.214,.02,i,incl)
  }
  for(const lado of [-1,1])for(let i=0;i<48;i++){
    const z=(mini?-92:27)-i*(mini?1.35:2.9)
    const w=mini?8:z>0?6:z>-14?9:z>-61?11:14
    const x=lado*(w+6+r()*10),h=5+r()*14
    por('rocha',0x3e536e,x,-2,z,7,h,7,0,i)
    por('rocha',neve,x,h*.6,z,6.1,h*.36,6.1,0,i)
    pinheiro(of,lado*(w+r()*4),-.48,z,3+r()*8)
    if(i%3===0)agulhas(of,lado*(w-.4),0,z,2+r()*4)
    for(let k=0;k<4;k++){
      const a=lado*(w-1+r()*3)
      por('bola',neve,a,-.34,z+r()*3,1.3+r()*1.7,.6+r()*1.2,2.1)
    }
  }
}
function casa(of){
  const {caixa,por,r}=of
  for(let i=0;i<12;i++){
    por('poste',i%2?0x9d5731:0x874329,0,i*.32+.12,-.2,.19,9,.19,0,0,Math.PI/2)
  }
  for(let i=0;i<8;i++)caixa(pinho,0,3.98+i*.32,-.2,8.85-i*1.1,.35,.3)
  for(const l of [-1,1]){
    for(let i=0;i<2;i++)
      caixa(i?neve:pinho,l*2.52,4.98+i*.26,-2.35,6.06,i?.32:.4,7.5,0,0,-l*.52)
    cajaMarco(l)
    for(let i=0;i<9;i++){
      const x=l*(.45+i*.53),y=6.28-Math.abs(x)*.57
      por('pico',0x8bc4e9,x,y-.22,1.28,.08,.28+r()*.63,.08,Math.PI)
    }
  }
  function cajaMarco(l){
    const x=l*2.9
    caixa(pinho,x,1.9,.12,1.98,2.12,.28)
    for(const i of [-1,1])for(const k of [-1,1])
      caixa(mel,x+.43*i,1.9+.43*k,.285,.78,.78,.1,0,0,0,0xff8e28)
    caixa(neve,x,.92,.4,2.1,.16,.54)
    caixa(0x592e21,l*4,.99,.08,.34,5.1,.3)
  }
  caixa(0x4c2631,0,1.4,.15,2.44,2.98,.39)
  for(let i=-3;i<=3;i++)caixa(0x915038,i*.29,1.26,.4,.27,2.6,.15)
  caixa(mel,0,1.89,.52,.62,.62,.11,0,0,.785,0xff8e28)
  por('bola',mel,.68,1,.57,.11,.11,.11)
  caixa(0x60443c,3.25,4.8,-1.7,.85,3.8,.94)
  caixa(neve,3.25,6.77,-1.7,1,.2,1.09)
  for(let i=0;i<17;i++)por('rocha',neve,(r()-.5)*12,-.24,2+r()*14,.28,.32,.32)
}
export function vale(g,f){
  const of=criarOficina(g),{caixa,por,r,peca}=of
  fundo(of)
  const claros=new T.Group();g.add(claros)
  const casaOf=criarOficina(claros);casa(casaOf);casaOf.fechar()
  for(let i=0;i<16;i++){
    const sinal=i%2?1:-1,z=19-i*1.04
    const o=casaOf.peca(f.pegada('lobo'),Math.sin(z*.45)*.55+sinal*.34,-.061,z,.82,Math.PI+sinal*.1)
    o.atualizar(0,0,{brilho:.65})
  }
  caixa(neve,0,-1.04,9,38,2,47)
  caixa(neve,0,-1.04,-85,42,2,49)
  por('rocha',0x557091,6,-.6,2,3.8,4,4)
  por('bola',neve,6,2.49,2,3.2,.7,3)
  const sinos=Array.from({length:5},(_,i)=>peca(f.sino(i),-4.8+i*1.45,0,-11,.83))
  const fogo=peca(f.braseiro(),3.42,0,-10,1.36)
  const cristais=Array.from({length:4},(_,i)=>peca(f.cristal(i),i<2?-5.1+i*1.56:3.58+(i-2)*1.56,0,-12.5,.88))
  const ponte=new T.Group();g.add(ponte)
  const gelo=new T.MeshStandardMaterial({color:0x66accd,roughness:.24,metalness:.18,emissive:0x133550})
  const vãos=[]
  for(let i=13;i<=60;i++){
    const k=GELO.indexOf(i)
    const m=new T.Mesh(new T.BoxGeometry(5.52,.62,.986),gelo)
    m.position.set(0,-.31,-i-.5);ponte.add(m);m.receiveShadow=true
    if(k>=0)vãos.push(m)
    if(GELO.some(n=>i<n&&i>=n-6))for(let l=-1;l<=1;l+=2){
      caixa(mel,1.9*l,.01,-i,.86,.024,.18,0,.45*l,0,0xbc4d08)
    }
    if(i%3===0)for(const l of [-1,1]){
      por('poste',pinho,2.65*l,.31,-i,.11,1.47,.11)
      por('bola',mel,2.65*l,1.08,-i,.15,.18,.15,0,0,0,0xf68528)
      caixa(pinho,2.65*l,.79,-i-1.5,.1,.14,3.1)
    }
  }
  caixa(0x18365e,0,-14,-37,37,.52,65)
  for(let i=0;i<45;i++)agulhas(of,(i%2?-1:1)*(5+r()*5),-9,-14-r()*46,3+r()*8)
  // Estacas e lanternas marcam a arena mesmo durante a nevasca.
  for(const l of [-1,1])for(let i=0;i<6;i++){
    const z=-64-i*5,x=l*(11.2+r())
    por('poste',pinho,x,1.18,z,.14,2.4,.14)
    caixa(pinho,x,2.45,z,.86,.14,.82)
    caixa(mel,x,2.05,z,.5,.66,.5,0,0,0,0xff790e)
    por('pico',neve,x,2.73,z,.68,.52,.68)
    por('bola',neve,x,-.1,z,1.5,.7,1.12)
  }
  const final=new T.Group();g.add(final)
  const marcas=criarOficina(final)
  for(let i=0;i<6;i++){
    const pata=i>1
    const o=marcas.peca(f.pegada(pata?'raposa':'menino'),(pata?.56:-.56)+(i%2?.2:-.2),-.05,-83+(pata?.8-(i-2)*.49:.43-i*.91),1.52,Math.PI)
    o.atualizar(0,0,{brilho:.85})
  }
  for(const l of [-1,1]){
    agulhas(of,l*3,0,-92,5)
    por('poste',0x365374,l*2.34,1.53,-92,.33,3.3,.33)
    por('poste',mel,l*2.34,2.94,-92,.38,.26,.38,0,0,0,0xb56119)
  }
  for(let i=0;i<36;i++){
    const a=i/35*Math.PI
    por('lasca',i%2?mel:0x77d6e8,2.36*Math.cos(a),3+2.36*Math.sin(a),-91.72,.1,.19,.12,0,0,a,0x79380a)
  }
  const arco=new T.Mesh(new T.TorusGeometry(2.34,.34,12,38,Math.PI),gelo)
  arco.position.set(0,3,-92);g.add(arco)
  const veu=new T.Mesh(new T.PlaneGeometry(4.24,4.07),new T.MeshBasicMaterial({color:0x92eaff,transparent:true,opacity:.66}))
  veu.position.set(0,2.02,-92.1);final.add(veu)
  const flor=new T.Group();final.add(flor);flor.position.set(0,.82,-84.45)
  const petals=criarOficina(flor)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    petals.por('lasca',0x9cf6ff,.31*Math.sin(a),.31*Math.cos(a),0,.14,.31,.16,0,0,-a,0x3994ba)
  }
  petals.por('bola',mel,0,0,.02,.2,.2,.2,0,0,0,0xffac20)
  petals.fechar()
  of.fechar()
  return (t,dt,j)=>{
    claros.visible=j.modo==='chegada'
    final.visible=j.abertura>0
    flor.position.y=.9+.07*Math.sin(t*2)
    veu.material.opacity=.6*j.abertura
    vãos.forEach((g,i)=>g.visible=i<j.fenda)
    sinos.forEach((s,i)=>s.atualizar(t,dt,{toque:j.nota===i?1:0}))
    fogo.atualizar(t,dt,{aceso:j.aceso?1:0})
    cristais.forEach((o,i)=>o.atualizar(t,dt,{luz:j.aceso?1:.5,angulo:i*Math.PI/4}))
  }
}

import {instalarArgolas} from './argolas.js'
import {iluminar} from './lampioes.js'
import {esculpir} from './geologia.js'
import {instalarEscuna} from './naufragio.js'
import {moradias} from './povoado.js'
import {criarColisao} from './colisao.js'
import {sinais} from './brisa.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {revestir,liberarVisao} from '../visual/materiais.js'
import * as T from 'three'
import {ilhas,pontes,piso,terreno,alturaPonte,eixo,saltos,centro,perfil} from './relevo.js'
import {moinho,casas,farol,comCristal,xGruta,xQueda,nomeDoLugar,arcoBosque,mercado} from './lugares.js'
import {vegetacao} from './vegetacao.js'
import {criarQueda} from './cascatas.js'
import {entradaBosque} from './ornamentos.js'
import {paisagem} from './paisagem.js'
export {ilhas,pontes,piso}
export function criarMundo(cena,mapas){
 const colisao=criarColisao()
 const casco=mapas?.acervo?instalarEscuna(cena,mapas):null
 const rocha=casco?(x,z,baixo,alto)=>casco(x,z,baixo,alto)||colisao.rocha(x,z,baixo,alto):colisao.rocha
 let seed=812
 const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 const lotes=new Map(), bloqueios=[], luzes=[]
 const formas={bloco:new T.BoxGeometry(), bola:new T.IcosahedronGeometry(.56),
   tronco:new T.CylinderGeometry(.5,.58,1,7,1,true), cone:new T.ConeGeometry(.5,1,8),
   disco:new T.CylinderGeometry(.5,.5,1,24)}
 formas.broto=new T.OctahedronGeometry(.54)
 formas.fruta=new T.SphereGeometry(.52,10,7)
 const o=new T.Object3D()
 let vao=null
 const deformar=[]
 function por(tipo,cor,x,y,z,w,h,d,az=0,rx=0){
   if(tipo==="bola" && w<.45) tipo="broto"
   o.position.set(x,y,z); o.scale.set(w,h,d); o.rotation.set(rx,az,0,'YXZ'); o.updateMatrix()
   if(!lotes.has(tipo)) lotes.set(tipo,[])
   lotes.get(tipo).push([o.matrix.clone(),new T.Color(cor),vao])
 }
 const madeira=0x985636, branco=0xfff0cc, azul=0x21536a

 const tempo={value:0}, flutuantes=[], segredos=[], cortinas=[]
 esculpir(cena,formas,por,mapas,tempo)
 const fachos=[]
 const campina=paisagem(cena,rand,tempo,mapas)
 for(const p of pontes){
   vao=p
   const l=p.fim-p.inicio+1.1,n=Math.ceil(l/.34),az=Math.atan2(p.u,p.v)
   const cordas=[[],[]]
   for(let i=0;i<n;i++){
     const t=p.inicio-.55+(i+.5)*l/n,x=p.x+p.u*t,z=p.z+p.v*t,y=alturaPonte(p,t)
     const ang=-Math.atan2(alturaPonte(p,t+.1)-alturaPonte(p,t-.1),.2)
     por('bloco',[0xa56538,0xc48b58,0xb27849][i%3],x,y-.085,z,2.52+rand()*.1,.17,l/n/Math.cos(ang)-.012,az,ang)
     for(const s of [-1,1]){
       const a=x+s*p.v*1.17,b=z-s*p.u*1.17
       if(i%6===0 || i===n-1){
         por('tronco',0x56372c,a,y+.14,b,.13,1.36,.13)
         por('tronco',0xe8c692,a,y+.61,b,.16,.12,.16)
         if(i%18===0){
           por('bola',0xffce61,a,y+.88,b,.23,.27,.23)
           fachos.push(a,y+.88,b,.84)
         }
       }
       cordas[(s+1)/2].push(new T.Vector3(a,y+.66-.12*Math.sin(Math.PI*(i%6)/6),b))
     }
   }
   // Um único lote para as duas cordas, com a mesma deformação do tabuleiro.
   {
     const g=mergeGeometries(cordas.map(c=>new T.TubeGeometry(new T.CatmullRomCurve3(c),n,.032,5)))
     const pos=g.attributes.position
     const repouso=pos.array.slice()
     const pesos=Array.from({length:pos.count},(_,i)=>perfil(p,(pos.getX(i)-p.x)*p.u+(pos.getZ(i)-p.z)*p.v))
     let anterior=0
     deformar.push(tab=>{
       const y=tab.estados.get(p).y
       if(y===anterior)return
       anterior=y
       for(let i=0;i<pos.count;i++)pos.setY(i,repouso[i*3+1]+pesos[i]*y)
       pos.needsUpdate=true
     })
     cena.add(new T.Mesh(g,new T.MeshStandardMaterial({color:0x684a2d})))
   }
   vao=null
 }
 const rotor=new T.Group()
 function casa({x,y,z,cor},comPas){
   bloqueios.push([x,z,1.9])
   const h=comPas?5:2.4
   por('tronco',branco,x,y+h/2,z,3,h,3)
   por('cone',cor,x,y+h+.95,z,4.7,2.3,4.7)
   por('bloco',azul,x,y+.82,z+1.56,.86,1.65,.24)
   for(const s of [-1,1]) por('bloco',0x448699,x+s*1.1,y+1.45,z+1.11,.6,.68,.22,s*.7)
   if(!comPas) return
   rotor.position.set(x,y+4.4,z+2.42); cena.add(rotor)
   const pas=new T.InstancedMesh(new T.BoxGeometry(.64,2.9,.12).translate(.22,1.86,0),
     new T.MeshStandardMaterial({color:branco}),4)
   for(let i=0;i<4;i++)pas.setMatrixAt(i,new T.Matrix4().makeRotationZ(i*Math.PI/2))
   rotor.add(pas)
   por('bola',madeira,x,y+4.4,z+2.5,.9,.9,.7)
 }

 casa(moinho,true)
 if(mapas?.acervo){
   moradias(cena,mapas)
   for(const {x,y,z} of casas){
     bloqueios.push([x,z,1.9])
     por('disco',madeira,x,y-.39,z,3.16,.65,3.16)
   }
 }else for(const c of casas)casa(c,false)
 // Mercado dos pescadores. As bancas aproveitam os lotes de madeira do cais.
 for(const {x,y,z,cor} of mercado){
   bloqueios.push([x,z,1.47,y+3.45])
   const frente=x>0?-1:1
   for(const a of [-1,1])for(const b of [-1,1]){
     por('tronco',madeira,x+a*.81,y+1.06,z+b*.98,.113,2.38,.113)
     por('disco',0xf3c16d,x+a*.81,y+1.98,z+b*.98,.14,.12,.14)
   }
   for(let j=0;j<9;j++){
     const v=z+(j-4)*.277
     for(const a of [-1,1])por('bloco',j%2?branco:cor,x+.57*a,y+2.35,v,.279,.082,1.29,Math.PI*.5,.4*a)
     por('bloco',j%2?branco:cor,x+frente*1.14,y+1.986,v,.042,.28,.272)
   }
   por('bloco',0x694331,x,y+.35,z,1.61,.71,2)
   por('bloco',0xcda272,x,y+.76,z,1.86,.13,2.2)
   for(let j=0;j<25;j++){
     const a=x+(j%5-2)*.29,b=z+(Math.floor(j/5)-2)*.36
     por('fruta',[0xf8a32b,0x68a552,0xca4e31][j%3],a,y+.94,b,.27,.25,.27)
     por('broto',0x41662e,a+.024,y+1.07,b,.086,.051,.056)
   }
   fachos.push(x+frente*.87,y+1.67,z+.98,1.18)
   por('bola',0xffda73,x+frente*.87,y+1.67,z+.98,.31,.38,.31)
 }
 if(!mapas?.acervo)for(const {x,y,z,cor} of casas){
   por('disco',madeira,x,y+2.46,z,3.54,.16,3.54)
   por('disco',cor,x,y+.14,z,3.13,.25,3.13)
   for(const a of [-1,1]){
     por('bloco',madeira,x+.48*a,y+.9,z+1.56,.105,1.85,.29)
     por('bloco',branco,x+a*1.11,y+1.07,z+1.12,.78,.08,.28,.7*a)
   }
   por('bloco',madeira,x,y+1.85,z+1.55,1.27,.14,.42)
   por('bola',0xffba57,x+.23,y+.8,z+1.71,.12,.12,.12)
 }
 for(let i=0;i<6;i++) por('disco',i%2?0xb64c34:branco,farol.x,farol.y+i*1.42+.71,farol.z,3-i*.2,1.42,3-i*.2)
 por('cone',azul,farol.x,farol.y+10.54,farol.z,3.5,1.48,3.5)
 por('disco',0x593824,farol.x,farol.y+9.84,farol.z,3.31,.16,3.31)
 por('bola',0xb28b3c,farol.x,farol.y+11.37,farol.z,.39,.45,.39)
 for(let i=0;i<8;i++){
   const a=i*Math.PI/4
   por('tronco',azul,farol.x+1.02*Math.cos(a),farol.y+9.22,farol.z+1.02*Math.sin(a),.12,1.22,.12)
 }
 por('disco',azul,farol.x,farol.y+8.26,farol.z,3.41,.2,3.41)
 por('disco',0xf3c574,farol.x,farol.y+8.59,farol.z,2.26,.53,2.26)
 for(let i=0;i<16;i++){
   const a=i*Math.PI/8
   por('tronco',azul,farol.x+1.54*Math.cos(a),farol.y+8.62,farol.z+1.54*Math.sin(a),.062,.74,.062)
 }
 por('bloco',azul,farol.x,farol.y+.94,farol.z+1.48,1.04,1.88,.16)
 por('bloco',madeira,farol.x,farol.y+1.94,farol.z+1.47,1.32,.19,.38)
 bloqueios.push([farol.x,farol.z,1.8])
 function premio(x,y,z,extra=false){
   const m=new T.Mesh(new T.OctahedronGeometry(extra?.33:.47),new T.MeshStandardMaterial({color:extra?0x6aedea:0xffb339,emissive:extra?0x0d807d:0xb04f07,metalness:.38,roughness:.17,flatShading:true}))
   m.position.set(x,y+1,z);cena.add(m)
   const aro=new T.Mesh(new T.TorusGeometry(extra?.46:.64,.014,6,36),new T.MeshStandardMaterial({metalness:.58,roughness:.24,color:0xffd88b,emissive:0x834517}))
   m.add(aro)
   ;(extra?segredos:luzes).push({m,x,y,z})
 }
 for(const i of comCristal){
   const [x,z]=ilhas[i],h=piso(x,z)
   premio(x,h,z)
   por('disco',azul,x,h+.02,z,1.74,.06,1.74)
   por('disco',0xba8842,x,h+.055,z,1.58,.04,1.58)
   por('disco',0x375661,x,h+.074,z,1.49,.02,1.49)
 }
 function cascata(x,z,y,h,w){
   cortinas.push(criarQueda(cena,x,z,y,h,w,tempo,rand))
 }
 for(const s of [-1,1]){
   const x=s*xGruta,y=piso(x,-21)
   for(let i=0;i<=18;i+=3){
     const z=-21-i*.52,a=eixo(s,z),b=terreno(a,z)
     for(const lado of [-1,1]){
       if(s<0 && lado>0 && Math.abs(z-arcoBosque.z)<1.36)continue
       por('cone',i%2?0x6dd6d3:0x59a1dc,a+lado*1.51,b+.35,z,.29,.88,.32,.1,.25)
     }
   }
   for(const z of [-23,-28]){
     const l=new T.PointLight(0x44eaff,8,6)
     // Os dois focos mais próximos da água também iluminam o canal.
     if(z===-23)l.layers.enable(2)
     l.position.set(eixo(s,z),piso(eixo(s,z),z)+1.4,z);cena.add(l)
   }
   cascata(x,-19.94,y,7.85,4.35)
   cascata(s*xQueda,-23.95,0,s<0?8.23:7.39,3.38)
   premio(eixo(s,-33),terreno(eixo(s,-33),-33),-33,true)
 }
 entradaBosque(cena,mapas,tempo)
 for(const pista of saltos){
   for(const p of pista){
     const g=new T.Group()
     for(const [geo,cor,y] of [[new RoundedBoxGeometry(1.56,.24,1.56,2,.084),p.movel?0xd89a43:0x628e56,-.12],[new T.CylinderGeometry(.91,.3,1.25,8),0x445464,-.86],[new RoundedBoxGeometry(1.58,.052,1.58,1,.022),p.movel?0xffbb39:0x9cfff2,-.18]]){
       const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:cor}))
       if(y===-.12 && mapas){
         const base=p.movel?'trilha':'relva'
         Object.assign(m.material,{map:mapas[base+0].value,normalMap:mapas[base+1].value,roughnessMap:mapas[base+2].value})
         m.material.color.set(p.movel?0xffbd63:0x8cbe54).multiplyScalar(2.15)
       }
       if(y===-.86)revestir(m.material,'rocha',mapas,tempo)
       if(y===-.18){m.material.emissive.set(cor);m.material.emissiveIntensity=.85}
       // A faixa luminosa fica encostada à laje. A silhueta no espelho
       // e na sombra já vem da pedra que a sustenta.
       if(y===-.18)m.layers.set(1)
       m.position.y=y;m.receiveShadow=m.castShadow=y!==-.18;g.add(m)
     }
     const pedra=new T.MeshStandardMaterial({color:0x516253})
     revestir(pedra,'rocha',mapas,tempo)
     const tufo=new T.InstancedMesh(formas.rocha,pedra,7)
     tufo.layers.set(1)
     tufo.receiveShadow=true
     for(let j=0;j<7;j++){
       o.scale.set(.52,.38+rand()*.63,.51)
       o.position.set(.56*Math.cos(j*.9),-.62,.56*Math.sin(j*.9));o.updateMatrix()
       tufo.setMatrixAt(j,o.matrix)
     }
     g.add(tufo)
     cena.add(g);flutuantes.push([p,g])
   }
   const fim=pista.at(-1)
   premio(fim.x,fim.y,fim.z,true)
 }
 for(const s of [-1,1])fachos.push(moinho.x+s*1.1,moinho.y+1.45,moinho.z+1.22,1.72)
 fachos.push(farol.x,farol.y+9.22,farol.z,6)
 const acender=iluminar(cena,fachos)
 const brisa=sinais(cena,por,bloqueios,tempo,campina.vento)
 const animar=vegetacao(cena,rand,por,bloqueios,formas,tempo,mapas)
 for(const [tipo,itens] of lotes){
   const geo=formas[tipo]
   if(['rocha','laje','pico'].includes(tipo)){
     for(const [matriz] of itens)colisao.adicionar(geo,matriz)
   }
   const mat=geo.userData.mat??new T.MeshStandardMaterial({flatShading:tipo==='bola',roughness:.94})
   if(['rocha','laje','pico','tronco','bloco','recife'].includes(tipo)){
     revestir(mat,tipo,mapas,tempo)
   }
   if(['rocha','laje','pico','samambaia','hera'].includes(tipo))liberarVisao(mat,mapas,tipo==='samambaia'||tipo==='hera')
   const zonas=new Map()
   for(const item of itens){
     const e=item[0].elements
     const zona= Math.abs(e[12])>41 || Math.abs(e[14]+27)>50 ? 'longe':
       Math.floor((e[12]+43)/29)+','+Math.floor((e[14]+76)/31)
     if(!zonas.has(zona)) zonas.set(zona,[])
     zonas.get(zona).push(item)
   }
   for(const itens of zonas.values()){
   const m=new T.InstancedMesh(geo,mat,itens.length)
   // A vegetação rasteira e o cascalho não precisam de uma segunda passagem no espelho.
   if(['samambaia','hera','broto','escombro'].includes(tipo))m.layers.set(1)
   itens.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,c)})
   const apoios=[]
   itens.forEach(([base,,p],i)=>{
     if(!p)return
     const e=base.elements
     apoios.push({p,i,y:e[13],t:(e[12]-p.x)*p.u+(e[14]-p.z)*p.v})
   })
   if(apoios.length)deformar.push(tab=>{
     const dados=m.instanceMatrix.array
     let mudou=false
     for(const {p,i,y,t} of apoios){
       const k=i*16+13,altura=Math.fround(y+tab.altura(p,t))
       if(dados[k]!==altura){dados[k]=altura;mudou=true}
     }
     if(mudou)m.instanceMatrix.needsUpdate=true
   })
   m.receiveShadow=true;m.castShadow=!['folha','broto','escombro','recife','samambaia','hera'].includes(tipo);cena.add(m)
   }
 }
 instalarArgolas(cena,bloqueios,mapas)
 const obstaculo=(x,z)=>bloqueios.some(([a,b,r])=>Math.hypot(x-a,z-b)<r)
 const copa=(x,z)=>{
   let h=0
   for(const [u,v,,topo] of bloqueios) if(topo && (x-u)**2+(z-v)**2<4.4) h=Math.max(h,topo)
   return h
 }
 const livre=(x,z)=>piso(x,z)!=null && !obstaculo(x,z)
 return {campina,livre,copa,obstaculo,solo:colisao.solo,rocha,luzes,segredos,atualizar(x,z,t,y=piso(x,z)??0,tab,cripta=false){
   if(tab)for(const atualizar of deformar)atualizar(tab)
   brisa(x,z,t);animar(t);rotor.rotation.z=t*.65
   for(const [p,g] of flutuantes){
     g.visible=p.x<20 || Math.hypot(x-p.x,z-p.z)<20
     g.position.set(centro(p,t),p.y,p.z)
   }
   for(const atualizar of cortinas)atualizar(x,y,z,t)
   acender()
   for(const l of [...luzes,...segredos]){
     l.m.rotation.y=t*1.7;l.m.position.y=l.y+1+Math.sin(t*2.7+l.x)*.15
     if(Math.hypot(x-l.x,z-l.z)<1.17 && Math.abs(y-l.y)<.82) l.m.visible=false
   }
   const n=luzes.filter(l=>!l.m.visible).length
   return nomeDoLugar(x,z)+'  ·  '+(n===luzes.length?'Três cristais encontrados!':'Cristais '+n+'/'+luzes.length)+'  ·  Segredos '+(segredos.filter(l=>!l.m.visible).length+Number(cripta))+'/'+(segredos.length+1)
 }}
}

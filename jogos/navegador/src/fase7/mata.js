import * as T from 'three'
import { sorte, usarPlano, gigante, folhosa, tubo, erva, samambaia, flor } from '../fase1/mata.js'
import {desvio,eixo,margem,terreno,POCAS,ENTREGAS,ARCO} from './plano.js'
const {sin,cos,PI,abs}=Math
export function malha(g,geo,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geo,typeof mat==='number'?new T.MeshStandardMaterial({color:mat}):mat)
  m.castShadow=m.receiveShadow=true;m.position.set(x,y,z);g.add(m);return m
}
const v=(...p)=>new T.Vector3(...p)
function instancias(g,geo,mat,lista,sombra=false){
  if(!lista.length)return
  const mesh=new T.InstancedMesh(geo,mat,lista.length),o=new T.Object3D()
  lista.forEach(([x,y,z,k,a,cor=0xffffff,altura=k],i)=>{
    o.position.set(x,y,z);o.rotation.y=a;o.scale.set(k,altura,k);o.updateMatrix()
    mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(cor))
  })
  mesh.castShadow=sombra;mesh.receiveShadow=true;g.add(mesh)
}
function terrenoMata(g,M){
  const musgo=new T.MeshStandardMaterial({map:M.tx.musgo,normalMap:M.tx.musgoN,
    normalScale:new T.Vector2(.47,.47),roughness:.93,vertexColors:true})
  const geo=new T.PlaneGeometry(126,252,95,220).rotateX(-PI/2).translate(0,-.013,-87)
  const pos=geo.attributes.position,cor=[],c=new T.Color()
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),n=.5+.24*sin(x*.53+z*.67)+.23*cos(x+z*.16)
    const d=z< -123?Math.max(0,Math.hypot(x,z+143)-21):Math.max(0,abs(x-eixo(-z))-5-desvio(-z))
    pos.setY(i,-.012+Math.min(1,d*.23)*(.25+n*1.35)+Math.max(0,d-15)*(z< -123?.06+.083*n:.16+.48*n))
    c.setHex(z< -123?0xa9d871:0x90a574).multiplyScalar((.85+.48*n)*(z< -123?2:1.55))
    cor.push(c.r,c.g,c.b)
    geo.attributes.uv.setXY(i,x*.185,z*.185)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(cor,3));geo.computeVertexNormals()
  malha(g,geo,musgo).castShadow=false
  const caminho=new T.PlaneGeometry(1,1,20,540).rotateX(-PI/2)
  const pts=caminho.attributes.position,cores=[]
  for(let i=0;i<pts.count;i++){
    const s=(.5-pts.getZ(i))*119-12,u=pts.getX(i)*2
    const l=u*(margem(s)+.13*sin(3*s)+.17*cos(1.3*s)),x=eixo(s)+l-desvio(s)
    const lama=terreno(s,l)==='lama'
    pts.setXYZ(i,x,.01-.06*abs(u)**14,-s)
    caminho.attributes.uv.setXY(i,x*.25,s*.25)
    const marca=abs(abs(l)-.69)<.19
    c.setHex(lama?0x855136:0xe9bf91).multiplyScalar(marca?.55:1)
    cores.push(c.r,c.g,c.b)
  }
  caminho.setAttribute('color',new T.Float32BufferAttribute(cores,3));caminho.computeVertexNormals()
  const terra=new T.MeshStandardMaterial({map:M.tx.trilha,normalMap:M.tx.lamaN,vertexColors:true,roughness:.73})
  malha(g,caminho,terra).castShadow=false
  const outro=caminho.clone(),p=outro.attributes.position
  for(let i=0;i<p.count;i++){
    const s=-p.getZ(i)
    p.setX(i,p.getX(i)+desvio(s)*2)
    if(!desvio(s))p.setY(i,-.25)
  }
  outro.computeVertexNormals()
  malha(g,outro,terra).castShadow=false
  const agua=new T.MeshStandardMaterial({color:0x284147,roughness:.11,metalness:.29,normalMap:M.tx.seixosN,normalScale:new T.Vector2(.08,.08)})
  POCAS.forEach((s,i)=>{
    const o=malha(g,new T.CircleGeometry(1,44).rotateX(-PI/2),agua,eixo(s)-desvio(s)+(i%2?.54:-.54),.021,-s)
    const pos=o.geometry.attributes.position
    for(let k=1;k<pos.count;k++){
      const a=PI*(k-1)/22,r=1+.09*sin(5*a+i)+.046*cos(11*a+i)
      pos.setXYZ(k,r*cos(a),0,-r*sin(a))
    }
    o.scale.set(2.12,1,2.45);o.castShadow=false
    if(desvio(s)){const copia=o.clone();copia.position.x+=2*desvio(s);g.add(copia)}
  })
  malha(g,new T.PlaneGeometry(13,5.95).rotateX(-PI/2),agua,0,.026,-111.12).castShadow=false
  const tabuas=[]
  for(let i=0;i<37;i++)tabuas.push([0,-.054,-114.56-i*.497,3.98,0,0xffddb4,.115])
  instancias(g,new T.BoxGeometry(1,1,.122),M.tabua,tabuas)
  for(const l of [-1,1]){
    for(let i=0;i<=6;i++)malha(g,new T.CylinderGeometry(.095,.137,1.3,9),M.galho,l*1.92,.52,-114.5-i*3)
    const pontos=Array.from({length:61},(_,i)=>v(l*1.92,1.03-.24*abs(sin(i*PI/10)),-114.5-i*.3))
    malha(g,new T.TubeGeometry(new T.CatmullRomCurve3(pontos),90,.041,6),M.corda)
  }
}
function arcos(cena,M){
  const brilho=new T.MeshBasicMaterial({color:0xff9a32,transparent:true,opacity:.65})
  for(const [z,r] of [[13,3.45],[ARCO.z,2.62]]){
    for(let i=0;i<17;i++){
      const a=i/16*PI
      const o=malha(cena,new T.DodecahedronGeometry(1,1),M.barro,r*cos(a),1.27+r*sin(a),z)
      o.scale.set(.74,.67,.91);o.rotation.z=a
    }
    for(const l of [-1,1])malha(cena,new T.CylinderGeometry(.67,.92,1.42,12),M.barro,r*l,.71,z)
    if(z<0){
      const o=malha(cena,new T.CircleGeometry(2.13,52),brilho,0,1.96,z)
      o.castShadow=false
    }
  }
  return brilho
}
export function criarMata(cena,M){
  const R=sorte(8443)
  usarPlano({altura:()=>0,ruido:(a,b)=>.42*sin(a*8+b)+.58*cos(a-b*1.3)})
  const folha=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.98})
  const folhaSol=folha.clone();folhaSol.color.setRGB(1.5,1.84,1.6)
  const arv=folhosa(R,8.5,1.1,14),tr= gigante({x:0,z:0,r:1.8},25,R)
  const raiz=tubo([v(0,1.83,0),v(.78,1.45,.14),v(2.12,.41,-.22),v(3.43,.22,.35),v(5.1,-.28,.6)],[.8,.91,.54,.32,.11],11,.13,R)
  const arbusto=erva(R,11,.36,.022),capim=erva(R,7,.214,.014)
  const sam=samambaia(R,9,1.1),flores=[flor('margarida',R),flor('papoila',R)]
  const rocha=new T.DodecahedronGeometry(1,1),faixas=[]
  terrenoMata(cena,M)
  const portal=arcos(cena,M)
  for(let id=0;id<8;id++){
    const grupo=new T.Group(),campo=id===7
    cena.add(grupo)
    const zc=campo?-143:6-id*20
    const arvores=[],raizes=[],troncos=[],grama=[],fetos=[],petalas=[[],[]],pedras=[]
    const cores=campo?[0xc8ff7c,0xff8fbe,0xa7fb80,0xffbe55,0xd4ff88]:[0xbcf688,0x92be55,0xc1ff7f]
    for(let i=0;i<(campo?92:28);i++){
      const z=campo?-143+(20+R()*28)*cos(i*2.4):zc+R()*20-10
      const l=i%2?-1:1
      const x=campo?(22+R()*18)*sin(i*2.4):eixo(-z)+l*(desvio(-z)+6.55+R()*18)
      if(campo&&abs(x)<5||!campo&&z< -121&&abs(x)<17)continue
      const k=.74+R()*.97
      const gigante=i%3===0&&(!campo||i%4===0)
      if(gigante){
        troncos.push([x,0,z,k,R()*6])
        for(let q=0;q<7;q++)raizes.push([x,0,z,k*.83,q*.9+R()*.36])
      }
      arvores.push([x,gigante?8:0,z,k*(gigante?1.8:1),R()*6,new T.Color(cores[i%cores.length]).multiplyScalar(campo?1.88:1)])
    }
    for(let i=0;i<(campo?37200:2900);i++){
      const z=campo?-143+R()*46-23:zc+R()*20-10
      const l=i%2?-1:1
      const x=campo?(R()-.5)*53:eixo(-z)+l*(desvio(-z)+margem(-z)-.19+R()**2*9)
      if(!campo&&z< -121&&abs(x)<20)continue
      const k=.54+R()*.78,a=R()*6.28
      if(campo&&abs(x)<2.1&&z> -133)continue
      grama.push([x,-.017,z,k,a,0xffffff,k*(.86+.25*sin(x*.5+z))])
      if(i%53===0&&(!campo||abs(x)>17))fetos.push([x,-.02,z,k,a])
      if(i%87===0&&(!campo||abs(x)>16))pedras.push([x,-.21,z,k*.56,a,0xffffff,k*.57])
      if(i%(campo?19:46)===0&&sin(z*1.68+x)+cos(x*2)>.15)petalas[i%4===0?0:1].push([x,0,z,k*(campo?1.34:.97),a])
    }
    instancias(grupo,tr,M.tronco,troncos,true)
    instancias(grupo,raiz,M.tronco,raizes,true)
    instancias(grupo,arv.tronco,M.tronco,arvores.map(p=>[...p.slice(0,5)]),true)
    instancias(grupo,arv.copa,M.copa,arvores,true)
    instancias(grupo,campo?capim:arbusto,campo?folhaSol:folha,grama)
    instancias(grupo,sam,M.samambaia,fetos)
    instancias(grupo,rocha,M.barro,pedras,true)
    petalas.forEach((l,i)=>instancias(grupo,flores[i],folhaSol,l))
    faixas.push({grupo,zc})
  }
  const recados=[[],[]]
  for(let i=0;i<220;i++){
    const s=39+R()*23,l=i%2?1:-1
    recados[i%2].push([eixo(s)+l*(desvio(s)+3.6+R()),0,-s,1.8+R(),R()*6])
  }
  recados.forEach((a,i)=>instancias(cena,flores[i],folhaSol,a))
  const sinal=ENTREGAS.map((s,i)=>{
    const x=eixo(s)+(i%2?-3.2:3.2)
    malha(cena,new T.CylinderGeometry(.09,.13,2.3,8),M.tronco,x,1.15,-s)
    malha(cena,new T.BoxGeometry(1.17,.77,.71),0x973423,x,1.45,-s)
    malha(cena,new T.BoxGeometry(.78,.089,.08),0x291e18,x,1.58,-s+.364)
    malha(cena,new T.ConeGeometry(.94,.52,4),0x31776b,x,2.02,-s).rotation.y=PI/4
    return malha(cena,new T.OctahedronGeometry(.23),M.papelAceso,x,2.7,-s)
  })
  return (t,j)=>{
    for(const {grupo,zc} of faixas){
      // A vegetação da clareira fica atrás dos juncos durante a travessia.
      grupo.visible=zc===-143?j.modo==='ponte'||j.emCombate||j.terminada:Math.abs(j.mov.pos.z-zc)<42
    }
    sinal.forEach((b,i)=>{b.visible=i>=j.correio.entregues;b.position.y=2.7+.14*sin(t*4);b.rotation.y=t})
    const d=j.conforto?.calmo?.32:(j.conforto?.elementos??100)/100
    for(const {grupo} of faixas)if(grupo.visible&&grupo.userData.d!==d){
      grupo.userData.d=d
      for(const m of grupo.children)if(m.isInstancedMesh&&!m.castShadow){
        m.count=Math.round(m.instanceMatrix.count*(.22+.78*d))
      }
    }
    portal.opacity=j.abertura*(.73+.13*sin(t*3))
  }
}

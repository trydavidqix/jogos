import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {regioes} from '../mapa/lugares.js'
import {sementes} from '../mapa/ornamentos.js'
import {alturaRota,distanciaRota} from '../mapa/relevo.js'

const {abs,min,max,sin,cos,PI}=Math


// Cordões presos aos postes da feira e às torres, acima do caminho.
function enfeites(cena,p,x1,x2,y,z,queda){
  const pos=[],cores=[],n=Math.round((x2-x1)/.54)
  const altura=t=>y-queda*4*t*(1-t)
  for(let i=0;i<n;i++){
    const t=i/n,u=(i+1)/n,a=altura(t),b=altura(u)
    const w=(x2-x1)/n,x=x1+(i+.5)*w
    p('madeira',0x604727,x,(a+b)/2,z,Math.hypot(w,b-a)+.012,.025,.025,0,0,Math.atan2(b-a,w))
    const cor=new T.Color([0x187883,0xffc054,0xb93824,0xffeda9][i%4])
    const ponta=[x+.061*sin(i),min(a,b)-.39-.08*sin(4*i),z+.12*cos(3*i)]
    for(let j=0;j<4;j++){
      for(const k of [j,j+1]){
        const f=.17+k*.165
        pos.push(x+(f-.5)*w,a+(b-a)*f,z+.028*sin(k*2))
      }
      pos.push(...ponta)
      for(let k=0;k<3;k++)cores.push(cor.r,cor.g,cor.b)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(cores,3))
  g.computeVertexNormals()
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.89}))
  m.castShadow=m.receiveShadow=true
  cena.add(m)
}

// Contato difuso junto às bases. A malha acompanha o relevo da rua.
function contato(cena,h,bases){
  const pos=[],cores=[],idx=[]
  for(const [x,z,w,d] of bases){
    const inicio=pos.length/3
    for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){
      const u=i/6-1,v=j/6-1,a=x+w*u,b=z+d*v
      const k=inicio+i*13+j
      const sombra=max(0,1-u*u)*max(0,1-v*v)
      pos.push(a,h(a,b)+.042,b)
      cores.push(.066,.035,.017,sombra*.58)
      if(i*j)idx.push(k-14,k-13,k,k-14,k,k-1)
    }
  }
  const g=new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(cores,4))
  cena.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})))
}

export async function carregarVila(){
  const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/mapa/valdora/feira.glb')
  return criarVila(gltf.scene)
}

// O passeio alarga na feira e nos encontros da ponte.
function distancia(r,x,z){
  const feira=max(abs(x+.4)-7.5,abs(z-2.2)-3.4)
  const adro=max(abs(x+1.5)-8,abs(z+31)-4.5)
  const largo=min(feira,adro)
  if(largo<=0)return largo
  return min(distanciaRota(r,x,z)*.34,largo)
}

export function criarVila(modelo){
  modelo.updateMatrixWorld(true)
  const pecas=new Map(),lotes=new Map(),texturas=new Set(),materiais=new Set()
  const rand=sementes(921)
  for(const grupo of modelo.children){
    const m=grupo.getObjectByProperty('isMesh',true)
    pecas.set(grupo.name,m)
    materiais.add(m.material)
  }
  for(const mat of materiais){
    for(const t of [mat.map,mat.normalMap,mat.roughnessMap,mat.metalnessMap]){
      t.anisotropy=t===mat.map?8:2
      texturas.add(t)
    }
    mat.color.setRGB(1.42,1.36,1.29)
  }
  const solo=(x,z)=>alturaRota(regioes[1],x,z)
  const obj=new T.Object3D()
  function por(nome,x,z,escala,az=0,dy=0,tom=0xffffff){
    obj.position.set(x,solo(x,z)+dy,z)
    obj.rotation.y=az
    if(Array.isArray(escala))obj.scale.set(...escala)
    else obj.scale.setScalar(escala)
    obj.updateMatrix()
    // Separar os quarteirões para descartar casas atrás da câmera.
    const casa=['Solar','Oficina','Estalagem'].includes(nome)
    const fundo=casa&&abs(x)>15
    const chave=casa?[nome,fundo,Math.floor(z/21)].join(':'):nome
    if(!lotes.has(chave))lotes.set(chave,{nome,fundo,itens:[]})
    // A matriz do nó desfaz a quantização do GLB antes da colocação.
    lotes.get(chave).itens.push([obj.matrix.clone().multiply(pecas.get(nome).matrixWorld),tom])
  }
  function bairro(x,z,j){
    const nome=['Estalagem','Oficina','Solar'][j%3]
    const alto=nome==='Estalagem'
    const k=nome==='Solar'?.43:alto?.64:.7
    por(nome,x,z,k,Math.sign(x)*(-1.32+rand()*.45),-.36)
    por('Cerca',Math.sign(x)*15.38,z,.96,PI/2,-.14)
  }
  const fachadas=[]
  function casa(x,z){
    const lado=Math.sign(x)
    if(z===-9){
      por('Poco',x,z,1.12,-.3,-.16)
      por('Carroca',x-.15,z+1.48,.88,PI,-.14)
      por('Barril',x+1.6,z,.82,.16,-.05)
      por('CercaAlta',x,z-1.6,1,0,-.15)
    }else{
      fachadas.push({x,z})
      const estalagem=z===2||z===-30&&x>0
      const nome=estalagem?'Estalagem':z===-39?'Solar':'Oficina'
      const tamanho=estalagem?[.7,.69,.49]:nome==='Solar'?[.38,.55,.38]:[.67,.75,.53]
      por(nome,x+lado*.19,z,tamanho,-lado*.06,-.28,x>0?0xffead1:0xedeaff)
      por('Caixa',x-lado*2.15,z+1.65,1.22,.13,-.08)
      por('Saco',x-lado*2.13,z+1.65,.71,.12,.54)
    }
  }
  const bancas=[]
  function banca(x,z,cor){
    bancas.push({x,z,cor})
    por('Feira',x,z,[1.72,1.69,1.35],0,-.44)
    por('Mesa',x,z+.4,[1.76,1.76,1.32],0,-.22)
    por('Caixa',x+1.32,z-.35,1.08,-.14,-.07)
    por('Barril',x-1.36,z-.38,.69,1.26,-.04)
    por('Lanterna',x+1.58,z+.58,.79,0,1.55)
  }
  function montar(cena,r,h,p,sol){
    cena.fog.density=.021
    cena.environmentIntensity=.31
    sol.color.setHex(0xffe0b3)
    sol.intensity=4.7
    enfeites(cena,p,-8.7,7.7,7.62,1,.93)
    enfeites(cena,p,-2,8,h(3,-25)+8.15,-23.53,.76)
    for(const x of [-8.7,7.7]){
      p('madeira',0x6a4328,x,5.25,1,.098,4.92,.098)
      p('bronze',0xd39b44,x,7.73,1,.14,.18,.14)
    }
    for(const {x,z} of fachadas){
      const y=h(x,z)
      p('laje',0x8c785a,x,y-.34,z,4.72,.75,3.98)
      const a=x+Math.sign(x)*1.3,b=z+2.03
      p('madeira',0x7d4929,a,y+.35,b,1.61,.39,.33)
      for(let i=0;i<42;i++){
        const u=a+rand()*1.46-.73,v=b+rand()*.32-.16
        const altura=y+.53+.19*rand()
        p('folha',0x538339,u,altura,v,.09,.43,.105,i,.94*rand())
        p('fruta',i%3?0xcb3329:0xffde90,u,altura+.115,v,.113,.1,.116,i)
      }
    }
    // Alicerces no corte da falésia, por baixo das torres já existentes.
    for(const lado of [-1,1]){
      const x=r.colo+lado*5,y=h(x,-25)
      p('laje',0x837464,x,y-3.1,-25.72,4.35,6.6,4.36)
      for(let j=0;j<4;j++){
        p('laje',0xd1b780,x+lado*1.94,y+1.6*j,-23.51,.56,1.56,.52)
        p('laje',0xd1b780,x-lado*1.94,y+1.6*j,-23.51,.56,1.56,.52)
      }
      // Estandartes com a cor e o losango do reino.
      p('bronze',0xc28b46,x,y+5.88,-23.32,2.1,.105,.12)
      p('tecido',0x10526a,x,y+4.08,-23.38,1.52,3.54,.06)
      for(const s of [-1,1])p('tecido',0xeda343,x+s*.65,y+4.08,-23.33,.047,3.54,.04)
      p('tecido',0xffb83d,x,y+4.25,-23.315,.67,.67,.048,0,0,PI/4)
      p('tecido',0x1e5266,x,y+4.25,-23.28,.34,.34,.043,0,0,PI/4)
    }
    // Manchas baixas preservam a visibilidade dos alvos na praça.
    for(const [x,z,raio] of [[-5,-4,2.2],[-7,-9,2.25],[.5,-11,1.7],[10,-5.7,1.36],[-6,7.3,1.4],[6,7.3,1.4],[9,-27,1.26]]){
      for(let i=0;i<130;i++){
        const d=raio*Math.sqrt(rand()),u=x+cos(i*2.4)*d,v=z+sin(i*2.4)*d*.68
        const y=h(u,v),k=.17+rand()*.32
        if(distancia(r,u,v)<.9)continue
        for(let l=0;l<3;l++)p('folha',[0x56722a,0x879735,0x5c831d][l],u,y+k*.34,v,.073,k,.051,l*2.1,.32+rand()*.89)
        if(i%3===0){
          p('folha',0x677c2a,u,y+k*.45,v,.022,k,.025)
          for(let l=0;l<5;l++)p('folha',i%2?0xffe6ac:0xfca328,u+.044*cos(l*1.257),y+k*.91,v+.044*sin(l*1.257),.074,.042,.076,l)
        }
      }
    }
    for(const {x,z,cor} of bancas){
      const y=h(x,z+.4)+.81
      p('luz',0xffb345,x+1.58,h(x+1.58,z+.58)+1.71,z+.58,.11,.22,.11)
      for(let j=-1;j<=1;j++){
        const a=x+j*.87
        p('madeira',0x93542b,a,y,z+.4,.85,.09,.69)
        for(const s of [-1,1]){
          p('madeira',0xbb7e49,a,y+.1,z+.4+s*.325,.86,.16,.045)
          p('madeira',0x915024,a+s*.405,y+.1,z+.4,.036,.16,.65)
        }
        const corFruta=[0xe73518,0xacc335,0xffa01f][j+1]
        for(let l=0;l<2;l++)for(let u=0;u<5-l;u++)for(let v=0;v<4-l;v++){
          const tx=a+(u-2+l*.5)*.148,tz=z+.4+(v-1.5+l*.5)*.145
          const ty=y+.126+l*.116+.03*rand()
          p('fruta',corFruta,tx,ty,tz,.151,.162,.151,rand()*3)
          if(rand()>.74)p('folha',0x658023,tx+.024,ty+.08,tz,.098,.021,.055,rand(),0,.47)
        }
      }
      p('madeira',cor,x,y-.245,z+.81,2.52,.4,.022)
      for(const s of [-1,1]){
        p('madeira',0xb18a57,x+s*1.32,y-.5,z+.75,.12,1.1,.12)
        p('madeira',0xc18d59,x,y-.27+s*.22,z+.83,2.79,.059,.069)
      }
    }
    for(let i=0;i<5;i++)por('Lenha',10.92,-10.24+i*.23,1.55,PI/2,-.08)
    por('Tenda',-10.2,-53.1,1.71,0,-.15)
    por('Carroca',-10.1,-52.7,1.02,0,-.09)
    por('Cerca',8,-52.25,1.2,0,-.17)
    for(const x of [.61,5.39]){
      for(const z of [-25.6,-14.54]){
        por('Braseiro',x,z,.93,0,-.03)
        p('luz',0xff9a32,x,h(x,z)+.7,z,.39,.66,.39)
      }
    }
    contato(cena,h,[
      ...fachadas.map(({x,z})=>[x,z,3.54,3.37]),
      ...bancas.map(({x,z})=>[x,z,2.77,1.58]),
      [10,-9,2.08,1.7],[10,-7.6,2.04,1.01]
    ])
    for(const {nome,fundo,itens} of lotes.values()){
      const {geometry,material}=pecas.get(nome)
      const lote=new T.InstancedMesh(geometry,material,itens.length)
      lote.name='Valdora · '+nome
      itens.forEach(([mat,tom],i)=>{lote.setMatrixAt(i,mat);lote.setColorAt(i,new T.Color(tom))})
      lote.receiveShadow=true
      lote.castShadow=!fundo
      cena.add(lote)
    }
    // Acompanhar a inclinação da trilha sem criar um segundo piso físico.
    for(let j=0;j<197;j++){
      const z=8-j*.26
      if(z< -14.85&&z> -25.15)continue
      for(let i=-22;i<22;i++){
        const x=(i+.5*(j%2))*.43
        const d=distancia(r,x,z)
        if(d>rand()*.32+.35||Math.hypot(x-r.arena.x,z-r.arena.z)<7)continue
        if(abs(x)>8.06&&abs(z-1)<1.02)continue
        const rx=Math.atan((h(x,z-.13)-h(x,z+.13))/.26)
        const rz=Math.atan((h(x+.215,z)-h(x-.215,z))/.43)
        const tom=[0x998e7e,0xb0977b,0xb0a38c,0xa39582,0x877b70,0x95836d][Math.floor(rand()*6)]
        p('calcada',tom,x,h(x,z)-.052+rand()*.01,z,.424,.139,.255,(rand()-.5)*.043,rx,rz)
      }
    }
  }
  function liberar(){
    for(const t of texturas){t.dispose();t.image.close?.()}
  }
  return {casa,banca,bairro,distancia,montar,liberar}
}

import * as T from 'three'
import {luzNatural,liberarVisao} from '../visual/materiais.js'
import {terreno} from './relevo.js'

const {sin,cos,PI}=Math
const v=(x,y,z)=>new T.Vector3(x,y,z)
const cima=v(0,1,0)

// Uma extremidade de ramo em escala local. A nervura central separa as duas
// metades de cada folha e a ponta cai um pouco sob o próprio peso.
function brotos(distante=false){
  const p=[],cores=[],idx=[]
  function ponto(x,y,z,luz){p.push(x,y,z);cores.push(luz,luz,luz)}
  for(let i=0;i<20;i++){
    const a=2.4*i,r=.88+.16*sin(5*i),b=.09+i*.025
    const base=p.length/3,brilho=.83+.25*sin(8.7*i)
    function folha(u,w,h,tom){
      const d=u*.267*r
      ponto(d*cos(a)-1.41*w*sin(a),b+u*(.04+.058*cos(i))+h,d*sin(a)+1.41*w*cos(a),tom*brilho)
    }
    folha(0,0,0,.4)
    folha(.38,-.052,.008,.75)
    folha(.43,0,.026,1.18)
    folha(.37,.049,.004,.92)
    folha(.73,-.037,.003,.93)
    folha(.77,0,.019,1.26)
    folha(.74,.033,.009,1.14)
    folha(1,0,-.025,1.32)
    const faces=distante?[0,1,7,0,7,3]:[0,1,2,0,2,3,1,4,2,2,4,5,2,5,6,2,6,3,4,7,5,5,7,6]
    for(const n of faces)idx.push(n+base)
  }
  const g=new T.BufferGeometry()
  g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(cores,3));g.computeVertexNormals()
  return g
}

function copa(tempo){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  // Os vértices da sombra seguem a mesma deformação dos vértices visíveis.
  function vento(s){
    s.uniforms.segundos=tempo
    s.vertexShader=luzNatural+s.vertexShader.replace('#include <begin_vertex>',`
      vec2 ponto=instanceMatrix[3].xz;
      float sopro=lufada(ponto);
      float vibracao=sin(5.3*segundos+ponto.x*8.+ponto.y*13.+position.y*14.);
      vec3 desvio=vec3(.041*sopro,.012*vibracao,-.017*sopro)*position.y;
      desvio.y+=.087*length(position.xz)*vibracao;
      vec3 transformed=position+transpose(mat3(instanceMatrix))*desvio;
    `)
  }
  mat.onBeforeCompile=s=>{
    vento(s)
    s.vertexShader='varying vec3 direcaoFolha;\n'+s.vertexShader.replace('#include <project_vertex>',`
      direcaoFolha=normalize(mat3(instanceMatrix)*normal);
      #include <project_vertex>`)
    s.fragmentShader='varying vec3 direcaoFolha;\n'+s.fragmentShader
      .replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
      .replace('#include <opaque_fragment>',`
        vec3 sol=normalize(vec3(-.8,.68,-.79));
        vec3 n=normalize(direcaoFolha);
        vec3 olho=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
        float incidencia=abs(dot(n,sol));
        float luz=getShadowMask();
        float transluz=pow(max(0.,dot(-sol,olho)),3.);
        vec3 ceu=vec3(.27,.42,.49)+vec3(.16,.18,.11)*abs(n.y);
        vec3 direta=vec3(1.46,1.12,.59)*(.19+incidencia)*(1.+1.2*transluz);
        float verniz=pow(abs(dot(n,normalize(sol+olho))),23.)*.16;
        outgoingLight=diffuseColor.rgb*(ceu+luz*direta)+vec3(1.,.91,.54)*verniz*luz;
        #include <opaque_fragment>`)
  }
  const sombra=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  sombra.onBeforeCompile=vento
  return {mat,sombra}
}

export function plantar(cena,arvores,tempo,mapas,altura=terreno){
  const casca=new T.MeshStandardMaterial(mapas?{
    color:0xffedda,map:mapas.casca0.value,normalMap:mapas.casca1.value,
    roughnessMap:mapas.casca2.value,normalScale:new T.Vector2(.68,.68)
  }:{color:0x735031})
  const folhas=brotos(),silhueta=brotos(true),{mat,sombra}=copa(tempo)
  liberarVisao(casca,mapas)
  liberarVisao(mat,mapas,true)
  const regioes=new Map()
  for(const arvore of arvores){
    const {x,z}=arvore
    const chave=Math.floor(x/16)+','+Math.floor(z/16)
    if(!regioes.has(chave))regioes.set(chave,[])
    regioes.get(chave).push(arvore)
  }
  for(const grupo of regioes.values()){
    const pos=[],uv=[],idx=[],ramos=[]
    // Anéis de diâmetro variável ao longo do eixo do galho.
    function madeira(pontos,raios,n){
      const base=pos.length/3
      let comprimento=0,normal=v(1,0,0)
      pontos.forEach((p,i)=>{
        const eixo=pontos[Math.min(i+1,pontos.length-1)].clone().sub(pontos[Math.max(0,i-1)]).normalize()
        if(Math.abs(normal.dot(eixo))>.98)normal.set(0,0,1)
        const lado=eixo.clone().cross(normal).normalize()
        normal=lado.clone().cross(eixo).normalize()
        if(i)comprimento+=p.distanceTo(pontos[i-1])
        for(let j=0;j<=n;j++){
          const a=j*PI*2/n,r=raios[i]*(1+.085*sin(5*a+i*.47)+.046*cos(a*3))
          const q=p.clone().addScaledVector(normal,r*cos(a)).addScaledVector(lado,r*sin(a))
          pos.push(q.x,q.y,q.z)
          uv.push(j/n*Math.min(1,raios[0]*4.7),comprimento*.68)
          const b=base+i*(n+1)+j
          if(i&&j)idx.push(b-n-2,b-n-1,b,b-n-2,b,b-1)
        }
      })
    }
    for(const {x,y,z,k,cor,fase,galhos} of grupo){
      const raiz=v(x,y,z)
      const ponto=(a,h,r)=>raiz.clone().add(v(r*cos(a),h,r*sin(a)).multiplyScalar(k))
      const tronco=[raiz,ponto(fase,.29,.014),ponto(fase,.91,.085),ponto(fase,1.64,.124),ponto(fase+1,2.1,.17),ponto(fase+1.6,3,.18)]
      madeira(tronco,[.32,.231,.188,.164,.124,.065].map(r=>r*k),14)
      for(let j=0;j<6;j++){
        const a=fase+j*2.39,fim=ponto(a,0,.78)
        fim.y=altura(fim.x,fim.z)-.07
        const inicio=ponto(a,0,.255),meio=ponto(a,0,.49)
        inicio.y=altura(inicio.x,inicio.z)+.058*k
        meio.y=altura(meio.x,meio.z)+.009*k
        madeira([tronco[1],inicio,meio,fim],[.142*k,.091*k,.052*k,.008],7)
      }
      for(const [i,g] of galhos.entries()){
        const a=fase+i*2.399
        const base=tronco[i===5?5:3+i%2]
        const bifurca=ponto(a,g.h-.6,g.r*.84)
        const curva=base.clone().lerp(bifurca,.53).add(v(.09*cos(a),-.11,.09*sin(a)))
        madeira([base,curva,bifurca],[.104*k,.073*k,.037*k],9)
        for(let j=0;j<6;j++){
          const b=a+j*2.39,r=g.dados[j][0]*.47+.31
          const ponta=ponto(a,g.h+.43*g.dados[j][1],g.r)
            .add(v(cos(b)*r,.23*sin(j*4.),sin(b)*r).multiplyScalar(k))
          const no=bifurca.clone().lerp(ponta,.44).add(v(.09*sin(a),.13,.09*cos(a)))
          madeira([bifurca,no,ponta],[.047*k,.026*k,.011*k],6)
          for(let f=0;f<8;f++){
            const l=f*2.4+b
            const dir=v(cos(l),.37+.81*cos(f*1.25+j*5.7),sin(l)).normalize()
            const inicio=no.clone().lerp(ponta,.48+f*.073)
            const escala=k*(.92+.42*g.dados[f][0])
            const final=inicio.clone().addScaledVector(dir,escala*.59)
            madeira([inicio,final],[.012*k,.002],3)
            const q=new T.Quaternion().setFromUnitVectors(cima,dir)
            const matriz=new T.Matrix4().compose(inicio,q,v(escala,escala,escala))
            const luz=.68+.41*g.dados[f][1]+.23*dir.y+(i===5?.18:0)
            const tom=new T.Color(cor).multiplyScalar(luz)
            tom.r*=1+.34*g.dados[j][0]
            ramos.push({matriz,tom})
          }
        }
      }
    }
    const geo=new T.BufferGeometry()
    geo.setIndex(idx)
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.computeVertexNormals()
    const arvore=new T.Mesh(geo,casca)
    arvore.castShadow=arvore.receiveShadow=true
    const niveis=new T.LOD()
    geo.computeBoundingBox()
    geo.boundingBox.getCenter(niveis.position)
    const origem=new T.Matrix4().makeTranslation(niveis.position.clone().negate())
    for(const {matriz} of ramos)matriz.premultiply(origem)
    for(const [g,d] of [[folhas,0],[silhueta,22]]){
      const copa=new T.InstancedMesh(g,mat,ramos.length)
      ramos.forEach(({matriz,tom},i)=>{copa.setMatrixAt(i,matriz);copa.setColorAt(i,tom)})
      copa.customDepthMaterial=sombra
      copa.castShadow=copa.receiveShadow=true
      niveis.addLevel(copa,d,.1)
    }
    cena.add(arvore,niveis)
  }
}

// Samambaias e heras crescem ao longo de uma haste curva, com folíolos opostos.
export function ramagem(pendente,tempo){
  const pos=[],cores=[],idx=[]
  function haste(t){
    return pendente?v(.042*sin(t*8.),-t,.075*t+.043*sin(t*3.1)):v(0,t*(1.09-.82*t),t*.72)
  }
  function ponto(p,l){pos.push(p.x,p.y,p.z);cores.push(l,l,l*.85)}
  const n=pendente?14:10
  for(let i=0;i<=n;i++){
    const t=i/n,b=haste(t),k=pos.length/3
    for(const s of [-1,1])ponto(b.clone().add(v(.009*s,0,0)),.41)
    if(i>0)idx.push(k-1,k-2,k,k-1,k,k+1)
  }
  for(let i=1;i<=n;i++)for(const s of [-1,1]){
    const t=(i-.4+s*.21)/n,k=pos.length/3
    const base=haste(t),a=i*2.39
    const w=pendente?.148+.06*sin(a):.18*sin(t*2.95)+.025
    const meio=base.clone().lerp(haste(t+.09),.76).add(v(s*w*.56,.021,.027))
    const ponta=base.clone().lerp(haste(t+.16),.95).add(v(w*s,-.035,.051))
    const lateral=pendente?v(.024*s,.061,.012):v(-.016*s,.016,.027)
    const cor=.57+t*.41+.14*cos(a)
    ponto(base,.32);ponto(meio.clone().sub(lateral),cor*.83)
    ponto(meio.clone().add(v(0,.015,.022)),cor*1.21)
    ponto(meio.clone().add(lateral),cor);ponto(ponta,cor*1.32)
    for(const j of [0,1,2,0,2,3,1,4,2,2,4,3])idx.push(k+j)
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(cores,3));geo.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mat.onBeforeCompile=s=>{
    s.uniforms.segundos=tempo
    s.vertexShader=luzNatural+s.vertexShader.replace('#include <begin_vertex>',`
      vec2 p=instanceMatrix[3].xz;
      float v=dot(position,position);
      vec3 transformed=position+vec3(.055,.016,-.024)*v*lufada(p);
    `)
  }
  geo.userData.mat=mat
  return geo
}

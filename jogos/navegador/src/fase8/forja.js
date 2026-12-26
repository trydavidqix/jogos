import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {criarPecas} from './pecas.js'
import {criarMultidao} from '../batalha/multidao.js'
import {criarEfeitos} from '../batalha/efeitos.js'
import {angulo,raio} from './oficina.js'
import {ponto} from './corrida.js'
import {fontes,limitar} from './plano.js'
const {sin,cos,PI}=Math
function por(pai,p,x,y,z,k=1){
  const o=p.grupo??p
  o.position.set(x,y,z);o.scale.setScalar(k);pai.add(o)
  return p
}
function malha(pai,geo,m,x=0,y=0,z=0){
  const o=new T.Mesh(geo,m)
  o.receiveShadow=true;o.castShadow=!m.isMeshBasicMaterial
  return por(pai,o,x,y,z)
}
const metal=(color,metalness=.46)=>new T.MeshStandardMaterial({color,roughness:.43,metalness})
const aceso=color=>new T.MeshBasicMaterial({color})
function oficina(pai,f,M){
  const cobre=metal(0xbf6630),ferro=metal(0x483a42),ouro=metal(0xf1ad4a),lume=aceso(new T.Color(3.2,1.04,.19))
  const b=new T.Object3D(),lotes=new Map()
  // As fiadas de pedra, trilhos e rebites compartilham dois moldes.
  function lote(tipo,m,x,y,z,w,h,d,az=0,incl=0){
    const id=tipo+m.uuid
    if(!lotes.has(id))lotes.set(id,{tipo,m,matrizes:[]})
    b.position.set(x,y,z);b.scale.set(w,h,d);b.rotation.set(0,az,incl)
    b.updateMatrix();lotes.get(id).matrizes.push(b.matrix.clone())
  }
  const bloco=(...a)=>lote('bloco',...a),tubo=(...a)=>lote('tubo',...a)
  const lava=new T.ShaderMaterial({uniforms:{t:{value:0},calor:{value:1}},vertexShader:`varying vec3 p;
    void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p; uniform float t,calor;
    float h(vec2 v){return fract(sin(dot(v,vec2(23.42,80.39)))*4531.5);}
    float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec2 v=(p.xz+vec2(p.y*.35,p.y))*vec2(.73,.55)+vec2(0.,t*.11);
    float k=n(v+n(v*1.6+t*.05))+.27*n(v*4.)+.06*n(v*11.);
    vec3 c=mix(vec3(.16,.018,.012),vec3(2.,.28,.018),smoothstep(.26,.65,k));
    gl_FragColor=vec4((c+vec3(1.7,.74,.08)*smoothstep(.69,.86,k))*calor,1.);}`})
  malha(pai,new T.PlaneGeometry(90,110).rotateX(-PI/2),lava,0,-1.62,-22).castShadow=false
  const pedra=M.barro.clone()
  pedra.color.set(0x65536a)
  const laje=M.barro.clone()
  laje.color.set(0xa38879)
  for(let i=0;i<36;i++){
    const z=11-1.7*i,w=z<-20?14:z<-12?3.16:6
    for(let k=-w+1;k<w;k+=2)bloco(laje,k,-.56,z,2.008,1.12,1.72)
    bloco(ferro,0,-1.56,z,w*2,1.4,1.72)
    for(const s of [-1,1]){
      bloco(cobre,s*(w-.12),-.02,z,.24,.14,1.7)
      bloco(ouro,s*2.88,.003,z,.049,.008,1.7)
      if(i%2===0)bloco(ouro,s*2.88,.012,z,.27,.024,.27,PI/4)
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<110;i++){
      const z=20-i*.76,h=8+6*sin(8.7*i+s)+10*(.5+.5*cos(i*.12))
      const x=s*((z<-18?18:11)+sin(i*12.3)*2)
      tubo(pedra,x,h*.5-3,z,1.5,h,1.8,i*3)
      tubo(ferro,x+s*4,11,z,2,30,3,i)
      if(i%3===0)tubo(pedra,x-s*3,-1.42,z,1+sin(i)*.45,2+sin(i*3),1.25,i)
    }
    for(let i=0;i<10;i++){
      const z=10-i*6.6,x=s*(z<-17?13:5.45)
      tubo(ferro,x,5,z,.62,11,.62)
      for(const y of [.34,.78,3.8,4,8.2,9.3])tubo(cobre,x,y,z,.77,.23,.77)
      for(let k=-1;k<=1;k++)tubo(k?cobre:ouro,x+k*.26,5,z+.6,.092,10,.092)
      tubo(ferro,x-s*.8,4,z,.115,2,.115,0,PI/2)
      tubo(lume,x-s*1.6,3.43,z,.24,.85,.24)
      for(const y of [2.94,3.85])tubo(cobre,x-s*1.6,y,z,.39,.16,.39)
      bloco(ferro,0,10,z,Math.abs(x*2)+1,.52,.7)
      if(i%2===0){
        malha(pai,new T.PlaneGeometry(1.5,15),lava,x+s*2,5,z).rotation.y=-s*1.2
        const roda=por(pai,f.engrenagem(16),x+s*.2,6.45,z+.82,2.9)
        roda.grupo.rotation.x=PI/2
      }
    }
  }
  bloco(pedra,0,4,-56,42,20,3)
  for(let k=0;k<16;k++){
    const a=PI*k/15
    bloco(ferro,9*cos(a),9*sin(a),-53,2.8,2,3,0,a)
    bloco(cobre,7.63*cos(a),7.63*sin(a),-52,.32,1.61,1.3,0,a)
  }
  malha(pai,new T.CircleGeometry(7.5,48),lava,0,0,-53)
  for(let i=-6;i<=6;i++)tubo(ferro,i,3,-52,.18,12,.18)
  bloco(pedra,0,17,-20,54,4,100)
  for(const z of [11.6,-47]){
    for(const x of [-2.42,2.42]){
      tubo(pedra,x,1.58,z,.5,3.16,.5)
      for(const y of [.23,2.9])tubo(ouro,x,y,z,.61,.31,.61)
    }
    for(let k=0;k<=14;k++){
      const a=PI*k/14
      bloco(k===7?ouro:pedra,2.42*cos(a),3.12+2.42*sin(a),z,1,.57,1,0,a)
    }
    malha(pai,new T.TorusGeometry(2.15,.055,8,56,PI),lume,0,3.1,z+.3)
  }
  const veus=new T.MeshBasicMaterial({color:0x9defff,transparent:true,opacity:.57,depthWrite:false})
  const portal=malha(pai,new T.CircleGeometry(2,48),veus,0,1,-47)
  portal.scale.y=1.97
  for(const [x,z] of [[-3.72,-8],[3.72,-8],[-3.72,1]]){
    bloco(M.tabua,x,.86,z,2.15,.27,5.25)
    for(const a of [-1,1])for(const k of [-1,1])bloco(ferro,x+a*.88,.37,z+k*2.32,.19,.8,.19)
  }
  const valvula=por(pai,f.valvula(),0,0,1)
  const rodas=[]
  let x=0,ant=0
  for(const [i,d] of [8,12,16,12,8].entries()){
    x+=raio(d)+raio(ant);ant=d
    const g=por(pai,f.engrenagem(d),-3.68,1.01,3.38-x)
    rodas.push({g,d,i})
  }
  const balanca=por(pai,f.balanca(),3.78,1,-8)
  balanca.grupo.rotation.y=-1.24
  const moldes=[0,1,2,3,4].map(i=>por(pai,f.molde(i),-3.7,1,-6+i*-1,.75))
  const vapor=new T.Group()
  pai.add(vapor)
  const fumaca=Array.from({length:16},(_,i)=>{
    const mat=new T.MeshBasicMaterial({color:0xffe6c6,transparent:true,opacity:.08,depthWrite:false})
    return malha(vapor,new T.IcosahedronGeometry(1,1),mat)
  })
  const carro=por(pai,f.carrinho(0),0,0,-5,1.12)
  const porta=por(pai,f.porta(),1.92,.1,-41,1.37)
  const agua=malha(pai,new T.CircleGeometry(2.28,72).rotateX(-PI/2),
    new T.ShaderMaterial({uniforms:lava.uniforms,
      vertexShader:lava.vertexShader,
      fragmentShader:`varying vec3 p; uniform float t;
      void main(){
        vec2 v=p.xz-vec2(1.92,-41.);
        float d=length(v);
        float onda=sin(21.*d-2.7*t+sin(7.*p.x+t)*.36);
        float reflexo=sin((v.x+.02*onda)*7.+.5*sin(p.z*11.+t));
        vec3 c=mix(vec3(.016,.09,.16),vec3(.09,.46,.54),.5+.25*onda+.22*reflexo);
        c+=vec3(.8,.42,.18)*smoothstep(.85,1.,reflexo)*(.6+.4*onda);
        c+=vec3(.65,.9,.91)*smoothstep(2.16,2.28,d+.05*onda);
        gl_FragColor=vec4(c,1.);}`}),1.92,.056,-41)
  const borda=malha(pai,new T.TorusGeometry(2.36,.1,10,72).rotateX(-PI/2),cobre,1.92,.04,-41)
  const laco=por(pai,new T.Group(),0,0,0)
  for(const s of [-1,1]){
    const fio=malha(laco,new T.TorusGeometry(.23,.054,8,32),ouro,s*.19,0,0)
    fio.scale.y=.61;fio.rotation.z=s*.48
  }
  malha(laco,new T.OctahedronGeometry(.15),lume)
  const pedraViva=malha(pai,new T.OctahedronGeometry(.26),metal(0x553868,.69),1.93,.58,-41)
  const botoes=fontes.map((f,i)=>{
    const g=por(pai,new T.Group(),f.x,.015,f.z)
    const m=aceso([0x64eafb,0xe7fbff,0xffbb4a][i])
    malha(g,new T.RingGeometry(.69,.82,40).rotateX(-PI/2),m)
    for(let k=0;k<=i;k++)malha(g,new T.OctahedronGeometry(.15),m,(k-i/2)*.36,.26,0)
    return g
  })
  for(const {tipo,m,matrizes} of lotes.values()){
    const geo=tipo==='bloco'?new RoundedBoxGeometry(1,1,1,1,.04):new T.CylinderGeometry(.96,1,1,10)
    const lote=new T.InstancedMesh(geo,m,matrizes.length)
    matrizes.forEach((v,i)=>lote.setMatrixAt(i,v))
    lote.castShadow=lote.receiveShadow=true
    if(m===lume||m===pedra||m===ferro)lote.castShadow=false
    pai.add(lote)
  }
  return (t,dt,j)=>{
    const calma=j.conforto?.calmo
    ouro.emissive.set(j.usos?.[5]&&!calma?0xa64e13:0)
    lava.uniforms.t.value=t*(calma?.28:1)
    lava.uniforms.calor.value=calma?.44:.86
    portal.visible=agua.visible=borda.visible=porta.grupo.visible=pedraViva.visible=j.abertura>0
    pedraViva.position.y=.59+.05*sin(t*2);pedraViva.rotation.y=t*.66
    laco.visible=j.modo==='brasa'||j.modo==='arco'&&j.etapa<1.2
    if(laco.visible){
      const b=j.brasa
      laco.position.set(b.x,b.fase==='preso'?1.9:3.13,b.z+2.35)
      laco.scale.setScalar(j.pisadas===3?Math.max(.001,1-j.etapa/1.2):1)
    }
    veus.opacity=j.abertura*.68
    porta.grupo.position.y=.065+.018*sin(2*t)
    porta.grupo.rotation.set(.016*sin(t),-.42,.015*cos(t))
    botoes.forEach((o,i)=>{o.visible=j.modo==='batalha';o.scale.setScalar(j.fontes[i].carga?.56:1)})
    const abrir=j.modo==='chegada'?0:j.modo==='bancada'?limitar(j.etapa/1.26,0,1):1
    valvula.grupo.visible=abrir<1
    valvula.atualizar(t,dt,{aberta:abrir})
    valvula.grupo.position.y=-1.24*abrir*abrir
    fumaca.forEach((o,i)=>{
      const u=(i*.382+t*(calma?.12:.29))%1
      const ativo=j.modo==='batalha'&&j.fontes[1].carga>2
      const x=ativo?0:i%2?4.6:-4.6
      const z=ativo?-33:i%4<2?-.8:-10
      o.position.set(x+sin(i+u*3)*u,.35+u*4,z+.45*cos(i+u*3))
      o.scale.setScalar(.095+u*.88)
      o.material.opacity=sin(PI*u)*(calma?.018:ativo?.14:.062)
    })
    carro.grupo.visible=['chegada','bancada'].includes(j.modo)
    for(const {g,d,i} of rodas)g.atualizar(t,dt,{angulo:angulo(d,i,j.usos?.[0]?-t:t)+PI/2,encaixada:true})
    balanca.atualizar(t,dt,{inclina:j.modo==='travessia'?0:.24*sin(t)})
    for(const m of moldes)m.atualizar(t,dt,{quente:.76,certo:j.modo==='travessia'?1:0})
  }
}

function brinquedos(pai,f,M){
  const carros=[0,1,2,3].map(i=>por(pai,f.carrinho(i),0,0,0,.46))
  const materiais=['regua','ponte','salto','curva','looping','rampa']
  const lotes=materiais.map(tipo=>Array.from({length:13},()=>por(pai,f.pista(tipo),0,0,0)))
  const tabua=new T.BoxGeometry(86,1,94)
  for(let i=0;i<tabua.attributes.uv.count;i++){
    const uv=tabua.attributes.uv
    uv.setXY(i,uv.getX(i)*24,uv.getY(i)*30)
  }
  const mesa=malha(pai,tabua,M.tabua)
  const estacas=new T.InstancedMesh(new T.CylinderGeometry(.14,.28,1,10),metal(0xa56638),40)
  estacas.instanceMatrix.setUsage(T.StreamDrawUsage)
  estacas.frustumCulled=false;estacas.castShadow=true;pai.add(estacas)
  const apoio=new T.Object3D()
  const quente=aceso(new T.Color(2,.48,.12))
  const fundo=por(pai,new T.Group(),0,0,0)
  const parede=metal(0x53303b,.2)
  for(let i=0;i<36;i++){
    const a=PI*i/18
    malha(fundo,new T.CylinderGeometry(3,3.8,25,7),parede,31*sin(a),4,31*cos(a))
    malha(fundo,new T.CylinderGeometry(.18,.26,22,10),quente,27*sin(a),5,27*cos(a))
  }
  const fim=por(pai,new T.Group(),0,0,0)
  for(const s of [-1,1])malha(fim,new T.CylinderGeometry(.07,.1,2.1,10),quente,1.45*s,.98,0)
  for(let i=0;i<12;i++)for(let k=0;k<2;k++)
    malha(fim,new T.BoxGeometry(.24,.23,.06),(i+k)%2?parede:quente,(i-5.5)*.24,2.04-.23*k,0)
  const impulso=por(pai,new T.Group(),0,0,0)
  for(const s of [-1,1])malha(impulso,new T.BoxGeometry(.44,.02,.1),quente,s*.16,.018,0).rotation.y=-.66*s
  const ferramentas=Array.from({length:12},(_,i)=>{
    const g=por(pai,new T.Group(),0,0,0)
    if(i%3===0)por(g,f.valvula(),0,0,0,3.4)
    else if(i%3===1){
      malha(g,new T.CylinderGeometry(.51,.6,6,12),M.madeira,0,2.95,0)
      malha(g,new RoundedBoxGeometry(4,2,2,2,.18),metal(0x704450),0,5.75,0)
    }else{
      const roda=por(g,f.engrenagem(16),0,.22,0,5)
      roda.grupo.rotation.x=PI/2;roda.grupo.position.y=3.12
    }
    return g
  })
  const pos=new T.Vector3(),usadas=[]
  return (t,dt,j,heroi)=>{
    const r=j.rali,p=r.p,c=r.eu,q=ponto(p,c.s)
    mesa.position.set(-q.x,-.74,-q.z)
    fundo.position.set(-q.x,0,-q.z)
    const chegada=ponto(p,p.fim)
    fim.position.set(-chegada.x,chegada.y,-chegada.z)
    fim.visible=c.s>p.fim-28
    estacas.count=0;impulso.visible=false
    const perto=p.trechos.filter(b=>b.s>c.s-14&&b.s<c.s+36&&b.tipo!=='voo')
    usadas.length=6;usadas.fill(0)
    for(const b of perto){
      const k=materiais.indexOf(b.tipo),o=lotes[k][usadas[k]++].grupo
      o.position.set(-b.x,b.y-.14,-b.z);o.rotation.y=PI+b.a
      o.scale.x=b.lado
      if(b.tipo==='regua'&&b.s>c.s&&!impulso.visible){
        impulso.visible=true;impulso.position.set(-b.x,b.y,-b.z-2)
      }
      for(const s of [-.84,.84]){
        const h=b.y+.11
        apoio.position.set(-b.x+s,h/2-.24,-b.z-.035);apoio.scale.y=h
        apoio.updateMatrix();estacas.setMatrixAt(estacas.count++,apoio.matrix)
      }
    }
    estacas.instanceMatrix.needsUpdate=true
    lotes.forEach((l,k)=>l.forEach((p,i)=>p.grupo.visible=i<usadas[k]))
    const indice=Math.floor(q.z/8)
    ferramentas.forEach((g,i)=>{
      const z=(indice+((Math.floor(i/2)-indice%6+6)%6)-1)*8
      const x=p.trechos.find(o=>o.z>=z)?.x??q.x
      g.position.set(-x+(i%2?1:-1)*11.5,-.24,-z)
      g.rotation.y=sin(z)*1.25
    })
    carros.forEach((o,i)=>{
      const c=r.carros[i],v=ponto(p,c.s,c.faixa)
      o.grupo.visible=!c.concluiu&&Math.abs(c.s-r.eu.s)<29
      o.grupo.position.set(-v.x,v.y+.012,-v.z)
      o.grupo.rotation.set(-v.inclina,v.a+PI,0,'YXZ')
      o.atualizar(t,dt,{roda:-c.percurso*10,volante:sin(v.a),impulso:c.turbo?1:0})
    })
    const carro=carros[0]
    carro.assento.getWorldPosition(pos)
    heroi.modelo.position.copy(pos).add(new T.Vector3(0,-.105,0).applyQuaternion(carro.grupo.quaternion))
    heroi.modelo.quaternion.copy(carro.grupo.quaternion)
  }
}
export function criarForja(cena,M){
  const f=criarPecas(T,M),sala=new T.Group(),pista=new T.Group()
  cena.add(sala,pista)
  const atualizarSala=oficina(sala,f,M),correr=brinquedos(pista,f,M)
  const brasa=por(sala,f.brasa(),0,0,0)
  const anel=malha(sala,new T.RingGeometry(1.15,1.3,60).rotateX(-PI/2),aceso(0xff5634))
  const multidao=criarMultidao(sala,f.besouro,390),golpes=criarEfeitos(sala)
  const fascas=new T.BufferGeometry(),pts=[]
  for(let i=0;i<960;i++)pts.push(12*sin(i*84),i*3.436%10,12*cos(i*139))
  fascas.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  const cinzas=new T.Points(fascas,new T.PointsMaterial({color:0xffac49,size:.036,transparent:true,depthWrite:false}))
  cena.add(cinzas)
  return {f,get visiveis(){return multidao.visiveis},atualizar(t,dt,j,cam,heroi){
    pista.visible=j.modo==='corrida';sala.visible=!pista.visible
    if(pista.visible)correr(t,dt,j,heroi)
    else{
      atualizarSala(t,dt,j)
      const b=j.brasa,o=brasa.grupo,u=j.abertura
      o.visible=j.modo!=='oficina'&&j.modo!=='bancada'
      o.position.set(b.x*(1-u)-4*u,0,b.z*(1-u)-42*u)
      o.rotation.y=j.modo==='chegada'?-.31:u*.58
      brasa.atualizar(t,dt,{fase:b.fase,t:b.t/j.duracao,solto:u,pisadas:j.pisadas,
        calor:j.conforto?.calmo?.16:.68,foco:j.mov.pos})
      anel.visible=j.modo==='brasa'&&b.fase!=='sobe'
      if(anel.visible){
        anel.position.set(b.alvo.x,.045,b.alvo.z)
        anel.material.color.set(b.fase==='preso'?0x43ffba:0xff442a)
      }
      multidao.atualizar(t,j.batalha,j.mov.pos,cam,j.naArena&&!j.batalha.foco)
      golpes(dt,j.batalha,j.mov.pos,j.conforto)
    }
    cinzas.position.copy(heroi.modelo.position);cinzas.position.y=sin(t*.4)*1.2-1
    cinzas.rotation.y=t*.04
    cinzas.material.opacity=j.conforto?.calmo?.18:.82
    fascas.setDrawRange(0,Math.floor(pts.length/3*(j.conforto?.elementos??100)/100))
  }}
}

// Junta o Porto, as peças da festa, os guardiões, as ondas do cais e as lanternas do céu.
import * as T from 'three'
import {criarPecas} from './pecas.js'
import {criarPorto} from './porto.js'
import {criarGuardioes} from './guardioes.js'
import {sorte} from '../fase1/mata.js'
import {ILHAS,LANTERNAS,TOCO,CAIS,ESTACAS,GUARDIOES,FAROL,MESA,NO,PRAIA,RAPOSA,PESCA,MAR,altura,suave,limitar} from './plano.js'
const {sin,cos,PI}=Math,V=(x,y,z)=>new T.Vector3(x,y,z)
const sombra=o=>{o.traverse(m=>{if(m.isMesh&&!m.material.transparent){m.castShadow=true;m.receiveShadow=true}});return o}
export async function criarCenario(cena,M,renderer){
  const f=criarPecas(T,M),porto=await criarPorto(cena,M,renderer),g=new T.Group();cena.add(g)
  const por=(p,x,y,z,r=0,s=1)=>{p.grupo.position.set(x,y,z);p.grupo.rotation.y=r;p.grupo.scale.setScalar(s);g.add(sombra(p.grupo));return p}
  // ---- praça
  const lant=LANTERNAS.map(l=>por(f.lanterna(l.i),l.x,altura(l.x,l.z),l.z,Math.atan2(-l.x,-l.z)))
  const lugar=i=>{const a=i/8*2*PI+.2;return V(3.1*sin(a),TOCO.alto+.42,3.1*cos(a))}
  const reli=ILHAS.map((_,i)=>por(f.reliquia(i),0,0,0,0,1.25)),rp=ILHAS.map((_,i)=>lugar(i)),alvo=V()
  const festa=[por(f.mesaFesta(),-7.4,0,4.6,.9),por(f.banca(0),7.6,0,8.2,-2.5),por(f.banca(1),-4.6,0,12.4,2.75),por(f.banca(2),8.6,0,-7.6,-.85),por(f.caixotes(0),12.6,0,3.2,-1.2),por(f.caixotes(1),-13.4,0,2.4,1.1),por(f.caixotes(2),4.1,0,-17.6,.4)]
  const bandeiras=[];LANTERNAS.forEach((a,k)=>{const b=LANTERNAS[(k+1)%8];if(k===7||k===3)return;const d=Math.hypot(b.x-a.x,b.z-a.z);bandeiras.push(por(f.bandeirolas(d),a.x,2.75,a.z,-Math.atan2(b.z-a.z,b.x-a.x)))})
  const miudos=[...lant,...reli,...festa,...bandeiras].map(x=>x.grupo)
  // ---- cais
  for(let z=CAIS.z0+1,n=0;z>CAIS.z1-1;z-=6,n++){const q=f.troco();por(q,0,0,z-3,n%2?PI:0)}
  const entrada=por(f.entrada(),0,0,CAIS.z0+1.2),estacas=ESTACAS.map(e=>por(f.estaca(e.i),e.x,0,e.z,e.x<0?-PI/2:PI/2))
  const barcos=[[-17,-29,.6,0],[19.5,-31,-.9,1],[-24,-38,1.9,2],[30,-44,.3,0],[-31,-58,-.6,1],[12,-88,2.2,2]].map(([x,z,r,v])=>por(f.barquinho(v),x,MAR,z,r,1.15))
  // ---- ilhota
  const farol=por(f.farol(),FAROL.x,-.05,FAROL.z),mesa=por(f.mesaLente(),MESA.x,0,MESA.z-1.1),novelo=por(f.novelo(),NO.x+1.25,0,NO.z,-.6)
  const doCais=[...estacas,mesa].map(x=>x.grupo)
  // ---- o canto da memória, junto da raposa
  const memoria=[por(f.porta(),-14.2,altura(-14.2,-18.2)-.05,-18.2,.95),por(f.botas(),-12.4,altura(-12.4,-19.2),-19.2,PI+.3)]
  const boia=por(f.boia(),PESCA.x+.7,MAR,PESCA.z-3.4,0,1.3),biscoito=por(f.biscoito(),-9.1,altura(-9.1,-18.7)+.03,-18.7,.4,1.4)
  const guardioes=await criarGuardioes(cena,M)
  // Aros no chão: onde carregar em F.
  const aro=(r=.7,c=0xffe08a)=>{const m=new T.Mesh(new T.TorusGeometry(r,.035,8,56).rotateX(PI/2),new T.MeshBasicMaterial({color:c}));g.add(m);return m},chama=aro(.8),aponta=aro(.95,0xffffff)
  // ---- ondas que varrem o cais: um rolo de água com crista de espuma
  const cu={t:{value:0}},rolo=(()=>{
    const G=[],I=[],A=26,B=22;for(let i=0;i<=A;i++)for(let k=0;k<=B;k++)G.push(i/A,k/B,0);for(let i=0;i<A;i++)for(let k=0;k<B;k++){const a=i*(B+1)+k;I.push(a,a+B+1,a+1,a+1,a+B+1,a+B+2)}
    const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(G,3));q.setIndex(I);return q})()
  const ondas=Array.from({length:4},()=>{const u={t:cu.t,x:{value:0},alto:{value:0},lado:{value:1}},m=new T.Mesh(rolo,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:u,
    vertexShader:`uniform float t,x,alto,lado;varying vec2 q;varying float h;varying vec3 vv;void main(){q=position.xy;float b=pow(sin(q.x*3.14159),.6),s=alto*b,k=q.y;float sobe=smoothstep(0.,.72,k),cai=smoothstep(.74,1.,k);
      float y=1.95*s*(sobe*sobe*(1.-cai)+.55*cai*(1.-smoothstep(.9,1.,k)));y+=(.09*sin(q.x*17.+t*4.)+.06*sin(k*21.-t*7.))*s*sobe;
      float dx=mix(-5.4,0.,k/.74);if(k>.74)dx=.62*sin(cai*2.4)*s-.15*cai;
      vec3 p=vec3(x+lado*(dx+.25*sin(q.x*8.+t*3.)*s),${MAR.toFixed(2)}+y,(q.x-.5)*3.6);h=s;vec4 mv=modelViewMatrix*vec4(p,1.);vv=mv.xyz;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying vec2 q;varying float h;varying vec3 vv;uniform float t;float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    void main(){float n=n2(vec2(q.x*16.,q.y*9.-t*5.))*.6+n2(vec2(q.x*37.,q.y*19.-t*8.))*.4;vec3 N=normalize(cross(dFdx(vv),dFdy(vv)));N*=sign(N.z);float br=pow(1.-max(N.z,0.),3.),lua=max(dot(N,normalize(vec3(-.35,.8,.45))),0.);
      vec3 c=mix(vec3(.004,.022,.045),vec3(.018,.12,.16),smoothstep(.2,.8,q.y))*(.45+lua)+vec3(.05,.09,.15)*br;float e=smoothstep(.55,.80,n*.8+smoothstep(.52,.86,q.y)*.36);c=mix(c,vec3(.20,.29,.40)*(.3+.75*lua),e);
      gl_FragColor=vec4(c,(.86+.12*e)*smoothstep(0.,.12,q.x)*smoothstep(1.,.88,q.x)*smoothstep(0.,.30,q.y)*smoothstep(.02,.25,h));}`}));m.frustumCulled=false;m.renderOrder=3;g.add(m)
    const aviso=new T.Mesh(new T.PlaneGeometry(5.2,2.4).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x4a90b8,transparent:true,opacity:.3,depthWrite:false}));aviso.position.y=.05;g.add(aviso);return {m,u,aviso}})
  const NP=260,gp=new Float32Array(NP*3),gv=Array.from({length:NP},()=>({v:V(),a:9})),pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(gp,3).setUsage(T.DynamicDrawUsage))
  const gotas=new T.Points(pg,new T.PointsMaterial({color:0xcfefff,size:.075,transparent:true,opacity:.85,depthWrite:false}));gotas.frustumCulled=false;g.add(gotas);let gi=0
  const pinga=(x,y,z,n,s=3)=>{for(let i=0;i<n;i++){const k=gi++%NP,q=gv[k];gp.set([x+(Math.random()-.5)*1.4,y,z+(Math.random()-.5)*1.4],k*3);q.v.set((Math.random()-.5)*s,s*(.5+Math.random()*.7),(Math.random()-.5)*s);q.a=0}}
  // ---- lanternas de papel que sobem: 14 por guardião livre, e as outras no final
  const papel=f.lanternaPapel(),NL=300,R=sorte(88),fase=new Float32Array(NL).map(()=>R()),ob=new T.Object3D()
  const ceu=papel.geometrias.map((q,i)=>{const h=q.clone();h.setAttribute('aFase',new T.InstancedBufferAttribute(fase,1));const m=papel.materiais[i];if(m.emissive&&!i){m.emissive.set(0xff9a3c);m.emissiveIntensity=1.35}const x=new T.InstancedMesh(h,m,NL);x.instanceMatrix.setUsage(T.DynamicDrawUsage);x.frustumCulled=false;x.count=0;g.add(x);return x})
  const voo=Array.from({length:NL},(_,i)=>{const de=i<112?i/14|0:-1,a=R()*2*PI,r=3+R()*24;return {de,o:de>=0?V(GUARDIOES[de].x*(.75+.5*R()),1,GUARDIOES[de].z+(R()-.5)*7):V((R()-.5)*76,R()*2-1,-20-R()*52),atraso:de>=0?R()*3.2:R()*9,v:.75+R()*.75,l:(R()-.5)*.35,t:null}})
  const amb=voo.length,corLuz=ILHAS.map(i=>new T.Color(i.cor))
  // Poucas luzes de verdade, que saltam para o que está mais perto.
  const NPL=5,pontos=Array.from({length:NPL},()=>{const l=new T.PointLight(0xffb060,0,13,1.7);cena.add(l);return l}),fontes=[]
  const luz=LANTERNAS.map(()=>0),soltas=ILHAS.map(()=>9),quente=new T.Color(0xffa04a),lente=new T.Color(1,.82,.5),mao=V();let farolLuz=0,abre=0,erroI=-1
  return {porto,guardioes,festa,get farol(){return farolLuz},luz,atualizar(t,dt,j,cam,heroi){
    const p=j.mov.pos,m=j.modo,noite=!['praca'].includes(m),depois=j.acendeu||['rede','volta','gesto','fim'].includes(m),cheia=m!=='praca'
    // lanternas e relíquias
    lant.forEach((l,i)=>{
      const on=j.luzes[i]||cheia,q=LANTERNAS[i],d=Math.hypot(p.x-q.x,p.z-q.z);luz[i]+=((on?1:0)-luz[i])*(1-Math.exp(-dt*2.4))
      l.atualizar(t,dt,{luz:luz[i],perto:m==='praca'&&!on?suave((3.2-d)/1.6):0,erro:j.errada?.i===i?1-j.errada.t:0})
    })
    reli.forEach((r,i)=>{
      const naMao=m==='praca'&&j.mao===i,on=j.luzes[i]||cheia,q=LANTERNAS[i]
      if(naMao){const a=j.mov.angulo;alvo.set(p.x+.62*cos(a)+.25*sin(a),p.y+1.42+.06*sin(t*2.2),p.z-.62*sin(a)+.25*cos(a))}
      else if(on)alvo.set(q.x*.93,altura(q.x,q.z)+1.0,q.z*.93);else alvo.copy(lugar(i)).y+=.05*sin(t*1.4+i)
      rp[i].lerp(alvo,1-Math.exp(-dt*(naMao?6:3)));const n=r.grupo;n.position.copy(rp[i]);const s=naMao?1.0:on?.9:1.2;n.scale.setScalar(n.scale.x+(s-n.scale.x)*(1-Math.exp(-dt*4)));n.rotation.y=naMao?t*.9:i+.25*sin(t*.6+i);r.atualizar(t,dt,{})
    })
    // aros: a dica mostra a lanterna certa; os outros marcam as mesas
    const a=j.aponta;aponta.visible=m==='praca'&&a>=0;if(aponta.visible){const q=LANTERNAS[a];aponta.position.set(q.x,altura(q.x,q.z)+.08,q.z);aponta.material.color.copy(corLuz[a]);aponta.scale.setScalar(1+.12*sin(t*4))}
    const e=m==='rede'&&j.rede.i<8?ESTACAS[j.rede.i]:null,onde=m==='farol'?(!j.acendeu?MESA:j.no?NO:null):e?{x:e.x*.42,z:e.z}:m==='gesto'&&!j.escolha?PESCA:m==='volta'&&j.sentada?{x:RAPOSA.x+.9,z:RAPOSA.z+1}:null
    chama.visible=!!onde&&!(e&&j.rede.fase==='segura');if(onde){chama.position.set(onde.x,Math.max(.07,altura(onde.x,onde.z)+.06),onde.z);if(e)chama.position.y=.07;chama.scale.setScalar(1+.08*sin(t*3))}
    // Longe da praça ninguém vê as peças pequenas da festa.
    const pertoDaPraca=p.z>-44||m==='fim';for(const x of miudos)x.visible=pertoDaPraca;for(const x of doCais)x.visible=p.z<-3||m==='fim'
    festa.forEach(x=>x.atualizar(t,dt,{}));bandeiras.forEach(x=>x.atualizar(t,dt,{}))
    abre+=((j.mao===-1||cheia?1:0)-abre)*(1-Math.exp(-dt*2));entrada.atualizar(t,dt,{aberto:abre})
    estacas.forEach((x,i)=>{const r=j.rede,seg=m==='rede'&&r.i===i&&r.fase==='segura';x.atualizar(t,dt,{tensao:r.feitos[i]?0:seg?.7:.3,puxa:seg?r.pulso:0,solto:r.feitos[i]?1:0})})
    barcos.forEach((b,i)=>{b.atualizar(t,dt,{});b.grupo.position.y=MAR+.06*sin(t*.9+i*2);b.grupo.rotation.z=.04*sin(t*.8+i)})
    farolLuz+=((depois?1:0)-farolLuz)*(1-Math.exp(-dt*.9));farol.atualizar(t,dt,{luz:farolLuz});mesa.atualizar(t,dt,{junta:depois?1:.25+.1*sin(t)});novelo.atualizar(t,dt,{solto:['rede','volta','gesto','fim'].includes(m)?1:0});novelo.grupo.visible=j.no&&m==='farol'
    memoria.forEach(x=>x.atualizar(t,dt,{}));boia.atualizar(t,dt,{luz:.6+.4*sin(t*1.3)});biscoito.atualizar(t,dt,{})
    const pes=j.pesca?.fase;boia.grupo.position.y=MAR+.04*sin(t*1.7)-(pes==='morde'?.22+.1*sin(t*16):0);biscoito.grupo.visible=m==='gesto'||m==='fim'
    // ondas do cais
    cu.t.value=t;ondas.forEach((o,k)=>{
      const w=m==='cais'?j.ondas.filter(x=>x.t>0||x.fase==='passa')[k]:null;o.m.visible=o.aviso.visible=!!w;if(!w)return
      const aviso=w.fase==='aviso',u=limitar(w.t/(aviso?1.16:.7),0,1.3);o.m.position.z=o.aviso.position.z=w.z;o.u.lado.value=w.lado;o.u.alto.value=aviso?.25+.55*u:1.05-.25*u
      o.u.x.value=w.lado*(aviso?-5.2+1.4*u:-3.8+8.4*u);o.aviso.visible=aviso;o.aviso.material.opacity=.14+.20*u+.08*sin(t*12);if(!aviso&&dt>0&&Math.random()<.7)pinga(o.u.x.value,.6,w.z,3,2.6)
    })
    if(j.eventos.includes('molhou'))pinga(p.x,.5,p.z,46,3.6);if(j.eventos.includes('peixe'))pinga(PESCA.x,MAR+.2,PESCA.z-3,40,4)
    for(let i=0;i<NP;i++){const q=gv[i];if(q.a>1.4){gp[i*3+1]=-99;continue}q.a+=dt;q.v.y-=9*dt;gp[i*3]+=q.v.x*dt;gp[i*3+1]+=q.v.y*dt;gp[i*3+2]+=q.v.z*dt}pg.attributes.position.needsUpdate=true
    guardioes.atualizar(t,dt,j)
    // céu
    let n=0;papel.atualizar(t,dt);const fim=m==='fim'
    for(const l of voo){
      const vai=l.de>=0?j.rede.feitos[l.de]:fim;if(!vai){l.t=null;continue}
      l.t??=-l.atraso-.001;if(l.t<0){l.t=Math.min(0,l.t+dt);if(l.t>=0)l.t=.001;else continue}else l.t+=dt
      const s=l.t,y=l.o.y+l.v*s*(1+.012*s);if(y>95){l.t=.001}
      ob.position.set(l.o.x+l.l*s+.5*sin(s*.4+l.v*9),y,l.o.z+(l.l*.6-.12)*s+.4*cos(s*.33+l.v*7));ob.scale.setScalar(2.1*suave(s*1.4));ob.rotation.y=s*.2+l.v*6;ob.updateMatrix();for(const x of ceu)x.setMatrixAt(n,ob.matrix);n++
    }
    for(const x of ceu){x.count=n;x.instanceMatrix.needsUpdate=true}
    // luzes de verdade e reflexos na água
    fontes.length=0;const F=(pos,cor,forca,alc=11)=>fontes.push({pos,cor,forca,alc,d:pos.distanceTo(heroi?.modelo.position??p)})
    lant.forEach((_,i)=>{if(luz[i]>.02)F(V(LANTERNAS[i].x*.94,2.35,LANTERNAS[i].z*.94),corLuz[i],luz[i]*24)})
    if(noite||j.luzes.filter(Boolean).length>1)for(const l of porto.luzes)F(l.p,quente,5)
    if(m!=='praca')barcos.forEach(b=>F(V(b.grupo.position.x,1.1,b.grupo.position.z),quente,6))
    if(farolLuz>.02&&m==='farol')F(V(0,4.2,-73),lente,14*farolLuz)
    ESTACAS.forEach((q,i)=>{if(j.rede.feitos[i])F(V(q.x*2.3,2.4,q.z),corLuz[i],12);else if(e&&i===j.rede.i)F(guardioes.mao(i,mao).clone().setY(3.4).multiply(V(.72,1,1)),corLuz[i],16+14*j.rede.pulso,14)})
    if(['volta','gesto','fim'].includes(m))F(V(-8.6,2.3,-17.2),quente,6)
    fontes.sort((x,y)=>x.d-y.d);pontos.forEach((l,i)=>{const q=fontes[i];if(!q){l.intensity=0;return}l.position.copy(q.pos);l.color.copy(q.cor);l.intensity=q.forca;l.distance=q.alc})
    const agua=fontes.filter(q=>q.pos.z<-9||q.pos.z<4&&Math.abs(q.pos.x)<12).slice(0,10).map(q=>({pos:q.pos,cor:q.cor,forca:q.forca*.11}));if(farolLuz>.02)agua.push({pos:V(0,14.6,-81),cor:lente,forca:farolLuz*2.4})
    porto.atualizar(t,dt,cam,agua)
  }}
}

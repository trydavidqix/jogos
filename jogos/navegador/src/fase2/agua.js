import { altura, CASCATA, COSTA, FENDA, LAGOA, larguraRiacho, MAR, naLagoa, NENUFARES,
  nivelRiacho, PEDRAS, perto, PLANALTO, RIACHO, ribeiro, suave } from './plano.js'

const { abs, sin, cos, max, min, floor, PI, hypot } = Math
const borda = PLANALTO.z-1
const alto = CASCATA.topo-.25

function sorteio() {
  let s=741
  return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
}

// Quatro escalas de ruído contínuo. O deslocamento da luz usa os dois canais
// independentes, sem arquivos externos e sem ler a imagem do quadro anterior.
function ondas(T,sorte) {
  const lado=256, pixels=new Uint8Array(lado*lado*4)
  for (let canal=0;canal<4;canal++) {
    const campo=new Float32Array(lado*lado)
    for (let n=8;n<=64;n*=2) {
      const a=Float32Array.from({length:n*n},sorte)
      for (let j=0;j<lado;j++) {
        const y=j*n/lado,b=floor(y),v=suave(0,1,y-b)
        for (let i=0;i<lado;i++) {
          const x=i*n/lado,h=floor(x),u=suave(0,1,x-h),k=(h+1)%n
          const c=b*n,d=(b+1)%n*n
          const p=a[c+h]*(1-u)+a[c+k]*u,q=a[d+h]*(1-u)+a[d+k]*u
          campo[j*lado+i]+=(p*(1-v)+q*v)*Math.pow(8/n,.72)
        }
      }
    }
    campo.forEach((v,i)=>{pixels[4*i+canal]=min(255,max(0,128+(v-1.09)*161))})
  }
  const tex=new T.DataTexture(pixels,lado,lado)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return tex
}

const fim = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`
const vertice = `
#include <fog_pars_vertex>
attribute vec4 leito;
varying vec4 vLeito;
varying vec3 mundo;
uniform float t;
void main(){
  vLeito=leito;
  mundo=position;
  float mar=1.-leito.w;
  vec2 p=position.xz;
  float ondulacao=.032*sin(p.x*1.6+p.y*.41-t*1.2)+.016*sin(p.y*3.1-p.x*2.7+t*1.5);
  mundo.y+=ondulacao*mar*smoothstep(.04,1.,leito.z);
  vec4 mvPosition=modelViewMatrix*vec4(mundo,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`

const superficie = `
#include <fog_pars_fragment>
varying vec3 mundo;
varying vec4 vLeito;
uniform float t;
uniform vec3 luz, quente, sombra;
uniform sampler2D ruido;
uniform vec2 pocao;
uniform vec4 lago;
uniform vec3 folhas[${NENUFARES.length}];
uniform vec3 pedras[${PEDRAS.length}];
void main(){
  vec2 p=mundo.xz;
  float h=vLeito.z;
  if(h<-.015 || (mundo.y>6. && cameraPosition.y<mundo.y)) discard;
  float rio=vLeito.w;
  vec2 v=mix(vec2(.26,.06),vLeito.xy*.63,rio);
  float laguna=1.-smoothstep(.85,1.12,length((p-lago.xy)/lago.zw));
  float corredeira=1.-step(-.4,mundo.y);
  float agito=1.-smoothstep(.4,4.,distance(p,pocao));
  float d=100.;
  for(int i=0;i<${PEDRAS.length};i++){
    vec3 a=pedras[i];
    d=min(d,distance(a.xy,p)-a.z);
  }
  float pedra=1.-smoothstep(.04,.75,abs(d));
  // Dois ciclos sobrepostos evitam esticar a textura nas curvas do riacho.
  float fase=fract(t*.29), outra=fract(fase+.5);
  vec2 uv=p*mix(vec2(.107,.215),vec2(.31),rio);
  vec4 a=mix(texture2D(ruido,uv-v*fase),texture2D(ruido,uv-v*outra),abs(2.*fase-1.));
  vec4 b=texture2D(ruido,p*vec2(.92,1.56)-t*vec2(.085,.045)+a.rb*.08);
  vec4 c=texture2D(ruido,p*vec2(.37,.52)+t*vec2(.08,-.06)+a.ga*.062);
  float fino=texture2D(ruido,p*vec2(2.4,3.8)+b.ra*.15-t*.14*v).r;
  float espuma=a.b*.36+b.a*.26+c.g*.22+fino*.16;
  vec2 r=(a.rg-.5)*.24+(b.rg-.5)*.13+(c.rb-.5)*.12;
  r+=.085*(fino-.5);
  r*=(.82+agito*1.65+pedra*.65+corredeira*.62)*(1.-.6*laguna);
  float anel=0.;
  if (laguna>.0) {
    for(int i=0;i<${NENUFARES.length};i++){
      vec2 q=p-folhas[i].xy;
      float raio=length(q)-folhas[i].z;
      float crista=sin(raio*26.-t*3.4+float(i));
      float pulso=(1.-smoothstep(.0,.68,abs(raio)))*laguna;
      r+=q*.015*crista*pulso;
      anel+=pulso*max(0.,crista);
    }
  }
  vec3 N=normalize(vec3(r.x,1.,r.y)),V=normalize(cameraPosition-mundo);
  vec3 R=reflect(-V,N);
  float f=pow(1.-clamp(dot(N,V),0.,1.),3.);
  float poente=pow(max(0.,dot(normalize(vec3(R.x,.01,R.z)),normalize(vec3(luz.x,.01,luz.z)))),5.);
  vec3 horizonte=mix(vec3(.48,.57,.65),quente*1.28,poente);
  vec3 ceu=mix(horizonte,vec3(.11,.24,.34),smoothstep(.02,.82,abs(R.y)));
  vec3 copa=mix(vec3(.034,.083,.061),sombra*.32,smoothstep(.27,.67,a.a));
  ceu=mix(ceu,mix(copa*.8,ceu*.55,smoothstep(.56,.86,a.g+.20*R.y)),rio);
  // A linha de árvores refletida se desfaz nos círculos em torno das folhas.
  if(laguna>0.) {
    vec2 arco=R.xz/max(.07,abs(R.y)+.11);
    vec4 mata=texture2D(ruido,p*.028+arco*.26+r*.21);
    float dossel=smoothstep(.22,.6,mata.g*.74+mata.r*.42-R.y*.43);
    float frestas=1.-smoothstep(.06,.27,abs(mata.a-.49));
    vec3 outono=mix(vec3(.016,.043,.039),quente*.36,mata.b*frestas);
    ceu=mix(ceu,mix(horizonte*.78,outono,dossel),laguna*.88);
  }
  vec3 raso=mix(vec3(.076,.224,.205),vec3(.050,.070,.046),rio);
  vec3 fundo=mix(vec3(.024,.077,.135),vec3(.010,.024,.022),rio);
  float absorcao=1.-exp(-max(0.,h)*mix(.96,3.8,rio));
  vec3 cor=mix(raso,fundo,absorcao);
  cor=mix(cor,ceu,mix(.12+.81*f,.05+.62*f,rio));
  float brilho=max(0.,dot(normalize(luz+V),N));
  float flash=pow(brilho,890.)*3.6+pow(brilho,83.)*.33;
  cor+=quente*(flash*(1.-.56*rio)+.18*poente*f);
  cor=mix(cor,cor*vec3(.64,.9,1.15)+vec3(.006,.024,.026),laguna*.75);
  cor+=anel*vec3(.082,.079,.065)+laguna*quente*.074*poente;
  float faixas=sin(p.x*.65+p.y*.34+t*.6+4.*c.r);
  cor+=rio*vec3(.031,.044,.023)*smoothstep(.5,.99,faixas)*(1.-f);
  // Pequenas franjas interrompidas, com pulsos que avançam até a areia.
  float onda=sin(h*23.-t*2.3+4.*espuma);
  float praia=1.-smoothstep(.01,max(.025,.17+.14*onda+.24*(espuma-.5)),h);
  float orla=(1.-smoothstep(.04,.32,abs(d)+.25*(a.b-.5)));
  float rendas=smoothstep(.47,.67,espuma+.024*sin(61.*h-t*4.));
  float bruma=clamp((mix(.15,0.,rio)+1.35*rendas)*max(praia*mix(1.,.55,rio),orla*.88)+
    (pedra+.05*rio)*rendas*.26+agito*(.29+1.75*rendas),0.,1.);
  cor=mix(cor,vec3(.85,.96,.93)*(.69+.42*b.b),bruma);
  float alpha=mix(.19,mix(.98,.65,rio),absorcao);
  alpha=mix(alpha,1.,clamp(bruma+f+flash+.23*laguna*absorcao,0.,1.));
  if(corredeira>.5){
    float margem=1.-smoothstep(.04,.65,h);
    vec2 curva=texture2D(ruido,p*.15-t*.022).rg-.5;
    vec2 corrente=vec2(p.x*.83,p.y*.23-t*.58)+curva*.27;
    float veios=texture2D(ruido,corrente+a.rg*.08).r;
    float rapida=smoothstep(.48,.83,veios*.78+espuma*.22+.28*margem);
    float filetes=smoothstep(.44,.77,texture2D(ruido,corrente*vec2(4.,2.)).g);
    cor=mix(vec3(.003,.024,.044),vec3(.02,.23,.27),veios*veios);
    cor+=vec3(.47,.81,.81)*(rapida*(.27+filetes)+.32*margem);
    alpha=.94;
  }
  gl_FragColor=vec4(cor,alpha);
`+fim

function malha(T,pos,atributos,indices) {
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('leito',new T.Float32BufferAttribute(atributos,4))
  geo.setIndex(indices)
  return geo
}

function espelho(T) {
  const pos=[],dados=[],indices=[]
  // Uma única superfície contínua na junção do riacho e da lagoa.
  const eixos=(a,b)=>Array.from({length:Math.round((b-a)*3)+1},(_,i)=>a+i/3)
  const xs=[-500,-240,-120,-80,-66,-62,-58,-56,-54,...eixos(-52,28)]
  const zs=[-480,-230,-125,-92,...eixos(-78,64),70,81,125,230,480]
  let acima=[]
  for(const z of zs) {
    const linha=[]
    for(const x of xs) {
      const costa=x<COSTA+14
      const fenda=x>FENDA.x0-1 && x<FENDA.x1+1 && z<-50
      const altoRio=z<=borda && abs(x-ribeiro(z))<CASCATA.largura && z>=-78
      if(!costa && !altoRio && !fenda && (z<=borda || z>14 || x>18)) {linha.push(null);continue}
      const solo=x<-59 || abs(z)>78 ? -3 : altura(x,z)
      let y=MAR,rio=0,dx=0,dz=1,h=y-solo
      if(fenda) {
        y=FENDA.agua;h=y-solo;rio=1;dz=3
      } else if(altoRio) {
        const centro=ribeiro(z)
        y=alto;rio=1
        dx=ribeiro(z+.5)-ribeiro(z-.5)
        h=min(alto-(solo<9?alto-.4:solo),CASCATA.largura*.46-abs(x-centro))
      } else if(z>borda && z<14 && x>COSTA-3) {
        const {t,d}=perto(RIACHO,x,z)
        const lagoa=suave(1.13,.91,naLagoa(x,z))
        if(d<larguraRiacho(t)+1.4 || lagoa>0) {
          const k=min(RIACHO.length-2,floor(t*(RIACHO.length-1)))
          dx=RIACHO[k+1][0]-RIACHO[k][0]
          dz=RIACHO[k+1][1]-RIACHO[k][1]
          const l=hypot(dx,dz)
          dx/=l;dz/=l
          rio=suave(COSTA-2,COSTA+10,x)
          y=nivelRiacho(t)*(1-lagoa)+LAGOA.nivel*lagoa
          dx*=1-.88*lagoa
          dz*=1-.88*lagoa
          h=y-solo
        }
      }
      linha.push({x,y,z,dx,dz,h,rio})
    }
    const indice=p=>{
      if(p.i==null){
        p.i=pos.length/3
        pos.push(p.x,p.y,p.z)
        dados.push(p.dx,p.dz,p.h,p.rio)
      }
      return p.i
    }
    for (let i=1;i<xs.length;i++) {
      const a=acima[i-1],b=acima[i],c=linha[i-1],d=linha[i]
      if (!a||!b||!c||!d||max(a.h,b.h,c.h,d.h)<-.015 || max(a.y,b.y,c.y,d.y)-min(a.y,b.y,c.y,d.y)>1) continue
      indices.push(indice(a),indice(c),indice(b),indice(b),indice(c),indice(d))
    }
    acima=linha
  }
  return malha(T,pos,dados,indices)
}

function seixos(T,sorte) {
  const base=new T.IcosahedronGeometry(1,0)
  const lote=new T.InstancedMesh(base,new T.MeshStandardMaterial({roughness:.78,flatShading:true}),2790)
  const pedra=new T.Object3D(),cor=new T.Color()
  let n=0
  for (let i=0;i<5500 && n<lote.count;i++) {
    const k=i<750?0:floor(sorte()*(RIACHO.length-1)),u=i<750?sorte()*.46:sorte()
    const [x0,z0]=RIACHO[k], [x1,z1]=RIACHO[k+1]
    const x=x0+(x1-x0)*u+(sorte()-.5)*6.7,z=z0+(z1-z0)*u+(sorte()-.5)*6.7
    const r=perto(RIACHO,x,z),y=altura(x,z),h=nivelRiacho(r.t)-y
    if (r.d>larguraRiacho(r.t)+.85 || h<-.13 || x<COSTA || z<borda) continue
    const s=.032+.13*sorte()**2
    pedra.position.set(x,y-.009,z)
    pedra.scale.set(s,s*(.33+.36*sorte()),s*(.55+sorte()*.67))
    pedra.rotation.set(sorte()*.6,sorte()*PI,sorte()*.4)
    pedra.updateMatrix()
    lote.setMatrixAt(n,pedra.matrix)
    cor.setHex([0x687775,0x806956,0xb7a286,0x474f50,0x918466][i%5]).multiplyScalar(.65+.53*sorte())
    lote.setColorAt(n++,cor)
  }
  lote.count=n
  lote.receiveShadow=true
  return lote
}

function cortina(T) {
  const pos=[],dados=[],indices=[]
  for(let j=0;j<=32;j++)for(let i=0;i<=64;i++){
    const u=i/64,s=j/32,k=pos.length/3
    const x=CASCATA.x+(u-.5)*CASCATA.largura*(.88+.12*s)+.06*sin(u*39+s*4)
    const y=alto+.008-(alto-nivelRiacho(0)+.1)*s*s
    const z=borda-.55+2.56*s+(.06+.16*s)*sin(23*u)+.05*cos(54*u)
    pos.push(x,y,z)
    dados.push(u,s*s,s,1)
    if(i&&j)indices.push(k-66,k-65,k,k-66,k,k-1)
  }
  return malha(T,pos,dados,indices)
}

const veu = `
#include <fog_pars_fragment>
varying vec3 mundo;
varying vec4 vLeito;
uniform float t;
uniform sampler2D ruido;
uniform vec3 quente, sombra;
void main(){
  vec2 p=vLeito.xy;
  float v=vLeito.z;
  vec4 a=texture2D(ruido,vec2(p.x*3.3,v*.72-t*.45));
  vec4 b=texture2D(ruido,vec2(p.x*9.+a.r*.065,v*1.35-t*.97));
  vec4 c=texture2D(ruido,vec2(p.x*1.1,v*.42-t*.14));
  float fita=a.g*.48+b.r*.28+c.b*.24;
  float nevoa=smoothstep(.72,1.,v);
  float beira=min(p.x,1.-p.x),rasgo=texture2D(ruido,vec2(p.x*2.1+7.,v*.9-t*.5)).g;
  float molhado=smoothstep(.0,.05,beira)*smoothstep(.0,.16,beira+.05-.24*rasgo*(1.-.6*v));
  float luz=smoothstep(.31,.77,fita+.12*nevoa);
  float fino=texture2D(ruido,vec2(p.x*21.+a.g*.3,v*2.9-t*1.76)).r;
  float fio=smoothstep(.53,.79,b.a*.5+fino*.5)*.51;
  vec3 cor=mix(vec3(.044,.145,.16)+sombra*.21,vec3(.85,1.,1.04),luz);
  cor+=quente*(fio+.3*(1.-p.x))*luz;
  float opacidade=molhado*clamp(.37+.64*luz+nevoa*.22+.28*fino-.32*c.g,0.,1.);
  // De dentro da gruta a contraluz é fria. Preserve a leitura das pedras
  // quando o jogador passa entre a câmera e o véu.
  float dentro=1.-smoothstep(-43.,-41.,cameraPosition.z);
  float perto=1.-smoothstep(.25,2.4,abs(cameraPosition.z-mundo.z));
  cor=mix(cor,cor*vec3(.55,.82,.97)+vec3(.01,.08,.1),dentro);
  opacidade*=1.-.64*perto;
  gl_FragColor=vec4(cor,opacidade);
`+fim

function borrifo(T,sorte,uniforms) {
  const geo=new T.BufferGeometry(),pos=[],amostra=[]
  for(let i=0;i<640;i++){
    const x=CASCATA.x+(sorte()-.5)*CASCATA.largura*.87
    pos.push(x,nivelRiacho(0)+.03,CASCATA.z+1.32+(sorte()-.5)*.8)
    amostra.push(sorte(),sorte(),sorte(),i<86?1:0)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('semente',new T.Float32BufferAttribute(amostra,4))
  geo.computeBoundingSphere()
  geo.boundingSphere.radius+=4
  return new T.Points(geo,new T.ShaderMaterial({
    uniforms,fog:true,transparent:true,depthWrite:false,
    vertexShader:`
      #include <fog_pars_vertex>
      uniform float t;
      attribute vec4 semente;
      varying float intensidade, bruma;
      void main(){
        bruma=semente.w;
        float f=fract(semente.x+t*(1.9-.83*semente.y)*(1.-bruma*.65));
        vec3 p=position;
        p.x+=(semente.z-.5)*f*2.7;
        p.z+=f*(.5+semente.y*1.6);
        p.y+=mix(4.*f*(1.-f)*(.18+semente.y*.68),f*1.7,bruma);
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;
        gl_PointSize=clamp(mix(12.+semente.z*12.,380.+f*480.,bruma)/max(1.,-mvPosition.z),1.,200.);
        intensidade=sin(f*3.14159)*mix(.83,.084,bruma);
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      varying float intensidade,bruma;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float a=(1.-smoothstep(.01,.99,r))*intensidade;
        gl_FragColor=vec4(mix(vec3(1.45,1.56,1.6),vec3(.75,.9,.98),bruma),a);
    `+fim
  }))
}

export function criarAgua(T,{sol,corSol,corSombra}={}) {
  const grupo=new T.Group(),sorte=sorteio()
  const luz=new T.Vector3(-1,.29,-.13)
  if(sol?.position || sol?.isVector3) luz.copy(sol.position??sol)
  luz.normalize()
  const uniforms={
    ...T.UniformsUtils.clone(T.UniformsLib.fog),
    t:{value:0},ruido:{value:ondas(T,sorte)},luz:{value:luz},
    quente:{value:new T.Color(corSol??0xffc478)},sombra:{value:new T.Color(corSombra??0x547198)},
    lago:{value:new T.Vector4(LAGOA.x,LAGOA.z,LAGOA.rx,LAGOA.rz)},
    folhas:{value:NENUFARES.map(a=>new T.Vector3(a.x,a.z,a.r))},
    pedras:{value:PEDRAS.map(a=>new T.Vector3(a.x,a.z,a.r))},
    pocao:{value:new T.Vector2(CASCATA.x,CASCATA.z+1.32)}
  }
  const material=fragmentShader=>new T.ShaderMaterial({
    uniforms,fog:true,vertexShader:vertice,fragmentShader,transparent:true,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  })
  const mar=new T.Mesh(espelho(T),material(superficie))
  const queda=new T.Mesh(cortina(T),material(veu))
  const gotas=borrifo(T,sorte,uniforms)
  mar.renderOrder=1;queda.renderOrder=2;gotas.renderOrder=3
  grupo.add(seixos(T,sorte),mar,queda,gotas)
  return {grupo,atualizar(t,camera){uniforms.t.value=t}}
}

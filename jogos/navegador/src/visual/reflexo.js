import * as T from 'three'

// Reflete a câmera no plano y=0. O recorte oblíquo elimina o terreno submerso
// sem precisar modificar o material de cada objeto da cena.
export function espelhar(camera,virtual){
  const pos=camera.position
  virtual.copy(camera,false)
  virtual.layers.set(0)
  virtual.position.y=-pos.y
  const frente=camera.getWorldDirection(new T.Vector3())
  frente.y*=-1
  virtual.up.set(0,1,0).applyQuaternion(camera.quaternion)
  virtual.up.y*=-1
  virtual.lookAt(frente.add(virtual.position))
  virtual.updateMatrixWorld()
  const plano=new T.Plane(new T.Vector3(0,1,0),.015).applyMatrix4(virtual.matrixWorldInverse)
  const c=new T.Vector4(...plano.normal.toArray(),plano.constant)
  const canto=new T.Vector4(Math.sign(c.x),Math.sign(c.y),1,1).applyMatrix4(camera.projectionMatrixInverse)
  const d=c.dot(canto)
  if(d<.0001)return false
  c.multiplyScalar(2/d)
  const m=virtual.projectionMatrix.elements
  m[2]=c.x;m[6]=c.y;m[10]=c.z+1;m[14]=c.w
  virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert()
  return true
}

export function criarReflexo(){
  const virtual=new T.PerspectiveCamera()
  const alvo=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType})
  const uniformes={reflexo:{value:alvo.texture},projecao:{value:new T.Matrix4()},intensidade:{value:0}}
  let anteriorMs=-Infinity
  function refletir(renderer,cena,camera,sol,ativo){
    // Reprojetar o último espelho enquanto a lente estiver quase parada.
    // Perto da água e em curvas rápidas, atualizar em todos os quadros.
    const agora=performance.now()
    if(ativo && uniformes.intensidade.value && camera.position.y>1.1 && agora-anteriorMs<46 &&
      Math.hypot(camera.position.x-virtual.position.x,camera.position.y+virtual.position.y,camera.position.z-virtual.position.z)<.14 &&
      Math.abs(camera.fov-virtual.fov)<.2 && camera.aspect===virtual.aspect)return
    uniformes.intensidade.value=0
    if(!ativo||camera.position.y<=.08||!renderer.extensions.has('EXT_color_buffer_float'))return
    if(!espelhar(camera,virtual))return
    const h=Math.max(1,Math.min(900,Math.round(renderer.domElement.height*.59)))
    alvo.setSize(Math.max(1,Math.min(1728,Math.round(h*camera.aspect))),h)
    uniformes.projecao.value.multiplyMatrices(virtual.projectionMatrix,virtual.matrixWorldInverse)
    const anterior=renderer.getRenderTarget(),sombras=renderer.shadowMap.autoUpdate
    // O reflexo pode aproveitar a sombra do último quadro.
    if(sol.shadow.map)renderer.shadowMap.autoUpdate=false
    try{
      renderer.setRenderTarget(alvo)
      renderer.render(cena,virtual)
      anteriorMs=agora
      uniformes.intensidade.value=1
    }finally{
      renderer.setRenderTarget(anterior)
      renderer.shadowMap.autoUpdate=sombras
    }
  }
  return {uniformes,refletir}
}

export const superficieAgua=`
varying vec3 p;
uniform float tempo,intensidade,passo;
uniform sampler2D fundo,reflexo;
uniform mat4 projecao;
uniform vec4 isca,grade;
uniform vec3 rastro;
uniform bool atlas;
uniform vec4 clima;
uniform vec3 hora;

// Ondas em diferentes direções. As componentes curtas perdem contraste à distância.
vec2 inclinacao(vec2 q,float t,float perto){
  vec2 g=vec2(.028,.041)*cos(dot(q,vec2(2.4,3.8))+t*1.6);
  g+=vec2(.038,-.014)*sin(dot(q,vec2(5.4,-2.2))-t*2.7);
  float fase=noise2(q*1.56+t*.28)*5.;
  g+=vec2(.012,.053)*sin(dot(q,vec2(3.2,12.7))+fase-t*3.85);
  g+=vec2(.03,-.038)*sin(dot(q,vec2(16.2,-19.8))+fase+t*5.7);
  vec2 fino=q*vec2(10.3,25.9);
  return g+perto*(vec2(noise2(fino+t*2.1),noise2(fino.yx*1.68-t*1.7))-.5)*.042;
}
void main(){
  float t=tempo;
  vec2 q=p.xz;
  float distancia=length(cameraPosition-p);
  float perto=1.-smoothstep(8.,32.,distancia);
  vec3 olho=normalize(cameraPosition-p);
  vec2 texel=((q-grade.xy)/passo+.5)/grade.zw;
  float cota=texture2D(fundo,texel).r*12.-10.;
  float profundidade=max(0.,p.y-cota);
  if(atlas){
    float margem=smoothstep(-1.9,.45,cota);
    float banco=smoothstep(-1.9,.45,texture2D(fundo,texel+.013).r*12.-10.);
    float gradeMar=step(.987,max(fract(q.x*.1),fract(q.y*.1)));
    vec3 azul=mix(vec3(.015,.104,.147),vec3(.074,.41,.42),.34*fbm(q*.066)+.58*margem+.12*banco);
    gl_FragColor=vec4(azul+.015*gradeMar,1.);
    return;
  }
  float queda=length(vec2(abs(q.x)-4.85,q.y+22.61)*vec2(.52,1.));
  vec2 radial=q-isca.xy;
  float d=length(radial);
  float esteira=0.;
  float pulso=sin(29.*d-6.1*t)*exp(-d*1.83)*isca.w;
  if(rastro.z>.5){
    float v=length(rastro.xy);
    vec2 frente=rastro.xy/max(v,.01);
    float atras=-dot(frente,radial);
    float lado=abs(dot(vec2(-frente.y,frente.x),radial));
    float trilha=lado-.23-.31*atras;
    float onda=sin(trilha*38.+t*7.+noise2(q*6.+t)*3.);
    float intensidadeNado=isca.w*min(1.,v*.65)*smoothstep(-.26,.14,atras);
    float bolhas=noise2(q*vec2(8.,11.)+t*.86);
    float renda=abs(trilha+.078*onda+.14*(bolhas-.5));
    esteira=intensidadeNado*exp(-d*.92)*(1.-smoothstep(.028,.16,renda))*smoothstep(.12,.59,bolhas);
    pulso=.23*pulso+intensidadeNado*onda*exp(-abs(trilha)*6.-d*1.32);
  }
  vec2 g=inclinacao(q,t,perto)+.22*pulso*radial/max(d,.01);
  // As gotas nascem em pontos diferentes a cada impacto. A neve derrete sem anéis.
  float anel=0.;
  if(clima.w>.01 && clima.z<.99 && perto>0.){
    vec2 cel=mat2(.83,.56,-.56,.83)*q*2.95;
    float fase=t*1.64+hash(floor(cel));
    vec2 semente=floor(cel)+floor(fase)*13.41;
    vec2 centro=.23+.54*vec2(hash(semente),hash(semente+8.77));
    vec2 dr=fract(cel)-centro;
    float ciclo=fract(fase);
    float raio=length(dr);
    anel=(1.-smoothstep(.01,.055,abs(raio-ciclo*.23)))*(1.-ciclo)
      *clima.w*(1.-clima.z)*perto*smoothstep(.22,.62,hash(semente-2.37));
    g+=anel*.14*dr/max(raio,.01);
  }
  float n=fbm(q*vec2(2.4,4.2)+g*2.+t*.32);
  float turbulencia=1.-smoothstep(.07,2.1,queda);
  g+=turbulencia*(n-.5)*.52;
  vec3 normal=normalize(vec3(g.x,1.,g.y));
  if(cameraPosition.y<0.){
    float janela=smoothstep(.57,.84,-dot(olho,normal));
    vec3 sub=mix(vec3(.012,.34,.51),vec3(.52,1.21,1.45),janela);
    gl_FragColor=vec4(sub*(.65+.54*n),1.);
    return;
  }
  vec3 r=reflect(-olho,normal);
  float angulo=clamp(dot(olho,normal),0.,1.);
  float fresnel=.072+.33*pow(1.-angulo,3.);
  vec3 ceu=mix(vec3(.38,.87,1.),vec3(.045,.31,.89),clamp(r.y,0.,1.));
  vec4 espelho=projecao*vec4(q.x,0.,q.y,1.);
  vec2 uv=espelho.xy/max(.01,espelho.w)*.5+.5;
  uv+=g*vec2(.115,.188)*(.55+.45*perto);
  vec2 dentro=min(uv,1.-uv);
  float valido=smoothstep(.002,.032,min(dentro.x,dentro.y))*intensidade;
  vec3 ambiente=mix(ceu,min(texture2D(reflexo,uv).rgb,vec3(3.)),valido);
  float sombra=smoothstep(.02,.63,dot(ambiente,vec3(.21,.72,.07)));
  // Absorção de Beer-Lambert. O caminho oblíquo é mais longo e o vermelho
  // desaparece antes do verde. O azul de fundo continua visível à sombra.
  float coluna=profundidade/max(.78,angulo);
  vec3 transmissao=exp(-vec3(1.86,.312,.13)*coluna);
  vec3 agua=mix(vec3(.004,.104,.55),vec3(.16,1.17,.9),transmissao);
  float veio=abs(noise2(q*2.7+g+t*.22)-noise2(q*2.3-t*.18));
  agua+=vec3(.21,.39,.26)*(1.-smoothstep(.0,.076,veio))*transmissao.g*perto;
  agua*=mix(.78,1.12,sombra)*(.93+.14*n);
  vec3 cor=mix(agua,ambiente*vec3(.5,.91,1.),fresnel);

  // Traços horizontais nas cristas e pequenas estrelas que acendem por vez.
  float sol=max(0.,dot(r,normalize(vec3(-.8,.68,-.79))));
  float crista=noise2(q*vec2(2.1,10.)+g*1.1-t*.54);
  float risco=smoothstep(.81,.89,crista)*smoothstep(.42,.78,n);
  vec2 celula=q*vec2(1.38,1.65)+g*.09;
  float fase=hash(floor(celula));
  vec2 uvLuz=abs(fract(celula)-.5);
  float estrela=1.-smoothstep(.21,.31,uvLuz.x+uvLuz.y+30.*uvLuz.x*uvLuz.y);
  estrela*=smoothstep(.84,1.,sin(t*2.35+fase*64.))*step(.69,fase);
  cor+=vec3(1.,.98,.83)*sombra*(.24*pow(sol,32.)+1.6*pow(sol,460.)+(1.-smoothstep(10.,32.,distancia))*(risco+estrela*2.));

  // Estimar a distância à praia pelo declive do leito, para a faixa
  // não sumir nas beiradas íngremes nem cobrir todo um banco raso.
  vec2 dx=dFdx(q),dy=dFdy(q);
  vec2 grad=dFdx(cota)*dy-dFdy(cota)*dx;
  float declive=length(grad)/max(.000001,abs(dx.x*dy.y-dx.y*dy.x));
  float costa=profundidade/clamp(declive,.6,3.);
  float linha=costa-.069*sin(2.1*t+q.x*2.+q.y)-.19*(n-.5);
  float espuma=1.-smoothstep(.13,.21,linha);
  espuma+=.86*(1.-smoothstep(.013,.039,abs(linha-.34)))*smoothstep(.29,.64,n);
  espuma+=turbulencia*smoothstep(.21,.85,n+.23*sin(queda*13.-t*4.+n*5.)+.27*turbulencia);
  espuma+=1.51*esteira+smoothstep(.12,.42,abs(pulso)+.081*(n-.5))*.69;
  cor=mix(cor,vec3(1.16,1.34,1.42),clamp(espuma,0.,1.));
  cor=mix(cor,mix(vec3(.14,.61,.94),vec3(.069,.27,.54),clima.w),smoothstep(27.,102.,distancia));
  cor*=mix(vec3(1.),vec3(.37,.26,.56),hora.y);
  cor+=vec3(.19,.035,.04)*hora.x+vec3(.115,.033,.1)*hora.z;
  gl_FragColor=vec4(cor*(1.-clima.w*.22)+anel*.19,1.);
`

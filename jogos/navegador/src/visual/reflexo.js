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
uniform float tempo,intensidade;
uniform sampler2D fundo,reflexo;
uniform mat4 projecao;
uniform vec4 isca,grade;
uniform vec3 rastro;
uniform bool atlas;
uniform vec4 clima;

// Ondas em diferentes direções. As componentes curtas perdem contraste à distância.
vec2 inclinacao(vec2 q,float t,float perto){
  vec2 g=vec2(.028,.041)*cos(dot(q,vec2(2.4,3.8))+t*1.6);
  g+=vec2(.038,-.014)*sin(dot(q,vec2(5.4,-2.2))-t*2.7);
  float fase=noise2(q*1.56+t*.28)*5.;
  g+=vec2(.012,.053)*sin(dot(q,vec2(3.2,12.7))+fase-t*3.85);
  g+=vec2(.03,-.038)*sin(dot(q,vec2(16.2,-19.8))+fase+t*5.7);
  vec2 fino=q*vec2(10.3,25.9);
  return g+perto*(vec2(noise2(fino+t*2.1),noise2(fino.yx*1.68-t*1.7))-.5)*.136;
}
void main(){
  float t=tempo;
  vec2 q=p.xz;
  float distancia=length(cameraPosition-p);
  float perto=1.-smoothstep(8.,32.,distancia);
  vec3 olho=normalize(cameraPosition-p);
  float margem=texture2D(fundo,((q-grade.xy)/.4+.5)/grade.zw).r;
  float profundidade=1.-margem;
  if(atlas){
    float banco=texture2D(fundo,((q-grade.xy)/.4+.5)/grade.zw+.013).r;
    float gradeMar=step(.987,max(fract(q.x*.1),fract(q.y*.1)));
    vec3 azul=mix(vec3(.015,.104,.147),vec3(.074,.41,.42),.34*fbm(q*.066)+.58*margem+.12*banco);
    gl_FragColor=vec4(azul+.015*gradeMar,1.);
    return;
  }
  float queda=length(vec2(abs(q.x)-4.85,q.y+22.61)*vec2(.52,1.));
  vec2 radial=q-isca.xy;
  float d=length(radial);
  float pulso=sin(29.*d-6.1*t)*exp(-d*1.83)*isca.w;
  if(rastro.z>.5){
    float v=length(rastro.xy);
    vec2 frente=rastro.xy/max(v,.01);
    float atras=-dot(frente,radial);
    float lado=abs(dot(vec2(-frente.y,frente.x),radial));
    float trilha=lado-.23-.31*atras;
    float onda=sin(trilha*38.+t*7.+noise2(q*6.+t)*3.);
    pulso=.23*pulso+isca.w*min(1.,v*.54)*onda*exp(-abs(trilha)*6.-d*1.32)*smoothstep(-.3,.1,atras);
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
    vec3 sub=mix(vec3(.009,.17,.22),vec3(.48,1.,1.16),janela);
    gl_FragColor=vec4(sub*(.65+.54*n),1.);
    return;
  }
  vec3 r=reflect(-olho,normal);
  float angulo=clamp(dot(olho,normal),0.,1.);
  float fresnel=.064+.90*pow(1.-angulo,4.);
  vec3 ceu=mix(vec3(.86,.95,1.),vec3(.11,.41,.69),clamp(r.y,0.,1.));
  vec4 espelho=projecao*vec4(q.x,0.,q.y,1.);
  vec2 uv=espelho.xy/max(.01,espelho.w)*.5+.5;
  uv+=g*vec2(.115,.188)*(.55+.45*perto);
  vec2 dentro=min(uv,1.-uv);
  float valido=smoothstep(.002,.032,min(dentro.x,dentro.y))*intensidade;
  vec3 ambiente=mix(ceu,min(texture2D(reflexo,uv).rgb,vec3(3.)),valido);
  float sombra=smoothstep(.02,.63,dot(ambiente,vec3(.21,.72,.07)));
  vec3 fundoMar=mix(vec3(.012,.277,.222),vec3(.004,.092,.127),fbm(q*.34+g*.45));
  vec3 raso=mix(vec3(.116,.65,.49),vec3(.38,.57,.34),margem);
  float veio=abs(noise2(q*4.6+g*1.8+t*.37)-noise2(q*4.1-t*.26));
  vec3 agua=mix(raso,fundoMar,smoothstep(.07,.96,profundidade));
  agua+=vec3(.51,.91,.72)*pow(1.-veio,22.)*.28*margem*perto;
  agua*=mix(.48,1.17,sombra);
  vec3 cor=mix(agua,ambiente,clamp(fresnel+.145*perto,.0,.98));
  float raio=max(0.,dot(r,normalize(vec3(-.8,.68,-.79))));
  cor+=vec3(1.,.79,.39)*sombra*(.36*pow(raio,55.)+7.*pow(raio,660.)*(.09+.91*perto));
  float onda=sin(queda*13.-t*4.+n*5.);
  float espuma=smoothstep(.68,.92,margem+.26*(n-.45)+.069*sin(t*2.3+q.x*4.+q.y));
  espuma+=turbulencia*smoothstep(.21,.85,n+.23*onda+.27*turbulencia);
  espuma+=smoothstep(.24,.91,pulso+.16*(n-.5))*.44;
  cor=mix(cor,vec3(.84,1.05,1.14)*(.62+n*.56),clamp(espuma,0.,.95));
  cor=mix(cor,mix(vec3(.82,.92,.94),vec3(.268,.358,.423),clima.w),smoothstep(23.,99.,distancia));
  gl_FragColor=vec4(cor*(1.-clima.w*.29)+anel*.14,1.);
` 

import * as T from 'three'

// Os mapas de dados ficam lineares. Apenas a fotografia de cor usa sRGB.
export async function carregarMateriais(renderer){
  const loader=new T.TextureLoader()
  const nomes={rocha:'rock_face_03',fenda:'rock_face_04',trilha:'grass_path_2',relva:'leafy_grass',lenho:'wood_table_worn',casca:'bark_brown_02'}
  const mapas={pes:{value:new T.Vector3(0,-10,0)},clima:{value:new T.Vector4()}}
  await Promise.all(Object.entries(nomes).flatMap(([nome,arquivo])=>
    ['diffuse','nor_gl','arm'].map(async(tipo,i)=>{
      const mapa=await loader.loadAsync('/mapa/materiais/'+arquivo+'_'+tipo+'.jpg')
      if(i===0) mapa.colorSpace=T.SRGBColorSpace
      mapa.wrapS=mapa.wrapT=T.RepeatWrapping
      mapa.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
      mapas[nome+i]={value:mapa}
    })
  ))
  return mapas
}

// Faixas de sol filtradas pelas copas. O campo acompanha o vento em coordenadas do mundo.
export const luzNatural=`
uniform float segundos;
float sorte(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float campo(vec2 p){
  vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  return mix(mix(sorte(i),sorte(i+vec2(1.,0.)),u.x),mix(sorte(i+vec2(0.,1.)),sorte(i+1.),u.x),u.y);
}
// O mesmo campo de vento atravessa o capim, os ramos e as flores.
float lufada(vec2 p){
  float t=segundos;
  return sin(.96*p.x-.43*p.y-2.2*t+.67*sin(p.y*1.13-t*.7))
    +.54*sin(2.16*p.x+.8*p.y-3.56*t)+.21*sin(p.x*3.65-p.y*1.94-t*4.8);
}
float clareira(vec3 pos){
  vec2 p=pos.xz+pos.y*vec2(1.176,1.162)+vec2(-.045*segundos,.095*sin(segundos*.8+pos.x*.56));
  float c=.49*campo(.58*p)+.27*campo(1.71*p)+.17*campo(4.3*p)+.07*campo(11.*p);
  return mix(.10,1.,smoothstep(.377,.594,c));
}
`

// Projeção triplanar para evitar esticar a textura nos penhascos e nas grutas.
const pedras=`
uniform sampler2D rocha0,rocha1,rocha2,fenda0,fenda1,fenda2;
void pedra(in vec3 p,in vec3 n,out vec3 cor,out vec3 detalhe,out vec2 arm){
  vec3 w=pow(abs(n),vec3(5.));
  w/=max(.001,w.x+w.y+w.z);
  vec3 q=p*.315;
  vec2 a=q.zy,b=q.xz,c=q.xy;
  cor=texture2D(rocha0,a).rgb*w.x+texture2D(rocha0,b).rgb*w.y+texture2D(rocha0,c).rgb*w.z;
  vec2 dx=texture2D(rocha1,a).rg*2.-1.,dy=texture2D(rocha1,b).rg*2.-1.,dz=texture2D(rocha1,c).rg*2.-1.;
  detalhe=vec3(0.,dx.y,dx.x)*w.x+vec3(dy.x,0.,dy.y)*w.y+vec3(dz,0.)*w.z;
  arm=texture2D(rocha2,a).rg*w.x+texture2D(rocha2,b).rg*w.y+texture2D(rocha2,c).rg*w.z;
  // A escala de fratura é independente do tamanho de cada bloco.
  vec3 u=p*vec3(.39,.48,.39);
  u.y+=.083*p.x+.042*p.z;
  vec3 outra=texture2D(fenda0,u.zy).rgb*w.x+texture2D(fenda0,u.xz).rgb*w.y+texture2D(fenda0,u.xy).rgb*w.z;
  vec2 aa=texture2D(fenda1,u.zy).rg*2.-1.,bb=texture2D(fenda1,u.xz).rg*2.-1.,cc=texture2D(fenda1,u.xy).rg*2.-1.;
  vec3 ruga=vec3(0.,aa.y,aa.x)*w.x+vec3(bb.x,0.,bb.y)*w.y+vec3(cc,0.)*w.z;
  vec2 erodido=texture2D(fenda2,u.zy).rg*w.x+texture2D(fenda2,u.xz).rg*w.y+texture2D(fenda2,u.xy).rg*w.z;
  vec2 corte=vec2(p.x+.62*p.z,p.y+.18*p.x-.07*p.z);
  float veio=campo(corte*vec2(.51,1.14)+cor.r*.82);
  float mineral=smoothstep(.22,.74,veio+.14*(1.-n.y));
  cor=mix(cor*vec3(.74,.97,1.18),outra*vec3(1.13,1.34,1.46),mineral*.80);
  detalhe=mix(detalhe,ruga,mineral*.77)+.31*ruga;
  detalhe-=n*dot(detalhe,n);
  arm=mix(arm,erodido,.81*mineral);
  float junta=campo(corte*vec2(.78,8.6)+veio*.68);
  cor*=mix(.67,1.17,smoothstep(.15,.64,junta));
  cor*=mix(vec3(.86,.95,1.),vec3(1.24,1.02,.74),smoothstep(.42,.91,veio));
  vec2 dist=vec2(abs(p.x),p.z);
  float canal=1.-smoothstep(.85,3.8,length((dist-vec2(4.85,-23.95))*vec2(.87,1.33)));
  float gruta=1.-smoothstep(1.41,4.52,length((dist-vec2(26.,-19.94))*vec2(.91,1.23)));
  float spray=max(canal*(1.-smoothstep(7.,9.,p.y)),gruta*(1.-smoothstep(8.,11.,p.y)));
  float musgo=smoothstep(.21,.85,n.y+.49*spray)*smoothstep(.31,.71,
    .53*campo(p.xz*1.1)+.26*campo(corte*5.2)+.32*junta+.12*spray);
  float brilho=clamp(.24+2.7*cor.g+.19*campo(corte*31.),0.,1.4);
  cor=mix(cor,mix(vec3(.064,.102,.018),vec3(.21,.306,.042),veio)*brilho,musgo*.91);
  float filete=campo(vec2(corte.x*13.+veio,corte.y*.76-segundos*.37));
  float molhado=max(1.-smoothstep(.04,.79,p.y+veio*.24),spray*(.61+.39*filete));
  cor*=1.-.53*molhado;
  arm.y=mix(arm.y,.105+.11*filete,molhado);
  arm.x*=.66+.34*min(1.,erodido.x*1.11);
}
`
const solo=`
uniform sampler2D trilha0,trilha1,trilha2,relva0,relva1,relva2;
varying vec2 vTrilha;
`
const mistura=`
  vec2 uvTerra=vP.xz*.65;
  vec2 uvGrama=mat2(.8,.6,-.6,.8)*vP.xz*.57;
  vec3 terra=texture2D(trilha0,uvTerra).rgb;
  vec3 grama=texture2D(relva0,uvGrama).rgb;
  float beira=(campo(vP.xz*2.35)-.5)*.49+(terra.g-.22)*.45;
  float caminho=1.-smoothstep(.50,1.02,vTrilha.x+beira);
  caminho=max(caminho,1.-smoothstep(.31,.66,vP.y));
  float rocha=smoothstep(.67,.92,nMundo.y+beira*.32);
  float musgo=campo(vP.xz*.33);
  vec3 verde=mix(vec3(.115,.23,.041),vec3(.33,.51,.092),musgo);
  if(vP.x< -15. && vP.z> -28.) verde=mix(verde,vec3(1.,.61,.14),.66);
  vec3 campoCor=grama*verde*1.35;
  vec3 caminhoCor=terra*vec3(1.28,1.06,.87);
  vec3 terraFinal=mix(campoCor,caminhoCor,caminho);
  cor=mix(cor,terraFinal,rocha);
  vec2 nm=mix(texture2D(relva1,uvGrama).rg,texture2D(trilha1,uvTerra).rg,caminho)*2.-1.;
  detalhe=mix(detalhe,vec3(nm.x,0.,nm.y)*.65,rocha);
  arm=mix(arm,mix(texture2D(relva2,uvGrama).rg,texture2D(trilha2,uvTerra).rg,caminho),rocha);
  cor*=vTrilha.y;
`

// Recorte apenas no corredor entre a lente e o corpo. Não altera a sombra nem a colisão.
export function liberarVisao(mat,mapas,folhas=false,alcance=10){
  if(!mapas)return
  const anterior=mat.onBeforeCompile,chave=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>chave+'-visao-'+folhas+'-'+alcance
  mat.onBeforeCompile=s=>{
    anterior.call(mat,s)
    s.uniforms.alvoMapa=mapas.pes;s.uniforms.estacao=mapas.clima
    s.fragmentShader='uniform vec3 alvoMapa;uniform vec4 estacao;\n'+s.fragmentShader
      .replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        vec3 alvoLente=(viewMatrix*vec4(alvoMapa+vec3(0.,.78,0.),1.)).xyz;
        float u=clamp(dot(-vViewPosition,alvoLente)/max(dot(alvoLente,alvoLente),.001),0.,1.);
        float obstrucao=length(-vViewPosition-alvoLente*u);
        float corte=smoothstep(.22,.67,u)*.48+.38;
        if(obstrucao<corte && u<.999 && length(alvoLente)<${alcance.toFixed(1)} && -vViewPosition.y>alvoLente.y*u-.55){
          float grao=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
          if(grao>smoothstep(corte*.62,corte,obstrucao))discard;
        }`)
    if(folhas)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float brilhoFolha=dot(outgoingLight,vec3(.31,.56,.13));
      outgoingLight=mix(outgoingLight,vec3(2.4,.74,.12)*brilhoFolha,estacao.y*.93);
      outgoingLight=mix(outgoingLight,vec3(.56,1.42,.35)*brilhoFolha,estacao.x*.53);
      outgoingLight=mix(outgoingLight,vec3(.68,.87,1.)*(.22+brilhoFolha),estacao.z*.82);
      outgoingLight*=1.-.39*estacao.w;
      #include <opaque_fragment>`)
  }
}
export function revestir(mat,tipo,mapas,tempo){
  if(!mapas)return
  const chao=tipo==='terreno', madeira=tipo==='bloco'||tipo==='tronco'
  mat.customProgramCacheKey=()=> 'ambar-'+tipo
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mapas,{segundos:tempo})
    const entrada=chao?'attribute vec2 trilha; varying vec2 vTrilha;':''
    s.vertexShader=entrada+' varying vec3 vP; varying vec2 vFibra;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec4 local=vec4(position,1.);
      #ifdef USE_INSTANCING
        local=instanceMatrix*local;
      #endif
      vP=(modelMatrix*local).xyz;
      vFibra=uv*vec2(1.,.19)+fract(modelMatrix[3].xz);
      #ifdef USE_INSTANCING
        vFibra.y+=fract(instanceMatrix[3].x*.31+instanceMatrix[3].z*.56);
      #endif
      ${chao?'vTrilha=trilha;':''}`)
    s.fragmentShader=luzNatural+'uniform vec3 pes; uniform vec4 clima; varying vec3 vP; varying vec2 vFibra;\n'+
      (madeira?'uniform sampler2D lenho0,lenho1,lenho2;\n':pedras)+(chao?solo:'')+
      s.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 nMundo=normalize((vec4(normal,0.)*viewMatrix).xyz);
      vec3 cor,detalhe;
      vec2 arm;
      ${chao?`if(vP.y>-.91){`:''}
      ${madeira?`
        vec2 st=${tipo==='bloco'?'vFibra':'vec2(vP.y*.46,(vP.x+vP.z)*.36)'};
        vec3 fibra=texture2D(lenho0,st).rgb;
        arm=texture2D(lenho2,st).rg;
        vec2 dn=texture2D(lenho1,st).rg*2.-1.;
        detalhe=vec3(dn.x,dn.y,dn.y)*.55;
        cor=diffuseColor.rgb*(.33+min(2.,dot(fibra,vec3(6.,4.,2.))));
      `:`
        pedra(vP,nMundo,cor,detalhe,arm);
        ${chao?mistura:'cor*=mix(vec3(.67,.77,.9),vec3(1.),smoothstep(.03,.18,diffuseColor.g));'}
      `}
      normal=normalize(normal+mat3(viewMatrix)*detalhe*.72);
      roughnessFactor=clamp(arm.g,.155,1.);
      float sol=clareira(vP);
      vec3 delta=vP-pes;
      float distancia2=dot(delta.xz,delta.xz);
      float contato=.51*exp(-distancia2*58.)+.32*exp(-distancia2*11.);
      cor*=1.-contato*exp(-abs(delta.y)*3.1);
      diffuseColor.rgb=cor*mix(.36,1.,arm.r)*mix(vec3(.47,.59,.79),vec3(1.),sol);
      ${chao?`
        float neve=smoothstep(.35,.91,nMundo.y+.2*(campo(vP.xz*1.6)-.5))*smoothstep(.17,.8,vP.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.63,.77,.91)*vTrilha.y,clima.z*neve*.89);
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.29,.91,.61),clima.y);
        float chuva=clima.w*(1.-clima.z);
        roughnessFactor=mix(roughnessFactor,.19,chuva*.79);
        diffuseColor.rgb*=1.-.26*chuva;
        }else{
          // A areia opaca já cobre a mistura de rocha, trilha e grama.
          // Manter o relevo fino sem consultar as seis projeções da falésia.
          vec2 areiaN=texture2D(trilha1,vP.xz*.65).rg*2.-1.;
          normal=normalize(normal+mat3(viewMatrix)*vec3(areiaN.x,0.,areiaN.y)*.468);
        }
        if(vP.y<0.){
          // Ondulações na areia acompanham as curvas do leito. As faces
          // íngremes deixam o calcário exposto entre os bancos de areia.
          float grao=campo(vP.xz*93.);
          float onda=sin(vP.x*32.+vP.z*9.+campo(vP.xz*.93)*8.);
          float sedimento=smoothstep(.55,.93,nMundo.y+.24*(campo(vP.xz*.85)-.5));
          vec3 areia=vec3(.73,.65,.49)*(.86+.24*grao+.105*onda);
          vec3 rocha=texture2D(rocha0,vP.xz*.47).rgb*vec3(.82,1.23,1.13);
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(rocha,areia,sedimento),smoothstep(.0,.91,-vP.y));
          normal=normalize(normal+mat3(viewMatrix)*vec3(.072*onda,0.,.04*grao)*sedimento);
          roughnessFactor=.84;
        }`:''}
    `)
  }
}

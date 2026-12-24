import * as T from 'three'

// A distância focal segue o alvo da órbita. O mapa e o voo usam o mesmo programa sem desfoque.
export function criarOptica(renderer,permitir,sol){
  const direto=(cena,camera)=>renderer.render(cena,camera)
  const gl=renderer.getContext()
  if(!permitir||!renderer.extensions.has('EXT_color_buffer_float')||
     !gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES).length)return direto
  const tamanho=new T.Vector2(),minimo=new T.Vector2(1,1)
  const alvo=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,samples:2,depthTexture:new T.DepthTexture(1,1)
  })
  const uniforms={
    hora:{value:new T.Vector3()},imagem:{value:alvo.texture},profundidade:{value:alvo.depthTexture},
    sombra:{value:null},paraSol:{value:sol.shadow.matrix},
    marinho:{value:new T.Color()},olho:{value:new T.Vector3()},direcao:{value:new T.Matrix4()},tempo:{value:0},
    foco:{value:4},plano:{value:new T.Vector2()},resolucao:{value:tamanho}
  }
  const tela=new T.Scene(), orto=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const mat=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 v;
      uniform sampler2D imagem,profundidade;
      uniform vec2 resolucao,plano;
      uniform float foco,tempo;
      uniform highp sampler2DShadow sombra;
      uniform mat4 paraSol,direcao;
      uniform vec3 olho,marinho,hora;

      // Amostra a visibilidade real da luz solar no segmento entre lente e superfície.
      vec3 poeira(float d){
        vec3 raio=(direcao*vec4(v*2.-1.,1.,1.)).xyz;
        vec3 sol=normalize(vec3(-.8,.68,-.79));
        float coseno=max(0.,dot(normalize(raio),sol));
        float alcance=min(16.,d);
        vec3 inicio=(paraSol*vec4(olho,1.)).xyz;
        const int amostras=12;
        vec3 passo=(paraSol*vec4(raio*alcance/float(amostras),0.)).xyz;
        float ruido=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec3 ponto=inicio+passo*ruido;
        float iluminado=0.;
        for(int i=0;i<amostras;i++){
          vec2 margem=min(ponto.xy,1.-ponto.xy);
          iluminado+=texture(sombra,ponto)*smoothstep(0.,.08,min(margem.x,margem.y));
          ponto+=passo;
        }
        float fase=.0023+.019*pow(coseno,5.)+.047*pow(coseno,21.);
        return vec3(1.,.693,.314)*fase*alcance*iluminado/float(amostras);
      }
      float distancia(vec2 uv){
        float z=texture2D(profundidade,uv).r;
        return plano.x*plano.y/(plano.y-z*(plano.y-plano.x));
      }
      void main(){
        float d=distancia(v);
        float desvio=abs(1.-foco/d);
        float raio=foco>0.?smoothstep(.22,1.,desvio)*min(2.4,11./foco)*resolucao.y/920.:0.;
        vec3 cor=texture2D(imagem,v).rgb;
        if(raio>.22){
          float peso=1.;
          vec2 dir=vec2(1.,0.);
          for(int i=1;i<=12;i++){
            dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
            vec2 uv=v+dir*sqrt(float(i)/12.)*raio/resolucao;
            // Impede que o fundo espalhe a silhueta do personagem.
            float f=smoothstep(.67,.96,distancia(uv)/d);
            cor+=texture2D(imagem,uv).rgb*f;
            peso+=f;
          }
          cor/=peso;
        }
        if(foco>0. && olho.y>=0.){
          // Sem fachos solares no escuro, poupa doze consultas à sombra por pixel.
          if(hora.y<1.)cor+=.24*poeira(d)*(1.-hora.y);
          // Difusão curta em torno dos reflexos mais brilhantes.
          vec3 halo=vec3(0.);
          vec2 r=vec2(1.,0.);
          for(int i=1;i<=8;i++){
            r=mat2(-.73737,.67549,-.67549,-.73737)*r;
            vec3 a=texture2D(imagem,v+r*(float(i)*.00165)*vec2(resolucao.y/resolucao.x,1.)).rgb;
            halo+=min(vec3(2.),a)*smoothstep(.62,1.6,dot(a,vec3(.24,.68,.08)));
          }
          cor+=halo*vec3(.023,.017,.011);
        }
        if(olho.y<-.05){
          vec3 vista=(direcao*vec4(v*2.-1.,1.,1.)).xyz;
          vec3 ponto=olho+vista*d;
          float abrigo=smoothstep(32.,40.,abs(olho.x)) * smoothstep(3.,6.,-olho.y);
          float profunda=smoothstep(4.,10.,-ponto.y);
          vec2 uv=ponto.xz-ponto.y*vec2(.31,.22);
          vec2 a=uv*2.35+.46*sin(uv.yx*2.4+tempo*.83)+.39*sin(uv*5.7-tempo*.61);
          float rede=abs(sin(a.x)+sin(a.y)+.65*cos(a.x-a.y+tempo*.5));
          float luz=pow(max(0.,1.-rede*.84),8.)*smoothstep(.0,1.4,-ponto.y);
          float facho=dot(normalize(vista),vec3(.87,.41,.26))+.023*sin(olho.z*.64+tempo*.28);
          float raioSol=pow(.5+.5*sin(facho*38.+sin(facho*97.+tempo*.32)),4.);
          raioSol*=.52+.32*sin(facho*19.+tempo*.46);
          float fundo=1.-exp(-d*.059);
          vec3 azul=vec3(.005,.164,.292)+vec3(.035,.41,.58)*v.y*v.y;
          azul=mix(azul,marinho,abrigo*.87);
          cor*=vec3(1.09,1.11,1.13)+luz*vec3(.84,1.16,1.07)*(1.-profunda*.73);
          cor=mix(cor,azul,fundo*.49)+vec3(.045,.15,.17)*fundo*raioSol*(1.-abrigo*.88);
        }
        if(hora.y>0. && d<plano.y*.98){
          // Mantém a luz própria das lanternas e o contorno nas sombras.
          float quente=smoothstep(.88,2.1,cor.r)*smoothstep(.2,.8,cor.r-cor.b);
          vec3 luar=cor*vec3(.46,.51,.89)+vec3(.009,.014,.047);
          float perto=1.-smoothstep(3.,7.,d);
          luar+=perto*vec3(.027,.029,.041)+min(cor,vec3(.28))*perto*.29;
          cor=mix(cor,luar,hora.y*(1.-quente));
        }
        gl_FragColor=vec4(cor,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
  tela.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
  return (cena,camera,distancia,panorama,tempo=0)=>{
    uniforms.tempo.value=tempo
    if(cena.userData.hora)uniforms.hora.value.copy(cena.userData.hora)
    else uniforms.hora.value.set(0,0,0)
    renderer.getDrawingBufferSize(tamanho)
    // Mantém a iluminação também em monitores 4K. Limita somente o alvo HDR
    // em telas de alta densidade para não multiplicar a memória do multisampling.
    const escala=Math.min(1,Math.sqrt(8294400/(tamanho.x*tamanho.y)))
    tamanho.multiplyScalar(escala).floor().max(minimo)
    alvo.setSize(tamanho.x,tamanho.y)
    uniforms.foco.value=panorama||renderer.getPixelRatio()<.95||camera.position.y<0?0:distancia
    uniforms.plano.value.set(camera.near,camera.far)
    renderer.setRenderTarget(alvo)
    renderer.render(cena,camera)
    renderer.setRenderTarget(null)
    uniforms.sombra.value=sol.shadow.map.depthTexture
    if(cena.fog)uniforms.marinho.value.copy(cena.fog.color)
    uniforms.olho.value.copy(camera.position)
    uniforms.direcao.value.extractRotation(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
    renderer.render(tela,orto)
  }
}

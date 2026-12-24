import { AREIA_SECA } from './graos.js'
import { AREAL, COSTA, LUA, MAR, NASCENTE, altura } from './plano.js'
import { Canais } from './canais.js'

const { min, max, cos, sin, PI } = Math
const { n, cel, x0, z0 } = AREAL

function sorteio() {
  let s = 78932
  return () => (s = (Math.imul(s,1664525)+1013904223)>>>0)/4294967296
}

// As bordas externas coincidem com o recorte. O miolo usa o centro das células.
function grade(T,nx,nz,posicionar) {
  const geo = new T.BufferGeometry(), total = (nx+1)*(nz+1)
  const pos = new T.BufferAttribute(new Float32Array(total*3),3)
  const dados = new T.BufferAttribute(new Float32Array(total*4),4)
  const indices = []
  for (let j=0,k=0; j<=nz; j++) for (let i=0; i<=nx; i++,k++) {
    posicionar(i,j,k,pos,dados)
    if (i===nx || j===nz) continue
    const l = k+nx+1
    indices.push(k,l,k+1,k+1,l,l+1)
  }
  geo.setAttribute('position',pos)
  geo.setAttribute('leito',dados)
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  geo.boundingSphere.radius += 1
  return geo
}

function praia(T) {
  return grade(T,n+1,n+1,(i,j,k,p) => {
    const x = x0+min(n,max(0,i-.5))*cel, z = z0+min(n,max(0,j-.5))*cel
    p.setXYZ(k,x,altura(x,z),z)
  })
}

function oceano(T) {
  // Mais amostras na arrebentação, até o fundo ficar invisível.
  return grade(T,196,144,(i,j,k,p,d) => {
    const u = i/98-1, v = 1-j/144
    const x = u*(55+490*u**6), z = COSTA+9-v*(32+480*v**3)
    const h = z<COSTA-13 || Math.abs(x)>46 ? 6 : MAR-altura(x,z)
    p.setXYZ(k,x,MAR,z)
    d.setXYZW(k,.08,.54,h,1)
  })
}

// Pequenos redemoinhos periódicos, em quatro escalas, sem emendas nas bordas.
function turbulencia(T,sorte) {
  const lado = 256, data = new Uint8Array(lado*lado*4)
  for (let c=0;c<4;c++) {
    const campo = new Float32Array(lado*lado)
    for (let m=8;m<=128;m*=2) {
      const ruido = Float32Array.from({length:m*m},sorte)
      for (let j=0;j<lado;j++) {
        const v = j*m/lado, b = Math.floor(v), z = v-b, f = z*z*(3-2*z)
        for (let i=0;i<lado;i++) {
          const u = i*m/lado, a = Math.floor(u), x = u-a, g = x*x*(3-2*x)
          const a1 = (a+1)%m, k = b*m, l = (b+1)%m*m
          const baixo = ruido[k+a]*(1-g)+ruido[k+a1]*g
          const alto = ruido[l+a]*(1-g)+ruido[l+a1]*g
          campo[j*lado+i] += (baixo*(1-f)+alto*f-.5)*(8/m)**.68
        }
      }
    }
    campo.forEach((v,k) => { data[4*k+c] = min(255,max(0,128+v*173)) })
  }
  const tex = new T.DataTexture(data,lado,lado)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true; tex.needsUpdate = true
  return tex
}

function materialAreia(T,mats,uniforms) {
  const mat = new T.MeshStandardMaterial({roughness:.92})
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,uniforms,{grao:{value:mats?.tx?.trilha ?? uniforms.redemoinho.value}})
    shader.vertexShader = `
      attribute vec4 leito;
      varying vec4 vPraia;
      varying vec3 vPos, vNormalAreia;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vPos=position;
      vNormalAreia=normal;
      vPraia=leito;
    `)
    shader.fragmentShader = `
      varying vec4 vPraia;
      varying vec3 vPos, vNormalAreia;
      uniform sampler2D grao, redemoinho;
      uniform float tempo4, noite4;
      uniform vec3 pa4;
      ${AREIA_SECA}
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 n4=normalize(vNormalAreia);
      vec3 peso=pow(abs(n4),vec3(4.));
      peso/=dot(peso,vec3(1.));
      vec2 p4=vPos.xz;
      vec4 vento=texture2D(redemoinho,p4*.084);
      float ruga=sin(dot(p4,vec2(4.7,18.))+vento.g*6.+vento.r*2.7);
      float parede=1.-smoothstep(.48,.98,n4.y);
      float desliza=parede*(1.-smoothstep(.3,1.8,length(p4-pa4.xz)))*pa4.y;
      vec3 uv4=vPos*.74;
      uv4.y+=tempo4*.54;
      vec3 base4=texture2D(grao,vPos.zy*.74).rgb*peso.x+texture2D(grao,vPos.xy*.74).rgb*peso.z
                +texture2D(grao,p4*.74).rgb*peso.y;
      float fios=texture2D(redemoinho,vec2(dot(p4,vec2(2.1,2.4)),uv4.y*.72)).a;
      float veio=.5+.5*sin(vPos.y*36.+vento.a*5.);
      float umido=smoothstep(.01,.12,vPraia.y)+.45*vPraia.z;
      vec3 seco=mix(vec3(.64,.421,.217),vec3(.94,.73,.445),vento.b);
      seco*=.74+.56*base4+.07*ruga*(1.-parede)+parede*(.10*veio-.14);
      float cavado=max(smoothstep(.02,.22,vPraia.x),parede);
      seco=mix(corAreia(p4),seco*.86,cavado);
      seco+=desliza*(fios-.5)*.54;
      diffuseColor.rgb=seco*mix(vec3(1.),vec3(.39,.52,.61),min(1.,umido));
      float pontos=smoothstep(.78,.97,texture2D(redemoinho,p4*1.35).b);
      float pulsa=.58+.42*sin(tempo4*2.4+vento.r*14.);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=normalize((viewMatrix*vec4(relevoAreia(p4,normalize(vNormalAreia)),0.)).xyz);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.96,.41,min(1.,umido));
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=vec3(.055,.48,.41)*vPraia.z*(.07+pontos*pulsa*.66)*noite4;
    `)
  }
  return mat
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
uniform float tempo4;
void main(){
  vLeito=leito;
  mundo=position;
  vec2 p=position.xz;
  float mar=step(.5,leito.w);
  float onda=sin(p.y*1.62+p.x*.18-tempo4*1.65)+.41*sin(p.x*1.82+p.y*.85-tempo4*2.15);
  mundo.y+=onda*mix(.009,.087,mar)*smoothstep(.01,.32,leito.z);
  vec4 mvPosition=modelViewMatrix*vec4(mundo,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`

const agua = `
#include <fog_pars_fragment>
varying vec4 vLeito;
varying vec3 mundo;
uniform sampler2D redemoinho;
uniform float tempo4, noite4;
uniform vec3 lua4;
uniform vec2 fonte4;
void main(){
  vec2 p=mundo.xz;
  float h=vLeito.z, mar=step(.5,vLeito.w);
  if(h<.006) discard;
  float d=distance(p,fonte4);
  float bolha=(1.-smoothstep(.08,1.48,d));
  float fase=fract(tempo4*.58), outra=fract(fase+.5);
  vec2 uv=p*mix(vec2(.31),vec2(.085,.18),mar);
  vec2 fluxo=vLeito.xy*.32;
  vec4 a=mix(texture2D(redemoinho,uv-fase*fluxo),texture2D(redemoinho,uv-outra*fluxo),abs(fase*2.-1.));
  vec4 b=texture2D(redemoinho,p*vec2(.53,.72)+a.ga*.088-tempo4*vec2(.054,.122));
  vec4 c=texture2D(redemoinho,p*vec2(1.59,2.45)+b.rb*.12+tempo4*vec2(.07,-.09));
  float onda=sin(p.y*2.05-tempo4*1.77+a.g*3.4);
  float anel=sin(d*31.-tempo4*12.+a.a*1.6)*bolha;
  vec2 r=(a.rg-.5)*.27+(b.rg-.5)*.175+(c.rb-.5)*.11;
  r.y+=.057*mar*onda;
  r+=.12*anel*(p-fonte4)/max(d,.05);
  vec3 N=normalize(vec3(r.x,1.,r.y)), V=normalize(cameraPosition-mundo);
  vec3 R=reflect(-V,N);
  float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
  vec3 ceu=mix(vec3(.42,.52,.65),vec3(.043,.085,.189),noite4);
  ceu*=1.24-.72*abs(R.y);
  float fundo=1.-exp(-h*mix(3.2,.83,mar));
  vec3 cor=mix(vec3(.047,.42,.383),vec3(.012,.093,.149),fundo);
  cor*=mix(vec3(1.),vec3(.52,.75,.98),noite4);
  cor=mix(cor,ceu,.12+.76*fresnel);
  float claridade=max(0.,dot(R,lua4));
  float reflexo=pow(claridade,480.)*.83+pow(claridade,48.)*.18;
  cor+=noite4*vec3(.79,.91,1.)*reflexo*(.41+.84*b.r);
  float renda=a.b*.35+b.g*.33+c.b*.32;
  float quebra=mar*(1.-smoothstep(.04,1.23,h+.18*onda))*(.64+.35*onda);
  float ponta=(1.-mar)*smoothstep(.05,.42,vLeito.w);
  float espuma=smoothstep(.48,.81,renda+.39*max(quebra,ponta)+.24*bolha+.12*anel);
  espuma*=min(1.,quebra+ponta+bolha+.035);
  cor=mix(cor,vec3(.68,.89,.92),espuma*.81);
  float alfa=mix(.29,.83,fundo)+.23*fresnel+espuma*.44+reflexo*.17;
  gl_FragColor=vec4(cor,min(.97,alfa)*smoothstep(.005,.074,h));
`+fim
// Um lote de pontos para a nascente e para a areia lançada pela pá.
function particulas(T,sorte,uniforms) {
  const geo = new T.BufferGeometry(), total = 184, bolhas = 72
  const p = new T.BufferAttribute(new Float32Array(total*3),3)
  const v = new T.BufferAttribute(new Float32Array(total*4),4)
  for (let i=0;i<total;i++) {
    const a = sorte()*PI*2, r = .5*sorte()
    if (i<bolhas) {
      p.setXYZ(i,NASCENTE.x+r*cos(a),0,NASCENTE.z+r*sin(a))
      v.setXYZW(i,.33*cos(a),.8+sorte()*1.5,.33*sin(a),-1-sorte())
    } else v.setW(i,1e6)
  }
  geo.setAttribute('position',p); geo.setAttribute('impulso',v)
  const pontos = new T.Points(geo,new T.ShaderMaterial({
    uniforms,fog:true,transparent:true,depthWrite:false,
    vertexShader:`
      #include <fog_pars_vertex>
      uniform float tempo4;
      attribute vec4 impulso;
      varying float brilho, gota;
      void main(){
        gota=1.-step(0.,impulso.w);
        float vida=2.*impulso.y/9.81;
        float t=gota>.5 ? mod(tempo4-impulso.w,vida) : tempo4-impulso.w;
        t=clamp(t,0.,vida);
        vec3 pos=position+t*(impulso.xyz-vec3(0.,4.905*t,0.));
        vec4 mvPosition=modelViewMatrix*vec4(pos,1.);
        gl_Position=projectionMatrix*mvPosition;
        brilho=sin(3.14159265*t/max(.01,vida));
        gl_PointSize=clamp((14.+gota*22.)/max(1.,-mvPosition.z),1.,20.);
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      varying float brilho, gota;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float alfa=brilho*(1.-smoothstep(.6,1.,r));
        if(alfa<.012) discard;
        vec3 cor=mix(vec3(.94,.63,.3),vec3(.39,.91,1.),gota);
        cor+=gota*.51*smoothstep(.35,.8,r);
        gl_FragColor=vec4(cor,alfa);
    `+fim
  }))
  pontos.frustumCulled = false; pontos.renderOrder = 3
  let cursor = bolhas, saldo = 0, pulso = -1
  function atualizar(t,dt,j,c) {
    const y = c.nivel(NASCENTE.x,NASCENTE.z)
    if (Math.fround(y)!==p.getY(0)) {
      for (let i=0;i<bolhas;i++) p.setY(i,y)
      p.needsUpdate = true
    }
    if (!j?.cavando || j.tempo-j.ultimaCava>.21) return
    const m = j.mov, a = m.angulo
    if (pulso!==j.ultimaCava) { pulso = j.ultimaCava; saldo += 12 }
    saldo += min(.05,dt)*66
    while (saldo>=1) {
      saldo--
      const lado = sorte()<.5 ? 1 : -1, dir = a+lado*(1.12+sorte()*1.08)
      const r = .7+sorte()*1.45
      p.setXYZ(cursor,m.pos.x+.27*sin(a),m.pos.y+.13,m.pos.z+.27*cos(a))
      v.setXYZW(cursor,r*sin(dir),1.3+sorte()*1.72,r*cos(dir),t)
      cursor = cursor+1===total ? bolhas : cursor+1
    }
    p.needsUpdate = v.needsUpdate = true
  }
  return {pontos,atualizar}
}

export function criarAreia(T,mats) {
  const grupo = new T.Group(), sorte = sorteio()
  const uniforms = {
    ...T.UniformsUtils.clone(T.UniformsLib.fog),
    redemoinho:{value:turbulencia(T,sorte)}, tempo4:{value:0}, noite4:{value:0},
    fonte4:{value:new T.Vector2(NASCENTE.x,NASCENTE.z)}, pa4:{value:new T.Vector3()},
    lua4:{value:new T.Vector3(LUA.x,LUA.y,LUA.z).normalize()}
  }
  const liquido = new T.ShaderMaterial({
    uniforms,fog:true,vertexShader:vertice,fragmentShader:agua,transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true
  })
  const fundo = praia(T), superficie = fundo.clone()
  const solo = new T.Mesh(fundo,materialAreia(T,mats,uniforms))
  solo.name = 'Areal'; solo.receiveShadow = true
  const canal = new T.Mesh(superficie,liquido), mar = new T.Mesh(oceano(T),liquido)
  canal.name = 'Canais'; mar.name = 'Enseada'; mar.renderOrder = 1; canal.renderOrder = 2
  const fx = particulas(T,sorte,uniforms)
  grupo.add(solo,mar,canal,fx.pontos)

  const p = fundo.attributes.position, d = fundo.attributes.leito
  const q = superficie.attributes.position, v = superficie.attributes.leito
  const original = p.array.slice()
  let atual, versao, relevo, inicial
  function publicar(c) {
    if (c===atual && versao===c.versao) return
    const mudou = c!==atual || relevo!==c.relevo
    for (let k=0;k<n*n;k++) {
      const i = 1+k%n+(1+Math.floor(k/n))*(n+2)
      const h = c.agua[k], y = original[i*3+1]-c.cava[k]
      if (mudou) p.setY(i,y)
      d.setXYZW(i,c.cava[k],h,c.flor[k],0)
      q.setY(i,y+h)
      const espuma = min(.49,max(0,c.frente[k]-h/max(.01,c.cava[k]*.76)))
      v.setXYZW(i,c.fluxoX[k],c.fluxoZ[k],h,espuma)
    }
    if (mudou) { p.needsUpdate = true; fundo.computeVertexNormals() }
    d.needsUpdate = q.needsUpdate = v.needsUpdate = true
    atual = c; versao = c.versao; relevo = c.relevo
  }
  fundo.computeVertexNormals()
  return {
    grupo,
    atualizar(t,dt,jogo,camera) {
      const c = jogo?.canais ?? (inicial ??= new Canais())
      uniforms.tempo4.value = t; uniforms.noite4.value = jogo?.noite ?? 0
      const m = jogo?.mov
      if (m) uniforms.pa4.value.set(m.pos.x,jogo.cavando ? 1 : 0,m.pos.z)
      else uniforms.pa4.value.set(0,0,0)
      publicar(c)
      fx.atualizar(t,dt,jogo,c)
    }
  }
}

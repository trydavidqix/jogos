// Dunas, trilho e desfiladeiro numa só malha, mais fina onde o menino anda.
import * as T from 'three'
import {altura,suave,PONTE,CACA,LEVA} from './plano.js'
import {RUIDO} from './luz.js'
export const uTor={value:new T.Vector4(CACA.x,CACA.z,0,LEVA)},uCorTor={value:new T.Color(1,.7,.2)},uT={value:0},uVento={value:new T.Vector2(1,0)}
const beira=x=>Math.min(1,Math.max(0,(Math.abs(x)-2.2)/6))*(1.5*Math.sin(x*.31)+.8*Math.sin(x*.83+2))
export function fenda(x,z){
  const b=beira(x)
  return suave((PONTE.de-z+b)/1.5)*(1-suave((PONTE.ate-z+1.5-b)/1.5))
}
export const alturaVista=(x,z)=>altura(x,z)-32*fenda(x,z)
export function criarChao(cena,tex){
  const xs=[0],zs=[34]
  for(let x=0,p=.7;x<205;){x+=p;if(x>14)p=Math.min(3.2,p*1.045);xs.push(x);xs.unshift(-x)}
  const passo=z=>z>-20?.9:z>-345?1.5:Math.min(Math.abs(z-PONTE.de),Math.abs(z-PONTE.ate))<5?.42:1
  for(let z=34;z>-560;){z-=z<-485?2.4:passo(z);zs.push(z)}
  const nx=xs.length,nz=zs.length,pos=new Float32Array(nx*nz*3),nor=new Float32Array(nx*nz*3),idx=new Uint32Array((nx-1)*(nz-1)*6)
  zs.forEach((z,j)=>xs.forEach((x,i)=>{
    const k=(j*nx+i)*3,e=.4,h=alturaVista(x,z)
    const dx=alturaVista(x+e,z)-alturaVista(x-e,z),dz=alturaVista(x,z+e)-alturaVista(x,z-e),m=Math.hypot(dx,2*e,dz)
    pos.set([x,h,z],k);nor.set([-dx/m,2*e/m,-dz/m],k)
  }))
  let q=0
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){
    const a=j*nx+i,b=a+1,c=a+nx,d=c+1
    idx.set((i+j)&1?[a,b,c,b,d,c]:[a,b,d,a,d,c],q);q+=6
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setIndex(new T.BufferAttribute(idx,1))
  const mat=new T.MeshStandardMaterial({roughness:.94})
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{areia:{value:tex.areia},rocha:{value:tex.rocha},rochaN:{value:tex.rochaN},uTor,uCorTor,uT,uVento})
    s.vertexShader=s.vertexShader.replace('void main() {','varying vec3 vW,vWn;\nvoid main() {').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vWn=normal;')
    s.fragmentShader=s.fragmentShader.replace('void main() {',`varying vec3 vW,vWn;uniform sampler2D areia,rocha,rochaN;uniform vec4 uTor;uniform vec3 uCorTor;uniform float uT;uniform vec2 uVento;${RUIDO}
      float pedra,sulco,perto;vec2 dS;
      // Ondas do vento na areia: cristas tortas, que se juntam e abrem.
      float onda(vec2 p){vec2 w=p+vec2(rn(p*.13)*5.,rn(p*.17+9.)*4.);float a=sin(w.y*4.3+w.x*1.1+rn(p*.5)*3.);float b=sin(w.y*9.7-w.x*2.3+rn(p*.9)*4.);return (1.-abs(a))*.75+b*.12;}
      void main() {`)
    .replace('#include <map_fragment>',`
      float d=length(vW-cameraPosition);perto=1.-smoothstep(16.,62.,d);
      float grande=fbm(vW.xz*.021),medio=rn(vW.xz*.23);
      pedra=smoothstep(.80,.66,vWn.y+(medio-.5)*.1);
      sulco=onda(vW.xz);dS=vec2(onda(vW.xz+vec2(.07,0.))-sulco,onda(vW.xz+vec2(0.,.07))-sulco)*perto;
      vec3 grao=texture2D(areia,vW.xz*.37).rgb,grao2=texture2D(areia,vW.zx*.071).rgb;
      float l=dot(grao,vec3(.33))*.6+dot(grao2,vec3(.33))*.4;
      vec3 c=mix(vec3(.62,.29,.115),vec3(.92,.56,.26),clamp(grande*1.35-.1,0.,1.));
      c*=.60+.72*l;c*=mix(1.,.80+.30*sulco,perto);c*=.9+.2*medio;
      c=mix(c,vec3(.50,.27,.15),smoothstep(3.5,-3.,vW.y)*.28);
      // Areia solta a correr rente ao chão, na direção do vento.
      vec2 v=normalize(uVento+1e-4),r=vec2(dot(vW.xz,v),dot(vW.xz,vec2(-v.y,v.x)));
      float corre=smoothstep(.62,.86,fbm(vec2(r.x*.10-uT*1.7,r.y*.75)))*(.25+.75*uTor.z);
      c=mix(c,vec3(1.,.77,.50),corre*.42);
      // Paredes de arenito em camadas.
      vec2 ur=abs(vWn.x)>abs(vWn.z)?vW.zy:vW.xy;
      float cam=vW.y*.62+fbm(ur*.12)*2.2;vec3 est=mix(vec3(.46,.20,.115),vec3(.86,.50,.28),smoothstep(.2,.8,rn(vec2(cam*1.7,3.))));
      est=mix(est,vec3(.95,.71,.47),smoothstep(.72,.9,rn(vec2(cam*3.1,8.))));
      vec3 cr=est*(.45+1.1*dot(texture2D(rocha,ur*.16).rgb,vec3(.33)))*(vW.y<-1.?mix(.35,1.,smoothstep(-26.,-2.,vW.y)):1.);
      c=mix(c,cr,pedra);
      // Anel do tornado: marca o limite de onde o vento leva o carro.
      float dt=distance(vW.xz,uTor.xy),an=atan(vW.z-uTor.y,vW.x-uTor.x);
      float anel=smoothstep(.75,.0,abs(dt-uTor.w))*smoothstep(.25,.45,abs(fract(an*3.82+uT*.35)-.5)+.12)*uTor.z;
      float brasa=smoothstep(30.,5.,dt+7.*rn(vec2(an*5.+uT*1.4,dt*.22-uT)))*uTor.z;
      diffuseColor.rgb*=c*(1.-brasa*.35);
      vec3 brilhoTor=uCorTor*(anel*1.5+brasa*.20);`)
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=brilhoTor;')
    .replace('#include <normal_fragment_maps>',`
      vec3 wn=normalize(vWn),w1=normalize(wn-vec3(dS.x,0.,dS.y)*1.5);
      vec3 rn3=texture2D(rochaN,ur*.16).xyz*2.-1.;vec3 hz=normalize(vec3(wn.z,0.,-wn.x)+1e-4);
      vec3 w2=normalize(wn+(hz*rn3.x+vec3(0.,1.,0.)*rn3.y)*1.5);
      normal=normalize((viewMatrix*vec4(mix(w1,w2,pedra),0.)).xyz);`)
  }
  const m=new T.Mesh(g,mat);m.receiveShadow=true;m.castShadow=true;m.frustumCulled=false
  cena.add(m);return m
}

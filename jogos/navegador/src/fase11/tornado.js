// Funil em três cascas de areia, colar de nuvem, saia de pó e destroços a voar.
import * as T from 'three'
import {RUIDO} from './luz.js'
import {alturaVista} from './chao.js'
const ALT=118
export const raioEm=h=>5.4+3.2*Math.exp(-h*9)+30*Math.pow(h,1.75)+30*Math.pow(Math.max(0,h-.72)/.28,2.2)
export function criarTornado(cena,f){
  const grupo=new T.Group();cena.add(grupo)
  const cascas=[]
  const comum={t:{value:0},cor:{value:new T.Color(1,.7,.2)},forca:{value:1},fogColor:{value:new T.Color()}}
  const g=new T.CylinderGeometry(1,1,1,72,64,true)
  {const p=g.attributes.position
    for(let i=0;i<p.count;i++){const h=p.getY(i)+.5,r=raioEm(h);p.setXYZ(i,p.getX(i)*r,h*ALT,p.getZ(i)*r)}
    g.computeBoundingSphere()}
  const DOBRA=`vec2 dobra(float h){return vec2(sin(h*3.4-t*.55)*7.+sin(h*8.+t*.9)*1.6,cos(h*2.7-t*.47)*6.)*h;}`
  ;[[1.14,.52,.8],[1,.9,1],[.78,.97,1.5]].forEach(([esc,op,vel],i)=>{
    const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:i===1&&false,side:i===2?T.DoubleSide:T.FrontSide,
      uniforms:{...comum,op:{value:op},vel:{value:vel},s:{value:i*4.7}},
      vertexShader:`varying vec2 q;varying vec3 n,w;uniform float t,s;${DOBRA}
      void main(){q=uv;vec3 p=position;float h=uv.y;p.xz*=${esc.toFixed(2)}*(1.+.07*sin(h*21.-t*3.+s)+.05*sin(atan(p.z,p.x)*3.+t*2.));p.xz+=dobra(h);
        n=normalize(vec3(position.x,0.,position.z));w=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader:`varying vec2 q;varying vec3 n,w;uniform float t,op,vel,s,forca;uniform vec3 cor,fogColor;${RUIDO}
      // Ruído que fecha em volta do funil: mistura as duas pontas da costura.
      float volta(vec2 p,float n0){float x=fract(p.x)*n0,a=fbm(vec2(x,p.y)),b=fbm(vec2(x-n0,p.y));return mix(a,b,smoothstep(.72,1.,fract(p.x)));}
      void main(){
        float h=q.y,x=q.x+h*1.35;
        float a=volta(vec2(x-t*.17*vel,h*7.-t*.35+s),7.),b=volta(vec2(x*1.-t*.29*vel+.3,h*19.-t*.8+s),16.);
        float e=a*.62+b*.38;vec3 v=normalize(cameraPosition-w);float f=abs(dot(normalize(vec3(v.x,0.,v.z)),n));
        float luz=.5+.5*dot(n,normalize(vec3(-.62,0.,-.60)));
        vec3 areia=mix(vec3(.30,.17,.095),vec3(1.02,.66,.38),smoothstep(.32,.70,e));
        vec3 alto=mix(vec3(.030,.034,.048),vec3(.36,.29,.27),smoothstep(.36,.72,e));
        vec3 c=mix(areia,alto,smoothstep(.03,.36,h+(e-.5)*.3));
        c*=.42+1.0*luz*luz+.35*smoothstep(.5,.75,b);
        c+=cor*smoothstep(.27,.0,h)*(.10+1.1*smoothstep(.5,.74,e))*forca*.7;
        c=mix(c,fogColor*.7,.04+.26*smoothstep(80.,280.,distance(w,cameraPosition)));
        float al=op*smoothstep(.0,.62,f+(e-.5)*1.1)*smoothstep(1.,.80,h)*mix(1.,smoothstep(.30,.55,e+.12),.55);
        gl_FragColor=vec4(c,clamp(al,0.,1.));
      }`}))
    m.renderOrder=i===2?1:i===1?2:3;m.frustumCulled=false;cascas.push(m);grupo.add(m)
  })
  // Destroços: pedras, tábuas, galhos e panos em órbitas próprias.
  const formas=[[new T.BoxGeometry(1.5,.09,.26),0x8a6038],[new T.IcosahedronGeometry(.36,0),0x9a6240],[new T.ConeGeometry(.24,1.1,5),0x55713a],[new T.PlaneGeometry(1,.7,2,1),0xc4553a]]
  const soltos=formas.map(([geo,cor],k)=>{
    const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color:cor,roughness:.9,side:T.DoubleSide,flatShading:true}),k===1?70:34)
    m.frustumCulled=false;m.castShadow=false;grupo.add(m);return m
  })
  const o=new T.Object3D()
  return {grupo,
    atualizar(t,dt,tor,cor,poeira,visivel,saia=true){
      grupo.visible=visivel;if(!visivel)return
      const y=Math.max(-3,alturaVista(tor.x,tor.z))
      grupo.position.set(tor.x,y-1.5,tor.z)
      comum.t.value=t;comum.cor.value.lerp(cor,Math.min(1,dt*4));comum.fogColor.value.copy(cena.fog.color);comum.forca.value=.6+.4*(tor.forca??1)
      soltos.forEach((m,k)=>{
        for(let i=0;i<m.count;i++){
          const s=i*7.13+k*31,q=.5+.5*Math.sin(s*3.7),h=(.02+.42*((s*.137+t*(.012+.02*q))%1)),r=raioEm(h)*(1.05+.8*q)+1.5
          const a=s-t*(2.5-1.3*q)*(6/(3+r*.35))
          o.position.set(Math.cos(a)*r+Math.sin(h*3.4-t*.55)*7*h,h*ALT,Math.sin(a)*r+Math.cos(h*2.7-t*.47)*6*h)
          o.rotation.set(t*(1.4+q*2)+s,t*1.7+s,s);o.scale.setScalar(.6+q*.95);o.updateMatrix();m.setMatrixAt(i,o.matrix)
        }
        m.instanceMatrix.needsUpdate=true
      })
      if(!saia||dt<=0)return
      for(let i=0;i<3;i++){
        const a=Math.random()*6.283,r=5+Math.random()*7,x=tor.x+Math.cos(a)*r,z=tor.z+Math.sin(a)*r
        poeira.soltar(x,alturaVista(x,z)+.8,z,Math.sin(a)*11,2.4+Math.random()*3,-Math.cos(a)*11,2.6+Math.random()*2.4,1.3,.19,[.74,.42,.22])
      }
    }}
}

// Nuvens de areia: um só desenho para rodas, passos, sonda e saia do tornado.
import * as T from 'three'
const N=520
export function criarPoeira(cena){
  const g=new T.InstancedBufferGeometry(),b=new T.PlaneGeometry(1,1)
  g.index=b.index;g.attributes.position=b.attributes.position;g.attributes.uv=b.attributes.uv
  const a=new T.InstancedBufferAttribute(new Float32Array(N*4),4),c=new T.InstancedBufferAttribute(new Float32Array(N*4),4)
  a.setUsage(T.DynamicDrawUsage);c.setUsage(T.DynamicDrawUsage)
  g.setAttribute('onde',a);g.setAttribute('tom',c);g.instanceCount=N
  const u={fogColor:{value:new T.Color()}}
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
    vertexShader:`attribute vec4 onde,tom;varying vec2 q;varying vec4 cor;varying float s;
    void main(){q=uv*2.-1.;cor=tom;s=float(gl_InstanceID)*.37;float a=s*5.;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
      vec4 p=viewMatrix*vec4(onde.xyz,1.);cor.a*=smoothstep(.8,3.5,-p.z);p.xy+=r*position.xy*onde.w;gl_Position=onde.w>0.?projectionMatrix*p:vec4(2.,2.,2.,1.);}`,
    fragmentShader:`varying vec2 q;varying vec4 cor;varying float s;uniform vec3 fogColor;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float r=length(q),e=n(q*2.1+s*7.)*.6+n(q*5.+s*3.)*.4;float a=smoothstep(1.,.15,r+(e-.5)*.95)*cor.a;if(a<.004)discard;
      gl_FragColor=vec4(cor.rgb*(.72+.5*e)*(.6+.5*fogColor.r),a);}`})
  const m=new T.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=4;cena.add(m)
  const p=Array.from({length:N},()=>({v:0}));let i=0
  return {
    soltar(x,y,z,vx=0,vy=.6,vz=0,tam=.7,vida=1.1,forca=.5,cor=[.88,.62,.38]){
      Object.assign(p[i],{x,y,z,vx,vy,vz,tam,vida,v:vida,forca,cor});i=(i+1)%N
    },
    limpar(){for(const o of p)o.v=0},
    atualizar(dt,fog){
      u.fogColor.value.copy(fog)
      p.forEach((o,k)=>{
        if(o.v<=0){a.array[k*4+3]=0;return}
        o.v-=dt;const f=1-o.v/o.vida
        o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.vx*=1-dt*1.4;o.vz*=1-dt*1.4;o.vy*=1-dt
        a.array.set([o.x,o.y,o.z,o.v>0?o.tam*(1+f*2.4):0],k*4)
        c.array.set([...o.cor,Math.max(0,o.forca*Math.min(1,f*7)*(1-f))],k*4)
      })
      a.needsUpdate=c.needsUpdate=true
    }
  }
}

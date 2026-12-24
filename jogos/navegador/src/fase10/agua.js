import * as T from 'three'
import {leito} from './plano.js'
export function rio(cena,M){
  const g=new T.PlaneGeometry(23,308,28,246).rotateX(-Math.PI/2).translate(0,0,-140)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+leito(-p.getZ(i)))
  const u={tempo:{value:0},alvo:{value:new T.Vector3()},tex:{value:M.tx.seixosN}}
  const agua=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,
    vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p;uniform vec3 alvo;uniform float tempo;uniform sampler2D tex;
    void main(){
      vec2 uv=p.xz*vec2(.082,.27);float t=tempo*.08;
      vec2 ond=texture2D(tex,uv+vec2(.0,t)).rg+texture2D(tex,uv*.45-vec2(t*.3,t*.7)).rg-1.;
      vec3 n=normalize(vec3(ond.x*.23,1.,ond.y*.42));
      vec3 v=normalize(cameraPosition-p),r=reflect(-v,n);
      float brilho=max(dot(r,normalize(vec3(-.37,.19,-1.))),0.);
      vec3 cor=mix(vec3(.018,.19,.19),vec3(.39,.66,.68),pow(1.-clamp(dot(n,v),0.,1.),4.));
      cor+=vec3(1.,.55,.18)*(pow(brilho,32.)*.93+pow(brilho,440.)*4.);
      vec2 q=p.xz-alvo.xz;float d=abs(abs(q.x)-q.y*.38+ond.x*.28);
      float espuma=(1.-smoothstep(.0,.32,d))*smoothstep(-.15,.42,q.y)*(1.-smoothstep(2.,6.,q.y))*(1.-smoothstep(1.3,3.,alvo.y));
      float borrifo=pow(max(0.,1.-abs(abs(q.x+ond.y*.42)-q.y*.38)*3.9),2.)*smoothstep(.0,.45,q.y)*(1.-smoothstep(.36,6.,q.y))*(1.-smoothstep(1.3,3.,alvo.y));
      gl_FragColor=vec4(mix(cor+vec3(.88,1.,.91)*(espuma+borrifo),vec3(.99,.65,.42),smoothstep(32.,134.,distance(cameraPosition,p))),1.);
    }`}))
  cena.add(agua)
  return (t,j,p)=>{agua.visible=j.modo==='vara';u.tempo.value=t;u.alvo.value.copy(p)}
}

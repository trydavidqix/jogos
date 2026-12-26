// O sentido de cada bicho: um passe final sobre a imagem já pronta, com a profundidade da cena.
// Abelha: vê ultravioleta, quase não vê vermelho, e o céu mostra onde está o sol. Esquilo: vermelho e verde confundem-se, o cheiro salta à vista.
// Peixe: o que se vê apaga-se e fica o que se mexe, em anéis que correm pela água.
import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
export const MAX_ONDAS = 24, RAIO_ONDA = 6

const CORPO = {
  abelha: `
    // olho composto: favos nas margens
    vec2 g=q*vec2(px.y/px.x,1.)*mix(30.,44.,s); vec2 r=vec2(1.,1.732), h=r*.5, a=mod(g,r)-h, b=mod(g-h,r)-h; vec2 f=dot(a,a)<dot(b,b)?a:b; float borda=smoothstep(.40,.5,max(abs(f.x),dot(abs(f),vec2(.5,.866))));
    float margem=smoothstep(mix(.50,.30,s),mix(.80,.66,s),length(q*vec2(1.,.92)));
    vec2 lado=(f/g.xy); vec3 m=texture2D(A,u-f/(mix(30.,44.,s)*vec2(px.y/px.x,1.))*margem*.9).rgb; c=mix(c,m*(1.-.45*borda),margem*.85);
    float v=max(0.,c.b*1.1-max(c.r,c.g)*.55), am=min(c.r,c.g);
    vec3 uv=vec3(c.g*.42+c.b*.42,c.g*.55+c.r*.12,c.b*1.05+c.r*.16+.05); uv+=vec3(.42,.14,.62)*v;
    // o céu fica polarizado: uma faixa clara aponta o sol
    vec3 d=normalize(mundo(u,.9999)-olho); float z=texture2D(P,u).r, az=dot(normalize(d.xz+1e-5),normalize(sol.xz)); float ceu=step(.99995,z)*smoothstep(-.05,.35,d.y);
    uv=mix(uv,uv*.65+vec3(.45,.62,1.)*pow(max(0.,az),22.)*.8,ceu); uv+=vec3(1.,.85,.45)*pow(max(0.,az),900.)*.45*smoothstep(-.1,.05,d.y);
    c=mix(c,uv*1.3,s*.94);`,
  esquilo: `
    float k=dot(c.rg,vec2(.52,.48)); vec3 e=vec3(k*1.05,k*1.0,c.b*.92+k*.10); float m2=smoothstep(.34,.85,length(q*vec2(.85,1.)));
    vec2 o=q*.012*m2; c=mix(c,vec3(texture2D(A,u-o).r,c.g,texture2D(A,u+o).b),.6);
    c=mix(c,mix(vec3(dot(c,vec3(.3,.6,.1))),e,.55)*mix(1.,.62,m2),s*.9);`,
  peixe: `
    vec3 w=mundo(u,texture2D(P,u).r), dx=mundo(u+vec2(px.x*1.5,0.),texture2D(P,u+vec2(px.x*1.5,0.)).r)-w, dy=mundo(u+vec2(0.,px.y*1.5),texture2D(P,u+vec2(0.,px.y*1.5)).r)-w;
    vec3 n=normalize(cross(dx,dy)); float dist=length(w-olho), face=abs(dot(n,normalize(olho-w))), traco=pow(1.-face,3.);
    vec3 esc=vec3(.008,.030,.055)+vec3(.10,.38,.48)*traco*exp(-dist*.07)+c*.16; vec3 soma=vec3(0.);
    for(int i=0;i<${MAX_ONDAS};i++){ vec4 o=ondas[i]; if(forca[i]<=0.) continue; float raio=o.w*${RAIO_ONDA.toFixed(1)}*(.6+.4*forca[i]), l=length(w-o.xyz), some=(1.-o.w)*(1.-o.w);
      soma+=vec3(.35,.95,1.)*forca[i]*some*(exp(-pow((l-raio)*5.5,2.))+.25*exp(-pow((l-raio*.72)*6.,2.)))*1.5;
      // o anel também se vê na água, entre o olho e o fundo
      vec3 dir=(w-olho)/dist, rel=o.xyz-olho; float t0=dot(rel,dir), perto=length(rel-dir*clamp(t0,0.,dist)); soma+=vec3(.30,.75,1.)*forca[i]*some*exp(-pow((perto-raio)*(4.5+6./(1.+dist)),2.))*step(0.,t0)*.45;
      soma+=vec3(.7,1.,1.)*forca[i]*some*exp(-perto*perto*30.)*step(0.,t0)*step(t0,dist+.6)*1.4; }
    c=mix(c,esc+soma,s);`,
}
export function criarVisao(renderer, imagem, cam, bicho, sol) {
  const rt = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }), quad = new FullScreenQuad()
  const ondas = Array.from({ length: MAX_ONDAS }, () => new T.Vector4()), forca = new Float32Array(MAX_ONDAS)
  const u = { A: { value: rt.texture }, P: { value: imagem.profundidade }, px: { value: new T.Vector2() }, s: { value: 0 }, inv: { value: cam.projectionMatrixInverse }, mundoCam: { value: cam.matrixWorld }, olho: { value: cam.position }, sol: { value: sol }, ondas: { value: ondas }, forca: { value: forca }, veu: { value: 0 } }
  quad.material = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: u, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D A,P; uniform vec2 px; uniform float s,veu; uniform mat4 inv,mundoCam; uniform vec3 olho,sol; uniform vec4 ondas[${MAX_ONDAS}]; uniform float forca[${MAX_ONDAS}];
      vec3 mundo(vec2 q,float d){ vec4 p=inv*vec4(vec3(q,d)*2.-1.,1.); return (mundoCam*vec4(p.xyz/p.w,1.)).xyz; }
      void main(){ vec3 c=texture2D(A,u).rgb; vec2 q=u-.5; if(s>.004){ ${CORPO[bicho]} } gl_FragColor=vec4(clamp(c,0.,1.)*(1.-veu),1.); }` })
  return {
    u, tamanho(w, h) { rt.setSize(w, h); u.px.value.set(1 / w, 1 / h) },
    ondas(lista) { for (let i = 0; i < MAX_ONDAS; i++) { const o = lista[i]; forca[i] = o ? o.forca : 0; if (o) ondas[i].set(o.x, o.y, o.z, o.idade) } },
    desenhar(t, foco, sentido) { u.s.value = sentido; imagem.desenhar(t, foco, rt); renderer.setRenderTarget(null); quad.render(renderer) },
  }
}

// A pele do mar: ondas, tons pintados, riscos de espuma nas cristas, rastro e sombras de cardumes. Tudo num só desenho.
import * as T from 'three'
import { GLSL } from './ondas.js'
import { ILHAS } from './plano.js'
import { uni } from './tinta.js'
const { abs, sign, sin, cos, hypot, min, max, PI } = Math
const cor = (h) => new T.Color(h)
export const HORIZONTE = [cor('#a9dcf6'), cor('#c65aa8')]

export function criarAgua(cena, campo) {
  const N = 300, g = new T.BufferGeometry(), p = new Float32Array((N + 1) ** 2 * 3), idx = []
  // malha apertada ao pé do barco e larga até ao horizonte
  const f = (i) => { const u = i / N * 2 - 1, a = abs(u); return sign(u) * (a * 46 + a ** 4 * 120 + a ** 9 * 1300) }
  for (let j = 0, k = 0; j <= N; j++) for (let i = 0; i <= N; i++) { p[k++] = f(i); p[k++] = 0; p[k++] = f(j) }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2) }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(idx)
  const tex = new T.DataTexture(campo.dados, campo.N, campo.N, T.RGFormat, T.FloatType); tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true
  const u = {
    t: uni.t, tarde: uni.tarde, sol: uni.sol, ruido: uni.ruido, campo: { value: tex }, canto: { value: new T.Vector3() }, casco: { value: new T.Matrix4() }, centro: { value: new T.Vector2() }, forca: { value: 1 }, barco: { value: new T.Vector4() }, luz: { value: new T.Vector3() },
    ilhas: { value: ILHAS.map((i) => new T.Vector3(i.x, i.z, i.r)) }, cardumes: { value: Array.from({ length: 10 }, () => new T.Vector4(0, 0, 0, 0)) }, tiposC: { value: Array.from({ length: 10 }, () => new T.Vector2()) }, brilhos: { value: Array.from({ length: 4 }, () => new T.Vector3(0, 0, -1)) },
    // fundo, corpo, claro, crista: de dia e à tarde
    c0: { value: [cor('#04195c'), cor('#04133f')] }, c1: { value: [cor('#0a3f9f'), cor('#0a2b66')] }, c2: { value: [cor('#1670cf'), cor('#0f4c86')] }, c3: { value: [cor('#46cdeb'), cor('#1f97a4')] }, espuma: { value: [cor('#ffffff'), cor('#ffe9f4')] }, longe: { value: HORIZONTE },
  }
  const m = new T.ShaderMaterial({
    uniforms: u, vertexShader: `uniform float t, forca; uniform vec2 centro; uniform sampler2D campo; uniform vec3 canto; varying vec3 P; varying float vH;
    ${GLSL}
    void main(){ vec3 p=position; p.xz+=centro; vec2 g; vec4 c; float d=length(position.xz), h=ondas(p.xz,t,forca,g,c)*(1.-smoothstep(500.,1000.,d)); vec2 q=(p.xz-canto.xy)*canto.z; if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.) h+=texture2D(campo,q).r; p.y=h; P=p; vH=h; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float t, forca, tarde; uniform vec3 sol, canto, luz; uniform vec4 barco; uniform mat4 casco; uniform sampler2D campo, ruido; uniform vec3 ilhas[${ILHAS.length}]; uniform vec4 cardumes[10]; uniform vec2 tiposC[10]; uniform vec3 brilhos[4];
    uniform vec3 c0[2], c1[2], c2[2], c3[2], espuma[2], longe[2]; varying vec3 P; varying float vH;
    ${GLSL}
    float deg(float a, float b, float x){ return smoothstep(a,b,x); }
    void main(){
      // dentro do casco não há mar
      vec3 b=(casco*vec4(P,1.)).xyz; float vb=(b.z+1.75)/3.75; if(vb>0.&&vb<1.&&b.y<1.05){ float w=.8*(vb<.45?.74+.26*sin(vb/.45*1.5708):pow(cos((vb-.45)/.55*1.5708),.62)); float bd=.46+.1*pow(1.-vb,3.)+.46*pow(vb,3.2), qd=-.36+.12*(1.-vb)*(1.-vb)+1.664*pow(max(0.,vb-.62),1.5), sb=pow(clamp((bd-b.y)/(bd-qd),0.,1.),1.11); w*=pow(max(0.,1.-sb*sb),.31); if(abs(b.x)<w-.05) discard; }
      vec2 p=P.xz, g; vec4 cr; float D=distance(cameraPosition,P); ondas(p,t,forca,g,cr);
      vec2 q=(p-canto.xy)*canto.z; float esp=0., mexe=0.; if(q.x>.01&&q.y>.01&&q.x<.99&&q.y<.99){ vec2 e=vec2(1./${campo.N}.,0.); vec2 a=texture2D(campo,q).rg; float w=1./(2.*${campo.dx.toFixed(3)}); vec2 gc=vec2(texture2D(campo,q+e.xy).r-texture2D(campo,q-e.xy).r,texture2D(campo,q+e.yx).r-texture2D(campo,q-e.yx).r)*w; g+=gc; esp=a.g; mexe=a.r; }
      vec3 A=mix(c0[0],c0[1],tarde), B=mix(c1[0],c1[1],tarde), C=mix(c2[0],c2[1],tarde), E=mix(c3[0],c3[1],tarde), W=mix(espuma[0],espuma[1],tarde), H=mix(longe[0],longe[1],tarde);
      // pinceladas que deslizam com o vento
      vec4 n1=texture2D(ruido,p*.011+vec2(t*.003,-t*.004)), n2=texture2D(ruido,p.yx*vec2(.034,.05)+vec2(-t*.007,t*.005)), n3=texture2D(ruido,p*.16+vec2(t*.012,t*.02)), n4=texture2D(ruido,p*.045+vec2(-t*.01,t*.006));
      vec3 n=normalize(vec3(-g.x,1.,-g.y)), v=normalize(cameraPosition-P); float face=dot(normalize(vec2(sol.x,sol.z)),-g);
      float L=.36+.62*face+.12*vH+(n1.r-.5)*.5+(n2.b-.5)*.3+mexe*.16; float af=1.+D*.004;
      vec3 cor=mix(A,B,deg(.26-.03*af,.26+.05*af,L)); cor=mix(cor,mix(B,C,.55),deg(.52-.02*af,.52+.05*af,L)); cor=mix(cor,C,deg(.74-.02*af,.74+.05*af,L)*.85);
      cor=mix(cor,mix(B,C,.7),.35*pow(1.-max(0.,dot(n,v)),4.));
      // pinceladas claras ao longo da onda, só de perto
      vec4 n5=texture2D(ruido,p.yx*vec2(.09,.13)+vec2(t*.01,-t*.006)); float pi=smoothstep(.66,.69,n5.b+(n4.r-.5)*.35)*(1.-smoothstep(35.,110.,D)); cor=mix(cor,mix(C,E,.28),pi*.5*smoothstep(.3,.7,L)); cor=mix(cor,A,smoothstep(.34,.31,n5.b+(n1.r-.5)*.3)*.4*(1.-smoothstep(35.,110.,D)));
      // água baixa junto às ilhas, com anéis de espuma
      float raso=99.; for(int i=0;i<${ILHAS.length};i++) raso=min(raso,distance(p,ilhas[i].xy)-ilhas[i].z); raso+=(n4.r-.5)*3.5;
      cor=mix(cor,mix(C,E,.55),(1.-smoothstep(2.,13.,raso))*.8); cor=mix(cor,E,(1.-smoothstep(.5,5.,raso))*.75);
      float anel=smoothstep(.8,.92,sin(raso*1.15+t*.9+n4.b*3.)+.12)*(1.-smoothstep(3.,9.,raso))*step(.36,n3.r+.12); float branco=max(anel*.9,1.-smoothstep(.1,.9,raso+(n3.r-.5)));
      // riscos nas cristas: nascem e morrem, afinam nas pontas e deixam um véu claro atrás
      float ciano=0.; for(int i=0;i<3;i++){ float a=i==0?1.:i==1?.8:.55, d=cr[i]; vec4 k=texture2D(ruido,p*(i==0?vec2(.0078,.0091):i==1?vec2(.0127,.0113):vec2(.021,.024))+float(i)*.37+t*.0016);
        float vivo=smoothstep(.5,.72,k.r+(forca-1.)*.1+(abrigo(p)-1.)*.22); float larg=vivo*(.5*a+D*.0034)*(.55+.9*n3.r); float bem=d+(n2.r-.5)*1.4*a+(n3.a-.5)*.35;
        branco=max(branco,smoothstep(larg,larg*.55,abs(bem))*step(.04,vivo)); ciano=max(ciano,vivo*smoothstep(-3.4*a,-.1,bem)*(1.-smoothstep(-.1,.9,bem))); }
      cor=mix(cor,mix(C,E,.75),ciano*.85*smoothstep(.25,.5,n3.r+ciano*.25));
      // manchas soltas de espuma velha
      float grao=texture2D(ruido,p*.47).g, mv=n1.r*.45+n4.r*.45+n3.r*.1+(grao-.35)*.14-abs(n3.g-.35)*.2-.785, mancha=smoothstep(0.,max(.004,fwidth(mv)*1.3),mv); branco=max(branco,mancha*(1.-smoothstep(90.,170.,D)));
      // espuma viva do barco e da baleia: tapete claro com flocos
      float floco=1.-texture2D(ruido,p*.31+vec2(t*.01,0.)).g, miudo=1.-texture2D(ruido,p*.83-vec2(0.,t*.015)).g; float fl=floco*.55+miudo*.45;
      cor=mix(cor,mix(C,E,.8),smoothstep(.06,.4,esp+(n3.r-.5)*.22)*.82); branco=max(branco,smoothstep(.0,.09,esp*.98-(1.08-fl)*.9));
      // cardumes: vultos que nadam em roda; dourado onde há tesouro
      for(int i=0;i<10;i++){ vec4 s=cardumes[i]; if(s.w<=0.) continue; vec2 o=p-s.xy; float r=length(o); if(r>s.z*1.35) continue; float tam=tiposC[i].x; float ang=atan(o.x,o.y), vel=t*.5*tiposC[i].y; float anelR=floor(r/tam), rr=(fract(r/tam)-.5); float qt=max(3.,floor(6.283*(anelR+.5)/2.6)); float aa=(ang/6.283+vel/(anelR+1.5)/3.+anelR*.37)*qt; float ca=(fract(aa)-.5)*2.6; float sorte=fract(sin((floor(aa)+anelR*17.+float(i)*31.)*12.9)*43758.5);
        ca+=.0; rr+=.1*sin(ca*3.+t*7.+sorte*6.); float corpo=1.-smoothstep(.16,.24,length(vec2(ca*.36,rr*(ca<-.45?.75:1.35)))); float rabo=(1.-smoothstep(.0,.08,abs(rr)-(-ca-.42)*.55))*step(ca,-.42)*step(-.86,ca);
        cor=mix(cor,A*.42,max(corpo,rabo)*s.w*step(.28,sorte)*(1.-smoothstep(s.z*.85,s.z*1.3,r))); }
      for(int i=0;i<4;i++){ vec3 b=brilhos[i]; if(b.z<0.) continue; float r=distance(p,b.xy); if(r>9.) continue; cor=mix(cor,E,(1.-smoothstep(2.5,6.,r+(n3.r-.5)*2.))*.45); cor=mix(cor,vec3(1.,.62,.06),(1.-smoothstep(1.2,1.6,r+(n3.r-.5)*1.4+.25*sin(t*2.)))*.92); vec2 o=(p-b.xy); float raio=max(0.,1.-abs(o.x)*2.6)*max(0.,1.-abs(o.y)*.33)+max(0.,1.-abs(o.y)*2.6)*max(0.,1.-abs(o.x)*.33); cor+=vec3(1.,.85,.4)*smoothstep(.25,.7,raio)*(.5+.5*sin(t*3.+float(i))); }
      // sombra do casco
      vec2 o=p-barco.xy; float sb=sin(barco.z), cb=cos(barco.z); vec2 l=vec2(-o.x*cb+o.y*sb,o.x*sb+o.y*cb); cor=mix(cor,A*.55,(1.-smoothstep(.55,1.15,length(l*vec2(1.05,.46)-sol.xz*vec2(-.3,-.2))))*.6*barco.w);
      cor=mix(cor,W,branco*.96);
      // faíscas de sol e caminho da lanterna
      vec3 h=normalize(sol+v); float br=pow(max(0.,dot(normalize(n+vec3((n4.r-.5)*.3,0.,(n1.r-.5)*.3)),h)),38.), cint=texture2D(ruido,p*vec2(.21,.34)+vec2(-t*.03,t*.02)).b*.6+texture2D(ruido,p*.7+t*.02).a*.4; cor=mix(cor,mix(vec3(1.,1.,.96),vec3(1.,.72,.45),tarde),smoothstep(.0,.02,br*.36+cint-.95)*(1.-branco)*smoothstep(260.,60.,D));
      vec2 dl=cameraPosition.xz-luz.xz; float cl=length(dl); dl/=cl; vec2 ol=p-luz.xz; float ao=dot(ol,dl), pe=abs(dot(ol,vec2(-dl.y,dl.x))); cor+=vec3(1.,.56,.12)*luz.y*step(0.,ao)*(1.-smoothstep(1.6,3.6,ao))*smoothstep(.52,.6,texture2D(ruido,vec2(ol.x*.4,ol.y*.4)+vec2(t*.1,-t*.16)).b+.3*(1.-pe*3.4))*(1.-smoothstep(.1,.3,pe))*.85;
      cor=mix(cor,mix(B,H,.32),smoothstep(120.,520.,D)*.8); cor=mix(cor,H,smoothstep(420.,1250.,D));
      gl_FragColor=vec4(cor,1.);
      #include <colorspace_fragment>
    }` })
  const malha = new T.Mesh(g, m); malha.frustumCulled = false; cena.add(malha)
  return {
    u, malha,
    atualizar(j, barco) {
      if (campo.novo) { campo.empacotar(); tex.needsUpdate = true; campo.novo = false }
      const [x, z] = campo.canto; u.canto.value.set(x, z, 1 / campo.lado); u.forca.value = j.mar; const b = j.mov; u.centro.value.set(b.pos.x, b.pos.z); u.casco.value.copy(barco.grupo.matrixWorld).invert(); u.barco.value.set(b.pos.x, b.pos.z, b.angulo, b.noAr ? .5 : 1)
      const l = j.cardumes.map((s) => [hypot(s.x - b.pos.x, s.z - b.pos.z), s]).sort((a, c) => a[0] - c[0]); u.cardumes.value.forEach((v, i) => { const s = l[i]?.[1]; if (s && l[i][0] < 130) { v.set(s.x, s.z, s.r, .78); u.tiposC.value[i].set(s.modo === 'corso' ? 2.5 : s.modo === 'vara' ? 1.45 : .85, s.modo === 'corso' ? 1.5 : 1) } else v.w = 0 })
    },
  }
}

/** Os dois riscos que o casco deixa: fitas que abrem e se desfazem. */
export function criarRastro(cena) {
  const N = 90, fitas = [-1, 1].map((lado) => {
    const g = new T.BufferGeometry(), p = new T.BufferAttribute(new Float32Array(N * 9), 3), a = new T.BufferAttribute(new Float32Array(N * 9), 3), idx = []; for (let i = 0; i < N - 1; i++) for (let k = 0; k < 2; k++) { const q = i * 3 + k; idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3) } g.setAttribute('position', p); g.setAttribute('dado', a); g.setIndex(idx)
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ruido: uni.ruido, tarde: uni.tarde }, vertexShader: 'attribute vec3 dado; varying vec3 d; varying vec2 w; void main(){ d=dado; w=position.xz; vec4 v=viewMatrix*vec4(position,1.); v.z+=.12; gl_Position=projectionMatrix*v; }', fragmentShader: `varying vec3 d; varying vec2 w; uniform sampler2D ruido; uniform float tarde; void main(){ float lado=abs(d.x), r=texture2D(ruido,vec2(d.z*.09,d.x*.17)).b, f=1.-texture2D(ruido,w*.62).g, v=d.y; float larg=(.06+.62*r*r)*(.4+.6*v); float b=smoothstep(larg+.06,larg-.04,lado)*smoothstep(.72,.75,v*.75+f*.55+r*.35); float c=smoothstep(1.,.45,lado)*v*.55; if(max(b,c)<.03) discard; gl_FragColor=vec4(mix(mix(vec3(.12,.62,.8),vec3(.05,.35,.42),tarde),mix(vec3(1.),vec3(1.,.86,.94),tarde),b),max(b,c)); 
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = 2; cena.add(m); return { lado, g, p, a, pts: [] }
  }); let falta = 0, corrida = 0
  return {
    atualizar(dt, b, altura) {
      const v = b.velocidade; corrida += v * dt; falta += dt; const novo = falta > .055; if (novo) falta = 0
      for (const f of fitas) {
        const s = sin(b.angulo), c = cos(b.angulo), x = b.pos.x - s * 1.75 - c * .52 * f.lado, z = b.pos.z - c * 1.75 + s * .52 * f.lado, ponto = { x, z, vx: -c * f.lado * (.22 + v * .055), vz: s * f.lado * (.22 + v * .055), vida: b.noAr || v < 1 ? 0 : min(1, v * .24), d: corrida }
        if (novo || !f.pts.length) { f.pts.unshift(ponto); if (f.pts.length > N) f.pts.pop() } else Object.assign(f.pts[0], ponto)
        f.pts.forEach((k, i) => { if (!i) return; k.x += k.vx * dt; k.z += k.vz * dt; k.vx *= 1 - .3 * dt; k.vz *= 1 - .3 * dt; k.vida -= dt * .21 })
        for (let i = 0; i < N; i++) {
          const k = f.pts[min(i, f.pts.length - 1)], o = f.pts[min(i + 1, f.pts.length - 1)], e = f.pts[max(0, min(i, f.pts.length) - 1)]; let tx = o.x - e.x, tz = o.z - e.z; const l = hypot(tx, tz) || 1; tx /= l; tz /= l; const vida = i < f.pts.length ? max(0, k.vida) : 0, w = .16 + (1 - vida) * .55
          for (let q = 0; q < 3; q++) { const d = (q - 1) * w, px = k.x - tz * d, pz = k.z + tx * d; f.p.setXYZ(i * 3 + q, px, vida ? altura(px, pz) + .05 : -50, pz); f.a.setXYZ(i * 3 + q, q - 1, vida, k.d) }
        }
        f.p.needsUpdate = f.a.needsUpdate = true
      }
    }, limpar() { for (const f of fitas) f.pts.length = 0 },
  }
}

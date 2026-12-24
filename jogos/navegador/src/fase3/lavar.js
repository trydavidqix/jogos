// A brincadeira da fase 3: mosaicos debaixo de lodo, o jato que os lava, água a escorrer, respingos e névoa.
import { MOSAICOS, SALA } from './plano.js'
import { pastilhas } from './desenhos.js'

const { sin, cos, max, min, exp, hypot, random } = Math
const NX = 96, NY = 64

export function criarLavar(T) {
  const grupo = new T.Group(), uni = { t: { value: 0 } }
  const tex = (c, cor) => { const x = new T.CanvasTexture(c); if (cor) x.colorSpace = T.SRGBColorSpace; x.anisotropy = 8; return x }
  const RUIDO = `float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float r2(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(h2(i),h2(i+vec2(1,0)),q.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),q.x),q.y); }
    float fb(vec2 p){ return r2(p)*.5+r2(p*2.1+3.)*.26+r2(p*4.3+7.)*.14+r2(p*9.1)*.10; }`
  const quadros = MOSAICOS.map((m, i) => {
    const pt = pastilhas(i, m.larg, m.alt, i === 2 ? 220 : 300), dados = new Uint8Array(NX * NY * 4), mask = new T.DataTexture(dados, NX, NY); mask.magFilter = mask.minFilter = T.LinearFilter; mask.needsUpdate = true
    const u = { mask: { value: mask }, t: uni.t, tam: { value: new T.Vector2(m.larg, m.alt) }, luz: { value: -1 }, vivo: { value: 0 } }
    const mat = new T.MeshStandardMaterial({ map: tex(pt.cor, true), normalMap: tex(pt.nor), roughnessMap: tex(pt.orm), roughness: 1, metalness: 1, normalScale: new T.Vector2(.9, .9) }); mat.metalnessMap = mat.roughnessMap
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, Object.fromEntries(Object.entries(u).map(([k, v]) => ['q' + k, v])))
      const cab = `uniform sampler2D qmask; uniform vec2 qtam; uniform float qt,qluz,qvivo; varying vec2 vQ; ${RUIDO}
        // quanto lodo resta: a borda desfaz-se em línguas, não numa linha
        float lodo(vec2 q){ float m=texture2D(qmask,q).r, n=fb(q*qtam*1.5); return smoothstep(.02,.34,(1.-m)*1.36-.18+(n-.5)*.62*smoothstep(0.,.25,m)*smoothstep(1.,.8,m)-step(.999,m)); }
        float grosso(vec2 q){ vec2 p=q*qtam; return lodo(q)*(.40+.75*fb(p*2.6)+.35*r2(vec2(p.x*5.,p.y*.8))); }`
      s.vertexShader = s.vertexShader.replace('void main() {', cab + '\nvoid main() { vQ=uv;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z+=grosso(uv)*.085;')
      s.fragmentShader = s.fragmentShader.replace('void main() {', cab + '\n float L=0., molha=0., rego=0.;\nvoid main() {')
        .replace('#include <map_fragment>', `#include <map_fragment>
          vec2 p=vQ*qtam; L=lodo(vQ); molha=texture2D(qmask,vQ).g; float n=fb(p*2.6), fio=r2(vec2(p.x*16.+r2(p*2.)*2.,p.y*1.2+qt*2.6));
          rego=molha*smoothstep(.50,.78,fio)*(1.-L);
          vec3 verde=mix(vec3(.030,.052,.018),vec3(.135,.150,.042),n); verde=mix(verde,vec3(.105,.070,.030),smoothstep(.52,.80,r2(p*.9+4.))); verde*=.7+.6*r2(vec2(p.x*7.,p.y*.9));
          diffuseColor.rgb*=mix(1.,.80,molha*(1.-L)); diffuseColor.rgb=mix(diffuseColor.rgb,verde,L); diffuseColor.rgb+=rego*vec3(.10,.12,.12);
          diffuseColor.rgb*=1.-.45*smoothstep(.0,.5,L)*smoothstep(1.,.5,L);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(roughnessFactor,roughnessFactor*.45,molha),.36+.3*fb(vQ*qtam*7.),L);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor*=(1.-L)*.85;')
        .replace('#include <normal_fragment_maps>', `
          vec3 n0=normal;
          #include <normal_fragment_maps>
          { float a0=grosso(vQ), ax=grosso(vQ+vec2(.012/qtam.x,0.)), ay=grosso(vQ+vec2(0.,.012/qtam.y)); vec3 g=vec3(a0-ax,a0-ay,0.)*.085/.012; vec3 X=normalize((viewMatrix*vec4(${f(cos(m.rumo))},0.,${f(-sin(m.rumo))},0.)).xyz), Y=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); normal=normalize(mix(normal,n0,L)+X*g.x*.9+Y*g.y*.9+(X*(r2(vQ*qtam*18.+vec2(0.,qt*3.))-.5)*.35)*rego); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { float faixa=smoothstep(.16,0.,abs((vQ.x+vQ.y*.45)-qluz)); totalEmissiveRadiance+=diffuseColor.rgb*(1.-L)*(faixa*2.6+qvivo*(.16+.10*sin(qt*1.3+h2(floor(vQ*qtam/.052))*40.)))+vec3(1.,.72,.3)*faixa*.35*step(.78,h2(floor(vQ*qtam/.052)))*(1.-L); }`)
    }
    const g = new T.PlaneGeometry(m.larg, m.alt, 96, 64), o = new T.Mesh(g, mat); o.position.set(m.x + sin(m.rumo) * .02, m.y, m.z + cos(m.rumo) * .02); o.rotation.y = m.rumo; o.receiveShadow = true; grupo.add(o)
    return { m, u, mask, dados, versao: -1, molha: new Float32Array(NX * NY), limpa: 0, pronta: false, viva: false }
  })

  // ---- jato: tubo que cai um pouco e abre na ponta
  const uj = { a: { value: new T.Vector3() }, b: { value: new T.Vector3() }, forca: { value: 0 }, t: uni.t }
  const nt = 40, nl = 12, pos = [], idx = []; for (let i = 0; i <= nt; i++) for (let j = 0; j <= nl; j++) pos.push(i / nt, j / nl, 0); for (let i = 0; i < nt; i++) for (let j = 0; j < nl; j++) { const k = i * (nl + 1) + j; idx.push(k, k + nl + 1, k + 1, k + 1, k + nl + 1, k + nl + 2) }
  const gj = new T.BufferGeometry(); gj.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gj.setIndex(idx)
  const mj = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: uj,
    vertexShader: `uniform vec3 a,b; uniform float forca,t; varying vec3 vN,vV; varying vec2 u; ${RUIDO}
      vec3 eixo(float s){ vec3 p=mix(a,b,s); p.y+=sin(s*3.14159)*length(b-a)*.018; return p; }
      void main(){ float s=position.x, g=position.y*6.28318; vec3 p=eixo(s), d=normalize(eixo(s+.01)-eixo(s-.01)), x=normalize(cross(d,vec3(0.,1.,0.))), y=cross(x,d); float r=(.038+.12*s*s)*(1.+.42*(r2(vec2(g*1.6,s*9.-t*21.))-.5)*(.4+s))*forca; vN=x*cos(g)+y*sin(g); p+=vN*r; vV=cameraPosition-p; u=vec2(position.y,s); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float t,forca; varying vec3 vN,vV; varying vec2 u; ${RUIDO}
      void main(){ vec3 n=normalize(vN), v=normalize(vV); float f=1.-abs(dot(n,v)), risco=r2(vec2(u.x*22.,u.y*14.-t*26.)), esp=smoothstep(.45,.85,risco+u.y*.25); vec3 c=mix(vec3(.30,.55,.58),vec3(.92,1.,.98),.25+.55*esp+.45*pow(f,2.)); float a=(.34+.40*esp+.45*pow(f,1.5))*forca*smoothstep(0.,.02,u.y); gl_FragColor=vec4(c*1.25,min(a,.92)); }` })
  const jato = new T.Mesh(gj, mj); jato.frustumCulled = false; jato.renderOrder = 9; jato.visible = false; grupo.add(jato)

  // ---- respingos (gotas) e névoa, num só conjunto de pontos
  const N = 700, gp = new T.BufferGeometry(), P0 = new Float32Array(N * 3), V0 = new Float32Array(N * 3), D0 = new Float32Array(N * 4); D0.fill(-99); gp.setAttribute('position', new T.BufferAttribute(P0, 3)); gp.setAttribute('vel', new T.BufferAttribute(V0, 3)); gp.setAttribute('dado', new T.BufferAttribute(D0, 4)) // nasce, vida, tamanho, tipo
  const up = { t: uni.t, alto: { value: 900 }, chao: { value: SALA.chao } }, mp = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: up,
    vertexShader: `attribute vec3 vel; attribute vec4 dado; uniform float t,alto,chao; varying float a; varying float tipo; void main(){ float i=t-dado.x, k=i/dado.y; tipo=dado.w; vec3 p=position; float ar=tipo>1.5?2.6:.5; p+=vel*(1.-exp(-ar*i))/ar; p.y-=(tipo>1.5?.25:4.9)*i*i; p.y=max(p.y,chao+.02); a=i<0.||k>1.?0.:(tipo>1.5?sin(k*3.1416)*.30:1.-k*k); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=a<=0.?0.:min(alto*.35,alto*dado.z*(tipo>1.5?.6+2.4*k:1.)/max(-v.z,.3)); }`,
    fragmentShader: `varying float a,tipo; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q); if(d>1.||a<=0.) discard; if(tipo>1.5){ gl_FragColor=vec4(.86,.95,.93,a*pow(1.-d,1.6)); return; } vec3 c=tipo>.5?vec3(.17,.17,.06):vec3(.70,.88,.88); c+=vec3(1.)*smoothstep(.45,0.,length(q-vec2(-.3,-.35))); gl_FragColor=vec4(c,a*smoothstep(1.,.55,d)*.85); }` })
  const pontos = new T.Points(gp, mp); pontos.frustumCulled = false; pontos.renderOrder = 10; grupo.add(pontos); let k = 0, mexeu = false
  const solta = (x, y, z, vx, vy, vz, vida, tam, tipo) => { P0.set([x, y, z], k * 3); V0.set([vx, vy, vz], k * 3); D0.set([uni.t.value, vida, tam, tipo], k * 4); k = (k + 1) % N; mexeu = true }
  const s1 = () => random() * 2 - 1, luz = new T.PointLight(0xffd890, 0, 9, 1.6); grupo.add(luz); let resto = 0, forca = 0, seca = 0

  return {
    grupo, quadros,
    atualizar(t, dt, jogo, camera, altura = 900) {
      uni.t.value = t; up.alto.value = altura; const j = jogo?.jato; grupo.visible = !camera || camera.position.z < -36
      forca += ((j ? 1 : 0) - forca) * (1 - exp(-dt * 16)); jato.visible = forca > .02; uj.forca.value = forca
      if (j) {
        const A = uj.a.value, B = uj.b.value; if (!this.ant) B.set(j.bx, j.by, j.bz); A.set(j.ax, j.ay, j.az); B.lerp(new T.Vector3(j.bx, j.by, j.bz), 1 - exp(-dt * 22)); this.ant = true
        const m = MOSAICOS[j.mosaico]; let nx = 0, ny = 1, nz = 0; if (m) { nx = sin(m.rumo); nz = cos(m.rumo); ny = 0 } else if (j.by > SALA.chao + .1) { const d = hypot(j.ax - j.bx, j.az - j.bz) || 1; nx = (j.ax - j.bx) / d; nz = (j.az - j.bz) / d; ny = 0 }
        const sujo = m && jogo.limpeza[j.mosaico] < 1 ? 1 : 0; resto += dt * 300
        while (resto > 1) { resto--; const r = random(), px = B.x + s1() * .12 + nx * .06, py = B.y + s1() * .12 + ny * .06, pz = B.z + s1() * .12 + nz * .06; if (r < .22) solta(px, py, pz, nx * 1.4 + s1() * .9, .5 + s1() * .5, nz * 1.4 + s1() * .9, .7 + random() * .7, .22 + random() * .2, 2); else { const v = 1.2 + random() * 2.8; solta(px, py, pz, nx * v + s1() * 1.9, ny * v + s1() * 1.7 + 1, nz * v + s1() * 1.9, .45 + random() * .55, .018 + random() * .036, sujo && random() < .42 ? 1 : 0) } }
      } else { this.ant = false; resto = 0 }
      if (mexeu) { gp.attributes.position.needsUpdate = gp.attributes.vel.needsUpdate = gp.attributes.dado.needsUpdate = true; mexeu = false }
      // a máscara das regras passa para a textura; o molhado escorre para baixo e seca
      seca += dt; const passo = seca > .033; let bri = 0
      quadros.forEach((q, i) => {
        const M = jogo?.mascaras?.[i]; if (!M) return
        if (M.versao < q.versao || M.progresso === 0 && q.pronta) { q.molha.fill(0); q.u.luz.value = -1; q.u.vivo.value = 0; q.pronta = q.viva = false; q.versao = -1 }
        if (M.versao !== q.versao || (q.viva && passo)) {
          let ha = false; for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const e = y * NX + x, novo = M.dados[e]; if (novo > q.dados[e * 4] + 1) q.molha[e] = 1; if (passo) { const cima = y < NY - 1 ? q.molha[e + NX] : 0; q.molha[e] = max(q.molha[e] - seca * .28, cima * .985 - seca * .30, 0) } if (q.molha[e] > .01) ha = true; q.dados[e * 4] = novo; q.dados[e * 4 + 1] = min(255, q.molha[e] * 255) }
          q.viva = ha; q.versao = M.versao; q.mask.needsUpdate = true
        }
        if (M.limpa && !q.pronta) { q.pronta = true; q.u.luz.value = -.3 }
        if (q.pronta && q.u.luz.value < 2) { q.u.luz.value += dt * .85; bri = max(bri, 1); luz.position.set(q.m.x + sin(q.m.rumo) * 1.6, q.m.y, q.m.z + cos(q.m.rumo) * 1.6) }
        if (q.pronta) q.u.vivo.value += (1 - q.u.vivo.value) * (1 - exp(-dt * .8))
      }); if (passo) seca = 0
      luz.intensity += (bri * 26 - luz.intensity) * (1 - exp(-dt * 3));
    },
  }
}
const f = (n) => Number(n).toFixed(4)

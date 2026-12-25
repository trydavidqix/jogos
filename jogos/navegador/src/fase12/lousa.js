// A parede de giz: tudo desenhado à mão numa folha de canvas e colado na lousa.
import * as T from 'three'
import {sorte} from '../fase1/mata.js'
import {GIZ,suave,limitar} from './plano.js'
const {sin,cos,PI}=Math,PX=112
export const TINTAS=['#ffd23f','#58c8ff','#ff7fb0']
const BRANCO='#f1f0e6'
// Lápis em metros, y para cima, com o tremor de uma mão.
function caneta(w,h,y0,seed=1){
  const c=document.createElement('canvas');c.width=Math.ceil(w*PX);c.height=Math.ceil(h*PX)
  const x=c.getContext('2d'),R=sorte(seed+7);x.scale(PX,-PX);x.translate(w/2,-h-y0);x.lineCap=x.lineJoin='round'
  const t=k=>(R()-.5)*k
  const L=(pts,cor=BRANCO,g=.052,fecha)=>{
    const p=[];for(let i=0;i<pts.length-(fecha?0:1);i++){const a=pts[i],b=pts[(i+1)%pts.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.22));for(let k=0;k<n;k++)p.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}
    p.push(fecha?p[0]:pts.at(-1))
    for(let v=0;v<2;v++){x.strokeStyle=cor;x.globalAlpha=v?.55:.95;x.lineWidth=g*(v?.7:1);x.beginPath();p.forEach(([a,b],i)=>x[i?'lineTo':'moveTo'](a+t(.022+v*.02),b+t(.022+v*.02)));x.stroke()}
    x.globalAlpha=1
  }
  const O=(a,b,r,cor,g,ry=r,de=0,ate=2*PI)=>L(Array.from({length:19},(_,i)=>{const k=de+(ate-de)*i/18;return [a+r*cos(k),b+ry*sin(k)]}),cor,g)
  // Sombreado a traços dentro de uma forma.
  const H=(pts,cor=BRANCO,passo=.13,alfa=.5)=>{x.save();x.beginPath();pts.forEach((p,i)=>x[i?'lineTo':'moveTo'](...p));x.closePath();x.clip()
    const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),a=Math.min(...xs),b=Math.max(...xs),d=Math.min(...ys),e=Math.max(...ys)
    x.strokeStyle=cor;x.lineWidth=.042;x.globalAlpha=alfa;for(let k=a-(e-d);k<b;k+=passo){x.beginPath();x.moveTo(k+t(.05),d);x.lineTo(k+(e-d)+t(.05),e);x.stroke()}x.restore()}
  const S=(txt,a,b,tam,cor=BRANCO,alfa=1)=>{x.save();x.translate(a,b);x.scale(1,-1);x.globalAlpha=alfa;x.fillStyle=cor;x.font=`600 ${tam}px "Segoe Print","Comic Sans MS",cursive`;x.textAlign='center';x.fillText(txt,0,0);x.restore()}
  return {c,x,L,O,H,S,R}
}
const VS='varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
const FS='varying vec2 q;uniform sampler2D m;uniform float k,forca;void main(){vec4 c=texture2D(m,q);float n=fract(sin(dot(floor(q*90.),vec2(12.9,78.2)))*437.5);c.a*=smoothstep(q.x+.12*n,q.x+.12*n+.03,k*1.2)*forca;if(c.a<.01)discard;gl_FragColor=vec4(c.rgb*1.05,c.a);}'
export function criarLousa(cena){
  const g=new T.Group();cena.add(g);const cache=new Map()
  function folha(nome,w,h,y0,fn,forca=1){
    if(!cache.has(nome)){const p=caneta(w,h,y0,nome.length*13+nome.charCodeAt(0));fn(p);const t=new T.CanvasTexture(p.c);t.anisotropy=4;t.colorSpace=T.SRGBColorSpace
      cache.set(nome,{geo:new T.PlaneGeometry(w,h).translate(0,y0+h/2,0),t})}
    const {geo,t}=cache.get(nome),m=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,depthTest:false,uniforms:{m:{value:t},k:{value:1},forca:{value:forca}}}))
    m.rotation.y=PI/2;m.position.x=-1.2;g.add(m);return m
  }
  const D={
    arvore:()=>folha('arvore',2,3,-.1,p=>{p.L([[-.09,0],[-.07,1.3]]);p.L([[.09,0],[.07,1.3]]);const b=Array.from({length:16},(_,i)=>{const a=i/16*2*PI;return [(.66+.09*(i%2))*cos(a),1.95+(.66+.09*(i%2))*sin(a)]});p.H(b);p.L(b,BRANCO,.055,true)}),
    pinheiro:()=>folha('pinheiro',1.8,3,-.1,p=>{const z=[];for(let i=0;i<9;i++)z.push([(i%2?1:-1)*(.62-.07*i),.35+i*.27]);p.L([[0,0],[0,.4],...z,[0,2.8]])}),
    casa:()=>folha('casa',3,3.6,-.1,p=>{p.L([[-1,0],[-1,1.4],[1,1.4],[1,0]]);const r=[[-1.25,1.4],[0,2.5],[1.25,1.4]];p.H(r);p.L(r,BRANCO,.055,true);p.L([[-.25,0],[-.25,.85],[.2,.85],[.2,0]]);p.L([[-.78,.75],[-.78,1.1],[-.45,1.1],[-.45,.75]],BRANCO,.045,true);p.O(.62,.95,.18);p.L([[.62,2],[.62,2.7],[.85,2.7],[.85,1.8]]);p.L(Array.from({length:12},(_,i)=>[.74+.13*sin(i*.9)*(.4+i*.08),2.8+i*.055]),BRANCO,.035)}),
    flor:()=>folha('flor',.8,1.2,-.1,p=>{p.L([[0,0],[.03,.62]]);for(let i=0;i<6;i++)p.O(.13*cos(i*1.05)+.03,.75+.13*sin(i*1.05),.075,BRANCO,.035);p.O(.03,.75,.05);p.L([[0,.25],[.18,.4]])}),
    nuvem:()=>folha('nuvem',3,1.6,0,p=>{const b=[];for(const [a,c,r,d,e] of [[-.85,.45,.33,PI*1.4,PI*.55],[-.35,.8,.42,PI*.95,PI*.25],[.35,.75,.38,PI*.8,PI*.1],[.9,.42,.3,PI*.6,-PI*.4]])for(let i=0;i<8;i++){const k=d+(e-d)*i/7;b.push([a+r*cos(k),c+r*sin(k)])}p.L(b,BRANCO,.05,true);p.H(b,BRANCO,.2,.28)}),
    pipa:()=>folha('pipa',1.6,3,0,p=>{const b=[[0,2.8],[.45,2.2],[0,1.4],[-.45,2.2]];p.H(b);p.L(b,BRANCO,.05,true);p.L([b[0],b[2]]);p.L([b[1],b[3]]);p.L(Array.from({length:14},(_,i)=>[.16*sin(i*.9),1.4-i*.1]),BRANCO,.035)}),
    sol:()=>folha('sol',2.6,2.6,0,p=>{p.O(0,1.3,.55);for(let i=0;i<11;i++){const a=i*.571;p.L([[.72*cos(a),1.3+.72*sin(a)],[(1.0+.1*(i%2))*cos(a),1.3+(1+.1*(i%2))*sin(a)]])}p.O(-.17,1.42,.03);p.O(.17,1.42,.03);p.O(0,1.25,.24,BRANCO,.045,.24,PI*1.15,PI*1.85)}),
    barco:()=>folha('barco',2.4,2.4,-.1,p=>{p.L([[-.9,.55],[-.6,.05],[.6,.05],[.9,.55]],BRANCO,.055,true);p.L([[0,.55],[0,2]]);p.H([[.06,2],[.8,.75],[.06,.75]]);p.L([[.06,2],[.8,.75],[.06,.75]],BRANCO,.05,true)}),
    raposa:()=>folha('raposa',2.2,1.7,-.1,p=>{const c='#ffb27a';p.O(-.05,.55,.42,c,.05,.26);p.L([[.32,.72],[.42,1.18],[.55,.98],[.72,1.18],[.80,.78],[1,.62],[.7,.52],[.35,.6]],c,.05);p.O(.68,.80,.025,c);for(const a of [-.32,-.12,.12,.28])p.L([[a,.33],[a+.02,0]],c);const r=[[-.45,.6],[-.85,1.05],[-1,.7],[-.8,.45],[-.45,.45]];p.L(r,c,.05,true);p.H(r,c)}),
    filhote:()=>folha('filhote',3.4,2.2,-.1,p=>{p.O(-.6,1.05,.27);p.L([[-.6,.78],[-.6,.35],[-.75,0]]);p.L([[-.6,.35],[-.45,0]]);p.L([[-.6,.66],[-.2,.72]]);p.L([[-.45,.4],[.6,1.75]],'#ffd23f',.05);p.L([[.6,1.75],[.95,1.2],[1.25,.6],[1.35,.42]],BRANCO,.025);p.O(1.36,.30,.11,'#ff7fb0');p.S('3',-.6,1.55,.5)}),
    seta:()=>folha('seta',1.8,1.8,-.1,p=>{p.L([[0,0],[0,.75]]);p.L([[-.6,.75],[-.6,1.35],[.45,1.35],[.72,1.05],[.45,.75]],BRANCO,.055,true);p.L([[-.35,1.05],[.35,1.05],[.15,1.2]]);p.L([[.35,1.05],[.15,.9]])}),
    pedra:()=>folha('pedra',1.5,1.1,-.15,p=>{const b=[[-.48,0],[-.40,.42],[-.1,.66],[.25,.58],[.48,.25],[.5,0]];p.H(b,BRANCO,.1,.7);p.L(b,BRANCO,.07,true)}),
    muro:()=>folha('muro',1.6,3.5,-.15,p=>{const b=[[-.5,0],[-.5,3.1],[.5,3.1],[.5,0]];p.H(b,BRANCO,.16,.25);p.L(b,BRANCO,.07,true);for(let i=1;i<8;i++){p.L([[-.5,i*.39],[.5,i*.39]],BRANCO,.04);p.L([[i%2?.15:-.15,i*.39-.39],[i%2?.15:-.15,i*.39]],BRANCO,.04)}}),
    chuva:()=>folha('chuva',7.6,2,3.6,p=>{const b=[];for(let i=0;i<8;i++)for(let k=0;k<6;k++){const a=PI*(1-k/5);b.push([-3.05+i*.87+.5*cos(a),4.35+(.45+.18*(i%2))*sin(a)])}b.push([3.6,4.1],[-3.6,4.1]);p.H(b,'#c9d6dd',.15,.55);p.L(b,BRANCO,.07,true);p.L([[-.75,4.62],[-.35,4.5]],BRANCO,.07);p.L([[.75,4.62],[.35,4.5]],BRANCO,.07);p.O(-.5,4.36,.06);p.O(.5,4.36,.06);p.O(0,4.08,.22,BRANCO,.06,.14,.2,PI-.2)}),
    pingos:()=>folha('pingos',6.6,4.2,0,p=>{for(let i=0;i<52;i++){const a=-3.2+p.R()*6.4,b=.1+p.R()*3.8;p.L([[a,b],[a-.09,b+.32]],'#9fdcff',.04)}}),
    ponte:()=>folha('ponte',8.4,1.5,-.6,p=>{const c=TINTAS[0];p.L([[-3.9,0],[3.9,0]],c,.09);p.L(Array.from({length:18},(_,i)=>[-3.8+i*.447,-.45+.42*sin(i/17*PI)]),c,.07);for(let i=0;i<16;i++)p.L([[-3.7+i*.49,0],[-3.6+i*.49,-.14]],c,.05);p.L([[-3.7,0],[-3.7,.62]],c);p.L([[3.7,0],[3.7,.62]],c);p.L(Array.from({length:18},(_,i)=>[-3.7+i*.435,.62-.26*sin(i/17*PI)]),c,.045)}),
    mola:()=>folha('mola',1.5,1.3,-.05,p=>{const c=TINTAS[1];p.L(Array.from({length:10},(_,i)=>[(i%2?1:-1)*.42,.06+i*.1]),c,.085);p.L([[-.55,1.02],[.55,1.02]],c,.11)}),
    sombrinha:()=>folha('sombrinha',2.6,2.9,0,p=>{const c=TINTAS[2],b=[];for(let i=0;i<14;i++){const a=PI*i/13;b.push([1.1*cos(a),1.75+.85*sin(a)])}for(let i=1;i<9;i++)b.push([-1.1+i*.275,1.75+(i%2?.14:0)]);p.H(b,c,.12,.6);p.L(b,c,.075,true);p.L([[0,2.6],[0,1.05]],c,.06)}),
    porta:()=>folha('porta',3.6,4.6,-.1,p=>{p.L([[-1.2,0],[-1.2,3.7],[1.2,3.7],[1.2,0]],'#ffd23f',.09);p.L([[-1.5,0],[-1.5,4.05],[1.5,4.05],[1.5,0]],'#ffd23f',.07);for(let i=0;i<9;i++)p.L([[-1.42,.2+i*.45],[-1.28,.4+i*.45]],'#ffd23f',.04)})
  }
  // O apagador resmungão, desenhado por nós: bloco de madeira, bigode de feltro e um braço de pano.
  const feltro=new T.Group();cena.add(feltro);const pecaF=(n,w,h,y0,fn)=>{const m=folha(n,w,h,y0,fn);g.remove(m);feltro.add(m);m.position.set(0,0,0);m.rotation.y=0;m.renderOrder=6;return m}
  feltro.rotation.y=PI/2
  const FUNDO='#24372f',tapa=(p,b,cor=FUNDO)=>{p.x.fillStyle=cor;p.x.beginPath();b.forEach((q,i)=>p.x[i?'lineTo':'moveTo'](...q));p.x.closePath();p.x.fill()}
  const bracoF=pecaF('feltro-braco',7,6.4,1.5,p=>{const b=[[-3.2,7.6],[-2.2,7.7],[-1.5,5.4],[.5,2.9],[-.7,2.7],[-2.4,4.9]];tapa(p,b);p.H(b,'#9fb7ff',.16,.75);p.L(b,'#c9d6ff',.08,true);for(let i=0;i<5;i++)p.L([[-2.9+i*.45,6.9-i*.85],[-2.0+i*.5,7.0-i*.85]],'#c9d6ff',.05)})
  const cerdas=pecaF('feltro-cerdas',4.4,1.3,-.1,p=>{const b=[[-1.85,1.05]];for(let i=0;i<=15;i++)b.push([-1.85+i*.247,i%2?.02:.26]);b.push([1.85,1.05]);tapa(p,b,'#39443f');['#f1f0e6','#ffd23f','#f1f0e6','#58c8ff','#f1f0e6','#ff7fb0'].forEach((c,k)=>{for(let i=0;i<5;i++)p.L([[-1.8+k*.12+i*.74,1.0],[-1.84+k*.12+i*.74,.2]],c,.05)});p.L(b,BRANCO,.07,true)})
  const corpoF=pecaF('feltro-corpo',4.6,2.7,.85,p=>{const b=[[-1.95,1.0],[-1.98,2.7],[-1.7,2.98],[1.7,3.0],[1.98,2.7],[1.95,1.0]];tapa(p,b,'#5a3d24');p.H(b,'#e0a566',.22,.6);p.L(b,'#f3d3a4',.09,true);for(const y of [1.35,2.55])p.L([[-1.9,y],[-.6,y+.08],[.7,y-.06],[1.9,y+.04]],'#c98a4b',.05)
    for(const x of [-.05,1.12]){p.x.fillStyle='#f6f3e6';p.x.beginPath();p.x.ellipse(x,2.08,.43,.46,0,0,7);p.x.fill();p.O(x,2.08,.43,'#1b2a24',.06,.46)}
    p.L([[.05,1.42],[.35,1.55],[.7,1.40],[1.05,1.55],[1.35,1.42]],'#1b2a24',.10)})
  const pupilas=pecaF('feltro-pupilas',2,.7,1.72,p=>{p.x.fillStyle='#16211d';for(const x of [-.585,.585]){p.x.beginPath();p.x.arc(x,2.07,.17,0,7);p.x.fill()}})
  const sobr=pecaF('feltro-sobrancelhas',2.6,.9,2.2,p=>{p.L([[-1.02,2.78],[-.22,2.44]],'#1b2a24',.17);p.L([[.22,2.44],[1.02,2.78]],'#1b2a24',.17)})
  const contas=['2 + 3 = 5','8 − 5 = 3','peixe + rio','7 + 1 = 8','△ ○ □','a e i o u','10 − 2 = 8','raposa']
  const conta=i=>folha('conta'+i,6,1.6,0,p=>p.S(contas[i],0,.4,.95,'#cfd8cf',.9),.17)
  let feito='',obst=[],risco=null,mola=null
  const guardar=[]
  function chao(de,ate){
    for(let a=de;a<ate-.01;a+=9){const b=Math.min(ate,a+9),w=b-a,m=folha('chao'+a.toFixed(2)+'_'+w.toFixed(2),w+.3,.55,-.42,p=>{p.L([[-w/2,0],[w/2,0]],BRANCO,.085);p.L([[-w/2,-.02],[w/2,.01]],BRANCO,.05);for(let k=-w/2+.15;k<w/2;k+=.36)p.L([[k,-.08],[k-.16,-.27]],BRANCO,.035)});m.userData.s=(a+b)/2}
  }
  function montar(lista){
    for(const m of [...g.children]){g.remove(m);m.material.dispose()}
    for(const [k,v] of cache)if(k.startsWith('chao')){v.t.dispose();v.geo.dispose();cache.delete(k)}
    obst=[];let de=-34
    const por=(m,s,y=0,e=1)=>{m.position.y=y;m.scale.setScalar(e);m.userData.s=s;return m}
    for(const o of lista){
      const ob={...o};obst.push(ob)
      if(o.tipo==='vao'||o.tipo==='buraco'){chao(de,o.s-o.l/2);de=o.s+o.l/2}
      if(o.tipo==='pedra')por(D.pedra(),o.s)
      if(o.tipo==='muro')por(D.muro(),o.s)
      if(o.tipo==='chuva'){por(D.chuva(),o.s);ob.pingos=[por(D.pingos(),o.s),por(D.pingos(),o.s)]}
      const n={buraco:'ponte',muro:'mola',chuva:null}[o.tipo]
      if(n){ob.feito=por(D[n](),o.s-(n==='mola'?1.5:0));ob.feito.renderOrder=2;ob.feito.material.uniforms.k.value=0}
    }
    chao(de,GIZ.fim+34)
    const R=sorte(77),livre=s=>lista.every(o=>Math.abs(o.s-s)>o.l/2+2.3)
    const n=['arvore','casa','pinheiro','flor','arvore','flor','barco','pinheiro','raposa','flor','seta'];let i=0
    for(let s=-28;s<GIZ.fim+25;s+=2.7+R()*3.4)if(livre(s)&&Math.abs(s-GIZ.fim)>4&&Math.abs(s-GIZ.fim+13)>4){const k=n[i++%n.length];por(D[k](),s,0,.85+R()*.3)}
    for(let s=-26;s<GIZ.fim+25;s+=8+R()*6)por(D.nuvem(),s,5.0+R()*1.0,.8+R()*.4)
    for(let s=22,k=0;s<GIZ.fim;s+=31,k++)por(k%2?D.pipa():D.sol(),s,3.5+R()*.5,k%2?.9:.85)
    for(let s=6,k=0;s<GIZ.fim;s+=24,k++)por(conta(k%8),s,3.0+R()*1.1)
    por(D.seta(),-3);por(D.filhote(),GIZ.fim-13,0,1.15);por(D.porta(),GIZ.fim)
    risco=por(D.sombrinha(),0);risco.renderOrder=3;risco.visible=false
    for(const m of g.children)m.position.z=GIZ.z-m.userData.s
  }
  // Pó de giz: pontinhos que saltam dos pés e do feltro.
  const N=260,pp=new Float32Array(N*3).fill(-99),pv=new Float32Array(N*3),pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3).setUsage(T.DynamicDrawUsage));let kp=0
  const po=new T.Points(pg,new T.PointsMaterial({color:0xd8dace,size:.085,transparent:true,opacity:.75,depthWrite:false,depthTest:false}));po.frustumCulled=false;cena.add(po)
  const soltar=(s,y,vs,vy)=>{const i=kp++%N;pp.set([-.9,y,GIZ.z-s],i*3);pv.set([0,vy,-vs],i*3)}
  return {grupo:g,soltar,feltro(t,s,perto,bate,vai){
    feltro.position.set(-1.0,.04*Math.abs(vai),GIZ.z-s);feltro.rotation.set(0,PI/2,.05*vai-.10*bate,'YXZ');feltro.scale.set(1+.03*vai,1-.05*Math.abs(vai)+.10*bate,1)
    cerdas.scale.set(1+.05*vai,1-.16*Math.abs(vai),1);cerdas.position.x=-.12*vai
    pupilas.position.set(.535+.13+.05*sin(t*2),-.03+.05*sin(t*1.3),0);sobr.position.set(.535,-.16*perto+.04*sin(t*3),0);bracoF.position.x=-.25*vai;bracoF.scale.x=1+.03*vai
  },atualizar(t,dt,j){
    const on=j.modo==='giz';g.visible=feltro.visible=po.visible=on;if(!on)return
    const q=j.giz,id=q.pista.map(o=>o.tipo[0]).join('');if(id!==feito){feito=id;montar(q.pista)}
    for(const m of g.children)if(m!==risco)m.visible=Math.abs(m.userData.s-q.s)<26
    risco.visible=false
    for(const o of obst){
      const d=q.desenhos.find(x=>x.id===o.id)
      if(o.pingos)o.pingos.forEach((m,i)=>{m.visible&&=true;const k=(t*.85+i*.5)%1;m.position.y=(1-k)*2-1;m.material.uniforms.forca.value=.8*Math.min(1,k*5)*Math.min(1,(1-k)*5)})
      if(o.feito){const u=o.feito.material.uniforms.k;u.value=d?Math.min(1,u.value+dt*2.3):0;o.feito.visible&&=!!d
        if(o.tipo==='muro'&&d){const a=q.s-(o.s-1.5);o.feito.scale.y=a>0&&a<2.4?1+.5*Math.exp(-a*1.3)*cos(a*9):1-.45*suave((a+.8)/.8)*(a<0?1:0)}}
      if(o.tipo==='chuva'&&d&&Math.abs(q.s-o.s)<o.l/2+3){risco.visible=true;const a=risco.material.uniforms.k;a.value=Math.min(1,1.2-limitar((Math.abs(q.s-o.s)-o.l/2-1.4)/1.6,0,1)*1.2);risco.scale.setScalar(1.22);risco.position.set(-1.2,q.y+.25+.04*sin(t*11),GIZ.z-q.s-.2)}
    }
    if(dt>0){
      if(q.v>2&&q.y<=0&&Math.random()<dt*16)soltar(q.s-.2,.06,-.5-Math.random(),.6+Math.random())
      for(let i=0;i<N;i++){const k=i*3;if(pp[k+1]<-1)continue;pp[k+1]+=pv[k+1]*dt;pp[k+2]+=pv[k+2]*dt;pv[k+1]-=dt*3.4;if(pp[k+1]<-.05)pp[k+1]=-99}
      pg.attributes.position.needsUpdate=true
    }
  }}
}

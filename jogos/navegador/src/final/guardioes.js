// Os oito guardiões voltam ao Porto. Cada um segura uma linha até o menino a soltar.
import * as T from 'three'
import {criarTenaz} from '../fase5/tenaz.js'
import {criarMatsPecas} from '../fase6/pecas/base6.js'
import {prepararCavaleiro} from '../fase6/pecas/cavaleiro.js'
import {criarMatsFase7} from '../fase7/pecas/base7.js'
import {prepararCervo} from '../fase7/pecas/cervo.js'
import {criarMatsFase8} from '../fase8/pecas/base8.js'
import {prepararBrasa} from '../fase8/pecas/brasa.js'
import {criarMatsFase9} from '../fase9/pecas/base9.js'
import {prepararLobo} from '../fase9/pecas/lobo.js'
import {criarMatsFase10} from '../fase10/pecas/base10.js'
import {prepararSerpe} from '../fase10/pecas/criaturas.js'
import {criarMandibula} from '../fase11/mandibula.js'
import {criarInfera} from '../fase12/abismo.js'
import {ESTACAS,GUARDIOES,ILHAS,MAR,suave,limitar} from './plano.js'
const {sin,cos,PI}=Math
// [altura dos pés, distância extra ao cais, escala, altura da mão que segura a linha, avanço da mão]
const POSTO=[[.35,1.5,.60,3.2,4.6],[-.55,-1.6,1,3.6,1.9],[-.55,-1.4,1,3.6,2.2],[-.55,-1.6,1,2.9,2.2],[-.55,-1.4,1,3.2,2.3],[0,0,1,5.4,3.2],[-.45,-2.2,1.55,5.5,1.7],[3.4,5.5,.78,3.1,6.6]]
const N=26,L=6
function criarLinha(cena,mat){
  const pos=new Float32Array((N+1)*L*3),idx=[];for(let i=0;i<N;i++)for(let k=0;k<L;k++){const a=i*L+k,b=i*L+(k+1)%L;idx.push(a,b,a+L,b,b+L,a+L)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(idx)
  const m=new T.Mesh(g,mat);m.frustumCulled=false;m.castShadow=true;cena.add(m)
  // `a` na estaca, `b` na mão do guardião; `folga` 0 esticada, `solta` 0..1 a ponta cai e foge pela água.
  return {m,por(a,b,folga,solta,t,treme=0){
    const dx=b.x-a.x,dz=b.z-a.z,h=Math.hypot(dx,dz),lx=-dz/h,lz=dx/h,r=.034
    for(let i=0;i<=N;i++){
      const u=i/N,v=solta?solta*.92+u*(1-solta*.92):u;let y=a.y+(b.y-a.y)*u-4*folga*u*(1-u)+treme*sin(u*PI*3+t*42)*.05
      if(solta)y=Math.max(MAR+.03,y-(1-u)*solta*6)
      const x=a.x+dx*v,z=a.z+dz*v+solta*sin(u*9+t*2)*.35*(1-u)
      for(let k=0;k<L;k++){const w=k/L*2*PI,c=cos(w)*r;pos.set([x+lx*c,y+sin(w)*r,z+lz*c],(i*L+k)*3)}
    }
    g.attributes.position.needsUpdate=true;g.computeVertexNormals()
  }}
}
export async function criarGuardioes(cena,M){
  const [mand,infera]=await Promise.all([criarMandibula(),criarInfera()]),g=new T.Group();cena.add(g)
  const serpe=prepararSerpe(T,criarMatsFase10(T,M))(),tenaz=criarTenaz()
  const lista=[tenaz,prepararCavaleiro(T,criarMatsPecas(T,M))(),prepararCervo(T,criarMatsFase7(T,M))(),prepararBrasa(T,criarMatsFase8(T,M))(),prepararLobo(T,criarMatsFase9(T,M))(),serpe,mand,infera]
  // O Tenaz foi feito para a torre da fase 5: um suporte devolve-o à origem.
  tenaz.grupo.updateMatrixWorld(true);const casa=tenaz.grupo.matrixWorld.clone(),desfaz=casa.clone().invert()
  const suportes=lista.map((x,i)=>{
    const n=new T.Group(),q=GUARDIOES[i];n.add(x.grupo)
    if(i===0){const d=new T.Group();d.matrixAutoUpdate=false;d.matrix.copy(desfaz);d.add(x.grupo);n.add(d)}
    if(i!==5){n.position.set(q.x+q.lado*POSTO[i][1],0,q.z);n.rotation.y=-q.lado*PI/2;n.scale.setScalar(POSTO[i][2])}
    x.grupo.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});g.add(n);return n
  })
  const corda=new T.MeshStandardMaterial({color:0xe8cf9a,roughness:.9,emissive:0x6a4a1c,emissiveIntensity:.45}),linhas=ILHAS.map(()=>criarLinha(g,corda))
  const solto=ILHAS.map(()=>0),tensao=ILHAS.map(()=>.2),a=new T.Vector3(),b=new T.Vector3(),foco=new T.Vector3(),inv=new T.Matrix4(),pts=Array.from({length:42},()=>new T.Vector3()),curva=[[8.6,5.0],[10.4,6.4],[13.0,5.4],[15.4,1.4],[17.2,-3.2],[19.6,-3.4],[21.6,.6],[23.6,3.0],[25.8,.8],[27.6,-3.4],[30,-3.6],[32,-.4],[34,1.4],[36.4,-.6],[38.6,-3.8]]
  const cabeca=infera.ossos.Head,noCeu=new T.Vector3();let sobe=0,voa=0
  return {grupo:g,suportes,mao:(i,o)=>{const q=GUARDIOES[i],p=POSTO[i];return o.set(q.x+q.lado*p[1]-q.lado*p[4],p[3],q.z)},atualizar(t,dt,j){
    const tudo=['rede','volta','gesto','fim'].includes(j.modo),quer=tudo||j.acendeu&&j.facho>1.1?1:0
    sobe=!dt&&quer?1:sobe+(quer-sobe)*(1-Math.exp(-dt*1.25));if(tudo&&sobe<.5)sobe=1
    g.visible=sobe>.01;if(!g.visible)return
    const r=j.rede,p=j.mov.pos,festa=j.modo==='fim'
    lista.forEach((x,i)=>{
      const livre=r.feitos[i],ativo=j.modo==='rede'&&r.i===i,n=suportes[i],q=GUARDIOES[i],fundo=-11*(1-suave(sobe*1.25-i*.03))
      const perto=i===7&&tudo||tudo&&Math.abs(p.z-q.z)<34||festa||!tudo;n.visible=perto
      solto[i]+=((livre?1:0)-solto[i])*(1-Math.exp(-dt*1.5));if(!livre)solto[i]=0
      const puxa=ativo&&r.fase==='segura'?r.pulso:0;tensao[i]+=((livre?0:.25+.75*puxa)-tensao[i])*(1-Math.exp(-dt*14))
      const s=solto[i],salta=livre?.35*Math.max(0,sin(t*2.1+i*1.7))*(festa?1:suave(s*2)):0
      if(i===7){
        // Ínfera não pisa na água: paira de asas abertas. No fim, sobe e fica a guardar a festa.
        voa+=((festa?1:0)-voa)*(1-Math.exp(-dt*.35));if(!festa)voa=0
        const y=POSTO[7][0]-fundo*1.6+.45*sin(t*1.1)-.35*puxa+s*2.2;noCeu.set(11+1.2*sin(t*.23),14+.6*sin(t*1.1),-44)
        n.position.set(q.x+q.lado*POSTO[7][1],y,q.z-1.5).lerp(noCeu,voa*voa*(3-2*voa));n.rotation.set(.10,-q.lado*PI/2+voa*1.25,.05*sin(t*.5),'YXZ')
      }else if(i!==5)n.position.y=POSTO[i][0]+fundo+salta*.35-.10*puxa
      if(perto){
        foco.set(p.x,p.y+1,p.z)
        if(i===0){n.updateMatrixWorld(true);foco.applyMatrix4(inv.copy(n.matrixWorld).invert()).applyMatrix4(casa);x.atualizar(t,dt,{feitos:new Set(livre?[]:['lanterna']),solta:s},foco)}
        else if(i===5){
          for(let k=0;k<pts.length;k++){
            const u=k/(pts.length-1)*(curva.length-1),c=Math.min(curva.length-2,u|0),f=u-c,[x0,y0]=curva[c],[x1,y1]=curva[c+1],e=f*f*(3-2*f),v=k/(pts.length-1)
            pts[k].set(q.lado*(x0+(x1-x0)*f)-.3*puxa,y0+(y1-y0)*e+.35*sin(t*1.1-v*9)+fundo+s*1.2*(1-v),q.z+1.3*sin(v*8-t*.6)*v-.5*sin(t*.7)*(1-v))
          }
          x.rasto&&(x.rasto.grupo.visible=false);x.atualizar(t,dt,{pontos:pts,solto:s})
        }else if(i===6)x.atualizar(t,dt,{fase:'dorme',travas:livre?3:0})
        else if(i===7)x.atualizar(t,dt,{acao:'voa',ritmo:.62+.3*puxa,tensao:livre?0:.12+.5*puxa,ergue:0,olha:limitar((q.z-p.z)*.05*q.lado,-.4,.4)})
        else x.atualizar(t,dt,{fase:'descansa',t:0,solto:s,pisadas:livre?3:0,foco})
      }
      const w=linhas[i];w.m.visible=perto&&sobe>.6&&s<.96
      if(w.m.visible){const e=ESTACAS[i];a.set(e.x,1.16,e.z);if(i===7){n.updateMatrixWorld(true);cabeca.getWorldPosition(b).y-=.5}else{this.mao(i,b);b.y+=fundo+.12*sin(t*1.2+i)};w.por(a,b,1.5*(1-tensao[i])**2+.05,s,t,puxa)}
    })
  }}
}

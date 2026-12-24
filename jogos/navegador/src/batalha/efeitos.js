import * as T from 'three'
import { GOLPES,ESPECIAL } from './golpes.js'

export function criarEfeitos(cena){
  const obj=new T.Object3D(),cor=new T.Color(),cap=2200
  const petala=new T.SphereGeometry(1,6,4)
  const folhas=new T.InstancedMesh(petala,new T.MeshBasicMaterial(),cap)
  folhas.frustumCulled=false;folhas.count=0;cena.add(folhas)
  const brilhos=[0xfff783,0xaaff4b,0xfffcab,0x45982c,0x72ffd6]
  const rosa=[0xff2671,0xffb5cc,0xff609a,0xffda73,0xfff7ce]
  const raios=Array.from({length:3},(_,i)=>{
    const geo=new T.RingGeometry(.91+i*.023,.977+i*.011,96,1,0,Math.PI*1.52)
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    m.rotation.order='YXZ'
    cena.add(m);return m
  })
  const flores=new T.InstancedMesh(petala,new T.MeshBasicMaterial(),1260)
  flores.frustumCulled=false;flores.count=0;cena.add(flores)
  // Esses dois lotes mudam a cada quadro. Buffers estáticos bloqueiam o
  // envio das flores quando a GPU ainda está desenhando a explosão anterior.
  for(const lote of [folhas,flores]){
    lote.setColorAt(0,cor)
    lote.instanceColor.setUsage(T.StreamDrawUsage)
    lote.instanceMatrix.setUsage(T.StreamDrawUsage)
  }
  const pool=Array.from({length:cap},()=>({vida:0}))
  let topo=0
  function brotar(x,z,n,c){
    for(let i=0;i<n;i++){
      const l=pool[topo++%cap],a=i*2.399+topo,forca=1+Math.random()*3
      l.x=x;l.z=z;l.vx=Math.sin(a)*forca;l.vz=Math.cos(a)*forca
      l.h=2+Math.random()*4.6;l.vida=1;l.a=a;l.cor=c[i%5]
    }
  }
  let ultimo=-1
  return (dt,b,p,c)=>{
    const suave=c?.calmo||c?.claro===false
    const qtd=c?.calmo?.13:Math.max(.05,(c?.elementos??100)/100)
    const luz=suave?.58:(c?.brilho??100)/100
    const g=b.ataque
    if(g&&b.eventos.includes('folhas')&&b.tempo-ultimo>=.35){
      ultimo=b.tempo
      for(const o of g.atingidos)brotar(o.x,o.z,Math.ceil(qtd*6),brilhos)
    }
    if(b.eventos.includes('florada'))brotar(p.x,p.z,Math.floor(qtd*500),rosa)
    let n=0
    for(const l of pool){
      if(l.vida<=0)continue
      const u=1-l.vida,s=l.vida*.145
      obj.position.set(l.x+u*l.vx,.43+u*l.h-6*u*u,l.z+u*l.vz)
      obj.rotation.set(l.a+u*7,l.a+u*12,l.a+u*3)
      obj.scale.set(s*.48,s,s*.22);obj.updateMatrix()
      folhas.setMatrixAt(n,obj.matrix)
      folhas.setColorAt(n++,cor.setHex(l.cor).multiplyScalar(.5+1.2*luz))
      l.vida-=dt*1.21
    }
    folhas.count=n
    if(n){folhas.instanceMatrix.needsUpdate=folhas.instanceColor.needsUpdate=true}
    flores.count=0
    const def=g&&GOLPES[g.id],especial=g?.id===ESPECIAL
    const u=g?(g.t-def.toque)/(def.tempo-def.toque):2
    raios.forEach((m,i)=>{
      m.visible=!suave&&!!g&&u>-.22&&!b.foco
      if(!m.visible)return
      const r=(especial?15:def.raio)*Math.min(1,.32+u*.98+i*.045)
      m.position.set(g.x,.43+i*.16,g.z)
      m.scale.set(r,r,1)
      m.rotation.set(-Math.PI/2+.065*(i-1),g.rumo+u*5+i*.66,0)
      m.material.color.setHex(def.cor).multiplyScalar(2.4)
      m.material.opacity=(1-u)*.74*luz
    })
    if(especial&&u>=0){
      for(let i=0;i<180*qtd;i++){
        const a=i*2.4,r=Math.sqrt(i+1)*1.13*Math.min(1,.14+u*1.32)
        const x=g.x+Math.sin(a)*r,z=g.z+Math.cos(a)*r
        const s=(.12+.09*Math.sin(i*1.67)**2)*Math.sin(Math.PI*u)**.38
        for(let k=0;k<7;k++){
          const ang=k*Math.PI/3+a,d=k===6?0:s
          obj.position.set(x+Math.sin(ang)*d,.31+(i%8)*u*(1-u)*1.62+Math.cos(ang)*d,z)
          obj.rotation.set(-.35,0,-ang)
          obj.scale.set(.73*s,k===6?s*.72:s,.48*s);obj.updateMatrix()
          flores.setMatrixAt(flores.count,obj.matrix)
          flores.setColorAt(flores.count++,cor.setHex(k===6?0xffbd18:rosa[i%5]).multiplyScalar(.5+1.1*luz))
        }
      }
      flores.instanceMatrix.needsUpdate=flores.instanceColor.needsUpdate=true
    }
  }
}

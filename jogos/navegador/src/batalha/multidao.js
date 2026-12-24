import * as T from 'three'

// Cada espécie compartilha uma malha de corpo e uma de olhos.
export function criarMultidao(cena,fabrica,limite){
  const obj=new T.Object3D(),v=new T.Vector3(),vp=new T.Matrix4()
  const lotes=Array.from({length:3},(_,i)=>{
    const p=fabrica(i),fase=new T.InstancedBufferAttribute(new Float32Array(limite),1)
    fase.setUsage(T.StreamDrawUsage)
    const partes=p.geometrias.map((g,k)=>{
      const geo=g.clone()
      geo.setAttribute('aFase',fase)
      const m=new T.InstancedMesh(geo,p.materiais[k],limite)
      m.name='Broto '+i+' • '+(k?'olhos':'corpo')
      m.instanceMatrix.setUsage(T.StreamDrawUsage)
      m.receiveShadow=true;m.frustumCulled=false;m.count=0
      cena.add(m)
      return m
    })
    return {p,partes,fase,n:0}
  })
  const sombra=new T.InstancedMesh(new T.CircleGeometry(.25,10).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x142107,transparent:true,opacity:.39,depthWrite:false}),limite)
  sombra.instanceMatrix.setUsage(T.StreamDrawUsage)
  sombra.count=0;sombra.frustumCulled=false;cena.add(sombra)
  let visiveis=0
  return {get visiveis(){return visiveis},atualizar(t,batalha,alvo,cam,ativa){
    visiveis=0
    vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    sombra.count=0
    for(const l of lotes){l.n=0;l.p.atualizar(t)}
    if(ativa)for(const b of batalha.bichos){
      if(!b.ativo)continue
      const k=b.k*2.08*(1-Math.min(1,batalha.recuo/.95))
      if(k<.01)continue
      obj.position.set(b.x,.012,b.z)
      obj.rotation.y=Math.atan2(alvo.x-b.x,alvo.z-b.z)
      obj.scale.setScalar(k);obj.updateMatrix()
      const l=lotes[b.i%(batalha.ritmo?.padroes??3)]
      for(const m of l.partes)m.setMatrixAt(l.n,obj.matrix)
      l.fase.setX(l.n++,b.a%1)
      sombra.setMatrixAt(sombra.count++,obj.matrix)
      v.set(b.x,.25*k,b.z).applyMatrix4(vp)
      if(Math.abs(v.x)<.985&&Math.abs(v.y)<.96&&Math.abs(v.z)<1)visiveis++
    }
    if(sombra.count)sombra.instanceMatrix.needsUpdate=true
    for(const l of lotes){
      if(l.n)l.fase.needsUpdate=true
      for(const m of l.partes){m.count=l.n;if(l.n)m.instanceMatrix.needsUpdate=true}
    }
  }}
}

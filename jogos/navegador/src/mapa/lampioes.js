import * as T from 'three'

// Uma só passagem aditiva. O teste de profundidade esconde as luzes atrás das ilhas.
export function iluminar(cena,fachos){
  const pos=[],tamanhos=[]
  for(let i=0;i<fachos.length;i+=4){
    pos.push(fachos[i],fachos[i+1],fachos[i+2])
    tamanhos.push(fachos[i+3])
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('diametro',new T.Float32BufferAttribute(tamanhos,1))
  const hora=cena.userData.hora
  const halo=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{hora:{value:hora}},
    vertexShader:`
      attribute float diametro;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        mv.z+=diametro*.17;
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(480.*projectionMatrix[1][1]*diametro/max(.1,-mv.z),3.,240.);
      }`,
    fragmentShader:`
      uniform vec3 hora;
      void main(){
        float r=2.*length(gl_PointCoord-.5);
        float halo=pow(max(0.,1.-r),3.)+.96*(1.-smoothstep(.15,.26,r));
        gl_FragColor=vec4(vec3(2.6,1.17,.23),halo*(hora.y+.24*hora.x+.17*hora.z));
      }`
  }))
  halo.layers.set(1)
  halo.visible=false
  cena.add(halo)
  return ()=>{halo.visible=hora.x+hora.y+hora.z>0}
}

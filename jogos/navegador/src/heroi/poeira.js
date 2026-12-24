import * as THREE from 'three'

const N=36,VIDA=.6

// Pó dos pés: um só desenho, com lugares reutilizados.
export function criarPoeira(cena){
  const g=new THREE.BufferGeometry()
  const pos=new Float32Array(N*3),vida=new Float32Array(N).fill(1),vel=new Float32Array(N*3)
  g.setAttribute('position',new THREE.BufferAttribute(pos,3))
  g.setAttribute('vida',new THREE.BufferAttribute(vida,1))
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{cor:{value:new THREE.Color('#e9d8b4')},tela:{value:1}},
    vertexShader:`attribute float vida;varying float v;uniform float tela;
      void main(){v=vida;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
      gl_PointSize=vida<1.?tela*projectionMatrix[1][1]*(.07+.2*sqrt(vida))/-p.z:0.;}`,
    fragmentShader:`uniform vec3 cor;varying float v;
      void main(){float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(cor*(1.08-.22*gl_PointCoord.y),smoothstep(1.,.55,r)*.62*(1.-v)*(1.-v));}`,
  })
  const pontos=new THREE.Points(g,material)
  pontos.frustumCulled=false
  pontos.visible=false
  cena.add(pontos)
  let proximo=0,espera=0
  function soltar(m,n,forca){
    for(let i=0;i<n;i++){
      const a=proximo++%N,j=a*3,t=Math.random()*Math.PI*2,r=.05+Math.random()*.12
      pos[j]=m.pos.x+Math.cos(t)*r-m.vx*.03
      pos[j+1]=m.pos.y+.05
      pos[j+2]=m.pos.z+Math.sin(t)*r-m.vz*.03
      vel[j]=Math.cos(t)*forca+m.vx*.14
      vel[j+1]=.35+Math.random()*.55*forca
      vel[j+2]=Math.sin(t)*forca+m.vz*.14
      vida[a]=0
    }
  }
  return {
    /** `passada` = um pé tocou o chão neste quadro; `pouso` = velocidade da aterragem. */
    atualizar(dt,m,passada,pouso,altura){
      const {modo,correndo}=m.agil
      if(m.noChao&&!m.nadando){
        espera-=dt
        if(modo&&espera<=0){soltar(m,2,.5);espera=.035}
        else if(correndo&&passada)soltar(m,3,.35)
        if(pouso>5)soltar(m,Math.min(12,Math.round(pouso)),.9)
      }
      let vivos=0
      for(let a=0,j=0;a<N;a++,j+=3){
        if(vida[a]>=1)continue
        vida[a]=Math.min(1,vida[a]+dt/VIDA)
        vivos++
        const freio=Math.exp(-dt*4)
        for(let i=0;i<3;i++){pos[j+i]+=vel[j+i]*dt;vel[j+i]*=freio}
      }
      pontos.visible=vivos>0
      if(!vivos)return
      material.uniforms.tela.value=altura
      g.attributes.position.needsUpdate=g.attributes.vida.needsUpdate=true
    },
  }
}

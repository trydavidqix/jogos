import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {revestir} from '../visual/materiais.js'
import {arcoBosque as arco,xGruta} from './lugares.js'
import {piso} from './relevo.js'

const {PI,sin,cos}=Math
export function sementes(semente){
  return ()=> (semente=Math.imul(semente,1664525)+1013904223>>>0)/4294967296
}

// Uma malha por material e conjunto móvel. Transformações são locais ao conjunto.
export function oficina(pai,mapas,tempo){
  const lotes=new Map(),obj=new T.Object3D()
  function peca(tipo,cor,x,y,z,w,h,d,az=0,rx=0,rz=0){
    obj.position.set(x,y,z);obj.scale.set(w,h,d)
    obj.rotation.set(rx,az,rz,'YXZ');obj.updateMatrix()
    if(!lotes.has(tipo))lotes.set(tipo,[])
    lotes.get(tipo).push([obj.matrix.clone(),new T.Color(cor)])
  }
  function construir(){
    for(const [tipo,itens] of lotes){
      let geo,mat=new T.MeshStandardMaterial({roughness:.72})
      switch(tipo){
        case 'tecido':geo=new T.BoxGeometry();mat.roughness=1;break
        case 'fruta':geo=new T.IcosahedronGeometry(.5,1);mat.roughness=.54;break
        case 'calcada':
          geo=new RoundedBoxGeometry(1,1,1,1,.095)
          mat.map=mapas.fenda0.value
          mat.normalMap=mapas.fenda1.value
          mat.normalScale.set(.27,.27)
          mat.onBeforeCompile=s=>{
            s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
              vec3 texel=texture2D(map,vMapUv).rgb;
              diffuseColor.rgb*=clamp(.42+2.6*dot(texel,vec3(.22,.7,.08)),.4,1.3);
            `)
          }
          break
        case 'laje': geo=new RoundedBoxGeometry(1,1,1,2,.045);revestir(mat,'gruta',mapas,tempo);break
        case 'penha': geo=new T.DodecahedronGeometry(.63,1);mat.flatShading=true;revestir(mat,'rocha',mapas,tempo);break
        case 'madeira': geo=new RoundedBoxGeometry(1,1,1,1,.045);revestir(mat,'bloco',mapas,tempo);break
        case 'anel': geo=new T.TorusGeometry(1,.044,8,56);break
        case 'disco': geo=new T.CylinderGeometry(.5,.5,1,24);break
        case 'cristal': {
          geo=new T.CylinderGeometry(.36,.52,1,6,3)
          const p=geo.attributes.position
          for(let i=0;i<p.count;i++){
            const y=p.getY(i)
            if(y>.49)p.setXYZ(i,.12,.65,-.13)
            else if(y>0)p.setY(i,y+.11*p.getX(i))
          }
          geo.computeVertexNormals()
          mat.flatShading=true;mat.roughness=.12;mat.metalness=.32
          mat.emissive.setRGB(.025,.54,.74)
          mat.onBeforeCompile=shader=>{
            shader.vertexShader='varying vec3 mineral;\n'+shader.vertexShader.replace('#include <begin_vertex>',
              '#include <begin_vertex>\nmineral=position;')
            shader.fragmentShader='varying vec3 mineral;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
              float y=mineral.y+.4;
              float veio=sin(mineral.x*36.+y*14.+sin(mineral.z*32.));
              float aro=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
              diffuseColor.rgb*=.21+.53*y+.17*veio;
              totalEmissiveRadiance=emissive*(.1+y*y+.5*aro)
                +vec3(.43,.88,.79)*smoothstep(.65,1.11,y+.08*veio);
            `)
          }
          break
        }
        case 'luz':geo=new T.OctahedronGeometry(.58);mat=new T.MeshBasicMaterial({color:new T.Color(2.4,2.4,2.4)});break
        case 'folha':geo=new T.OctahedronGeometry(.55);break
        default:geo=new RoundedBoxGeometry(1,1,1,1,.08)
      }
      if(['anel','disco','bronze'].includes(tipo)){mat.metalness=.61;mat.roughness=.32}
      const m=new T.InstancedMesh(geo,mat,itens.length)
      m.userData.peca=tipo
      itens.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color)})
      m.castShadow=tipo!=='luz' && tipo!=='folha' && tipo!=='calcada';m.receiveShadow=true
      pai.add(m)
    }
  }
  return {peca,construir}
}

export function drusa(p,rand,x,y,z,tam,n=7){
  for(let i=0;i<n;i++){
    const a=2.4*i,r=i?tam*(.15+.18*rand()):0
    const h=tam*(i?.23+rand()*.63:1),w=h*(.24+.17*rand())
    p('cristal',[0x83ffec,0x1e82a1,0x20bcde,0x52d2fc][i%4],x+r*sin(a),y+h*.36,z+r*cos(a),w,h,w,a,i?.18+rand()*.5:.12)
  }
}
export function portal(p,x,y,z,r,altura,az=0){
  const pedra=0x867963,ouro=0xdba45a
  function por(tipo,cor,u,v,w,h,d,rz=0,frente=0){
    p(tipo,cor,x+u*cos(az)+frente*sin(az),y+v,z-u*sin(az)+frente*cos(az),w,h,d,az,0,rz)
  }
  for(const s of [-1,1]){
    for(let i=0;i<5;i++)por('laje',pedra,r*s,(i+.5)*altura/5,r*.41,altura/5-.012,r*.56)
    for(const v of [.13,altura-.11])por('bronze',ouro,r*s,v,r*.51,.094*r,r*.64)
  }
  for(let i=0;i<15;i++){
    const a=(i+.5)*PI/15
    por('laje',pedra,r*cos(a),altura+r*sin(a),r*(i===7?.64:.43),r*.223,r*.57,a)
    por('bronze',ouro,r*cos(a),altura+r*sin(a),r*.065,r*.219,r*.61,a)
    if(i%3===1)por('luz',0x69fffb,r*cos(a),altura+r*sin(a),.105*r,.18*r,.08*r,a+PI/2,r*.315)
  }
}
export function cortina(tempo){
  // Um véu de água fecha o fundo do arco, antes da parede da gruta.
  const veu=new T.Mesh(new T.PlaneGeometry(1.82,2.83),new T.ShaderMaterial({
    uniforms:{t:tempo},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform float t;
      void main(){
        float a=v.x*2.-1.,b=max(0.,v.y-.62)*2.9;
        float d=length(vec2(a,b));if(d>1.)discard;
        float f=sin(77.*v.x+sin(t+v.y*7.))*sin(v.y*9.+t*3.+a*22.);
        vec3 c=mix(vec3(.002,.016,.029),vec3(.16,1.25,1.52),pow(d,6.)+pow(1.-v.y,6.)*.53);
        gl_FragColor=vec4(c*(.85+.22*f),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  return veu
}
export function entradaBosque(cena,mapas,tempo){
  const grupo=new T.Group()
  grupo.name='Passagem do Bosque'
  cena.add(grupo)
  const {peca:p,construir}=oficina(grupo,mapas,tempo),rand=sementes(810)
  const {x,z}=arco,y=piso(x,z),az=-PI/2
  portal(p,x,y-.16,z,1,1.93,az)
  const veu=cortina(tempo)
  veu.position.set(x+.04,y+1.24,z);veu.rotation.y=az;grupo.add(veu)
  for(const s of [-1,1])drusa(p,rand,x-.17,y-.14,z+s*1.14,.76)
  const caida=-xGruta,base=piso(caida,-21)
  // Saliências no leito dividem a cortina acima da passagem.
  for(const [u,h,w] of [[-1.6,3.8,1.52],[1.68,5.25,1.68],[2,2.4,1.06]]){
    const lado=Math.sign(u)
    p('penha',0x444942,caida+u+lado*.73,base+h-.35,-19.8,w*1.5,1.46,2.39,lado*.37,.12)
    p('penha',0x393e31,caida+u+lado*1.26,base+h-1.1,-19.61,1.74,2.92,1.92,lado*.25,.18)
    p('penha',0x373f3d,caida+u,base+h,-19.35,w,.77,1.77,.27,.12)
    for(let i=0;i<33;i++){
      const a=i*2.4,t=.17+rand()*.36
      p('folha',i%3?0x669535:0x345421,caida+u+.44*cos(a),base+h+.29,-18.96+.44*sin(a),.11,t,.065,a,.85)
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      const u=caida+s*(2.15+rand()*.75),v=-18.7+rand()*.65
      const h=.29+rand()*.72
      p('penha',0x485147,u,base+h*.29,v,1.15,h,1.13,rand()*3,.18)
      if(i===2)drusa(p,rand,u,base+.24,v,.72)
    }
    for(let i=0;i<9;i++){
      const u=caida+s*(1.79+rand()*1.25),v=-19.68+rand()*.41
      const alto=base+3+rand()*3.8
      p('penha',0x686b55,u,alto,v,1.15,.42+rand(),1.42,rand(),-.2)
      for(let j=0;j<20;j++){
        const a=j*.42,b=j*.105
        p('folha',j%3?0x487128:0x709a3a,u+cos(a)*.12,alto-b,v+.58+.09*sin(a),.16,.41,.054,a,.52)
      }
    }
  }
  construir()
}

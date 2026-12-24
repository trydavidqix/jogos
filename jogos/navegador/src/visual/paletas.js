import * as T from 'three'
import {ilhas,recife,xGruta,eixo} from '../mapa/lugares.js'

// As tintas são uniformes da cena, compartilhadas com os materiais dos lotes.
// Alfa zero mantém a pintura original do Porto, inclusive no reflexo.
export function criarPaleta(){
  const p={}
  for(const chave of ['pedra','capim','caminho','folha','ceu','horizonte']){
    p[chave]={value:new T.Vector4(0,0,0,0)}
  }
  return p
}

export function cores(pedra,capim,caminho,folha,ceu,horizonte,sol){
  return Object.fromEntries(Object.entries({pedra,capim,caminho,folha,ceu,horizonte,sol})
    .map(([k,v])=>[k,new T.Color(v)]))
}

const bosque=cores(0xb76759,0xe89a28,0xffbc6d,0xff7725,0x3784ee,0xffc28c,0xffce88)
const jardim=cores(0x429aaa,0x29c78b,0xffbd9b,0xfb79bd,0x2479db,0x86ffed,0xfff0cf)

const alto=cores(0xbb8764,0xc0cf31,0xea9858,0xacc72e,0x2d76ef,0xffe6a3,0xffe9ad)
const lua=cores(0x8264bb,0x3da1a7,0xf7a2be,0xd78de3,0x4938bd,0xffb9dc,0xffd5ec)
const coral=cores(0xf28d6d,0x72d747,0xffb460,0x27baa1,0x1e8ae9,0x8bfaf7,0xffe4bb)
const lagoa=cores(0x36ac8c,0x78df69,0xffcd86,0x3eaa63,0x2479d1,0xa0ffda,0xffefb8)
const gruta=cores(0x58489c,0x367aa1,0xdaa47a,0x70adc0,0x4942ae,0x8edffb,0xffddcb)
const ilhasPintadas=[[bosque,ilhas[1]],[jardim,ilhas[2]],[alto,ilhas[3]],[lua,ilhas[4]],
  [coral,[recife.x,recife.z,recife.raio]]]

// Cor por vértice para manter a silhueta de cada ilha no horizonte.
// O Porto conserva a vista aprovada. Nas salas e na campanha vale a tinta local.
export function horizonte(canal){
  const zonas=ilhasPintadas.map(([tom,[x,z,r]])=>{
    const rgb=tom[canal].toArray().map(c=>c.toFixed(5)).join(',')
    return `t=mix(t,vec4(${rgb},1.),1.-smoothstep(${r.toFixed(2)},${(r+4).toFixed(2)},distance(p,vec2(${x.toFixed(2)},${z.toFixed(2)}))));`
  })
  return `
    uniform float exterior;
    vec4 distante(vec2 p,vec4 tinta){
      if(exterior==0.)return tinta;
      vec4 t=vec4(0.);
      ${zonas.join('\n')}
      return mix(tinta,t,exterior*t.a);
    }`
}

export function tingir(paleta,tom,peso){
  for(const k in paleta){
    const c=tom[k],u=paleta[k].value
    const a=u.w+(1-u.w)*peso
    if(a===0)continue
    const f=peso/a
    u.x+=(c.r-u.x)*f
    u.y+=(c.g-u.y)*f
    u.z+=(c.b-u.z)*f
    u.w=a
  }
}

export function luzLocal(paleta,sol,x,z){
  for(const k in paleta)paleta[k].value.set(0,0,0,0)
  function zona(tom,dist,centro,limite){
    const peso=1-T.MathUtils.smoothstep(dist,centro,limite)
    if(peso<=0)return
    tingir(paleta,tom,peso)
    sol.lerp(tom.sol,peso)
  }
  function ilha(tom,[a,b,r]){
    zona(tom,Math.hypot(x-a,z-b),r*.89,r+5)
  }
  for(const [tom,lugar] of ilhasPintadas)ilha(tom,lugar)
  zona(lagoa,Math.hypot(Math.abs(x)-xGruta,z+33),4,8)
  zona(gruta,Math.hypot(Math.abs(x)-eixo(1,z),.52*(z+24)),1.9,3.8)
}

// Preserva o desenho, as luzes e os escuros da textura, sem tingir os objetos.
export const pigmento=`
vec3 pintar(vec3 base,vec4 tinta,float peso){
  float valor=dot(base,vec3(.25,.65,.1));
  float tom=dot(tinta.rgb,vec3(.25,.65,.1));
  vec3 cor=tinta.rgb*((valor+.038)/(tom+.038));
  return mix(base,cor,peso*tinta.a);
}
`

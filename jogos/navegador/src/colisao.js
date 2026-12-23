import * as T from 'three'
import {piso,ponteEm,trilha,rampaLua,acessoJardim} from './relevo.js'
import {eixo} from './lugares.js'

// Só o bloco de dois metros sob o jogador é consultado. Os triângulos e a
// transformação vêm das mesmas instâncias usadas no desenho, sem outra malha.
export function criarColisao(){
  const setores=new Map(),limites=new T.Box3()
  const raio=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
  const material=new T.MeshBasicMaterial({side:T.DoubleSide})
  const hits=[]
  function adicionar(geo,matriz){
    if(!geo.boundingBox)geo.computeBoundingBox()
    limites.copy(geo.boundingBox).applyMatrix4(matriz)
    const {min,max}=limites
    if(max.y-min.y<.34)return
    const malha=new T.Mesh(geo,material)
    malha.matrixWorld.copy(matriz)
    const item={malha,caixa:limites.clone()}
    for(let i=Math.floor(min.x/2);i<=Math.floor(max.x/2);i++){
      for(let j=Math.floor(min.z/2);j<=Math.floor(max.z/2);j++){
        const chave=i*256+j
        if(!setores.has(chave))setores.set(chave,[])
        setores.get(chave).push(item)
      }
    }
  }
  // Amostras locais reaproveitadas nos subpassos de 240 Hz.
  const alturas=new Map()
  const vazio={topo:0,faixas:[]}
  function coluna(i,j){
    const chave=i*4096+j
    if(alturas.has(chave))return alturas.get(chave)
    const x=i/12,z=j/12
    const lista=setores.get(Math.floor(x/2)*256+Math.floor(z/2))
    if(!lista)return vazio
    const amostra={topo:0,faixas:[]}
    raio.ray.origin.set(x,48,z)
    for(const {malha,caixa:{min,max}} of lista){
      if(x<min.x||x>max.x||z<min.z||z>max.z)continue
      hits.length=0
      malha.raycast(raio,hits)
      if(!hits.length)continue
      let fundo=Infinity,topo=-Infinity
      for(const {point} of hits){
        fundo=Math.min(fundo,point.y)
        topo=Math.max(topo,point.y)
      }
      amostra.topo=Math.max(amostra.topo,topo)
      // Manter a face inferior permite mergulhar sob uma saliência.
      if(fundo<2)amostra.faixas.push(fundo,topo)
    }
    if(alturas.size>90000)alturas.clear()
    alturas.set(chave,amostra)
    return amostra
  }
  function topo(i,j){
    const h=coluna(i,j).topo
    if(h)return h
    // Um vão isolado de 8 cm entre malhas não comporta o pé. Use a
    // borda mais baixa, sem fechar o recorte de uma margem aberta.
    const esquerda=coluna(i-1,j).topo
    return esquerda?Math.min(esquerda,coluna(i+1,j).topo,coluna(i,j-1).topo,coluna(i,j+1).topo):0
  }
  function rocha(x,z,baixo,alto){
    const faixas=coluna(Math.round(x*12),Math.round(z*12)).faixas
    for(let i=0;i<faixas.length;i+=2)
      if(baixo<=faixas[i+1]&&alto>=faixas[i])return true
    return false
  }
  function solo(x,z,tabuleiros){
    const base=piso(x,z,tabuleiros)
    // O teto da gruta e o tabuleiro têm caminhos próprios por baixo e por cima.
    if(ponteEm(x,z)||(base!=null&&trilha(x,z).dist<1.17)||(z< -46&&x>0&&rampaLua(x,z).dist<1.05)||
       (z>=-17&&z< -4&&x>19&&acessoJardim(x,z)<1.07)||
       (z< -17 && z> -33 && Math.abs(Math.abs(x)-eixo(1,z))<(z> -21?3:2.1)))return base
    const i=Math.floor(x*12),j=Math.floor(z*12),u=x*12-i,v=z*12-j
    const h=(topo(i,j)*(1-u)+topo(i+1,j)*u)*(1-v)+(topo(i,j+1)*(1-u)+topo(i+1,j+1)*u)*v
    return h>Math.max(base??0,.08)?h:base
  }
  return {adicionar,solo,rocha}
}

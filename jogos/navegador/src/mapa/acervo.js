import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// Somente os GLBs reduzidos da distribuição. Os nomes de malha são definidos
// na exportação e não dependem da ordem dos objetos na cena.
export async function carregarAcervo(){
  const loader=new GLTFLoader()
  const nomes=['casas','sobrado','arcada','escuna','tartaruga','raia','golfinho','cardume']
  const lotes=await Promise.all(nomes.map(async nome=>{
    const {scene}=await loader.loadAsync('/mapa/acervo/'+nome+'.glb')
    return scene.children.map(m=>[m.name,m])
  }))
  return Object.fromEntries(lotes.flat())
}

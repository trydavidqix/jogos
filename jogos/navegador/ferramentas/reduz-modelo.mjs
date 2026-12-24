// Reduz um modelo pronto para o jogo. Fora do projeto, numa pasta à parte:
// npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
// node reduz-modelo.mjs origem destino lado "clipe1,clipe2" [triangulos]   ("-" nos clipes = sem animação)
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {metalRough,prune,dedup,resample,weld,simplify,textureCompress,flatten,join} from '@gltf-transform/functions'
import {MeshoptSimplifier} from 'meshoptimizer'
import sharp from 'sharp'
const [,,de,para,lado,clipes,tri]=process.argv
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
const d=await io.read(de),r=d.getRoot()
await d.transform(metalRough())
if(clipes&&clipes!=='-'){const q=clipes.split(',');for(const a of r.listAnimations())if(!q.some(c=>new RegExp("(^|[|_])"+c+"$").test(a.getName())&&!/Trans_/.test(a.getName()))){for(const s of [...a.listSamplers(),...a.listChannels()])s.dispose();a.dispose()}}
if(clipes==='-')await d.transform(flatten(),join({keepNamed:false}))
const n=()=>r.listMeshes().flatMap(m=>m.listPrimitives()).reduce((s,p)=>s+(p.getIndices()??p.getAttribute('POSITION')).getCount()/3,0)
await d.transform(dedup(),resample(),weld())
const antes=n()
if(tri&&antes>+tri){await MeshoptSimplifier.ready;await d.transform(simplify({simplifier:MeshoptSimplifier,ratio:+tri/antes,error:.02}))}
await d.transform(prune(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[+lado,+lado],quality:86}))
await io.write(para,d)
console.log(para.split(/[\\/]/).pop(),antes,'->',n(),r.listAnimations().map(a=>a.getName()).join())

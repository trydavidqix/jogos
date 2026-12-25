import { Ganhos } from './sistemas/ganhos.js'
import { criarMoedas } from './sistemas/moedas.js'
import { criarPainelIlha } from './sistemas/painel-ilha.js'
import { TOTENS } from './formas/lugares.js'
import { casas, mercado, farol, moinho } from './mapa/lugares.js'
import { preferencias } from './conforto/regras.js'
import { comando, impacto as pulsar } from './sistemas/comando.js'
import {criarOptica} from './visual/optica.js'
import {pintarRota} from './visual/rotas.js'
import {dadosLivres,prepararLivre} from './campanha/livre.js'
import {carregarMateriais,liberarVisao} from './visual/materiais.js'
import {carregarAcervo} from './mapa/acervo.js'
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { carregarHeroi, VISUAL } from './heroi/heroi.js';
import { criarCana } from './heroi/cana.js';
import { criarArmaNaMao } from './heroi/arma-na-mao.js';
import { criarPoseArma } from './heroi/pose-arma.js';
import { criarArmas } from './sistemas/armas.js';
import { carregarRaposa } from './companheiro/raposa.js';
import { Evolucao, IDADES } from './heroi/evolucao.js';
import { ligarEntradas } from './heroi/controlo.js';
import { criarMundo } from './mapa/arquipelago.js';
import {piso,ponteEm} from './mapa/relevo.js'
import {partidas,galeria,arcoBosque,juntoAoArco,eixo,pontoMergulho} from './mapa/lugares.js'
import { criarPainel } from './sistemas/painel.js';
import './sistemas/painel.css'
import {Travessia} from './sistemas/travessia.js'
import {Voo,criarAsa,criarEsteira} from './sistemas/asa.js'
import {Pesca} from './sistemas/pesca.js'
import {criarPassadas} from './sistemas/audio.js'
import {avancarPesca,criarEfeitosDoJogo,sonsDeCombate,transicoesDoJogo} from './sistemas/efeitos.js'
import {criarSonsMapa} from './sistemas/sons-mapa.js'
import {criarSomMundo} from './sistemas/som-mundo.js'
import {SonsHistoria} from './sistemas/sons-historia.js'
import {criarSeguimento,Rumo} from './sistemas/camera.js'
import {criarTextos} from './sistemas/textos.js'
import {criarLuz} from './visual/luz.js'
import {criarVista} from './sistemas/vista.js'
import {animar} from './sistemas/ritmo.js'
import {criarPassagem} from './mapa/templo.js'
import {criarVigilia} from './mapa/noturnos.js'
import {criarAmbiente} from './mapa/ambiente.js'
import {criarFauna} from './fauna/fauna.js'
import {criarNado} from './heroi/nado.js'
import {criarPoseForte} from './heroi/pose-forte.js'
import {criarPoseAgil} from './heroi/pose-agil.js'
import {criarPoseSentado} from './heroi/pose-sentado.js'
import {Conducao} from './sistemas/conduzir.js'
import {criarMotores} from './veiculos/motores.js'
import {pedirSom} from './sistemas/contexto-som.js'
import {criarFrota} from './veiculos/frota.js'
import {criarPoeira} from './heroi/poeira.js'
import {criarFolego} from './sistemas/folego.js'
import {criarMarcos} from './mapa/marcos.js'
import {Folha} from './mapa/historia.js'
import {ResumoDesvios} from './mapa/resumoDesvios.js'
import {Jornada} from './campanha/confronto.js'
import {criarExpedicao} from './campanha/expedicao.js'
import {criarAbismo} from './mapa/abismo.js'
import {portas,paredeGruta,argolas,gruta} from './mapa/lugares.js'
import {criarBichos} from './formas/bichos.js'

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.prepend(renderer.domElement);

const cena = new THREE.Scene();
const FUNDO = new THREE.Color('#d2dcd4');
cena.background = FUNDO;
cena.fog = new THREE.FogExp2(FUNDO, .0152);
const pm = new THREE.PMREMGenerator(renderer);
cena.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
cena.environmentIntensity = 0.17;

const camera = new THREE.PerspectiveCamera(51, 1, 0.06, 220);
camera.layers.enable(1)
camera.position.set(0, 2.45, 4.22);
const orbita = new OrbitControls(camera, renderer.domElement);
orbita.target.set(0, .87, 0);
Object.assign(orbita, { enableDamping: true, enablePan: false, minDistance: 2, maxDistance: 36, maxPolarAngle: 1.49 });

const luz=criarLuz(cena)

const [materiais,acervo]=await Promise.all([carregarMateriais(renderer),carregarAcervo()])
materiais.acervo=acervo
const mundo=criarMundo(cena,materiais)
// A saída das trilhas também passa por lajes da gruta. Reusar nelas o
// mesmo recorte local da câmera que já protege a vista nas rochas.
cena.traverse(o=>{
  if(o.material?.customProgramCacheKey?.()==='ambar-gruta')liberarVisao(o.material,materiais)
})
mundo.campina.ligar(renderer.domElement)
const textos=criarTextos(clicar)
const audio=criarEfeitosDoJogo()
const sonsMapa=criarSonsMapa()
const sonsHistoria=new SonsHistoria()
let cliqueNoQuadro=false
function clicar(){
  if(!cliqueNoQuadro)audio.tocar('ui')
  cliqueNoQuadro=true
}
const avancarPassada=criarPassadas()
document.addEventListener('click',e=>{
  if(e.target instanceof Element&&e.target.closest('button')&&!e.target.closest('#rotas'))clicar()
},true)
// O movimento ignora WASD enquanto um botão tem foco. Devolvê-lo ao jogo
// depois de acenar (ou fechar o painel) permite dar o primeiro passo de P9.
document.querySelector('#painel').addEventListener('click',e=>{
  e.target.closest('.heroi-acao, .heroi-titulo[aria-expanded="false"]')?.blur()
})
function margem(){
  return !mov.galeria && mov.noChao && mov.pos.y<.85 && piso(mov.pos.x+Math.sin(mov.angulo)*2,mov.pos.z+Math.cos(mov.angulo)*2)==null
}

const parametros=new URLSearchParams(location.search)
const dados=parametros.has('livre')?dadosLivres():undefined
const evo = new Evolucao({guardar:dados});
let bichos={ativo:false,soltar(){}}
let heroi, cana, painel, nado, poseForte, poseAgil, poseArma, poseSentado, naMao, trocando = false;
const mov=new Travessia(mundo.obstaculo,mundo.solo,mundo.rocha)
const ambiente=criarAmbiente(cena,luz.sol,mundo.campina,materiais,parametros)
let noturnos=null
const vigilia=await criarVigilia(cena,mundo)
const fauna=criarFauna(cena,materiais)
const abismo=criarAbismo(cena,materiais)
const somMundo=criarSomMundo(cena,mov,ambiente)
// Quatro pontos na superfície e quatro no mergulho. Reutiliza os programas
// do herói e do terreno ao trocar a camada visível da câmera.
cena.traverse(o=>{if(o.isLight&&!o.isPointLight)o.layers.enable(2)})
ambiente.passo(0,mov,false)
renderer.info.autoReset=false
const leve=parametros.has('leve')
const fotografar=criarOptica(renderer,!leve,luz.sol)
const irGaleria=parametros.get('regiao')==='galeria'
const irRecife=parametros.get('regiao')==='mergulho'
const grutaMar=portas[['catedral','fenda','cripta'].indexOf(parametros.get('regiao'))]
const partida=irGaleria?{x:eixo(-1,arcoBosque.z),z:arcoBosque.z}:partidas.get(irRecife||grutaMar?'recife':parametros.get('regiao'))
if(partida){
  mov.seguro={x:partida.x,z:partida.z}
  mov.voltar()
  if(partida.camera) camera.position.set(...partida.camera)
  if(partida.alvo) orbita.target.y=partida.alvo
}
mov.angulo=Math.PI+Math.atan2(camera.position.x,camera.position.z)
// `voo` é quem está no ar: a asa-delta ou o falcão.
const planador=new Voo(mundo.copa), asa=criarAsa()
let voo=planador
cena.add(asa)
const esteira=criarEsteira(cena,asa)
const poeira=criarPoeira(cena),mostrarFolego=criarFolego()
const seguimento=criarSeguimento(camera,orbita,mundo,mov)
const dizer=texto=>textos.dizer(texto,mov.tempo)
const marcos=criarMarcos(cena,mundo,mov,seguimento,dizer,dados)
let abrirAsa=false
addEventListener('keydown',e=>{
  if(e.code==='KeyG'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&planador.disponivel(mov))abrirAsa=true
})
addEventListener('blur',()=>{abrirAsa=false})
const entradas = ligarEntradas(window,()=>!expedicao.ativo&&!vista.aberta&&naBanca()),rumo=new Rumo()
let mergulhar=false
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.target?.closest?.('input, select, button'))return
  if(e.key==='+'&&!document.querySelector('.pi-raiz')?.hidden)document.querySelector('.pi-btn-mapa')?.click()
  if(e.code==='KeyN'&&!mov.galeria&&!passagem.ocupada)ambiente.relogio.avancar()
  if(e.code==='KeyT'){ambiente.calendario.avancar();audio.tocar('ui')}
  if(e.code==='KeyV'){
    if(e.shiftKey)ambiente.calendario.tempo='auto'
    else ambiente.calendario.alternar()
    dizer(e.shiftKey?'Clima automático':'Clima manual  ·  Shift + V para voltar ao automático')
    audio.tocar('ui')
  }
  if(e.code==='KeyQ')mergulhar=true
  if(e.code==='KeyO'&&cameraLivre())seguimento.vista.centralizar(mov.angulo)
  if(e.code==='KeyR'&&conduz.ativo){garagem.frota.repor(conduz.id);conduz.levar(mov);conduz.rumo=mov.angulo;resumoDesvios.marcarReposicao()}
  if(e.code==='KeyR' && !passagem.ocupada && !voo.ativo && mov.nadando){
    mov.voltar();heroi.cana(true);cana.mostrar(true)
  }
})
addEventListener('keyup',e=>{if(e.code==='KeyQ')mergulhar=false})
addEventListener('blur',()=>{mergulhar=false})

let forcado = null; // animacao pedida pelos botoes, ate o jogador mexer
const ACOES = [
  { id: 'pescar', nome: 'Pescar' }, { id: 'parado', nome: 'Parado' }, { id: 'andar', nome: 'Andar' }, { id: 'correr', nome: 'Correr' }, { id: 'saltar', nome: 'Saltar' }, { id: 'acenar', nome: 'Acenar' }, { id: 'festejar', nome: 'Festejar' }, { id: 'mostrar', nome: 'Mostrar' }, { id: 'olhar', nome: 'Olhar em volta' }, { id: 'espreguicar', nome: 'Espreguiçar' },
  { id: 'feliz', nome: 'Feliz' }, { id: 'surpreso', nome: 'Surpreso' }, { id: 'rosto', nome: 'Ver o rosto' }, { id: 'corpo', nome: 'Ver o corpo' }];
// gesto que toca uma vez e devolve o comando ao movimento
let derrapava=false
let gesto = null, resta = 0, quieto = 0, antes = { chao: true, vy: 0, saltos: 0, angulo: 0, estado: 'parado' };
function fazer(nome) { gesto = nome; resta = heroi.duracao(nome); quieto = 0; }
function agir(id) {
  if (id === 'feliz' || id === 'surpreso') { heroi.expressao(id); return; }
  if (id === 'rosto' || id === 'corpo') { seguimento.focar(id); return; }
  if (id === 'pescar') { pescar(); return; }
  largarPesca();
  heroi.expressao(null);
  gesto = null; resta = 0;
  if (['acenar', 'saltar', 'festejar', 'mostrar', 'olhar', 'espreguicar'].includes(id)) { forcado = null; heroi.estado('parado'); fazer(id); return; }
  forcado = id === 'parado' ? null : id;
}

const pesca = new Pesca();
let pescaRecompensa = false
function largarPesca() {
  if (!pesca.fase) return;
  pesca.largar(cana);
  if (['lancar', 'esperar', 'puxar'].includes(forcado)) forcado = null;
}
function pescar() {
  if (trocando || !mov.noChao) return;
  if (pesca.fase) {
    const evento=pesca.puxar(cana)
    if(evento)audio.tocar(evento)
    if(evento==='fuga')resumoDesvios.marcarFalha()
    if (!pesca.fase) forcado = null
    return
  }
  if (!margem()) return;
  heroi.expressao(null); heroi.estado('parado');
  pesca.lancar(cana); forcado = 'lancar';
}
function passoPesca(dt) {
  pescaRecompensa = false
  if (!pesca.fase) return 0;
  const { forca, xp, evento } = avancarPesca(pesca, dt, cana, mov.angulo, 1.5 * VISUAL[heroi.idade].escala + 0.5);
  pescaRecompensa = evento === 'recompensa'
  if(evento)audio.tocar(evento)
  forcado = pesca.fase;
  if (evento === 'recompensa' && !folha.abertura) folha.aposta.encontrar()
  if(xp>20 && Math.hypot(mov.pos.x,mov.pos.z)<15 && marcos.fase.marcar('prova0'))dizer('Medalha  ·  Pesca de precisão')
  if (xp) {
    armas.porte.inv.adicionarRecursos({peixes:1})
    if(!ganhos.guardar('peixe'))dizer('Bolsa cheia! Peixe guardado para melhorias.')
    fazer('mostrar')
    if (evo.ganhar(xp).subiu) {audio.tocar('crescimento');trocar(evo.idade)}
  }
  return forca;
}

function montarPainel() {
  const cores = VISUAL[heroi.idade].cores, recolhido = painel?.recolhido;
  painel?.desligar();
  for (const c of cores) heroi.cor(c.chave, c.valor);
  painel = criarPainel(document.querySelector('#painel'), { cores, acoes: ACOES, idades: IDADES, chaveCores: `heroi-cores-v3-idade${heroi.idade}`, ...(recolhido === undefined ? {recolhido:true} : { recolhido }),
    aoMudarCor: (c, h) => heroi.cor(c, h), aoAgir: agir, aoIdade: (id) => { if (!trocando) { evo.escolher(id); trocar(id); } } });
  painel.definirProgresso(evo.progresso());
}
let xpSeguro = evo.xp; // ultimo XP com o modelo certo no ecra
evo.aoMudar(() => { if (evo.idade === heroi?.idade) xpSeguro = evo.xp; painel?.definirProgresso(evo.progresso()); });

let cresce = 1; // 0..1: o heroi novo incha ate ao tamanho certo
async function trocar(id) {
  if (trocando || heroi?.idade === id) return;
  trocando = true;
  if (heroi) largarPesca(); // o peixe da idade anterior nao conta para a nova
  try {
    const novo = await carregarHeroi(renderer, id);
    if (heroi) { naMao.desligar(); cana.desligar(); heroi.desligar(); cresce = 0; }
    heroi = novo; Object.assign(mov, VISUAL[id].anda); cena.add(heroi.modelo); cana = criarCana(cena, heroi);
    nado=criarNado(heroi)
    poseForte=criarPoseForte(heroi)
    poseAgil=criarPoseAgil(heroi)
    naMao=criarArmaNaMao(heroi)
    poseArma=criarPoseArma(heroi,naMao.eixo)
    poseSentado=criarPoseSentado(heroi)
    heroi.modelo.traverse(o=>o.layers.enable(2))
    if(expedicao.ativo){expedicao.moverHeroi();cana.mostrar(false)}
    else if(mov.galeria)colocarHeroi()
    if(mov.nadando){heroi.cana(false);cana.mostrar(false)}
    montarPainel();
    xpSeguro = evo.xp; gesto = null; if (cresce === 0) fazer('festejar');
  } catch (erro) {
    if (!heroi) throw erro;
    console.error('A idade nova nao carregou; fica a anterior.', erro);
    evo.repor(xpSeguro);
  } finally { trocando = false; }
  if (evo.idade !== heroi.idade) trocar(evo.idade);
}
const passagem=criarPassagem({mov,mapas:materiais,cena,seguimento,atravessou:()=>marcos.fase.marcar('templo'),preparar(){
  bichos.soltar();voo=planador
  largarPesca();gesto=forcado=null;seguimento.focar(null)
}})
function colocarHeroi(){
  const dentro=!!mov.galeria
  const destino=dentro?passagem.interior.cena:cena
  destino.add(heroi.modelo)
  heroi.cana(!dentro&&!mov.nadando);cana.mostrar(!dentro&&!mov.nadando)
  document.body.classList.toggle('templo',dentro)
}
const menuRotas=document.querySelector('#rotas')
// Kart, barco e nave: F entra e sai, R leva o veículo de volta ao lugar dele.
// No ar contam a rocha e a altura verdadeira de casas e árvores; no chão, o mesmo que trava o herói.
const noAr=(x,z,y)=>mundo.rocha(x,z,y,y+1)||mundo.obstaculo(x,z)&&y<mundo.copa(x,z)+.3
const garagem=await criarFrota(cena,{piso:(x,z)=>mov.piso(x,z),onda:()=>0,
  bloqueado:(x,z,y=0)=>y-(mov.piso(x,z)??0)>.9?noAr(x,z,y):mundo.obstaculo(x,z)||paredeGruta(x,z)})
const conduz=new Conducao(garagem.frota,noAr)
const motores=criarMotores(pedirSom())
document.addEventListener('visibilitychange',()=>motores.definirPausa(document.hidden))
mov.obstaculo=(x,z)=>mundo.obstaculo(x,z)||conduz.ocupa(x,z,mov)||!!bichos.trava?.(x,z)
function subirOuDescer(){
  if(conduz.ativo){
    if(!conduz.sair(mov)){dizer(conduz.id==='barco'?'Encoste à praia para sair':conduz.id==='nave'?'Pouse num lugar plano para sair':'Pare para sair');return}
  }else{
    largarPesca();gesto=forcado=null;seguimento.focar(null);armas.porte.largar()
    if(!conduz.entrar(mov,garagem.camera))return
    motores.desbloquear()
    dizer({kart:'WASD conduz  ·  Shift turbo  ·  Espaço derrapa',barco:'WASD navega  ·  Shift turbo',nave:'WASD voa  ·  Espaço sobe  ·  Shift parado pousa'}[conduz.id]+'  ·  F sai')
  }
  heroi.cana(!conduz.ativo);cana.mostrar(!conduz.ativo)
}
const livre=dados&&prepararLivre(menuRotas,parametros)
const expedicao=criarExpedicao({mov,cena,mapas:materiais,marcos,seguimento,renderer,camera,livre,dados,heroi:()=>heroi,preparar(entrar){
  bichos.soltar();voo=planador
  largarPesca();gesto=forcado=null;seguimento.focar(null)
  cana.mostrar(!entrar);rumo.ativo=false
}})
const folha = new Folha(marcos.fase, expedicao.vitorias, dados)
const resumoDesvios = new ResumoDesvios()
// Até entrar na primeira rota, ler os bits antigos. Depois vale a Jornada viva,
// inclusive se o armazenamento estiver bloqueado.
let tesouros = new Jornada(dados).tesouros
// Com que se pode lutar agora: a pé, fora do templo, do Forte e da pesca.
const podeLutar=()=>!!heroi&&!trocando&&!bichos.ativo&&!conduz.ativo&&!mov.nadando&&!voo.ativo&&!passagem.ocupada&&!pesca.fase&&!expedicao.transicao&&
  menuRotas.hidden&&(mov.galeria?expedicao.ativo&&!mov.galeria.soPisada:true)
const armas=criarArmas({tela:renderer.domElement,cena,livre:podeLutar,campanha:()=>expedicao.ativo,storage:dados})
// No arquipélago a cana do herói é a de pescar. As outras armas ocupam o lugar dela.
let prontas=''
function empunhar(){
  const {arma}=armas.porte
  const pode=podeLutar()&&mov.agil.modo!=='golfinho'
  const vara=!mov.nadando&&mov.agil.modo!=='golfinho'&&!mov.galeria&&(!pode||arma.tipo==='cana')
  const outra=pode&&!vara
  naMao.mostrar(outra&&!armas.guardada)
  if(outra){
    const {inv}=armas.porte,espacos=inv.espacos.join()
    if(espacos!==prontas){prontas=espacos;naMao.preparar([0,1,2].map(i=>inv.armaNoEspaco(i)))}
    naMao.usar(arma)
  }
  heroi.cana(vara||outra,vara);cana.mostrar(vara)
}
const estadoBicho=()=>({nadando:mov.nadando||mov.agil.modo==='golfinho',voando:voo.ativo,velocidade:voo.ativo?voo.velocidade:mov.velocidade,
  gruta:gruta(mov.pos.x,mov.pos.z),ocupado:expedicao.ativo||!!expedicao.transicao||passagem.ocupada||conduz.ativo||!!pesca.fase||
    trocando||mov.emRecuo||!!mov.saidaRocha||!!mov.agil.trajeto||!!armas.golpe||!!armas.porte.salto||marcos.fase.mira})
const chegaBichos=criarBichos({cena,mov,copa:mundo.copa,dados,dizer,premiar(){
  if(evo.ganhar(15).subiu){audio.tocar('crescimento');trocar(evo.idade)}
}})
const chegaRaposa=carregarRaposa().catch(erro=>{
  console.warn('A raposa não carregou. O bilhete aparecerá ao andar.',erro)
  return null
})
await trocar(evo.idade);
const raposa=await chegaRaposa
bichos=await chegaBichos
// Tab vira bicho conforme o lugar. Shift + Tab continua a percorrer os botões.
addEventListener('keydown',e=>{
  if(e.code!=='Tab'||e.shiftKey||e.ctrlKey||e.altKey||e.metaKey||e.target?.closest?.('input, select, button, a')||
    !menuRotas.hidden||mov.galeria||vista.aberta)return
  e.preventDefault()
  if(e.repeat)return
  bichos.ler(estadoBicho())
  const novo=bichos.trocar(planador)
  if(!novo)return
  gesto=forcado=null;seguimento.focar(null);voo=novo
})
if(irRecife||grutaMar){
  mov.mergulharEm(grutaMar??pontoMergulho,partida)
  heroi.cana(false);cana.mostrar(false)
  seguimento.chegar(false)
}

function medir() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  // deixa livre o lado do painel
  const largo = 0;
  camera.setViewOffset(innerWidth, innerHeight, largo / 2, 0, innerWidth, innerHeight);
  camera.updateProjectionMatrix();
}
addEventListener('resize', medir);
medir();

const v = new THREE.Vector3();
const vista=criarVista(cena,parametros.has('mapa'))
const aPe=()=>!mov.galeria&&!voo.ativo&&!conduz.ativo&&!mov.nadando&&!mov.saidaRocha
const cameraLivre=()=>aPe()&&!vista.aberta&&!passagem.ocupada&&!expedicao.ativo&&
  !expedicao.transicao&&menuRotas.hidden&&!trocando
seguimento.vista.ligar(renderer.domElement,cameraLivre)
if(irGaleria)passagem.iniciar()
let menuRotasAberto=!menuRotas.hidden
function estadoAtualAudio(){
  const jogo=expedicao.jogo, fase=marcos.fase, inimigos=(jogo??noturnos)?.todos??[]
  return {
    saltos:mov.saltos,modo:mov.agil.modo,correndo:mov.agil.correndo&&mov.velocidade>1,noChao:mov.noChao,derrapa:mov.derrapa,nadando:mov.nadando,
    submerso:mov.submerso,quedas:mov.quedas,voo:voo.ativo,passagem:passagem.ocupada,veiculo:conduz.id,
    mapa:vista.aberta,lanternas:fase.lanterna,aros:fase.aereo,pulsos:fase.pulsos,
    disco:jogo?.estado,cristais:mundo.luzes.filter(l=>!l.m.visible).length,
    perolas:Number(fase.tem('perola0'))+Number(fase.tem('perola1'))+Number(fase.tem('perola2')),
    descobertas:mundo.segredos.filter(l=>!l.m.visible).length,medalhas:fase.medalhas,
    farol:fase.tem('farol'),campanha:expedicao.ativo,transicao:expedicao.transicao,
    reliquia:!!jogo?.reliquia,mercador:!!jogo?.mercador,pulso:jogo?.pulso??0,
    vida:jogo?.vida??0,dano:jogo?.efeitoDano??0,escudo:jogo?.escudo??0,
    vidaInimigos:inimigos.reduce((total,o)=>total+o.vida,0),
    inimigosDerrotados:inimigos.filter(o=>!o.vida).length,
    avisos:inimigos.flatMap((o,i)=>o.fase==='aviso'?[i]:[]),
    atordoados:inimigos.flatMap((o,i)=>o.fase==='atordoado'?[i]:[]),
    aparou:jogo?.aparou,
    conclusoes:jogo?.jornada.vitorias??0,
  }
}
const confortoControle=preferencias()
const ganhos=new Ganhos()
const painelIlha=criarPainelIlha()
const jaApanhou=id=>ganhos.jaApanhou(id)
const moedas=criarMoedas(cena,{
  altura:mundo.solo,jaApanhou,calmo:confortoControle.calmo,
  livre(x,z){
    const y=mundo.solo(x,z)
    return y>.15 && mundo.livre(x,z) && !mundo.rocha(x,z,y+.08,y+1.7)
      && !TOTENS.some(p=>Math.hypot(p.x-x,p.z-z)<1)
  }
})
const marcas=[
  ...[...casas,mercado[0],farol,moinho].map(({x,z})=>({x,z,tipo:'casa'})),
  ...TOTENS.map(({x,z})=>({x,z,tipo:'animal'})),
  // Pontos de margem com água livre a um lançamento da praia.
  ...[{x:-8.12,z:6.81},{x:-23,z:-7.6},{x:31.36,z:-7.04},{x:10.88,z:-47.87}].map(({x,z})=>({x,z,tipo:'pesca'})),
  {x:arcoBosque.x,z:arcoBosque.z,tipo:'fase'}
]
const banca=mercado[0]
const naBanca=()=>ganhos.totalBolsa>0&&!mov.galeria&&!conduz.ativo&&!voo.ativo&&!pesca.fase&&
  !passagem.ocupada&&!bichos.ativo&&mov.noChao&&Math.hypot(mov.pos.x-banca.x,mov.pos.z-banca.z)<2.6
let horaAnterior=ambiente.relogio.t
function receber(n){
  if(!n)return
  painelIlha.ganhar({moedas:n,posicaoEcra:{x:innerWidth*.56,y:innerHeight*.44}})
  audio.tocar('interacao')
}
function recolher(dt){
  const hora=ambiente.relogio.t
  if(hora<horaAnterior){
    ganhos.novoDia()
    moedas.repor(jaApanhou)
  }
  horaAnterior=hora
  let n=0
  for(const id of moedas.passo(dt,vista.aberta?null:mov.pos,mov.tempo))if(ganhos.apanhar(id))n++
  receber(n)
}
const esconderIlha=()=>painelIlha.passo(0,{escondido:true})
const papel=document.querySelector('#bilhete'), verso=document.querySelector('#verso')

let audioAnterior=estadoAtualAudio()
function atualizarAudio(sonsArmas){
  const atual=estadoAtualAudio()
  if(!atual.campanha&&atual.avisos.some(i=>!audioAnterior.avisos.includes(i)))audio.tocar('avisoCombate')
  if(atual.campanha&&audioAnterior.campanha&&atual.disco<3&&atual.disco>audioAnterior.disco) somMundo.evento('disco')
  if(atual.cristais>audioAnterior.cristais) somMundo.evento('cristal')
  if(atual.perolas>audioAnterior.perolas) somMundo.evento('perola')
  for(const evento of transicoesDoJogo(audioAnterior,atual,sonsArmas)){
    if(evento==='golpe'||evento==='danoJogador')pulsar(confortoControle,evento==='danoJogador')
    if((evento==='salto'||evento==='pouso')&&somMundo.movimento(evento))continue
    if(evento==='descoberta'&&atual.lanternas>audioAnterior.lanternas&&somMundo.evento('lanterna'))continue
    if(evento==='descoberta'&&atual.aros>audioAnterior.aros&&somMundo.evento('aro'))continue
    if(evento==='ui'&&atual.mapa!==audioAnterior.mapa){
      sonsMapa.mapa(atual.mapa)
      if(atual.mapa)continue
    }
    audio.tocar(evento)
  }
  audioAnterior=atual
}
function quadro(dt) {
  if (comando(dt, mov)) return esconderIlha()
  const entrada=entradas.ler(), anterior=mov.galeria, pediuAsa=abrirAsa||entrada.saltar
  abrirAsa=false
  const controle=expedicao.controle(dt,entrada,!mov.galeria&&!passagem.ocupada&&!voo.ativo&&!conduz.ativo&&!vista.aberta&&!trocando&&mov.noChao&&!pesca.fase)
  const rotaAberta=!menuRotas.hidden
  if(rotaAberta!==menuRotasAberto){clicar();menuRotasAberto=rotaAberta}
  if(controle){
    esconderIlha()
    motores.silenciar()
    somMundo.pausar()
    sonsMapa.companheira(raposa?.guia,mov,true)
    if(expedicao.resumo) resumoFinal(dt)
    else {textos.historia(folha,null);audio.pararHistoria();cliqueNoQuadro=false}
    avancarPassada(0,false)
    audioAnterior=estadoAtualAudio()
    return
  }
  const campanha=expedicao.ativo
  const molhado=()=>mov.nadando||mov.agil.modo==='golfinho', nadava=molhado()
  if(!campanha){
    bichos.ler(estadoBicho())
    if(entrada.pescar&&naBanca()&&!vista.aberta){
      const valor=ganhos.venderTudo()
      receber(valor)
      dizer('Peixes vendidos! +'+valor+' moedas')
      entrada.pescar=false
    }
    if(entrada.pescar&&!passagem.ocupada&&!conduz.ativo&&!pesca.fase&&bichos.agir())entrada.pescar=false
    // Portas, alavancas e veículos pedem mãos. O bicho volta a menino para os usar.
    if(entrada.pescar&&bichos.ativo){
      if(!voo.ativo&&(marcos.acao||passagem.dica()||conduz.perto(mov)))bichos.soltar()
      else entrada.pescar=false
    }
    if(entrada.pescar&&!passagem.ocupada&&!voo.ativo&&!pesca.fase&&!trocando&&(conduz.ativo||conduz.perto(mov))){subirOuDescer();entrada.pescar=false}
    if(entrada.pescar&&!passagem.ocupada&&!voo.ativo&&!pesca.fase){
      const pulsos=marcos.fase.pulsos
      if(marcos.usar()){
        // A luz e os pulsos acertados já soam em eventosDeTransicao.
        if(marcos.acao!=='farol' && marcos.fase.pulsos<=pulsos)audio.tocar('interacao')
        entrada.pescar=false
      }
    }
    passagem.passo(dt,entrada,voo.ativo||conduz.ativo)
    if(mov.galeria!==anterior)colocarHeroi()
  }
  const e=passagem.ocupada?{x:0,z:0}:entrada
  if (e.pescar && !voo.ativo && !mov.galeria) pescar();
  if (e.x || e.z || e.saltar || e.acenar) { largarPesca(); forcado = null; if(gesto!=='travar' || !mov.derrapa) gesto=null; heroi.expressao(null); }
  const forca = passoPesca(dt);
  e.mergulhar=mergulhar
  // A corrida já tem o ritmo final. Não multiplicar novamente na arrancada.
  if(!voo.ativo&&!conduz.ativo&&!mov.galeria?.forte){
    e.arranque=e.correr
    e.aPe=!bichos.ativo&&!mov.nadando
    if(!e.aPe)e.correr=!mov.nadando
  }
  if(bichos.forma==='golfinho')e.arranque=true
  seguimento.entrada(e,dt,cameraLivre())
  const az=rumo.ler(e,Math.atan2(camera.position.x-orbita.target.x,camera.position.z-orbita.target.z),aPe())
  const aCeuAberto=!voo.ativo&&!conduz.ativo&&!bichos.ativo&&!trocando&&!passagem.ocupada&&!vista.aberta&&!mov.galeria
  if(aCeuAberto&&pediuAsa&&planador.ligar(mov)){
    voo=planador
    largarPesca();gesto=forcado=null;seguimento.focar(null)
  }
  mov.ritmoQueda=aCeuAberto?confortoControle.combate:null
  const perdas=mov.quedas, segredos=mundo.segredos.filter(l=>!l.m.visible).length
  if(voo.ativo) voo.passo(mov,e,dt)
  else if(conduz.ativo)conduz.passo(dt,mov,e)
  else if(!passagem.ocupada)mov.passo(dt,e,campanha?0:az)
  if(aCeuAberto&&mov.danoQueda&&mov.quedas===perdas)dizer('Queda forte! Energia: '+mov.vidaQueda+'%')
  motores.atualizar(conduz.id,garagem.frota?.som(e.z),dt)
  if(!campanha){
    bichos.ler(estadoBicho())
    bichos.passo(dt,VISUAL[heroi.idade].anda,heroi.idade)
    if(voo!==planador&&!voo.ativo)voo=planador
  }
  if(campanha)expedicao.passo(dt,e)
  if(!mov.galeria)ambiente.relogio.passo(dt)
  if(!campanha&&!mov.galeria)recolher(dt)
  const protegido=noturnos?.imunidade??0
  noturnos=vigilia(ambiente.relogio,mov,dt,e,!podeLutar()||vista.aberta)
  if((noturnos?.imunidade??0)>protegido){audio.tocar('danoJogador');pulsar(confortoControle,true)}
  const podeAtacar=podeLutar()&&!mov.agil.modo&&!mov.emRecuo
  const saltoAnterior=armas.porte.salto
  const feitos=armas.passo(dt,mov,campanha?mov.galeria:noturnos,podeAtacar,campanha&&e.acenar,heroi.alturaOlhos,mov.galeria?undefined:argolas)
  sonsMapa.argola(saltoAnterior,armas.porte.salto)
  const sonsArmas=sonsDeCombate(feitos)
  for(const som of sonsArmas)audio.tocar(som)
  // Na campanha estes dois sons vêm das vidas; de noite, dos lobos.
  if(!campanha&&feitos.some(a=>a.valeu)){audio.tocar('golpe');pulsar(confortoControle,false)}
  if(armas.golpe){gesto=forcado=null}
  if(mov.saltos!==antes.saltos) gesto=null
  const {x,y,z}=mov.pos
  if(nadava!==molhado()){
    largarPesca();gesto=forcado=null
    heroi.cana(!molhado());cana.mostrar(!molhado())
    if(mov.nadando)mundo.campina.agua.set(x,z,mov.tempo,2)
  }
  materiais.pes.value.set(x,y,z)
  if(!campanha){
  textos.lugar(mov.galeria?'Templo das Marés  ·  '+(z<galeria.outra?'Mirante das Marés':'Galeria dos Cristais'):
    mundo.atualizar(x,z,mov.tempo,y,mov.tabuleiros,marcos.fase.tem('perola2'))+'  ·  '+ambiente.descricao)
  if(mov.quedas>perdas){largarPesca();dizer('De volta à trilha')}
  if(mundo.segredos.filter(l=>!l.m.visible).length>segredos) dizer('Luz descoberta!')
  const mergulho=mov.submerso?'Profundidade '+mov.imersao.toFixed(1)+' m  ·  Espaço para subir  ·  R para voltar à margem':'Q para mergulhar  ·  R para voltar à margem'
  vista.marcar(x,y,z)
  // A bússola acompanha a vista inclusive quando o nado fixa o rumo.
  const azVisivel=Math.atan2(camera.position.x-orbita.target.x,camera.position.z-orbita.target.z)
  const guia=marcos.passo(planador.ativo,vista.aberta,azVisivel,expedicao.vitorias,folha.final)
  const ali=conduz.perto(mov)
  const parede=mov.tempo<mov.agil.dicaAte&&!voo.ativo&&!mov.nadando&&!textos.emAviso(mov.tempo)
    ?'Pule na parede e aperte Espaço de novo!':undefined
  textos.atualizar({x,y,z,tempo:mov.tempo,voo,travar:e.correr,pesca:pesca.fase,margem:margem(),conduzindo:conduz.ativo,acao:aCeuAberto&&planador.disponivel(mov)?'Espaço  Abrir a asa':conduz.ativo?undefined:naBanca()?'F / □  Vender peixes':bichos.dica??passagem.dica()??(pesca.fase?undefined:ali?'F para entrar: '+ali.nome:armas.porte.argolaPerto?'Ataque para prender o gancho na argola':parede??guia??(mov.nadando?mergulho:undefined))})
  orbita.enabled=!voo.ativo && !conduz.ativo && !passagem.ocupada
  }else orbita.enabled=false
  atualizarAudio(sonsArmas)
  const andando=mov.noChao&&!mov.nadando&&!voo.ativo&&!passagem.ocupada&&!forcado&&!gesto&&!pesca.fase&&!conduz.ativo&&!mov.agil.modo&&(e.x||e.z)
  const passada=avancarPassada(mov.velocidade*dt,andando)
  if(passada&&!somMundo.movimento('passo'))audio.tocar('passo')
  // aterrar, travar e, depois de um tempo quieto, um gesto de quem espera
  const aterrou = mov.noChao && !antes.chao ? Math.max(0, -antes.vy) : 0, mexe = e.x || e.z;
  const forte=mov.galeria?.forte
  if(forte?.impulso||mov.agil.modo)gesto=null
  else if (!mexe && aterrou) fazer('aterrar');
  else if (mov.derrapa && !derrapava && !forcado && !voo.ativo) fazer('travar');
  derrapava=mov.derrapa
  if (mov.estado !== 'parado' || forcado || gesto || pesca.fase) quieto = 0;
  else if ((quieto += dt) > 7) fazer(Math.random() < 0.6 ? 'olhar' : 'espreguicar');
  if (gesto && (resta -= dt) <= 0) gesto = null;
  poseArma.restaurar()
  nado.restaurar()
  poseForte.restaurar()
  poseAgil.restaurar()
  poseSentado.restaurar()
  const nome = mov.nadando?'parado':voo.ativo?'saltar':forcado ?? gesto ?? mov.estado;
  heroi.estado(nome, nome === 'saltar' && mov.saltos !== antes.saltos);
  const passo = VISUAL[heroi.idade].passo[nome];
  let giro = mov.angulo - antes.angulo; giro = dt > 0 ? Math.atan2(Math.sin(giro), Math.cos(giro)) / dt : 0;
  heroi.modelo.position.set(x,y,z);
  heroi.modelo.rotation.set(0, mov.angulo, 0, 'YXZ');
  const velocidade=mov.velocidade
  const mole = heroi.atualizar(dt, passo && !forcado && !gesto ? THREE.MathUtils.clamp(velocidade / passo, 0.55, mov.agil.correndo ? 1.55 : 1.3) : 1, forte?null:camera, { velocidade, giro, noChao: mov.noChao, vy: mov.vy, fracaoSalto:mov.fracaoSalto, acelera:mov.acelera, derrapa:mov.derrapa, aterrou });
  heroi.modelo.rotation.set(voo.ativo?.28:mole.inclinaX, mov.angulo, voo.ativo?-voo.banco*.68:mole.inclinaZ, 'YXZ')
  if(forte)poseForte.animar(mov,dt,giro,nome,aterrou)
  else if(!mov.galeria&&!mov.nadando&&!voo.ativo&&!conduz.ativo)poseAgil.animar(mov,dt)
  poseArma.animar(armas.golpe,dt)
  heroi.modelo.visible=!bichos.ativo
  if(conduz.ativo||bichos.ativo){naMao.mostrar(false);heroi.cana(false);cana.mostrar(false)}
  else empunhar()
  // O contato é na parede, não no chão. Reusar as partículas dos pés no ponto
  // de apoio. O contador de saltos já dispara o som uma vez em atualizarAudio.
  const apoio=mov.agil.impulso
  const po=innerHeight*renderer.getPixelRatio()*.5
  if(apoio?.salto===mov.saltos&&mov.saltos!==antes.saltos){
    poeira.atualizar(dt,{pos:apoio,vx:mov.vx,vz:mov.vz,noChao:true,agil:mov.agil},false,8,po)
  }else poeira.atualizar(dt,mov,passada,mov.galeria||voo.ativo||conduz.ativo?0:aterrou,po)
  mostrarFolego(mov.agil,!mov.galeria&&!conduz.ativo)
  nado.animar(mov,dt,giro)
  bichos.desenhar(dt,{campanha,mapa:vista.aberta,oculto:campanha||vista.aberta||passagem.ocupada||!!expedicao.transicao||rotaAberta||conduz.ativo})
  asa.visible=planador.ativo
  asa.position.copy(heroi.modelo.position)
  asa.rotation.set(-voo.subida*.033,mov.angulo,-voo.banco,'YXZ')
  esteira(mov.tempo,voo.velocidade)
  antes = { chao: mov.noChao, vy: mov.vy, saltos: mov.saltos, angulo: mov.angulo, estado: mov.estado };
  const tam = VISUAL[heroi.idade].escala;
  if (cresce < 1) { cresce = Math.min(1, cresce + dt / 0.7); const c = cresce - 1; heroi.modelo.scale.setScalar(tam * (0.55 + 0.45 * (1 + 2.7 * c * c * c + 1.7 * c * c))); }
  else heroi.modelo.scale.setScalar(tam);
  const alarga = 1 - mole.achata * 0.5; heroi.modelo.scale.multiply(v.set(alarga, 1 + mole.achata, alarga));
  if(!campanha)garagem.atualizar(dt,mov.tempo,camera)
  poseSentado.animar(conduz.ativo?garagem.assento(conduz.id):null,dt,-e.x)
  cana.atualizar(dt, forca);
  raposa?.atualizar(dt,mov,heroi,voo.ativo||conduz.ativo)
  const oculto = document.body.classList.contains('limpo') || vista.aberta ||
    passagem.ocupada || expedicao.transicao || voo.ativo || conduz.ativo
  const fala = campanha ? expedicao.cartao(dt, oculto) : null
  // B direto ainda abre o bilhete original na primeira pausa segura da chegada.
  const ilha = !expedicao.resumo && folha.passo(dt, {
    raposa, andando: mexe, noChao: mov.noChao, campanha, pescando: pesca.fase,
    vitorias: expedicao.vitorias, inimigos: (expedicao.jogo ?? noturnos)?.todos,
    oculto: oculto || !!fala || (campanha && !expedicao.inicioLivre && !expedicao.ultimoNo),
    revelar: expedicao.ultimoNo, menu:vista.aberta || passagem.ocupada || expedicao.transicao || rotaAberta,
    pos:mov.pos, naPonte:folha.completa && !!ponteEm(x,z), emPlataforma:!!mov.plataforma,
    nadando:mov.nadando, voo:voo.ativo, veiculo:conduz.ativo, galeria:!!mov.galeria,
    perigo:mov.emRecuo || marcos.acao==='pulso' || marcos.fase.mira,
    acenar:mov.estado==='acenar'||gesto==='acenar', pescaRecompensa, margem:folha.completa && margem(),
    interacaoPrioritaria:folha.completa && (!!marcos.acao || !!passagem.dica() || !!conduz.perto(mov)),
    foraDeTerra: mov.nadando || mov.galeria, acao: campanha ? null : marcos.acao,
    arco: !folha.atravessou && !mov.galeria && juntoAoArco(x,z),
    roda: mov.galeria?.pertoDaRoda?.(mov.pos)
  })
  const jogoRota = expedicao.jogo
  if(jogoRota) tesouros = jogoRota.jornada.tesouros
  const resumo = resumoDesvios.ler({
    mov, fase:marcos.fase, jogo:jogoRota, conduz, voo, armas, evo, heroi, pesca, noturnos,
    relogio:ambiente.relogio, campanha, andando:mexe, menu:rotaAberta || vista.aberta,
    oculto:oculto || campanha || textos.emAviso(mov.tempo) || !!armas.golpe || !!armas.porte.salto || marcos.fase.mira ||
      !!marcos.fase.tiro || marcos.acao==='pulso' || !!noturnos?.imunidade ||
      noturnos?.todos.some(o=>o.vida && o.fase==='persegue')
  })
  const cartao = folha.observar(dt,resumo,fala ?? ilha)
  if(expedicao.resumo) resumoFinal(dt)
  else apresentarHistoria(cartao,false,oculto)
  painelIlha.passo(dt,{x,z,angulo:mov.angulo,marcas,objetivo:marcos.objetivo,xp:evo.xp,
    moedas:ganhos.moedas,bolsa:ganhos.totalBolsa,bolsaMax:ganhos.bolsaMax,calmo:confortoControle.calmo,
    escondido:campanha||mov.galeria||vista.aberta||rotaAberta||passagem.ocupada||expedicao.transicao||
      !papel.hidden||!verso.hidden||document.body.classList.contains('limpo')})
  armas.desenhar(dt,heroi.modelo.parent,naMao,camera,podeLutar())
  const sonsDoQuadro={
    voo:voo.ativo,veiculo:conduz.id,menu:vista.aberta||rotaAberta,
    transicao:passagem.ocupada||expedicao.transicao,inimigos:(expedicao.jogo??noturnos)?.todos??[],
    raposa:raposa?.guia,azimute:campanha?0:orbita.getAzimuthalAngle(),abaixo:false
  }
  if(campanha){
    somMundo.passo(dt,sonsDoQuadro)
    pintarRota(heroi.modelo.parent,expedicao.jogo.r,materiais)
    expedicao.renderizar();return
  }
  mundo.campina.salpicar(!nadava&&mov.nadando,x,z)
  mundo.campina.rastro.set(mov.vx,mov.vz,mov.nadando?1:0)
  if(mov.nadando){
    mundo.campina.agua.set(x,z,mov.tempo,(1-THREE.MathUtils.smoothstep(mov.imersao,.08,.54))*.79)
  }else if(cana.fase==='pousada'){
    const b=cana.boia.position
    mundo.campina.agua.set(b.x,b.z,mov.tempo,.8+forca*1.35)
  }else if(mov.quedas>perdas){
    mundo.campina.agua.set(mov.salpico.x,mov.salpico.z,mov.tempo,2)
  }else mundo.campina.agua.w*=Math.exp(-dt*2)
  seguimento.atualizar(dt,conduz.ativo?conduz:voo,heroi,tam)
  const {lente}=seguimento
  seguimento.liberarVisao(materiais.pes.value)
  marcos.enquadrar(lente)
  const abaixo=!vista.aberta && mov.nadando && lente.position.y<0
  ambiente.passo(dt,mov,abaixo)
  if(mov.galeria){
    somMundo.passo(dt,sonsDoQuadro)
    const sala=passagem.interior
    sala.atualizar(mov.tempo,mov.galeria)
    renderer.info.reset()
    renderer.render(sala.cena,lente)
    return
  }
  luz.seguir(x,seguimento.altura,z)
  // A camada 2 reúne só o que pode ser visto debaixo da superfície.
  if(abaixo)lente.layers.set(2)
  fauna(mov.tempo,mov,heroi,abaixo)
  abismo(mov,marcos.fase,abaixo)
  sonsDoQuadro.abaixo=mov.submerso
  somMundo.passo(dt,sonsDoQuadro)
  if(!abaixo)mundo.campina.atualizar(lente,x,y,z,mov.tempo,vista.aberta,leve,renderer.getPixelRatio())
  mundo.campina.atlas.value=vista.aberta
  renderer.info.reset()
  // Na estreia o reflexo já cria a sombra do sol. Reuse esse mapa no
  // mesmo quadro, antes de a câmera ou o sol voltarem a se mover.
  const primeiraSombra=!luz.sol.shadow.map
  mundo.campina.refletir(renderer,cena,lente,luz.sol,!vista.aberta&&!leve&&!abaixo)
  if(vista.aberta) vista.fotografar(fotografar,camera.aspect)
  else {
    const auto=renderer.shadowMap.autoUpdate
    if(primeiraSombra&&luz.sol.shadow.map)renderer.shadowMap.autoUpdate=false
    try{fotografar(cena,lente,lente.position.distanceTo(orbita.target),voo.ativo,mov.tempo)}
    finally{renderer.shadowMap.autoUpdate=auto}
  }
}
// O menu pausa a simulação, mas o verso ainda pode virar enquanto a criança lê.
function apresentarHistoria(cartao,resumo,oculto){
  textos.historia(folha,cartao,resumo,vista.aberta,tesouros)
  const jogo=expedicao.jogo, inimigos=(jogo??noturnos)?.todos
  const perigo=mov.emRecuo || jogo?.queimadura>0 || marcos.acao==='pulso' ||
    inimigos?.some(o=>o.vida>0 && (o.fase==='aviso'||o.fase==='ataque'))
  if(perigo || oculto)audio.pararHistoria()
  sonsMapa.companheira(raposa?.guia,mov,perigo||oculto||resumo||!!jogo||!!pesca.fase||!!armas.golpe)
  // Na arena o verso já está preparado, mas o cartão do nó ainda tem a vez.
  const esperando=folha.final.origem==='verso' && (!cartao || cartao!==folha.falaFinal)
  const som=sonsHistoria.passo({abertura:folha.abertura,vitorias:expedicao.vitorias,
    repetida:jogo?.feita,cartao,final:folha.final,perigo,oculto:oculto||esperando})
  if(som && !(som==='ui' && cliqueNoQuadro))audio.tocar(som,true)
  cliqueNoQuadro=false
}
function resumoFinal(dt){
  // F no arco abre o resumo depois do controle deste quadro. O clique de
  // entrada e a primeira virada usam o mesmo efeito, no mesmo instante.
  if(!menuRotasAberto){menuRotasAberto=true;clicar()}
  const oculto=document.body.classList.contains('limpo')
  const fala = folha.passo(dt,{vitorias:expedicao.vitorias,campanha:true,menu:false,
    revelar:!folha.final.versoVisto,oculto})
  apresentarHistoria(fala,true,oculto)
}
if(parametros.has('foto')) quadro(.016)
else {
  await prepararRota()
  if(livre)expedicao.explorar()
  animar(renderer,quadro,parametros.has('desempenho'),()=>passagem.ocupada||expedicao.transicao)
}
document.querySelector('#aviso').hidden = true;
if (import.meta.env.DEV) window.jogo = { ganhos, moedas, marcos, bichos, get noturnos(){return noturnos}, ambiente, raposa, get heroi() { return heroi; }, get cana() { return cana; }, get pesca() { return pesca.fase; }, get voo() { return voo; }, mundo, evo, armas, conduz, garagem, expedicao, trocar, pescar, mov, camera, orbita, renderer, cena, quadro, agir };

// O driver finaliza os programas no primeiro desenho. Preparar a galeria
// e os materiais marinhos por trás do aviso, sem avançar a simulação.
async function prepararRota(){
  const aviso=document.querySelector('#aviso')
  const pintar=()=>new Promise(requestAnimationFrame)
  const lente=camera.clone()
  lente.position.set(0,2.4,4.2)
  lente.lookAt(0,1.3,-4)
  aviso.textContent='Preparando o Templo das Marés…'
  await Promise.race([passagem.carregar(),new Promise(resolve=>setTimeout(resolve,3000))])
  const sala=passagem.interior
  if(sala){
    sala.cena.add(heroi.modelo)
    try{
      await renderer.compileAsync(sala.cena,lente)
      renderer.render(sala.cena,lente)
    }finally{cena.add(heroi.modelo)}
  }
  aviso.textContent='Preparando as cavernas e o recife…'
  await pintar()
  lente.layers.set(2)
  // Todo o conjunto marinho ainda está visível antes do primeiro corte por
  // distância. Usar o mesmo alvo HDR da partida, inclusive para as ruínas.
  lente.position.set(0,5,64)
  lente.lookAt(0,-6,-25)
  lente.fov=95
  lente.updateProjectionMatrix()
  fotografar(cena,lente,0,true)
  aviso.textContent='Preparando o arquipélago…'
  await pintar()
  // Submeter o tecido e a esteira na mesma configuração de cor do voo.
  lente.layers.set(0)
  lente.layers.enable(1)
  lente.position.set(0,2.4,4.2)
  lente.lookAt(0,1.3,0)
  lente.fov=51
  lente.updateProjectionMatrix()
  asa.visible=true
  bichos.corpos.mostrarTodos(true)
  esteira(0,0)
  fotografar(cena,lente,0,true)
  bichos.corpos.mostrarTodos(false)
  quadro(0)
  await pintar()
  await pintar()
}

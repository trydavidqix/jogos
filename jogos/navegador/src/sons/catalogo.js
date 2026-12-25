// Amostras do jogo para sons.html. Nada inicia áudio ou carrega arquivos ao importar.
// Para sons contínuos ou variáveis, cada ficha descreve uma situação de escuta.
import { acoes as casa, criarSonsCasa } from '../casa/sons.js'
import { acoes as mar, criarSonsMar } from '../mar/sons.js'
import { acoes as vale, criarSonsVale } from '../montarias/sons.js'
import { acoes as olhos, criarSonsOlhos } from '../olhos/sons.js'
import { acoes as ilha, criarSonsIlha } from '../ilha/sons.js'
import { acoes as reino, criarSonsReino } from '../reino/sons.js'
import { SONS as formas } from '../formas/sons.js'
import { suave } from '../fase5/plano.js'
import { LANTERNAS, ESTACAS } from '../final/plano.js'
import { sonsDaFeira } from '../fase6/sons.js'
import { criarMotores, VEL_REFERENCIA } from '../veiculos/motores.js'

export const PARTES = []

function parte(id, nome, acoes = []) {
  const sons = []
  PARTES.push({ id, nome, acoes, sons })
  function ficha(chave, titulo, quando, dados) {
    sons.push({ id: id + '-' + chave, nome: titulo, quando: quando + '.', ...dados })
  }
  function efeito(chave, titulo, quando, som, ...args) {
    const tocar = typeof som === 'function' ? som : mix => mix.tocar(som, ...args)
    ficha(chave, titulo, quando, { tocar })
  }
  function ambiente(chave, titulo, quando, fundo) {
    ficha(chave, titulo, quando, { fundo })
  }
  return { efeito, ambiente }
}

// Eventos pontuais que têm uma entrada pública no jogo. O fundo da página
// continua independente, inclusive ao ouvir duas versões seguidas.
function evento(criar, tipo, dados = {}, bicho) {
  return mix => {
    let ouvir
    const sons = criar({ tocar: (...args) => mix.tocar(...args), ajustar() {} }, bicho)
    const e = { tipo, ...dados }
    if (sons.evento) return sons.evento(e)
    sons.atualizar({ mov: { pos: { y: 0 } }, mochila: {}, sentido: 0, perigo: 0,
      eventos: [e], ouvir(fn) { ouvir = fn } }, 0)
    ouvir?.(e)
  }
}

const pisos = { areia: 'areia', grama: 'grama', folhas: 'folhas', terra: 'terra', pedra: 'pedra',
  cascalho: 'cascalho', nevePasso: 'neve', madeira: 'madeira', poca: 'água rasa', 'passo-gruta': 'pedra da gruta' }
function passos(efeito, ganhos, taxa = 1, lado = 0) {
  for (const [nome, volume] of Object.entries(ganhos)) {
    efeito('passo-' + nome, 'Passo em ' + pisos[nome], 'Ao caminhar sobre ' + pisos[nome], nome, volume, taxa, lado)
  }
}

{
  const { efeito, ambiente } = parte('casa', 'Casas das ilhas', casa)
  for (const [id, nome, fundo] of [
    ['porto','Porto das Velas',{ porto: .42 }], ['forte','Forte da Ressaca',{ porto: .21, ceu: .075 }],
    ['valdora','Valdora',{ valdora: .18 }], ['floresta','Floresta dos Antigos',{ bosque: .2, riacho: .07 }],
    ['forja','Coração Vulcânico',{ vulcao: .14 }], ['geada','Cordilheira de Cristal',{ neve: .16 }],
    ['celeste','Arquipélago Celestial',{ ceu: .2 }], ['ecos','Deserto dos Ecos',{ deserto: .16 }],
  ]) ambiente(id, nome, 'Do lado de fora da casa, durante o dia', fundo)
  ambiente('noite','Noite na praia','Depois de descansar na rede do Porto',{ porto: .252, noite: .3 })
  ambiente('fogao','Fogão aceso','Na cozinha do Porto, junto ao polvo',{ porto: .16, brasa: .3 })
  passos(efeito, { areia:.34, madeira:.23, poca:.42, terra:.26, pedra:.21, nevePasso:.22, folhas:.19 }, .96, -.08)
  efeito('pouso','Pouso no alpendre','Ao aterrissar com força na madeira','madeira',.23*1.5,.96,-.08)
  for (const [id, nome, frase, tipo = id, dados] of [
    ['salto','Pulo','Ao saltar na ilhota'], ['item','Guardar item','Quando o item entra na mochila'],
    ['cheia','Mochila cheia','Quando já não cabe mais nada'], ['lancou','Lançar a linha','Ao pescar no alpendre'],
    ['mordida','Mordida','Quando a boia afunda'], ['fugiu','Peixe escapou','Quando a linha fica leve'],
    ['pescou','Pegar peixe','Ao recolher a linha com um peixe'], ['bonus','Pesca com bônus','Quando a pesca rende um bônus','pescou',{bonus:true}],
    ['bau','Abrir o baú','Ao levantar a tampa','abrir',{ecra:'bau'}], ['abrir','Abrir painel','Ao abrir um menu da casa'],
    ['prato','Prato pronto','Quando o polvo termina a receita'], ['mistura','Mistura errada','Quando o polvo devolve os ingredientes'],
    ['melhorou','Melhorar arma','Ao concluir o trabalho na bancada'], ['dormiu','Descansar','Ao dormir na rede'],
    ['fim','Pedido atendido','Ao terminar a tarefa do polvo'], ['voltar','Voltar','Ao retornar ao lugar seguro'],
  ]) efeito(id, nome, frase, evento(criarSonsCasa, tipo, dados))
}

// Os bancos privados de luta, fase 12 e final ficam no fim do arquivo.
// Os sinais sintetizados usam a saída já limitada e terminam sozinhos.
function amostra({ ctx, nivel }, buffer, volume, taxa = 1, lado = 0, canal = 'efeitos', atraso = 0) {
  const f = ctx.createBufferSource(), g = ctx.createGain()
  f.buffer = buffer
  f.playbackRate.value = taxa
  g.gain.value = volume * nivel(canal)
  if (lado) {
    const pan = ctx.createStereoPanner()
    pan.pan.value = lado
    f.connect(pan).connect(g)
  } else f.connect(g)
  g.connect(ctx.destination)
  f.start(ctx.currentTime + atraso)
}

{
  const { efeito } = parte('luta', 'Luta de Legumes')
  const bancos = new WeakMap()
  for (const [id, nome, quando, volume, atraso, canal] of [
    ['inicio','Sino de início','Quando começa a rodada',.43], ['fim','Sino duplo','Ao encerrar a rodada',.37,.17],
    ['folhas','Folhas em alerta','Pouco antes do soco do rival',.21], ['soco','Soco no ar','Ao lançar um soco',.25],
    ['polpa1','Primeiro soco','Ao acertar o primeiro soco',.51,.013], ['polpa2','Segundo soco','No segundo acerto em sequência',.51,.013],
    ['polpa3','Terceiro soco','No impacto mais forte da sequência',.51,.013],
    ['guarda','Defesa','Quando o golpe bate na guarda',.41], ['apara','Aparar','Ao desviar o soco no momento certo',.46],
    ['talo','Soltar o talo','Quando um membro se solta',.43,.085], ['pega','Recuperar membro','Ao recolher o membro caído',.39],
    ['broto','Broto novo','Quando o membro cresce de novo',.36],
    ['torcida','Torcida','Quando o público reage à apara',.39*.6,.105,'ambiente'],
    ['festa','Aplausos','Quando o público comemora a vitória',.62*.6,.105,'ambiente'],
    ['vitoria','Vitória','Depois da última rodada',.39,.65],
  ]) efeito(id, nome, quando, (_, saida) => {
    const ctx = saida.ctx
    if (!bancos.has(ctx)) bancos.set(ctx, criarBanco(ctx))
    amostra(saida, bancos.get(ctx)[id], volume, 1 + (.382 - .5) * .115, 0, canal, atraso)
  })
}

{
  const { efeito, ambiente } = parte('mar', 'Mar aberto', mar)
  ambiente('parado','Barco parado','Quando o barco fica à deriva',{ porto:.2, bolhas:.05 })
  ambiente('correndo','Barco em velocidade','Ao navegar em velocidade máxima',{ porto:.6, bolhas:.17 })
  for (const [id, nome, quando, dados, tipo = id] of [
    ['lancou','Arremessar isca','Ao soltar a linha'], ['rede','Jogar a rede','Ao abrir a rede no ar'],
    ['caiu','Isca na água','Quando a isca cai no mar'], ['queda-rede','Rede na água','Quando a rede alcança o mar',{n:1},'caiu'],
    ['mordida','Fisgada na boia','Quando o peixe morde'], ['fisgou','Fisgar','Quando o anzol prende o peixe'],
    ['escapou','Fuga','Quando o peixe se solta'], ['vazia','Rede vazia','Quando a rede volta sem peixes'],
    ['salto','Salto do peixe','Quando o peixe sai da água'], ['pescou','Pesca feita','Quando o peixe chega ao barco'],
    ['tesouro','Tesouro','Ao recolher um tesouro'], ['gancho','Gancho','Quando o gancho entra na água'],
    ['pedido','Pedido entregue','Ao completar um pedido'], ['fim','Fim da viagem','Quando a viagem termina'],
    ['trocou','Trocar ferramenta','Ao mudar o equipamento de pesca'], ['aterrou','Pouso do casco','Quando o casco cai de uma onda',{forca:.7}],
    ['bateu','Batida do casco','Quando o barco esbarra em algo',{forca:3}],
    ['baleia','Canto da baleia','Quando a baleia aparece'], ['sopro','Jato da baleia','Quando a baleia solta o ar'],
    ['cauda','Batida de cauda','Quando a cauda volta ao mar'],
  ]) efeito(id, nome, quando, evento(criarSonsMar, tipo, dados))
  efeito('gaivota','Gaivota','Ao passar perto de um cardume com aves','gaivota',.28,1.025)
  efeito('carreto','Carretilha','Ao puxar uma linha sob tensão média','weapon-reel',.22,1.05)
  efeito('onda','Ondulação','Ao cruzar uma onda com velocidade','water-entry',.24,1.1)
}

{
  const { efeito, ambiente } = parte('montarias', 'Vale das Montarias', vale)
  ambiente('mata','Planície','Longe da lagoa',{ bosque:.32 })
  ambiente('lagoa','Lagoa','Na superfície da lagoa',{ bosque:.32, porto:.5 })
  ambiente('fundo','Mergulho','No fundo da lagoa',{ bosque:.05, porto:.02, bolhas:.22 })
  for (const [id, nome] of Object.entries({
    tirano:'Tiranossauro', raptor:'Velociraptor', estego:'Estegossauro', gigante:'Argentinossauro',
    couraca:'Sauropelta', mamute:'Mamute', pterano:'Pteranodonte', pisto:'Pistossauro', pegaso:'Pégaso',
    sagitario:'Sagitário', grifo:'Grifo de chifres', hipocampo:'Hipocampo', 'dragao-longo':'Dragão-serpente',
    'dragao-bronze':'Dragão de bronze', riku:'Dragão filhote', 'baleia-mitica':'Baleia das runas',
    jubarte:'Baleia jubarte', arraia:'Arraia-manta',
  })) efeito(id, nome, 'Quando a montaria responde ao chamado', evento(criarSonsVale, 'chamar', { id }))
  for (const [id,nome,quando,tipo=id] of [
    ['petisco','Petisco','Ao recolher comida'], ['amigo','Nova amizade','Ao conquistar o Pégaso'],
    ['montar','Montar','Ao subir na sela'], ['descer','Desmontar','Ao voltar ao chão'], ['pista','Pista','Ao tentar um petisco diferente'],
    ['fim','Fim das provas','Ao concluir a última prova'], ['prova','Prova concluída','Ao vencer uma prova'],
    ['pedra','Rocha rachada','Ao romper a pedra','prova'], ['tronco','Tronco','Ao empurrar o tronco','prova'],
    ['coral','Porta de coral','Quando o coral se abre','prova'],
  ]) efeito(id,nome,quando,evento(criarSonsVale,tipo,{id: id==='amigo'?'pegaso':id}))
  for (const [id,dom,nome] of [['tirano','rugido','Rugido'],['dragao-longo','fogo','Sopro de fogo'],
    ['sagitario','arco','Flecha'],['raptor','corrida','Arrancada'],['jubarte','canto','Canto da jubarte']])
    efeito('dom-'+dom,nome,'Quando a montaria usa esse dom', mix => criarSonsVale(mix).dom(id, dom))
  efeito('mergulhar','Afundar','Ao passar para baixo da superfície','underwater-dive',.5)
  efeito('subir','Emergir','Ao sair da água','surface-emerge',.5)
  efeito('asa','Asas do grifo','A cada batida das asas do grifo','asa',.4,1.2-1.2*.3)
  efeito('leve','Passo a pé','Ao caminhar no vale','grama',.28)
  efeito('montado','Passo montado','Ao montar um bicho pequeno','grama',.4)
  efeito('pesado','Passo do gigante','Quando o gigante pisa no chão','movement-land',.12*2.6,.75-2.6*.08)
}


// Prévia de uma volta para ambientes em código, sem deixar fontes em loop.
function timbre(banco, nome, volume, taxa, lado, canal) {
  return (_, saida) => amostra(saida, banco(saida.ctx, nome), volume, taxa, lado, canal)
}

function juntos(...partes) {
  return (mix, saida) => partes.forEach(tocar => tocar(mix, saida))
}

function combate(efeito, volume, folhas, especial = 'espirito') {
  for (const [id, nome, quando, som] of [
    ['golpe0','Varredura','Ao balançar a vara','weapon-swing'], ['golpe1','Rede','Ao abrir a rede','weapon-net'],
    ['golpe2','Lançamento','Ao lançar a linha','fishing-cast'], ['golpe3','Golpe especial','Ao soltar o golpe especial',especial],
    ['florada','Florada','Quando as flores se espalham','resina'],
  ]) efeito(id,nome,quando,som,volume)
  efeito('folhas','Folhas','Quando os bichinhos viram folhas','folhas',folhas)
}

// As duas respostas atrasadas usam a mesma amostra e a mesma abertura estéreo da ponte.
function eco(ponte) {
  return (mix, saida) => {
    const nome = ponte ? 'passo-gruta' : 'pedra'
    mix.tocar(nome,.44,ponte ? 1.12 : .64)
    if (!ponte) mix.tocar('patas',.34,.62)
    if (!mix.carregar) return
    const inicio = saida.ctx.currentTime
    return mix.carregar(nome).then(b => {
      if (!b || saida.ctx.state !== 'running') return
      for (const [t,v,l] of [[.19,.22,-.46],[.38,.11,.47]]) {
        amostra(saida,b,v,.82,l,'efeitos',Math.max(0,inicio+t-saida.ctx.currentTime))
      }
    })
  }
}
{
  const { efeito, ambiente } = parte('fase11','Fase 11 · Deserto dos Ecos',[
    'vehicle-start','movement-dash','movement-land','medal-award','fall-return',
    'weapon-swing','weapon-net','fishing-cast','expedition-complete'])
  ambiente('oasis','Oásis','Na chegada ao deserto',{ deserto:.24, riacho:.1 })
  ambiente('areia','Dunas','Ao sair do oásis',{ deserto:.24 })
  ambiente('motor','Motor na areia','Rodando na velocidade em que a hélice toca no tom original',{ helice:.085+.12*(1-.76)/.89 })
  ambiente('vento','Vento do tornado','Quando o funil passa à frente do carro',{ ceu:.07+.3*(1-.74)/.35+.14 })
  for (const [id,nome,quando,som] of [
    ['caca','Ligar o carro','Ao entrar no carro','vehicle-start'], ['partida','Largada','Ao começar a rodada','corrida'],
    ['aviso-vento','Mudança de vento','Pouco antes de o tornado virar','asa'], ['sonda','Plantar a sonda','Ao cravar a sonda na areia','disco'],
    ['longe','Fora de alcance','Ao tentar plantar longe demais','poca'], ['levado','Levado pelo vento','Quando o tornado pega o carro','movement-dash'],
    ['pousou','Volta ao chão','Quando o carro volta à areia','movement-land'], ['ultrapassou','Ultrapassagem','Ao passar um rival','aro'],
    ['rodada','Placar','Ao terminar a rodada','concha'], ['medalha','Medalha da corrida','Depois da última rodada','medal-award'],
    ['salto-duna','Salto na duna','Ao decolar na crista','corrida'], ['pulo','Pular','Ao saltar a pé','pulo'],
    ['voltar','Retorno','Ao voltar ou cair da ponte','fall-return'], ['apoio','Apoio','Ao alcançar a tábua segura','madeira'],
    ['vespa','Enxame','Ao entrar na batalha','vespa'], ['vigia','Vigia','Quando o espírito aparece','espirito'],
    ['aviso','Mandíbula','Quando o guardião avisa que vai bater','mandibula'], ['agora','Trava exposta','Quando a trava fica livre','bronze'],
    ['trava','Soltar trava','Ao acertar a trava','trampolim'], ['solta','Nó desfeito','Ao libertar Mandíbula','farol'],
    ['fim','Saída','Ao deixar o deserto','expedition-complete'],
  ]) efeito(id,nome,quando,som,.36)
  efeito('derrapa','Derrapagem','Quando o carro perde aderência','cascalho',.19,.7)
  efeito('sulco','Areia das rodas','Enquanto o carro desliza a meia velocidade','areia',.12,.78,.35)
  efeito('eco','Eco da ponte','Pouco antes de um vão',eco(true))
  efeito('passo','Passada de Mandíbula','Quando o guardião bate no chão',eco(false))
  passos(efeito,{ madeira:.19, areia:.19 })
  combate(efeito,.36,.19)
  efeito('relogio','Relógio de sol','Ao escolher a posição do sol','disco',.3)
  efeito('espelho','Palavra ao contrário','Ao escolher a imagem refletida','cristal',.3)
  efeito('erro','Outra tentativa','Quando a peça não encaixa','poca',.3)
  efeito('abriu','Passagem aberta','Ao concluir o relógio de sol','concha',.3)
}

{
  const { efeito } = parte('fase12','Fase 12 · Abismo Esquecido')
  const som = (...args) => timbre(abismo,...args)
  for (const [id,nome] of Object.entries({ abismo:'Abismo', pincel:'Pincel', gravura:'Gravura', quadradinhos:'Quadradinhos', lousa:'Lousa' }))
    efeito(id,nome,'Ambiente ao atravessar esse quadro',som(id,.22,1,0,'ambiente'))
  efeito('feltro','Feltro do apagador','Quando o apagador chega perto',som('feltro',.297,1.44,0,'ambiente'))
  for (const [id,nome,quando,arquivo=id,volume=.34,taxa=1] of [
    ['giz','Giz na mão','Ao pegar um giz'], ['papel','Troca de quadro','Ao atravessar uma pintura'],
    ['madeira','Quadro fechado','Ao encontrar uma moldura trancada'], ['risco','Traço de giz','Ao completar um desenho'],
    ['salto','Pulo','Ao saltar na lousa'], ['quebra','Giz quebrado','Quando o desenho não serve'],
    ['queda','Tropeço','Ao cair no caminho'], ['apagar','Apagador','Quando o feltro alcança o menino'],
    ['mola','Salto de mola','Quando a mola desenhada dispara'], ['sopro','Sopro de sombras','No início da batalha e na varredura'],
    ['asa','Asas','Quando o vigia ou Ínfera aparece'], ['brasa','Elo quente','Antes de soltar a corrente'],
    ['engana','Falso resfriamento','Quando o elo volta a esquentar','brasa',.34,1.43],
    ['metal','Elo frio','Quando já pode puxar'], ['corrente','Corrente','Ao soltar uma trava'],
    ['folhas','Papel picado','Quando as sombras se espalham','papel',.15],
    ['erro','Tentar outra vez','Quando a resposta não serve','erro',.27],
    ['dobra','Dobra','Ao abrir o papel','papel',.27], ['gota','Pingo','Ao pescar no cantinho','gota',.27],
    ['passo','Passo na galeria','Ao andar entre os quadros','passo',.21,.86],
    ['passo-giz','Passo na lousa','Durante a corrida de giz','giz',.075,.86],
    ['passo-gravura','Passo na gravura','Ao caminhar na gravura','madeira',.21,.86],
    ['rede','Rede de sombras','Ao usar a rede ou a florada','apagar'],
    ['linha','Lançar a linha','Ao lançar a linha contra as sombras','salto'],
    ['especial','Especial','Ao usar o golpe especial','asa'],
  ]) efeito(id,nome,quando,som(arquivo,volume,taxa))
  efeito('solta','Último elo','Quando Ínfera solta o nó',juntos(som('asa',.23,.7),som('corrente',.34,.7)))
  for (const [id,nome,volume,taxa,lado] of [
    ['ave','Pássaro do pincel',.115,1-.54*.19,-.54], ['gota','Água da gravura',.13,.77-.54*.35,-.54],
    ['madeira','Madeira oca',.13,.77-.54*.35,-.54], ['bolha','Bolha dos quadradinhos',.11,.84-.54*.37,-.54],
    ['asa','Voo de Ínfera',.22,.81,0],
  ]) efeito('ambiente-'+id,nome,'Durante a visita a esse trecho',som(id,volume,taxa,lado,'ambiente'))
}

{
  const { efeito } = parte('final','Final no Porto · A vez de voltar')
  const som = (...args) => timbre(portoFinal,...args)
  efeito('mar','Mar da praça','Ao chegar ao Porto das Velas',som('mar',.21,1,0,'ambiente'))
  efeito('grilos','Grilos','Ao anoitecer na praça',som('grilos',.13,1,0,'ambiente'))
  efeito('sino','Sino distante','De tempos em tempos, perto dos barcos',som('sino',.14,.92,.6,'ambiente'))
  for (const {i,x} of LANTERNAS)
    efeito('vidro'+i,'Lanterna '+(i+1),'Ao acender a lanterna na praça',som('vidro'+i,.36,1,x/17))
  for (const [id,nome,quando,arquivo=id,volume=.31,taxa=1,lado=0] of [
    ['pisca','Lampejo','Ao tentar uma lanterna diferente','erro'], ['pulo','Pulo','Ao saltar no cais','vela'],
    ['onda','Onda chegando','Quando o mar avisa'], ['varre','Varredura','Quando a onda passa pelo cais'],
    ['molhou','Banho','Quando a onda pega o menino','respingo'], ['farol','Farol aceso','Ao alinhar as chapas','farol',.42],
    ['no','Nó','Ao revelar a linha embaraçada','corda'], ['falso','Puxão falso','Quando o guardião finge puxar','corda',.13,.72],
    ['eco','Eco da rede','Na resposta fraca depois do puxão','madeira',.13,.72,-.57],
    ['erro','Fora de hora','Ao soltar cedo ou tarde'], ['solta','Soltar','Quando um guardião fica livre'],
    ['linha','Última estaca','Quando todos estão livres'], ['senta','Pata na areia','Quando a raposa senta ou vem atrás','areia'],
    ['aceno','Aceno','Quando o menino acena','vela'], ['lanca','Lançar','Ao jogar a linha no mar','linha'],
    ['morde','Mordida','Quando a boia se mexe','gota'], ['peixe','Pesca','Quando o peixe sai do mar','respingo'],
    ['escapou','Fuga','Quando o peixe escapa','agua'], ['papel','Bilhete','Ao aparecer a página final'],
    ['passo','Passo na praça','Ao caminhar entre as lanternas','passo',.17,.92],
    ['cais','Passo no cais','Ao caminhar nas tábuas','madeira',.17,.92],
    ['praia','Passo na praia','Ao caminhar na areia','areia',.17,.92],
    ['mesa','Dobrar papel','Ao acertar uma carta','papel',.26], ['tentar','Rever a carta','Ao errar uma carta','erro',.26],
  ]) efeito(id,nome,quando,som(arquivo,volume,taxa,lado))
  for (const [i,nome] of ['Estou aqui','Estou segurando','Pode soltar'].entries()) {
    const lado = ESTACAS[0].x * .17
    efeito('puxao'+(i+1),nome,'No puxão '+(i+1)+' da primeira estaca',
      juntos(som('corda',i===2 ? .44:.33,i===2 ? .77:1,lado),som('madeira',.34,i===2?1.23:.88,lado)))
  }
  for (const [id,nome,lado] of [['madeira','Barco',-.57],['vela','Vela',.73],['agua','Água',-.78],
    ['brisa','Brisa',.45],['gota','Gotas',.53],['corda','Corda',-.64],['gaivota','Gaivota',.8],['sino','Sino',-.47]])
    efeito('porto-'+id,nome,'Entra no ambiente após soltar a estaca correspondente',som(id,.108,.91,lado,'ambiente'))
}

{
  const { efeito, ambiente } = parte('olhos','Olhos de bicho',olhos)
  ambiente('bosque','Bosque','Com a abelha ou o esquilo',{ bosque:.21 })
  ambiente('mergulho','Catedral de Nácar','Ao nadar como peixe',{ mergulho:.26 })
  ambiente('sentido-peixe','Escuta do peixe','Enquanto o sentido está ligado',{ mergulho:.26*.28 })
  ambiente('sentido-bosque','Escuta da mata','Enquanto o sentido está ligado na mata',{ bosque:.21*.28 })
  for (const [id,nome,quando,dados,tipo=id] of [
    ['sentido','Ligar o sentido','Ao segurar a tecla do sentido',{ligado:true}],
    ['desliga','Desligar o sentido','Ao soltar a tecla',{ligado:false},'sentido'],
    ['pousar','Pousar','Ao voltar ao chão'], ['saltar','Saltar','Ao sair do apoio'],
    ['certo','Acerto','Ao resolver uma pista'], ['errado','Tentar outra vez','Ao escolher outra resposta'],
    ['parte','Etapa concluída','Quando uma parte fica pronta'], ['fim','Fim','Ao completar a aventura'],
    ['voltar','Voltar','Ao retornar ao lugar seguro'], ['abano','Dança da abelha','No primeiro abano',{n:1}],
    ['abano-par','Resposta da dança','No segundo abano',{n:2},'abano'],
    ['nectar','Néctar','Ao colher néctar'], ['mel','Mel','Na entrega à colmeia'],
    ['passo','Passo do esquilo','Ao andar no chão'], ['cavar','Cavar','Ao abrir um buraco'],
    ['enterrar','Enterrar','Ao esconder comida'], ['gaio','Gaio atento','Quando o gaio está olhando',{olha:true}],
    ['gaio-longe','Gaio distraído','Quando ele olha para outro lado',{olha:false},'gaio'],
    ['folhas','Folhagem','Ao mexer nas folhas'], ['juntou','Cardume','Quando um amigo se junta ao peixe'],
  ]) efeito(id,nome,quando,evento(criarSonsOlhos,tipo,dados))
  efeito('tronco','Passo no tronco','Ao subir na árvore','madeira',.16,.95,-.08)
  for (const [ritmo,nome] of [['amigo','Amigo'],['caranguejo','Caranguejo'],['lanterna','Peixe-lanterna']])
    efeito('onda-'+ritmo,nome,'Um toque da onda a seis metros',evento(criarSonsOlhos,'onda',{ritmo,dist:6},'peixe'))
}

{
  const { efeito, ambiente } = parte('ilha','A Minha Ilha',ilha)
  ambiente('porto','Mar da ilha','Durante a construção',{ porto:.13 })
  for (const palafita of [false,true]) for (let nivel=1;nivel<=6;nivel++) {
    const titulo = palafita ? 'Palafita' : 'Pôr uma casa'
    efeito('por-'+(palafita?'palafita':'casa')+(nivel===1?'':'-'+nivel),titulo+(nivel===1?'':' · '+nivel+'º andar'),
      palafita?'Ao construir sobre a água':'Ao construir em terra',evento(criarSonsIlha,'por',{ oque:'casa', palafita, nivel }))
  }
  for (const [id,nome,quando,qual] of [
    ['terra','Pôr terra','Ao ampliar a ilha'], ['planta','Plantar','Ao plantar uma árvore','arvore'],
    ['objeto','Pôr objeto','Ao colocar um banco','banco'], ['barco','Pôr barco','Ao colocar o barco no mar','barco'],
  ]) efeito('por-'+id,nome,quando,evento(criarSonsIlha,'por',{oque:qual?'coisa':'terra',qual}))
  for (const [id,nome,quando] of [
    ['tirar','Tirar peça','Ao apagar uma construção'], ['pintar','Pintar','Ao mudar a cor de uma casa'],
    ['nao','Não cabe','Ao tentar colocar a peça em um lugar ocupado'], ['descobriu','Descoberta','Ao formar uma peça especial'],
    ['chegou','Novo vizinho','Quando alguém chega à ilha'], ['contente','Casa encontrada','Quando um vizinho fica contente'],
    ['festa','Festa','Quando todos ficam contentes juntos'],
  ]) efeito(id,nome,quando,evento(criarSonsIlha,id))
  passos(efeito,{ madeira:.13, areia:.13 },.95,-.08)
  efeito('ferramenta','Ferramenta','Ao escolher uma cor ou ferramenta','ui-click',.36)
}
{
  const { efeito, ambiente } = parte('reino','O Reino',reino)
  ambiente('porto','Mar do reino','Durante todo o jogo',{ porto:.12 })
  for (const [r,nome] of Object.entries({ madeira:'madeira', pedra:'pedra', fruta:'fruta', peixe:'peixe', trigo:'trigo', brasa:'brasa', cristal:'cristal' }))
    efeito('apanhar-'+r,'Apanhar '+nome,'Ao clicar na fonte',evento(criarSonsReino,'apanhou',{ recurso:r }))
  for (const [id,nome,quando] of [
    ['guardou','Guardar','Quando um ajudante deixa o fardo no armazém'], ['por','Construir','Ao pôr uma obra'],
    ['mudou','Mudar de lugar','Ao arrastar uma obra'], ['tirou','Tirar obra','Ao tirar uma obra'],
    ['nao','Não dá','Quando falta material ou lugar'], ['cheio','Armazém cheio','Quando não cabe mais'],
    ['acordou','Fonte acorda','Ao descobrir o segredo de uma terra'], ['adormeceu','Fonte dorme','Quando a fonte perde o que precisa'],
    ['errada','Oferta errada','Quando a adivinha pede outra coisa'], ['abriu','Terra nova','Quando uma terra sobe do mar'],
    ['melhorou','Melhoria','Ao escolher uma melhoria'], ['etapa','Farol cresce','Ao erguer uma etapa'],
    ['festa','Farol aceso','Ao terminar o Grande Farol'], ['chegou','Novo ajudante','Quando um ajudante chega'],
  ]) efeito(id,nome,quando,evento(criarSonsReino,id))
  efeito('ferramenta','Ferramenta','Ao escolher um botão','ui-click',.36)
}


function lista(efeito, itens) {
  for (const linha of itens) efeito(...linha)
}

const inicio = ['expedition-complete','fall-return','ui-click']
const retorno = ['fall-return','expedition-complete']
function concluir(efeito, voltar, fim) {
  efeito('voltar','Retorno','Ao voltar ao ponto seguro','fall-return',voltar)
  efeito('fim','Fim da fase','Quando a etapa termina','expedition-complete',fim)
}
{
  const { efeito, ambiente } = parte('fase1','Fase 1 · Porto das Velas',inicio)
  ambiente('mata','Mata','Na trilha longe da costa',{bosque:.31,porto:.12})
  ambiente('praia','Praia','Ao chegar perto do mar',{bosque:.31*.17,porto:.68})
  ambiente('riacho','Riacho','Ao atravessar pelas pedras',{bosque:.31*.55,porto:.12,riacho:.61})
  ambiente('queda','Cachoeira','Ao chegar junto à queda',{bosque:.31*.32*.55,porto:.12,riacho:.61*.35,cachoeira:.72})
  ambiente('vento','Vento quente','Na corrente de ar acima da mata',{bosque:.062,porto:.024,ceu:.68})
  const pisos1 = {terra:.21,folhas:.31,poca:.42,pedra:.29,madeira:.23,areia:.36}
  passos(efeito,pisos1,1.039,.08)
  for (const [nome,v] of Object.entries(pisos1)) {
    efeito('corre-'+nome,'Corrida em '+pisos[nome],'Ao correr por esse piso',nome,v*1.12,1.099,.08)
    efeito('pouso-'+nome,'Pouso em '+pisos[nome],'Ao cair de um salto nesse piso',nome,v*1.5,.919,.08)
  }
  lista(efeito,[
    ['inicio','Começar','Ao iniciar o passeio','ui-click',.28], ['salto','Pulo','Ao saltar','pulo',.43],
    ['asa','Abrir a asa','Quando começa a planar','asa',.58], ['argola','Argola','Na primeira argola de luz','aro',.5],
    ['raposa','Raposa','Quando a raposa senta','raposa',.44], ['cristal','Cristal','Ao tocar o cristal do jardim','cristal',.91],
    ['raizes','Escalada','Na primeira pegada nas raízes','raizes',.45,1.04,-.13],
  ])
  concluir(efeito,.35,.48)
}
{
  const { efeito, ambiente } = parte('fase2','Fase 2 · Bosque de Âmbar',inicio)
  ambiente('bosque','Bosque','Na mata afastada da água',{bosque:.32})
  ambiente('costa','Costa','Ao chegar à praia',{porto:.58,bosque:.144})
  ambiente('gruta','Gruta','Dentro da caverna',{templo:.37})
  ambiente('riacho','Riacho','Na margem do riacho',{bosque:.32,riacho:.56})
  ambiente('queda','Cachoeira','Ao se aproximar da queda',{bosque:.064,cachoeira:.7})
  ambiente('roda','Molinete','Enquanto a corrente baixa a ponte',{bosque:.32,riacho:.54,cachoeira:.27,'roda-corrente':.72})
  passos(efeito,{'passo-gruta':.59,madeira:.23,terra:.18,folhas:.31,poca:.42,pedra:.3},.96,-.08)
  lista(efeito,[
    ['inicio','Início','Ao começar a fase','ui-click',.28], ['lanterna','Acender a lanterna','Quando o pavio pega fogo','pavio',.53],
    ['nenufar','Nenúfar','Quando a primeira folha afunda','nenufar',.48,.93], ['cogumelo','Cogumelo','Ao saltar no primeiro cogumelo','trampolim',.21,.86],
    ['cristal','Cristal','Ao recolher o cristal','cristal',.94], ['ponte','Ponte','Quando a ponte baixa','ponte-baixar',.39],
    ['resina','Resina','Ao pegar uma gota','resina',.5], ['salto','Pulo','Ao saltar sem cogumelo','pulo',.38],
  ])
  concluir(efeito,.36,.48)
}
{
  const { efeito, ambiente } = parte('fase3','Fase 3 · Catedral de Nácar',[...inicio,'underwater-dive','surface-emerge','water-entry'])
  ambiente('fundo','Recife','Ao nadar entre os corais',{mergulho:.5})
  ambiente('fenda','Fenda','Na região mais profunda',{mergulho:.15,abismo:.42})
  ambiente('sala','Sala do altar','Fora da água na sala',{templo:.4,riacho:.12})
  ambiente('jato','Jato da bomba','Ao lavar os mosaicos',{jato:.45})
  lista(efeito,[
    ['inicio','Mergulho','No começo do mergulho','underwater-dive',.5], ['nacar','Pérola de nácar','Ao tocar a pérola da concha','perola',.8],
    ['fogo','Pérola de fogo','Ao tocar a pérola da fenda','perola',.8,.82], ['medusa','Medusa','Quando a medusa responde',m=>{m.tocar('medusa',.5);m.tocar('bolhas',.21,.92)}],
    ['portao','Portão','Quando a passagem abre','portao',.63], ['ar','Respirar','Ao voltar à superfície','surface-emerge',.5],
    ['agua','Voltar à água','Ao mergulhar de novo',m=>{m.tocar('water-entry',.45);m.tocar('bolhas',.29,.92)}],
    ['bomba','Bomba','Quando a bomba liga',m=>{m.tocar('ui-click',.32);m.tocar('bolhas',.31,.92)}],
    ['lodo','Lodo','Quando a sujeira se solta','lodo',.43,.9], ['mosaico','Mosaico','Ao limpar o primeiro painel','mosaico',.62,.96],
    ['raia','Raia','Quando a raia chega ao altar','raia-altar',.64], ['pulso','Pulso certo','No primeiro acerto do altar','bronze',.5],
    ['erro','Pulso errado','Quando a batida não combina','pedra',.35,.8],
    ['miuda','Pérola miúda','Ao recolher uma pérola pequena',m=>{m.tocar('bolhas',.4,.92);m.tocar('perola',.33,1.1)}],
    ['bolhas','Bolhas','Durante a respiração submersa','bolhas',.14,.92], ['braco','Braçada','Quando o braço puxa água','bracada',.26,.97],
    ['pulo','Pulo','Ao saltar na sala','pulo',.35],
  ])
  passos(efeito,{pedra:.28},.96,-.08)
  concluir(efeito,.36,.5)
}
{
  const { efeito, ambiente } = parte('fase4','Fase 4 · Alto do Moinho',retorno)
  ambiente('helice','Hélice','Em voo de cruzeiro',{helice:.25})
  ambiente('trem','Trem','Na passagem junto à locomotiva em velocidade',{trem:.425})
  ambiente('moinho','Moinho','Ao lado das pás em movimento',{moinho:.54,ceu:.14})
  ambiente('asa-vento','Vento','Ao planar',{ceu:.5})
  ambiente('noite','Noite','Quando o sol se põe',{noite:.25})
  ambiente('canal','Canal','Ao lado da correnteza',{canal:.46})
  for (const [id,nome,quando,v] of [['rolha','Rolha','No primeiro disparo',.36],['traca','Traça','Ao acertar uma traça',.46],['cava','Cavar','Ao usar a pá',.28]])
    efeito(id,nome,quando,id,v,1+.067*Math.sin(2.39))
  lista(efeito,[
    ['rajada','Rajada','Ao disparar outra rolha em seguida','rolha',.23,1+.067*Math.sin(4.78)],
    ['aviao','Avião','Ao começar o voo','roda-corrente',.4], ['roda','Roda','Ao girar o mecanismo','roda-corrente',.23],
    ['entrega','Entrega','Ao fazer a primeira entrega','bronze',.65,.85], ['concha','Concha','Ao achar a primeira concha','concha',.61],
    ['farol','Farol','Ao acender o farol','farol',.6], ['pa','Pá de madeira','Ao pegar a pá ou pousar','madeira',.32],
    ['asa','Planar','Quando a asa abre','asa',.42], ['argola','Catavento','Ao passar pela argola ou pelo catavento','aro',.46],
    ['pulo','Pulo','Ao saltar a pé','pulo',.35],
  ])
  passos(efeito,{grama:.28,areia:.28,poca:.28},.96,-.08)
  concluir(efeito,.36,.5)
}
{
  const { efeito, ambiente } = parte('fase5','Fase 5 · Forte da Ressaca',retorno)
  const bancos = new WeakMap()
  function fx(id, volume, taxa=1) {
    return (_, {ctx,nivel}) => {
      if (!bancos.has(ctx)) bancos.set(ctx,sintetizar(ctx))
      bancos.get(ctx).tocar(id,volume*nivel('efeitos'),taxa)
    }
  }
  ambiente('vila','Vila','Na praia antes da fuga',{porto:.46,ceu:.18})
  ambiente('vento','Vento na fuga','Ao correr pela muralha',{porto:.46,ceu:.5})
  ambiente('sol','Sol','Quando a tempestade passa',{porto:.27,ceu:.08})
  passos(efeito,{areia:.28,pedra:.28,madeira:.28,poca:.28},.96,-.08)
  lista(efeito,[
    ['tesouro','Tesouro','Ao pegar uma conchinha ou tesouro','perola',.54,.96],
    ['molinete','Molinete','Quando a corrente é puxada',m=>{m.tocar('ponte-baixar',.42,1.27);m.tocar('roda-corrente',.58)}],
    ['acorda','Tenaz acorda','Quando o polvo emerge',juntos(fx('rugido',.41),fx('repuxo',.31))],
    ['salto','Salto','Ao pular na fuga','pulo',.34], ['desliza','Deslizar','Ao passar por baixo do obstáculo',fx('raspa',.43)],
    ['partiu','Tábua quebrada','Quando a madeira se parte',fx('racha',.36)], ['tropeca','Tropeço','Ao esbarrar na madeira','madeira',.38,.73],
    ['golpe','Tentáculo','Quando o golpe cai',juntos(fx('tentaculo',.51),fx('repuxo',.35))],
    ['agarra','Agarrão','Quando Tenaz pega o menino',fx('rugido',.24,1.21)], ['volta','Soltar','Ao retornar ao apoio',fx('repuxo',.32)],
    ['lanterna','Lanterna','Quando a chama acende','pavio',.62], ['pinca','Pinça','Quando a pinça prende','pinca',.56],
    ['pisada','Pisada','Ao pisar pela primeira vez','bronze',.44,.96],
    ['solta','Nó da torre','Ao soltar o nó',juntos(fx('no',.63),m=>m.tocar('roda-corrente',.31,1.24))],
    ['arco','Arco','Quando a saída abre',juntos(fx('repuxo',.3,.77),m=>m.tocar('cristal',.86))],
    ['gaivota','Gaivota','Na vila junto ao mar','gaivota',.22,.96,.46],
    ['aviso','Aviso do tentáculo','Antes do golpe no começo da fuga',juntos(fx('tambor',.17),fx('repuxo',.24,1.13))],
  ])
  concluir(efeito,.36,.5)
}
{
  const { efeito, ambiente } = parte('fase6','Fase 6 · Reino de Valdora')
  ambiente('feira','Feira','Na rua das barracas',{valdora:.26})
  ambiente('arena','Arena','Ao enfrentar o cavaleiro',{valdora:.1})
  const eventos = {
    mesa:'Abrir o tabuleiro', salto:'Saltar em L', cenoura:'Pegar uma cenoura', empurrou:'Empurrar o rival',
    sino:'Ouvir o sino', mira:'Encontrar Mira', banca:'Abrir a banca', aviso:'Receber o aviso do cavaleiro',
    investida:'Ver a investida', pisada:'Pisar no escudo', esbarrou:'Esbarrar', recuo:'Recuar', escudo:'Soltar o escudo',
    solta:'Desatar o nó', arco:'Abrir o arco', fim:'Sair da feira', encaixou:'Encaixar um gato',
    cheia:'Completar a caixa', grade:'Abrir o portão', carinho:'Fazer carinho', escolheu:'Escolher um gato',
    invalida:'Errar o encaixe', apertado:'Ficar sem espaço',
  }
  for (const [id,titulo] of Object.entries(eventos))
    efeito(id,titulo,'Ao '+titulo[0].toLowerCase()+titulo.slice(1)+' em Valdora',mix =>
      sonsDaFeira({tocar:(...a)=>mix.tocar(...a),ajustar(){}}).atualizar({eventos:[id],mov:{}},0))
  passos(efeito,{pedra:.22})
}


const acoesAereas = ['weapon-swing','weapon-net','fishing-cast','fall-return','expedition-complete']
function aventura(i, titulo, acoes, ambienteLocal, eventos, piso) {
  const { efeito, ambiente } = parte('fase'+i, 'Fase '+i+' · '+titulo, acoes)
  for (const [id,nome,quando,fundo] of ambienteLocal) ambiente(id,nome,quando,fundo)
  const v = i < 9 ? .52 : .43
  for (const [id,nome,quando,som,volume=v,taxa=1] of eventos) efeito(id,nome,quando,som,volume,taxa)
  efeito('pulo','Pular','Ao saltar a pé','pulo',v)
  combate(efeito,v,i<9 ? .25:.2)
  passos(efeito,{[piso]:i<9 ? .19:.22})
  concluir(efeito,v,v)
}

// As fases 7 e 8 usam caminhos ../acoes na mistura direta. Para audioDaPagina
// separamos a pasta do nome, como fazem as outras fases.
aventura(7,'Floresta dos Antigos',['vehicle-start','water-entry','fall-return','weapon-swing','weapon-net','fishing-cast','expedition-complete'],[
  ['mata','Floresta','Na chegada à clareira',{bosque:.26}],
  ['chuva','Trilha de lama','Com o furgão em movimento',{bosque:.1,chuva:.29,trem:.144}],
  ['rio','Relva gigante','Quando o menino fica pequeno',{bosque:.26,riacho:.32}],
],[
  ['nectar','Néctar','Ao coletar néctar','lanterna'], ['correio','Furgão','Ao iniciar o correio','vehicle-start'],
  ['corda','Dar corda','Ao girar a chave do furgão','roda-corrente',.13,1.5], ['poca','Poça','Ao cruzar a lama','poca'],
  ['carga','Encomenda solta','Quando a caixa cai','madeira'], ['recolher','Recolher','Ao recuperar a caixa','rolha'],
  ['entrega','Entrega','Ao entregar o pacote','concha'], ['formiga','Encolher','Quando o salgueiro faz o feitiço','lanterna'],
  ['cogumelo','Cogumelo','Ao usar um cogumelo como apoio','cogumelo'], ['queda','Queda','Ao cair na água','water-entry'],
  ['ponte','Ponte','Quando a passagem abre','cristal'], ['batalha','Clareira','Na chegada à batalha','raizes'],
  ['aviso','Cervo','Ao ouvir o aviso do guardião','cervo'], ['investida','Investida','Quando o cervo avança','asa'],
  ['empurrao','Empurrão','Quando as patas esbarram no menino','patas'], ['pisada','Pisada','Ao pular sobre o cervo','trampolim'],
  ['solta','Soltar o nó','Quando o cervo se acalma','farol'], ['centena','Centena','A cada cem na batalha','perola',.4],
], 'grama')

aventura(8,'Coração Vulcânico',['fall-return','weapon-swing','weapon-net','fishing-cast','expedition-complete'],[
  ['forja','Forja','Ao entrar no vulcão',{vulcao:.22}], ['rali','Carrinho','Ao acelerar na bancada',{vulcao:.22,trem:.25}],
  ['arco','Saída','Ao chegar ao arco',{vulcao:.22,riacho:.25}],
],[
  ['fole','Fole','Ao ganhar impulso','asa'], ['mola','Mola','Quando o carrinho salta','aro'],
  ['pouso','Pouso','Quando as rodas tocam a pista','madeira'], ['volta','Volta','Ao completar uma volta','concha'],
  ['chegada','Chegada','Quando a corrida termina','corrida'], ['batalha','Besouros','Quando o enxame aparece','besouro'],
  ['aviso','Brasa','Quando Brasa se prepara','brasa'], ['metal','Martelo','Ao bater no metal','bronze'],
  ['pisada','Pisada','Ao pular sobre o martelo','trampolim'], ['solta','Nó','Ao libertar Brasa','farol'],
  ['agua','Água','Ao usar água na batalha','jato'], ['vapor','Vapor','Quando sobe o vapor','bolhas'],
  ['centena','Centena','A cada cem na batalha','perola',.4],
], 'pedra')

aventura(9,'Cordilheira de Cristal',acoesAereas,[
  ['neve','Neve','Na montanha ao ar livre',{neve:.22}], ['patim','Patinete','Ao cruzar a cabana',{trem:.216}],
  ['voo','Helicóptero','Quando o brinquedo vem buscar o menino',{neve:.22,helice:.24}],
],[
  ['mini','Feitiço','Quando o menino encolhe','cristal'], ['tropeco','Tropeço','Ao bater em um obstáculo','rolha'],
  ['desvio','Desvio','Ao escolher a passagem','disco'], ['sinos','Sinos','Ao chegar aos sinos','raposa'],
  ['gelo','Gelo','Ao alcançar a ponte','aro'], ['selar','Travar','Quando a passagem congela','ponte'],
  ['escorregou','Escorregar','Ao passar do ponto de frear','fall-return'], ['batalha','Flocos','Quando os flocos aparecem','nevePasso'],
  ['aviso','Lobo','Quando o lobo avisa','lobo'], ['pata','Pata','Quando a pata bate no chão','cascalho'],
  ['pisada','Pisada','Quando o menino salta sobre o lobo','trampolim'], ['solta','Nó','Quando o lobo descansa','farol'],
  ...Array.from({length:5},(_,k)=>['sino-'+k,'Sino '+(k+1),'Ao tocar este sino de gelo','bronze',.45,.64+.19*k]),
], 'nevePasso')

aventura(10,'Arquipélago Celestial',acoesAereas,[
  ['ceu','Céu aberto','Ao caminhar nas ilhas',{ceu:.18}], ['rio','Rio','Ao voar de varinha',{ceu:.18,riacho:.22}],
  ['desfiladeiro','Desfiladeiro','Ao voar entre cascatas',{ceu:.28,cachoeira:.14}],
  ['roda','Roda','Em equilíbrio na ponte',{ceu:.18,'roda-corrente':.2}],
],[
  ['vara','Varinha','Ao subir na varinha','asa'], ['pouso','Pousar','Ao chegar ao apoio','madeira'],
  ['rasante','Voo rasante','Quando o rastro toca o rio','saltoMar'], ['voo','Montaria','Ao começar o voo','gaivota'],
  ['argola','Argola','Quando a montaria passa pelo aro','aro'], ['luzinha','Luzinha','Ao recolher uma luz','cristal'],
  ['impulso','Impulso','Ao seguir o rastro da Serpe','serpe'], ['apoio','Apoio','Ao alcançar o próximo apoio da ponte','disco'],
  ['caiu','Queda','Ao perder o equilíbrio','fall-return'], ['batalha','Enxame','Ao encontrar as vespas','vespa',.41],
  ['vigia','Vigia','Ao encontrar o espírito','espirito'], ['aviso','Serpe','Quando a Serpe avisa','serpe'],
  ['agora','Agora','Quando o astrolábio pode ser travado','bronze'], ['trava','Trava','Ao prender o astrolábio','trampolim'],
  ['solta','Nó','Quando a Serpe se acalma','farol'],
], 'grama')


function acoesMapa(id, nome, itens) {
  const p = parte(id,nome,itens.map(a=>a[0]))
  for (const [som,titulo,quando] of itens) p.efeito(som,titulo,quando,som,.72)
  return p
}
{
  const { efeito, ambiente } = acoesMapa('mapa','Mapa aberto',[
    ['fishing-cast','Lançar a linha','Ao jogar a isca'], ['fishing-bite','Mordida','Quando o peixe morde a isca'],
    ['fishing-escape','Peixe solto','Quando o peixe escapa'], ['fish-reward','Pesca','Ao recolher o peixe'],
    ['movement-footstep','Passo básico','Quando o piso ainda está carregando'], ['movement-jump','Salto básico','Quando o pulo do mapa ainda está carregando'],
    ['movement-land','Pouso básico','Ao cair no chão antes de carregar os pisos'], ['movement-skid','Derrapagem','Ao mudar de direção depressa'],
    ['water-entry','Entrar na água','Ao começar a nadar'], ['water-exit','Sair da água','Ao voltar à terra'],
    ['flight-takeoff','Decolar','Quando o voo começa'], ['world-interaction','Interação','Ao abrir uma passagem ou receber o bilhete'],
    ['ui-click','Interface','Ao usar um botão ou virar o papel'], ['discovery','Descoberta','Ao descobrir um lugar ou uma relíquia'],
    ['medal-award','Medalha','Ao vencer uma prova'], ['lighthouse-activate','Farol','Ao acender o farol'],
    ['expedition-complete','Conclusão','Ao completar uma rota ou a história'], ['combat-hit','Acerto','Ao acertar um inimigo'],
    ['combat-player-hit','Dano','Ao receber um golpe'], ['combat-defeat','Vitória','Ao vencer um inimigo'],
    ['progression-growth','Crescer','Quando o menino muda de idade'], ['fall-return','Recomeço','Ao voltar de uma queda'],
    ['underwater-dive','Mergulhar','Quando o menino submerge'], ['surface-emerge','Respirar','Quando ele volta à superfície'],
    ['combat-warning','Aviso','Quando um adversário prepara o golpe'], ['combat-parry','Apara','Ao atordoar o adversário'],
    ['movement-dash','Arrancada','Ao começar a correr'], ['movement-slide','Deslize','Ao deslizar pelo chão'],
    ['movement-roll','Rolamento','Ao rolar'], ['movement-climb','Escalar','Ao se puxar pela beirada'],
    ['movement-vault','Transpor','Ao passar por cima de um obstáculo'],
  ])
  for (const [id,nome,fundo] of [
    ['praia','Praia',{porto:.63}], ['mata','Bosque',{bosque:.62,porto:.63*.34}],
    ['noite','Noite',{noite:.54,porto:.63}], ['chuva','Chuva',{chuva:.68,porto:.63*.54}],
    ['inverno','Nevasca',{neve:.63,porto:.63*.54}], ['alto','Voo alto',{ceu:.54}],
    ['moinho','Moinho',{moinho:.55}], ['cachoeira','Cachoeira',{cachoeira:.68}],
    ['gruta','Gruta',{templo:.48}], ['templo','Templo das Marés',{templo:.64,cachoeira:.22}],
    ['mergulho','Fundo do mar',{mergulho:.72}], ['casco','Naufrágio',{mergulho:.49,madeiraVelha:.66}],
  ]) ambiente(id,nome,'Ambiente durante a exploração do mapa',fundo)
  for (const [fundo,nome,voz,chefe] of [
    ['porto','Forte da Ressaca','pinca','Tenaz'], ['valdora','Reino de Valdora','bronze','Cavaleiro de bronze'],
    ['bosque','Floresta dos Antigos','cervo','Cervo das raízes'], ['vulcao','Coração Vulcânico','brasa','Brasa'],
    ['neve','Cordilheira de Cristal','rosnado','Lobo da geada'], ['ceu','Arquipélago Celestial','serpe','Serpe da tempestade'],
    ['deserto','Deserto dos Ecos','mandibula','Mandíbula'], ['abismo','Abismo Esquecido','infera','Ínfera'],
  ]) {
    ambiente('rota-'+fundo,nome,'Ao entrar na rota pelo mapa',{[fundo]:.59})
    efeito('chefe-'+voz,chefe,'Ao se aproximar do guardião na arena',voz,.54,1,0,true)
  }
  for (const [id,nome] of Object.entries({gaivota:'Gaivota',cardume:'Cardume',tartaruga:'Tartaruga',raia:'Raia',medusa:'Medusa',tubarao:'Tubarão',golfinho:'Golfinho'}))
    efeito('fauna-'+id,nome,'Ao passar bem perto do animal',id,.46,1,0,true)
  for (const [id,nome] of Object.entries({rosnado:'Lobo',espirito:'Vigia',bronze:'Vigia de metal',vespa:'Vespa',besouro:'Besouro',cogumelo:'Cogumelo',sombra:'Sombra'}))
    efeito('guarda-'+id,nome,'Ao se aproximar do guarda',id,.32,1,0,true)
  for (const [id,nome] of Object.entries(pisos)) {
    if (['terra','folhas','passo-gruta'].includes(id)) continue
    efeito('passo-'+id,'Passo em '+nome,'Ao caminhar pelo mapa',id,.23,.98)
    efeito('corre-'+id,'Corrida em '+nome,'Ao correr sobre '+nome,m=>{m.tocar(id,.31,1.06);m.tocar('corrida',.11,1.25)})
    efeito('pouso-'+id,'Pouso em '+nome,'Ao aterrissar depois do salto',id,.39,.86)
  }
  lista(efeito,[
    ['molhado','Passo na chuva','Ao caminhar na grama molhada',m=>{m.tocar('grama',.23,.98);m.tocar('poca',.075,1.3)}],
    ['salto','Salto na pedra','Ao pular de uma pedra ou da parede',m=>{m.tocar('pulo',.43);m.tocar('corrida',.27,1.14);m.tocar('pedra',.17,1.1)}],
    ['ponte','Ponte','Quando a ponte começa a baixar','ponte',.55], ['uivo','Uivo','Ao cair da noite','lobo',.35,1,-.3,true],
    ['nado','Braçada','Ao nadar na superfície','bracada',.26,1,.28], ['submerso','Nado fundo','Ao nadar submerso','saltoMar',.26,1,-.28],
    ['patas','Passos da raposa','Quando a raposa acompanha o menino','patas',.09,1.22,0,true],
    ['papel','Mapa','Ao abrir o mapa','mapa',.7], ['gancho','Gancho','Quando a linha prende na argola','gancho',.68],
    ['raposa','Raposa','Quando ela senta perto do menino','raposa',.48],
  ])
  for (const f of formas) {
    if (f.id==='rasante') ambiente(f.arquivo,f.nome,f.quando.replace(/\.$/,''),{ [f.arquivo]:f.volume })
    else efeito(f.arquivo,f.nome,f.quando.replace(/\.$/,''),f.arquivo,f.volume)
  }
  for (const [id,nome] of Object.entries({disco:'Disco',cristal:'Cristal',perola:'Pérola',lanterna:'Lanterna',aro:'Argola'}))
    efeito(id,nome,'Quando a descoberta é registrada no mapa',id,.5)
}

acoesMapa('armas','Armas',[
  ['weapon-swing','Golpe leve','Ao balançar a vara, a lança ou o tridente'],
  ['weapon-heavy-swing','Golpe pesado','Ao usar a âncora, o remo ou o escudo'],
  ['weapon-throw','Arremesso','Ao lançar o arpão, o baiacu ou o gancho'],
  ['weapon-reel','Carretilha','Ao puxar o alvo'], ['weapon-net','Rede','Quando a rede se abre'],
  ['weapon-anchor','Âncora','Quando o golpe pesado acerta'], ['weapon-slingshot','Estilingue','Ao soltar o elástico'],
  ['weapon-bubbles','Bolhas','Ao disparar bolhas'], ['weapon-water','Lança-água','Ao disparar o jato'],
  ['weapon-puffer','Baiacu','Quando as bolhas explodem'], ['combat-shield','Escudo','Ao bloquear um golpe'],
  ['element-fire','Fogo','Quando a isca pega fogo'], ['element-ice','Gelo','Quando a isca congela o alvo'],
  ['element-shock','Raio','Quando a isca solta uma descarga'], ['element-poison','Veneno','Quando a isca espalha veneno'],
])

// Usar o grafo original do veículo. A saída de conforto expõe apenas os nós
// básicos, mas o próprio destino conhece o contexto que cria os osciladores.
function motor(tipo, turbo) {
  return (_, {ctx,nivel}) => {
    const real = ctx.destination.context ?? ctx
    const saida = ctx.createGain(), inicio = ctx.currentTime
    saida.connect(ctx.destination)
    const v = nivel('ambiente')
    saida.gain.setValueAtTime(v,inicio)
    saida.gain.setTargetAtTime(0,inicio+2.35,.07)
    const motores = criarMotores({
      destination:saida, sampleRate:ctx.sampleRate,
      get currentTime(){ return ctx.currentTime }, get state(){ return ctx.state },
      createGain:()=>ctx.createGain(), createBuffer:(...a)=>ctx.createBuffer(...a),
      createBufferSource:()=>ctx.createBufferSource(),
      createOscillator:()=>real.createOscillator(), createBiquadFilter:()=>real.createBiquadFilter(),
    })
    motores.desbloquear()
    motores.atualizar(tipo,{velocidade:VEL_REFERENCIA[tipo]*(turbo?1.2:.7),acelerar:1,turbo})
    // Relógio de áudio: a parada também acompanha uma suspensão da aba.
    const fim = ctx.createBufferSource()
    fim.buffer = ctx.createBuffer(1,1,ctx.sampleRate)
    fim.onended = () => { motores.desligar(); saida.disconnect() }
    fim.start(inicio+2.9)
  }
}
{
  const { efeito } = acoesMapa('veiculos','Veículos',[
    ['vehicle-start','Entrar','Ao assumir o controle do veículo'], ['vehicle-stop','Sair','Ao descer do veículo'],
  ])
  for (const [id,nome] of Object.entries({kart:'Kart',barco:'Barco à vela',nave:'Nave',vagonete:'Vagonete'})) {
    efeito(id,nome,'Durante o percurso em velocidade normal',motor(id,false))
    efeito(id+'-turbo',nome+' em impulso','Ao acelerar com impulso',motor(id,true))
  }
}


// O caderno pode usar o mesmo toque para várias lembranças. Agrupar por timbre,
// dentro da parte, para não pedir que se avalie o mesmo áudio várias vezes.
const cadernos = {
  fase1: {
    'madeira': 'Toco gigante',
    'terra': 'Banca do porto',
    'areia': 'Areia do porto',
    'pedra': 'Quatro pedras',
    'poca': 'Cascata',
    'asa': 'Vento quente',
    'aro': 'Colar de luz',
    'cristal': 'Peixe da lua',
  },
  fase2: {
    'madeira': 'Mesa dos vigias',
    'resina': 'Gota de âmbar · Seis gotas',
    'nenufar': 'Folha que afunda',
    'trampolim': 'Pulo de cogumelo',
    'poca': 'Fim do riacho',
    'passo-gruta': 'Atrás da queda',
    'cristal': 'Peixe da lua',
  },
  fase3: {
    'bolhas': 'Alto da catedral',
    'perola': 'Pérola miúda · Seis pérolas',
    'medusa': 'Dança da medusa',
    'bracada': 'Carona da corrente',
    'abismo': 'Fundo da fenda',
    'raia-altar': 'Janela da raia',
    'cristal': 'Peixe da lua',
  },
  fase4: {
    'aro': 'Moinho de papel · Colar do vento',
    'cristal': 'Torrão de açúcar · Peixe da lua',
    'madeira': 'Por baixo da mesa',
    'bronze': 'Relógio da cozinha',
    'concha': 'Praia florida',
    'poca': 'Pé no mar',
  },
  fase5: {
    'perola': 'Concha da vila · Colar completo',
    'cristal': 'Tesouro no ar · Vista da baía · Peixe da lua',
    'pulo': 'Pulo dobrado',
    'madeira': 'Sombra vazia',
    'pinca': 'Olho no olho',
  },
  fase6: {
    'perola': 'Troco antigo',
    'concha': 'Cesta cheia · Canto da feira',
    'patas': 'Ronrom',
    'madeira': 'Portão da vila',
    'resina': 'Amuleto valente',
    'cristal': 'Duas botas · Peixe da lua',
  },
  fase7: {
    'concha': 'Apito de folha',
    'lanterna': 'Caixa de estrelas',
    'perola': 'Trilho de luz',
    'cogumelo': 'Pulo duplo',
    'poca': 'Chuva dourada',
    'cervo': 'Eco do bosque',
    'folhas': 'Giro da raposa',
    'rolha': 'Peixe da lua',
  },
  fase8: {
    'roda-corrente': 'Dente de cobre',
    'asa': 'Assobio da mola',
    'cristal': 'Estrela de vidro',
    'bronze': 'Chapéu de peso',
    'madeiraVelha': 'Serrote cantor',
    'brasa': 'Régua de fogo',
    'raposa': 'Giro da raposa',
    'perola': 'Peixe de vidro',
  },
  fase9: {
    'cristal': 'Eco azul',
    'lanterna': 'Faísca do sol',
    'madeira': 'Botão de pinho',
    'mapa': 'Mapa de bolso',
    'helice': 'Estrela de lata',
    'asa': 'Pena de gelo',
    'nevePasso': 'Luvas de neve',
    'perola': 'Peixe do lago',
  },
  fase10: {
    'cristal': 'Lua invertida',
    'lanterna': 'Olho solar',
    'madeira': 'Vento de fita',
    'mapa': 'Peixe voador',
    'aro': 'Anel de ouro',
    'asa': 'Pluma verde',
    'espirito': 'Guardião de luz',
    'perola': 'Peixe do lago',
  },
  fase11: {
    'disco': 'Sombra de ouro',
    'lanterna': 'Palavra de areia',
    'folhas': 'Palmeira cantante',
    'aro': 'Olho do vento',
    'cristal': 'Sonda de âmbar',
    'madeira': 'Tábua que responde',
    'mandibula': 'Dente de cristal',
    'perola': 'Peixe do oásis',
  },
  casa: {
    'madeira': 'Varanda da frente · Volta inteira · Baú de viagem',
    'bolhas': 'Mesa das lagostas · Visita com fome',
    'areia': 'Ponta da areia',
    'poca': 'Pés na água',
    'saltoMar': 'Primeiro peixe',
    'cristal': 'Seis pratos · Peixe da lua · Prato da ilha · Torta das ilhas',
    'noite': 'Noite na ilha',
    'concha': 'Só daqui',
  },
  olhos: {
    'cristal': 'Peixe da lua · Voo de sol · Três abanos · Favo cheio · De memória · Os dez marcos · Estátua · Cinco e eu',
    'concha': 'Alvo escondido · Faro · Beliscão',
    'madeira': 'Volta alta · Lá em cima',
    'folhas': 'Flor vazia · Voo de esquilo · Outono',
    'bolhas': 'Professora · Truque do buraco · Mar de ondas · Primeiro amigo · Cama de anêmona',
    'noite': 'Boa noite',
  },
  ilha: {
    'cristal': 'Peixe da lua · Primeira peça · Todos contentes · As doze',
    'concha': 'Pé na areia',
    'madeira': 'Seis peças',
    'folhas': 'Carteiro',
    'bolhas': 'Casa cheia',
  },
  reino: {
    'cristal': 'Peixe da lua · Primeira terra · Ninguém dorme · Luz no mar',
    'folhas': 'Bom dia, fonte',
    'concha': 'Terra desperta',
    'madeira': 'Time completo',
    'bolhas': 'Seis terras',
  },
  mar: {
    'cristal': 'Caderno de pesca',
  },
  montarias: {
    'cristal': 'Caderno do vale',
  },
}
for (const { id, sons } of PARTES) {
  const v = id==='fase11' ? .3 : ['fase9','fase10'].includes(id) ? .34 : .36
  const incluir = (chave,nome,quando,som) => sons.push({ id:id+'-'+chave, nome, quando, tocar:mix=>mix.tocar(som,v) })
  if (cadernos[id]) {
    for (const [som,nomes] of Object.entries(cadernos[id])) {
      incluir('caderno-'+som,'Caderno · '+nomes.split(' · ')[0],'Ao descobrir ou rever “'+nomes+'”.',som)
    }
    incluir('pescar-lago','Lago · lançar','Ao lançar a linha no cantinho da calma.','poca')
    incluir('peixe-lago','Lago · pescar','Ao recolher o peixe no cantinho da calma.','perola')
    const fundo = id==='fase7' ? {bosque:.25,riacho:.25} : id==='fase8' ? {riacho:.25} :
      id==='fase9'||id==='fase10' ? {riacho:.22} : id==='fase11' ? {riacho:.21} : {bosque:.2,riacho:.22}
    sons.push({id:id+'-lago',nome:'Lago tranquilo',quando:'Ao abrir o cantinho da calma.',fundo})
  }
}
function extras(id, itens) {
  const parte = PARTES.find(p=>p.id===id)
  for (const [chave,nome,quando,som,volume] of itens)
    parte.sons.push({id:id+'-'+chave,nome,quando:quando+'.',tocar:mix=>mix.tocar(som,volume)})
}
extras('casa',[['painel','Mochila e baú','Ao transferir um item entre os painéis','ui-click',.36]])
extras('fase7',[['erro','Outra tentativa','Quando a peça volta','rolha',.36],['mesa','Acerto','Ao resolver um passo do enigma','perola',.36]])
extras('fase8',[
  ['erro','Outra tentativa','Quando a peça volta','rolha',.36],['encaixe','Encaixe','Quando a peça encaixa','disco',.36],
  ['pista','Pista montada','Ao completar o trecho de corrida','concha',.36],['molde','Molde','Ao completar o molde','mosaico',.36],
  ['portao','Portão','Quando a válvula abre a passagem','portao',.36],['canal','Resfriamento','Quando a água passa pelo canal','canal',.36],
  ['capitulo','Largada','Ao iniciar o capítulo da corrida','corrida',.36],
])
extras('fase9',[['sinos-fim','Sequência certa','Ao terminar a sequência dos sinos','concha',.34]])
extras('fase10',[['disco','Gravidade','Ao escolher um disco','disco',.34],['discos-fim','Sequência certa','Ao acertar os discos','concha',.34]])


// Toques do caderno com o volume próprio da interface das duas últimas etapas.
for (const [id, banco, volume, itens] of [
  ['fase12', abismo, .27, [
    ['papel','Tinta viajante e pegada de papel'], ['giz','Gizes de sol, mar e rosa'],
    ['corrente','Elo de gelo'], ['gota','Peixe de tinta'],
  ]],
  ['final', portoFinal, .26, [
    ['vidro0','Luz de bolso'], ['gota','Onda de madeira e peixe da lua'], ['farol','Janela dupla'],
    ['corda','Caminho do fio'], ['solta','Três puxões'], ['areia','Pata na areia'], ['papel','Quatro puxões'],
  ]],
]) {
  const p = PARTES.find(a=>a.id===id)
  for (const [som,nome] of itens) p.sons.push({
    id:id+'-caderno-'+som, nome:'Caderno · '+nome,
    quando:'Ao rever a descoberta no caderno.', tocar:timbre(banco,som,som==='farol' ? .42:volume),
  })
}


// Só a página de escuta lê estas propostas. Não há substituição no jogo.
const propostas = {
  'ilha-por-casa': ['casinha', 0.21, 'Um bloco de madeira encaixa no lugar da pedra.'],
  'ilha-tirar': ['desencaixe', 0.18, 'Um encaixe que solta em vez de uma pá cavando.'],
  'ilha-pintar': ['pincel', 0.18, 'Uma pincelada distingue tinta de água rasa.'],
  'olhos-abano': ['abano', 0.35, 'Cada abano ganha um único pulso de asa, fácil de contar.'],
  'mar-baleia': ['baleia', 0.5, 'Um chamado grave próprio, sem desacelerar o golfinho.'],
  'montarias-pegaso': ['pegaso', 0.45, 'Um relincho curto diferencia o Pégaso do cervo.'],
  'casa-prato': ['prato', 0.6, 'O prato pousa no balcão com um toque de colher.'],
  'fase11-sonda': ['sonda', 0.36, 'O clique da sonda termina na areia, em vez de soar como um disco.'],
  'fase11-aviso-vento': ['vento', 0.36, 'Uma rajada curta avisa a mudança de vento sem usar a asa.'],
  'fase12-quebra': ['giz', 0.34, 'O estalo de giz dá textura ao erro de desenho.'],
  'final-puxao3': ['corda', 0.44, 'A corda relaxa e dá ao terceiro puxão uma resposta própria.'],
  'luta-broto': ['broto', 0.36, 'Folhas se abrindo dão ao broto uma textura vegetal.'],
  'olhos-gaio': ['gaio', 0.15, 'Um chamado de mata distingue o gaio da gaivota.'],
  'casa-cheia': ['mochila', 0.4, 'Uma fivela presa comunica que a mochila já está cheia.'],
  'montarias-mamute': ['mamute', 0.45, 'Um sopro de tromba separa o mamute do cervo.'],
}
for (const { sons } of PARTES) for (const som of sons) {
  const opcao = propostas[som.id]
  if (!opcao) continue
  const [arquivo,volume,porque] = opcao
  som.novo = { url: '/mapa/novos/'+arquivo+'.mp3', volume, velocidade: 1, porque }
}


// Síntese privada de luta/sons.js, fase12/sons.js e final/sons.js.
// A ordem dos timbres faz parte da semente de cada textura.
const limitar = (x, a, b) => Math.min(b, Math.max(a, x))
const TAU = Math.PI * 2
const { sin, exp, min, max } = Math

function criarBanco(ctx) {
  const banco = {}
  let s = 523
  function acaso() {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }

  // Cada camada tem ataque e cauda próprios. O início nunca é um degrau.
  function som(nome, segundos, desenhar, hz = 24000) {
    const b = ctx.createBuffer(1, Math.ceil(hz * segundos), hz)
    const dados = b.getChannelData(0)
    function camada(inicio, duracao, ataque, volume, amostra) {
      const de = Math.round(inicio * hz), n = min(dados.length - de, Math.round(duracao * hz))
      for (let i = 0; i < n; i++) {
        const u = i / n, t = i / hz
        const borda = min(1, t / ataque, (1 - u) * 6)
        dados[de + i] += amostra(u, t) * borda * volume
      }
    }
    function corpo(inicio, duracao, de, ate, volume, ataque = .006) {
      let fase = 0
      camada(inicio, duracao, ataque, volume, u => {
        fase += TAU * (ate + (de - ate) * exp(-6 * u)) / hz
        return sin(fase) * exp(-4.2 * u)
      })
    }
    // Ruído entre duas frequências: folhas, ar deslocado, polpa e palmas.
    function sopro(inicio, duracao, grave, agudo, volume, ataque = .004) {
      const a = 1 - exp(-TAU * grave / hz), b = 1 - exp(-TAU * agudo / hz)
      let lento = 0, rapido = 0
      camada(inicio, duracao, ataque, volume, (u, t) => {
        const r = acaso() * 2 - 1
        lento += a * (r - lento)
        rapido += b * (r - rapido)
        return (rapido - lento) * exp(-4 * max(0, t - ataque) / duracao)
      })
    }
    desenhar(corpo, sopro, camada, hz)
    banco[nome] = b
  }

  som('folhas', .13, (_, ar) => ar(0, .13, 930, 3600, .21, .044))
  som('soco', .21, (_, ar) => {
    ar(0, .21, 100, 970, .95, .058)
    ar(.012, .15, 520, 2650, .26, .035)
  })
  // Mais peso, menos altura e mais polpa a cada soco da sequência.
  for (let i = 1; i <= 3; i++) {
    som('polpa' + i, .32, (corpo, ar) => {
      corpo(0, .14 + i * .05, 292 - 48 * i, 146 - 29 * i, .46 + .08 * i)
      corpo(.017, .11, 410 - i * 31, 166, .2)
      if (i > 1) ar(.049, .095, 860, 3750, .35)
      ar(0, .105, 350, 3100, .49)
      for (let k = 0; k <= i; k++) {
        const inicio = .024 + k * .021 + acaso() * .012
        corpo(inicio, .075, 245 + acaso() * 80, 530 + acaso() * 250, .17)
        ar(inicio, .048, 800, 4500, .16)
      }
    })
  }
  som('guarda', .22, (corpo, ar) => {
    corpo(0, .19, 170, 124, .52)
    corpo(.018, .12, 340, 310, .24)
    ar(0, .16, 170, 1320, .65)
  })
  som('apara', .55, (corpo, ar) => {
    corpo(0, .14, 304, 155, .39)
    ar(0, .09, 600, 3200, .34)
    corpo(.018, .44, 687, 747, .34)
    corpo(.034, .51, 1144, 1158, .21)
    corpo(.047, .25, 1820, 1812, .09)
  })
  som('talo', .37, (corpo, ar) => {
    ar(0, .063, 890, 4400, .64)
    ar(.031, .09, 560, 3700, .44)
    corpo(.043, .19, 142, 495, .52)
    corpo(.06, .24, 268, 108, .36)
  })
  som('pega', .29, (corpo, ar) => {
    ar(0, .17, 400, 2900, .35, .033)
    corpo(.023, .11, 155, 296, .39)
    corpo(.088, .19, 450, 655, .29)
  })
  som('broto', .63, (corpo, ar) => {
    ar(0, .54, 600, 2400, .28, .23)
    for (let i = 0; i < 4; i++) corpo(i * .096, .21, 163 + 54 * i, 295 + 121 * i, .28, .018)
    ar(.34, .27, 1050, 4600, .26, .042)
  })
  for (const fim of [false, true]) {
    som(fim ? 'fim' : 'inicio', fim ? 1.5 : 1.2, (corpo, ar) => {
      for (const t of fim ? [0, .29] : [0]) {
        ar(t, .08, 400, 2700, .28)
        corpo(t, 1.16, 536, 530, .31)
        corpo(t, .89, 542, 535, .17)
        corpo(t, .62, 1323, 1320, .12)
        corpo(t, .35, 2059, 2050, .051)
      }
    })
  }

  // Torcida em pequenos grupos, com vogais em alturas e tempos diferentes.
  // Palmas mais espaçadas no fim. Não fica nenhum loop tocando no menu.
  const vogal = Float32Array.from({ length: 1024 }, (_, i) => {
    const x = TAU * i / 1024
    return sin(x) + .75 * sin(2 * x) + .47 * sin(3 * x)
  })
  for (const festa of [false, true]) {
    som(festa ? 'festa' : 'torcida', festa ? 2.25 : 1.12, (_, ar, camada, hz) => {
      const duracao = festa ? 1.95 : .87
      ar(0, duracao, 250, 2250, .56, .19)
      for (let i = 0; i < 17; i++) {
        let fase = acaso() * 1024
        const voz = 1024 * (167 + acaso() * 253) / hz, subida = acaso() * .4 - .06
        const inicio = duracao * .38 * acaso()
        camada(inicio, duracao * (.31 + acaso() * .42), .08, .036, u => {
          const onda = 4 * u * (1 - u)
          fase += voz * (1 + subida * onda - .11 * u)
          return onda * vogal[fase & 1023]
        })
      }
      for (let i = 0; i < (festa ? 57 : 11); i++) {
        const t = .16 + acaso() * duracao
        const palma = .055 + .105 * acaso()
        ar(t, .062, 640, 3450, palma)
        ar(t + .012, .095, 380, 1650, palma)
      }
    }, 12000)
  }
  som('vitoria', .95, (corpo, ar) => {
    for (let i = 0; i < 7; i++) {
      const t = .09 * i + .05 * acaso()
      corpo(t, .22, 135 + 90 * acaso(), 410 + 480 * acaso(), .33)
      ar(t, .18, 430, 2800, .29)
    }
  })
  return banco
}

function abismo(ctx, nome) {
  const {sin, exp, PI, abs, min, max} = Math
  const mundos=['abismo','pincel','gravura','quadradinhos','lousa']
  const ambientes=[...mundos,'feltro']
  const duracoes={
  giz:.16,risco:.49,quebra:.23,apagar:.68,passo:.19,queda:.34,salto:.26,
  papel:.39,asa:1.04,sopro:.36,mola:.36,madeira:.33,brasa:.72,corrente:.78,
  metal:.46,erro:.21,gota:.22,ave:.42,bolha:.21
}
  const catalogo=[...ambientes,...Object.keys(duracoes)]

// Faixas de ruído obtidas por diferenças de filtros. Cada camada tem uma textura
// própria. O fim dos ambientes cruza com o início antes de fechar o laço.
  const hz=24000, longo=ambientes.includes(nome)
  const n=Math.ceil((longo?2.8:duracoes[nome])*hz),fade=longo?2400:0
  const buffer=ctx.createBuffer(1,n,hz),dados=buffer.getChannelData(0)
  let s=13275+catalogo.indexOf(nome)*4171,grave=0,medio=0,ar=0,fase=0
  const tau=2*PI
  function aleatorio(){
    s=(Math.imul(s,1664525)+1013904223)>>>0
    return s/2147483648-1
  }
  for(let i=0;i<n+fade;i++){
    const t=i/hz,u=i/n,r=aleatorio()
    grave+=(r-grave)*.022;medio+=(r-medio)*.15;ar+=(r-ar)*.58
    const baixo=grave*4, vento=(medio-grave)*2, fibra=ar-medio, ponta=r-ar
    const pulso=sin(tau*u)
    let v
    switch(nome){
      case 'abismo':v=baixo*(.68+.12*pulso)+.07*vento;break
      case 'pincel':v=(.47*vento+.1*fibra)*(.8+.19*pulso);break
      case 'gravura':v=.28*vento+.23*fibra+.12*baixo;break
      case 'quadradinhos':v=(.29*vento+.1*fibra)*(.74+.24*sin(tau*5*u));break
      case 'lousa':v=.26*baixo+.09*vento+.025*ponta;break
      case 'feltro':v=(.6*vento+.19*fibra)*(.66+.26*sin(tau*8*u)+.07*sin(tau*13*u));break
      case 'giz':case 'risco':{
        const traco=abs(sin(tau*u*(nome==='giz' ? .5:1.5)))
        fase+=tau*(1640+traco*620+55*vento)/hz
        v=(.39*fibra+.52*ponta+.09*sin(fase))*(.21+.76*traco)*(.84+.15*sin(t*199))
        break
      }
      case 'apagar':v=(.74*vento+.2*fibra)*abs(sin(tau*u));break
      case 'papel':v=(.24*vento+.42*fibra+.13*ponta)*abs(sin(9*u+sin(7*u)));break
      case 'asa':v=(.85*baixo+.37*vento+.07*fibra)*abs(sin(tau*u))**3;break
      case 'sopro':case 'salto':v=(.55*vento+.26*fibra*u)*sin(PI*u)**2;break
      case 'brasa':v=(.51*vento+.48*fibra+.24*ponta*(r>.9?1:0))*sin(PI*u);break
      case 'quebra':v=(.6*fibra+.4*vento)*exp(-12*(u%.29));break
      case 'passo':case 'queda':case 'madeira':case 'erro':{
        const f=nome==='madeira'?314:nome==='erro'?164:103
        v=(.76*baixo+.22*vento+.28*sin(tau*f*t*(1-.18*u)))*exp(-7*u)
        if(nome==='madeira')v+=.18*sin(tau*683*t)*exp(-11*u)
        break
      }
      case 'corrente':case 'metal':{
        const a=nome==='metal'?t:t%.148
        const elo=nome==='metal'?1.24:1-.065*Math.floor(t/.148)
        v=(.31*sin(tau*762*a*elo)+.23*sin(tau*1865*a*elo)+.17*sin(tau*2710*a*elo)
          +.42*fibra*exp(-120*a))*exp(-a*(nome==='metal'?12:29))
        break
      }
      case 'ave':
        fase+=tau*(2430+740*sin(PI*u)+240*sin(13*u))/hz
        v=.47*sin(fase)*abs(sin(tau*u))**3;break
      case 'gota':case 'bolha':case 'mola':{
        const f=nome==='mola'?166+420*u+54*sin(24*u):480+590*u
        fase+=tau*f/hz;v=(.53*sin(fase)+.11*vento)*exp(-4*u);break
      }
    }
    if(!longo)v*=min(1,t/.005,(1-u)*16)
    if(i<n)dados[i]=limitar(v,-1,1)
    else{
      const k=i-n
      dados[k]=dados[k]*(k/fade)+v*(1-k/fade)
    }
  }
  return buffer

}

function portoFinal(ctx, nome) {
  const {sin,PI,min,abs,exp}=Math
  const ambientes=['mar','grilos']
  const vidro=LANTERNAS.map(a=>'vidro'+a.i)
  const duracoes={
  passo:.2,madeira:.33,areia:.28,corda:.41,solta:.68,vela:.93,agua:.78,brisa:1.75,
  sino:1.65,farol:3.5,gaivota:1.1,gota:.26,onda:1.1,varre:.76,papel:.45,
  erro:.24,respingo:.48,linha:1.2,...Object.fromEntries(vidro.map(n=>[n,.95]))
}
  const catalogo=[...ambientes,...Object.keys(duracoes)]

  const hz=24000,longo=ambientes.includes(nome),n=Math.ceil((longo?3.7:duracoes[nome])*hz)
  const buffer=ctx.createBuffer(1,n,hz),dados=buffer.getChannelData(0),junta=longo?2400:0
  let s=17+catalogo.indexOf(nome)*379,grave=0,medio=0,ar=0,fase=0
  const tau=2*PI
  // Ressonâncias inarmônicas do objeto atingido.
  const lanterna=vidro.indexOf(nome)
  const corpo=lanterna<0?418:790+340*Math.cos(2.84*lanterna)
  for(let i=0;i<n+junta;i++){
    s=(Math.imul(s,1664525)+1013904223)>>>0
    const t=i/hz,u=i/n,r=s/2147483648-1
    grave+=(r-grave)*.022;medio+=(r-medio)*.15;ar+=(r-ar)*.58
    const baixo=grave*4,vento=(medio-grave)*2,fibra=ar-medio
    let x=0
    switch(nome){
      case 'mar':{
        const espuma=.5+.36*sin(u*tau)+.12*sin(3*u*tau)
        x=.4*baixo+espuma*(.54*vento+.16*fibra)
        break
      }
      case 'grilos':{
        const chamada=sin(PI*3*u)**8*abs(sin(t*42))**6
        x=chamada*(.37*sin(tau*3810*t+sin(93*t))+.15*fibra)
        break
      }
      case 'farol':
        x=(.47*sin(tau*84*t+.33*sin(8*t))+.16*sin(tau*173*t)+.21*baixo)*sin(PI*u)**2
        break
      case 'gaivota':
        fase+=tau*(893+449*sin(4*u)+54*sin(13*u))/hz
        x=(.28*sin(fase)+.11*sin(fase*2)+.07*fibra)*sin(PI*u)**3
        break
      case 'sino':
      case 'vidro0':case 'vidro1':case 'vidro2':case 'vidro3':
      case 'vidro4':case 'vidro5':case 'vidro6':case 'vidro7':{
        const p=tau*t*corpo
        x=(.4*sin(p)+.21*sin(p*1.013)+.16*sin(p*2.71)*exp(-9*t))*exp(-5*u)+.27*fibra*exp(-90*t)
        break
      }
      case 'madeira':case 'passo':case 'erro':{
        const f=nome==='madeira'?331:nome==='erro'?151:104
        x=(.72*baixo+.24*vento+.4*sin(tau*f*t*(1-.15*u)))*exp(-7*u)
        if(nome==='madeira')x+=.19*sin(tau*667*t)*exp(-11*u)
        break
      }
      case 'corda':case 'solta':case 'linha':{
        const atrito=abs(sin(t*(64+87*u)))
        fase+=tau*(nome==='corda'?154+120*u:310-187*u)/hz
        x=(.22*sin(fase+.38*vento)+(.52*vento+.19*fibra)*atrito)*sin(PI*u)
        if(nome==='solta')x+=.34*baixo*exp(-18*u)
        break
      }
      case 'areia':x=(.5*fibra+.37*vento)*exp(-6*u);break
      case 'papel':case 'vela':
        x=(.52*vento+.31*fibra)*abs(sin(9*u+sin(7*u)))*sin(PI*u);break
      case 'gota':
        fase+=tau*(435+618*u)/hz;x=(.55*sin(fase)+.11*vento)*exp(-4*u);break
      case 'onda':case 'brisa':x=(.55*vento+.43*baixo+.17*fibra)*sin(PI*u)**2;break
      case 'agua':case 'varre':case 'respingo':
        x=(.4*baixo+.66*vento+.24*fibra)*(nome==='varre'?sin(PI*u):exp(-3*u)*abs(sin(12*u+2)))
        break
    }
    if(!longo)x*=min(1,t/.006,(1-u)*16)
    if(i<n)dados[i]=x
    else{
      const k=i-n
      dados[k]=dados[k]*(k/junta)+x*(1-k/junta)
    }
  }
  return buffer

}

// fase5/hud.js também importa folhas de estilo da página. Isolamos só o banco de Tenaz.
function sintetizar(ctx) {
  const { abs, sin, min, PI, exp } = Math
  const efeitos=new Map()
  let semente=5327
  function gerar(nome,duracao,filtro,forma) {
    const b=ctx.createBuffer(1,Math.round(ctx.sampleRate*duracao),ctx.sampleRate)
    const dados=b.getChannelData(0)
    let baixo=0,fase=0
    const oscilar=hz=>{fase+=hz*2*PI/ctx.sampleRate;return fase}
    const k=1-exp(-2*PI*filtro/ctx.sampleRate)
    for (let i=0;i<dados.length;i++) {
      const t=i/ctx.sampleRate
      semente=(Math.imul(semente,1664525)+1013904223)>>>0
      const ruido=semente/2147483648-1
      baixo+=(ruido-baixo)*k
      dados[i]=Math.tanh(forma(t,baixo,ruido,oscilar))*min(1,t*640,(duracao-t)*130)
    }
    efeitos.set(nome,b)
  }
  gerar('rugido',1.62,340,(t,b,r,f)=>{
    const a=f(86+37*suave(.03,.93,t)+4*sin(t*16)+b*12-18*suave(1,1.56,t))
    return (.43*sin(a)+.21*sin(2*a+.42*sin(a))+.084*sin(3*a)+.39*b)*sin(PI*t/1.62)**2
  })
  gerar('racha',.68,1250,(t,b,r)=>{
    const lascas=exp(-92*t)+.7*exp(-117*abs(t-.037))+.6*exp(-89*abs(t-.119))+.29*exp(-95*abs(t-.21))
    return (b*3.4+r*.52)*lascas+(.29*sin(t*770)+b*.82)*exp(-9*t)
  })
  gerar('repuxo',.95,830,(t,b,r)=>min(1,t*24)*exp(-4*t)*(1.73*b+.32*r*(.43+.4*sin(37*t)**2)))
  gerar('tentaculo',.69,280,(t,b,r,f)=>{
    const a=f(49+103*exp(-t*27))
    return (.92*sin(a)+2.25*b)*exp(-8*t)+r*.26*exp(-15*abs(t-.058))
  })
  gerar('raspa',.68,1530,(t,b,r)=>(.56*b+.11*r)*sin(PI*t/.68)**.52*(.88+.12*sin(119*t)))
  gerar('tambor',.45,410,(t,b,r,f)=>.81*sin(f(71+75*exp(-48*t)))*exp(-11*t)+(b+r*.21)*exp(-68*t))
  gerar('no',.62,1760,(t,b,r,f)=>{
    const a=f(245+98*sin(t*15))
    return (.38*sin(a)+.93*b)*exp(-11*t)+(.62*b+.27*r)*exp(-42*abs(t-.16))
  })
  return {
    tocar(nome,volume,ritmo=1) {
      if(ctx.state!=='running') return
      const fonte=ctx.createBufferSource(),ganho=ctx.createGain()
      fonte.buffer=efeitos.get(nome)
      fonte.playbackRate.value=ritmo
      ganho.gain.value=volume
      fonte.connect(ganho).connect(ctx.destination)
      fonte.start()
    }
  }
}



import { terreno } from '../mapa/relevo.js'
import { mar } from '../mapa/lugares.js'

// +z é a frente. Nos arcos, giro orienta a normal ao plano de passagem.
export const TOTENS = [
  {forma:'urso', x:-6.5, z:-2.25, giro:1.04},
  {forma:'raposa', x:-3.5, z:-.25, giro:1.04},
  {forma:'golfinho', x:2.75, z:3.5, giro:-1.96},
  {forma:'falcao', x:4.25, z:-.75, giro:-1.02},
]

function terra(id,forma,x,z,giro,adivinha,...dicas) {
  return {id,forma,x,y:terreno(x,z),z,giro,adivinha,dicas}
}
function arco(id,x,z,giro,adivinha,...dicas) {
  return {id,forma:'golfinho',x,y:mar.superficie+1,z,giro,adivinha,dicas}
}
function fila(id,x,z,dx,dz,adivinha,...dicas) {
  const y=mar.superficie+.75
  const penas=Array.from({length:8},(_,i)=>({x:x+i*dx,y,z:z+i*dz}))
  return {id,forma:'falcao',x,y,z,giro:Math.atan2(dx,dz),adivinha,dicas,penas}
}

export const MARCAS = [
  terra('casca','urso',-25.75,-12.5,2.4,
    'Três luzes brincam entre as árvores. Pertinho delas, uma casca dura esconde uma pata.',
    'Atravesse a ponte que vai para a esquerda do porto.',
    'Ache as três lanternas e dê as costas à cachoeira.',
    'No Bosque de Âmbar, procure a pedra atrás da lanterna mais a oeste.'),
  terra('degrau','urso',19.25,-11.75,2.35,
    'As pedras que flutuam me chamaram para brincar. Sou tão pesada que fiquei na grama.',
    'Procure a ilha de onde dá para pular em direção ao recife.',
    'Comece no cristal e olhe para a fila de pedras.',
    'No Jardim das Marés, procure à direita de quem olha do cristal para o recife.'),
  terra('lua','urso',-5,-54,1.3,
    'O olho da torre pisca lá no alto. Abaixo dele, outra luz dorme numa pedra rachada.',
    'A torre está na ilha mais ao norte.',
    'Saia da ponte central e olhe para a torre.',
    'Na Enseada da Lua, vire à esquerda antes do cristal.'),

  terra('atalho','raposa',-15,-13.5,-1.7,
    'Atravessei a ponte para ouvir três luzes cantarem. Perdi meu tesouro antes da primeira.',
    'A ponte sai do porto e leva às árvores cor de mel.',
    'Siga o cheiro quando acabar a madeira da ponte.',
    'Ao chegar ao Bosque pelo Porto, saia da trilha à esquerda.'),
  terra('espuma','raposa',29.45,-17.85,-1.4,
    'A cortina de água lava uma ilha de flores. Ao lado dela, a terra guarda um segredo seco.',
    'Procure a queda na ilha do lado do recife.',
    'O cheiro continua além da água, do lado do sol nascente.',
    'No Jardim das Marés, contorne a cachoeira pelo leste.'),
  terra('volta','raposa',4.25,-54.75,-1.3,
    'A praia sobe fazendo uma curva. Dentro da curva, só um bom nariz lê o chão.',
    'Procure a praia que fica na ilha da torre.',
    'Suba da areia em direção ao cristal e siga o cheiro.',
    'Na Enseada da Lua, saia da rampa para leste, perto do cristal.'),

  arco('vela',-16,11,Math.PI/2,
    'As velas das barracas ficaram pequenas. Uma janela de luz salta no mar à esquerda do mapa.',
    'Comece no porto e procure o mar aberto a sudoeste.',
    'Deixe a última casa para trás e contorne a ponta de grama.',
    'Nade a oeste do barco do Porto, além da última pedra.'),
  arco('estrela',-34,-49,0,
    'Onde acaba o túnel das estrelas, um círculo sem vidro espera um salto.',
    'Procure o mar a oeste das ilhas.',
    'A cripta fica no fundo. Você quer a superfície.',
    'A nordeste da Cripta das Estrelas, procure um arco na água.'),
  arco('facho',23,-47,0,
    'Entre o olho que guia barcos e a guardiã no fundo, há uma roda que nunca afunda.',
    'Procure o lado do sol nascente na ilha da torre.',
    'Siga pela superfície, para além da praia.',
    'Saia da praia da Enseada da Lua e nade para leste.'),

  fila('cauda',8.3,20.15,-3.97,-.52,
    'Uma cauda de ouro sai da ilha de coral. Para segui-la, quase molhe a barriga.',
    'Olhe o mar ao sul do porto.',
    'Procure uma fileira entre o recife e o mar aberto.',
    'Comece a oeste do Recife e siga rente à água para oeste.'),
  fila('fossa',40,-47,0,5.4,
    'As águas-vivas acendem o fundo. Por cima delas, quem escreve em ouro no mar?',
    'Procure o mar bem a leste das ilhas.',
    'Há uma trilha sobre a fenda das águas-vivas.',
    'Passe rente ao mar do Santuário para a Fenda das Medusas.'),
  fila('conves',-43,-46,0,5.1,
    'Um navio dorme no fundo. Sobre ele, uma trilha sem tábuas pede asas bem baixas.',
    'Vá para o lado do sol poente, além das árvores cor de mel.',
    'Siga as luzes entre a caverna das estrelas e o casco afundado.',
    'Comece sobre a ponta norte da Cripta e siga para o naufrágio.'),
]


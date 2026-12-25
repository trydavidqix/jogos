import '../fase1/hud.css'
import { Guia, retomar } from '../conforto/guia.js'
import { ler } from '../conforto/regras.js'
import { RITMOS } from './jogo.js'
import { SAVE, APOIOS, PLACA, PORTAO } from './plano.js'

const passos=['placa','rio','ponte']
const fase={
  save:SAVE, titulo:'Caminho de brinquedo', ajudas:RITMOS, passos,
  desenhos:['cog','gota','trilha'], passoDe:id=>passos.indexOf(id),
  direcoes:{
    placa:'Leve as pedras até o círculo à esquerda.',
    rio:'Perto das tábuas, deixe as pedras entre você e o rio.',
    ponte:'Espere a ponte ranger. Gire no meio!',
    fim:'Siga a trilha até a floresta.',
  },
  pistas:{
    placa:'Será que uma pedra pesa o bastante?',
    rio:'O que pode virar ponte?',
    ponte:'Quando a madeira faz barulho?',
  },
  juntos:{
    placa:'Pare no círculo. Elas vêm atrás!',
    rio:'Chegue à beira, recue e gire com J.',
    ponte:'Junte o bando no centro. Quando ranger, aperte J.',
  },
  elogios:{placa:'O peso abriu o portão!', rio:'Uma ponte de pedrinhas!', ponte:'Que giro! Caminho livre!'},
  fecha:{placa:40,rio:60,ponte:45},
  desafio:j=>j.acordou,
  errou(v,j){
    if (!j.eventos.includes('tentou') || v.relogio<(v.proxima??0)) return false
    v.proxima=v.relogio+1.25
    return true
  },
  achados:[
    ['Passos de feltro','Quem acorda na curva?', 'trilha','folhas',j=>j.apoio===0 && j.placa>0],
    ['Botão de madeira','Onde cabe um bando?', 'cog','madeira',(j,p)=>Math.hypot(p.x-PLACA.x,p.z-PLACA.z)<1],
    ['Do outro lado','O que há além do portão?', 'arco','rolha',(j,p)=>p.z<PORTAO.z && p.z>-33],
    ['Pedrinha de molho','Uma pedra flutua?', 'gota','poca',j=>j.apoio===1 && j.passadico===1],
    ['Oito passos','Quantas pedras vieram?', 'flor','pedra',j=>j.apoio===2 && j.acordou],
    ['Tábuas cantoras','O que faz a ponte cantar?', 'sino','madeira',j=>j.apoio===3],
    ['Cheiro de mato','Onde muda a luz?', 'folha','folhas',(j,p)=>p.z<-90],
    ['Peixe do lago','Quem mora no cantinho?', 'peixe','perola',(j,p)=>Math.hypot(p.x-9,p.z+45.2)<3.1],
  ],
  estado:j=>({apoio:j.apoio}),
  cabe:(_,p)=>APOIOS.some(a=>a.x===p.x && a.z===p.z && p.y===0 && p.rumo===Math.PI),
  repor(j,d){
    const i=d.apoio
    return Number.isInteger(i) && !!APOIOS[i] && APOIOS[i].z===d.pos.z &&
      d.feitos.length===i && d.feitos.every((f,k)=>f===passos[k]) && j.repor(i)
  },
}
export function criarGuia(jogo,p,dados=ler(SAVE)) {
  const guia=new Guia(jogo,p,fase)
  if (p.iniciado) retomar(guia,dados)
  return guia
}

export function criarHud(raiz) {
  raiz.innerHTML=`
    <div id="gestos"><kbd>WASD</kbd> Andar　<kbd>Shift</kbd> Correr　<kbd>Espaço</kbd> Pular　<kbd>J</kbd> Girar　<kbd>R</kbd> Repetir trecho</div>
    <div class="f1-fim" hidden><small>Reino de Valdora • Floresta dos Antigos</small>
      <h2>O caminho de brinquedo</h2><p>Até as pedras vieram se despedir.</p>
      <button type="button">Brincar de novo</button></div>`
  const fim=raiz.querySelector('.f1-fim'), gestos=raiz.querySelector('#gestos')
  return (j,v)=>{
    gestos.hidden=!!v.tela || j.terminada || (j.tempo>10 && (!j.acordou || j.apoio===0)) || v.p.elementos<40 && j.tempo>10
    if (fim.hidden===j.terminada) {
      fim.hidden=!j.terminada
      if (j.terminada) fim.querySelector('button').focus()
    }
  }
}

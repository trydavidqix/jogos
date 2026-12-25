import {Formas,FORMAS,MARCAS,TOTENS} from './regras.js'
import {CORPOS,criarCorpos} from './corpos.js'
import {VooFalcao} from './voo.js'
import {criarHud} from './hud.js'
import {criarPecas} from './pecas.js'
import {criarRasto} from './rasto.js'
import {criarSonsFormas} from './sons.js'

const MENINO={altura:.95}
const calmoMQ=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')

// Junta as regras, os corpos e o voo rasante ao mapa. `mundo.js` só o chama.
export async function criarBichos({cena,mov,copa,dados,dizer,premiar}){
  const formas=new Formas(dados),falcao=new VooFalcao(copa)
  const corpos=await criarCorpos(cena)
  const pecas=criarPecas(cena,{MARCAS,TOTENS,altura:(x,z)=>mov.piso(x,z)??0}),rasto=criarRasto(cena)
  const sons=criarSonsFormas(),hud=criarHud(MARCAS.length)
  document.addEventListener('visibilitychange',()=>sons.definirPausa(document.hidden))
  const pos={x:0,y:0,z:0},pedras=MARCAS.filter(m=>m.forma==='urso')
  let estado={},vestida='',idade

  // A passada, o salto e o nado são do corpo. No menino voltam aos da idade.
  function vestir(anda){
    const chave=formas.forma+'/'+idade
    if(chave===vestida&&mov.andar===(CORPOS[formas.forma]?.anda??anda).andar)return
    vestida=chave
    const c=CORPOS[formas.forma]
    Object.assign(mov,anda,MENINO,c?.anda)
    mov.nadoVezes=c?.nado??1
    mov.saltoMar=c?.salto??1
  }
  function tratar(eventos){
    if(!eventos?.length)return
    sons.eventos(eventos)
    for(const e of eventos){
      if(e.tipo==='virou'||e.tipo==='voltou')corpos.clarao(mov.pos)
      else if(e.tipo==='patada')corpos.patada()
      else if(e.tipo==='cavou'||e.tipo==='quente'||e.tipo==='frio')corpos.cavar()
      else if(e.tipo==='marca'){
        premiar(e)
        const n=MARCAS.filter(m=>m.forma===e.forma&&formas.feitas.has(m.id)).length
        dizer(n===3?FORMAS[e.forma].nome+': três marcas! A pelagem ficou dourada.':'Marca do bicho '+FORMAS[e.forma].nome+'  ·  '+n+' de 3')
      }
      if(e.tipo==='adivinha'){
        // A adivinha fica sempre à vista; a dica pedida entra por baixo.
        const m=MARCAS.find(m=>m.id===e.id)
        hud.adivinha(e.forma,m?.adivinha??e.texto,!m?'':e.n?e.texto:'F para mais uma dica',mov.tempo)
      }
      else if(e.texto)dizer(e.texto)
    }
  }
  return {
    formas,falcao,corpos,
    get ativo(){return formas.forma!=='menino'},
    get forma(){return formas.forma},
    get dica(){return formas.perto?.dica},
    // Totens e pedras rachadas ocupam lugar no chão.
    trava(x,z){
      for(const o of TOTENS)if((x-o.x)**2+(z-o.z)**2<.2)return true
      for(const o of pedras)if((x-o.x)**2+(z-o.z)**2<1.1&&!formas.feitas.has(o.id))return true
      return false
    },
    ler(s){estado={...s,x:mov.pos.x,y:mov.pos.y,z:mov.pos.z,noChao:mov.noChao,galeria:!!mov.galeria}},
    // Devolve o voo que passa a valer, ou null se nada mudou no ar.
    trocar(planador){
      if(formas.troca<1)return null
      const era=formas.forma
      if(era==='falcao'&&falcao.ativo&&!estado.ocupado&&!falcao.largar(mov)){dizer('Aqui embaixo não dá para cair. Voe até um lugar aberto.');return null}
      const r=formas.trocar(estado)
      // As regras guardam o aviso e a troca para o próximo passo.
      if(!r.ok)return null
      if(r.forma==='falcao'){
        if(!falcao.ligar(mov,planador.ativo?planador:null)){formas.soltar();dizer('Aqui não dá para abrir as asas');return null}
        planador.ativo=false
      }
      return r.forma==='falcao'?falcao:planador
    },
    soltar(){
      if(formas.forma==='menino')return
      falcao.ativo=false
      formas.soltar();corpos.clarao(mov.pos)
    },
    agir(){
      const r=formas.agir(estado)
      tratar(r.eventos)
      return r.usou
    },
    passo(dt,anda,idadeAtual){
      idade=idadeAtual
      tratar(formas.passo(dt,estado))
      vestir(anda)
      if(formas.forma==='golfinho')mov.agil.folego=1
    },
    desenhar(dt,{oculto=false,campanha=false,mapa=false}={}){
      const calmo=!!calmoMQ?.matches,f=formas.forma
      Object.assign(pos,mov.pos)
      if(CORPOS[f])corpos.dourar(f,formas.dourada(f))
      corpos.atualizar(dt,f,mov,falcao,formas.troca,calmo)
      if(!campanha)pecas.atualizar(dt,mov.tempo,formas,pos,mapa?1e3:45)
      const rasante=falcao.ativo&&falcao.sobreMar&&pos.y<1.6
      const nada=f==='golfinho'&&mov.nadando&&mov.imersao<.5&&mov.velocidade>3
      rasto.atualizar(dt,{ativo:!campanha&&(rasante||nada),x:pos.x,z:pos.z,rumo:mov.angulo,
        altura:rasante?pos.y:.35,velocidade:rasante?falcao.velocidade:mov.velocidade})
      sons.passo(dt,{forma:f,velocidade:falcao.ativo?falcao.velocidade:mov.velocidade,rasante:rasante?falcao.rasante:0,faro:formas.faro})
      hud.atualizar(formas,mov.tempo,{oculto,serve:mov.nadando?'golfinho':mov.noChao?'urso':'falcao'})
    }
  }
}

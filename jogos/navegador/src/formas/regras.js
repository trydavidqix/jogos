import { MARCAS, TOTENS } from './lugares.js'
export { MARCAS, TOTENS }

export const FORMAS = {
  urso: {nome:'Urso', frase:'Três patadas abrem uma pedra rachada.'},
  raposa: {nome:'Raposa', frase:'Siga o cheiro e cave com F.'},
  golfinho: {nome:'Golfinho', frase:'Salte por dentro dos arcos de luz.'},
  falcao: {nome:'Falcão', frase:'Pegue as oito penas sem subir.'},
}
export const TEXTOS = {
  galeria:'Saia do templo para virar bicho.', templo:'Saia do templo para virar bicho.',
  fase:'Volte às ilhas para virar bicho.', campanha:'Volte às ilhas para virar bicho.',
  veiculo:'Desça do veículo primeiro.', pesca:'Guarde a vara primeiro.',
  mira:'Solte a mira primeiro.', golpe:'Termine o golpe primeiro.',
  gruta:'Aqui não dá para abrir as asas.', ocupado:'Termine o que está fazendo primeiro.',
  pedra:'Essa pedra é pesada demais!', quente:'Está mais quente!', frio:'Esfriou! Volte um pouco.',
  igual:'O cheiro está igual. Tente de lado.', cavou:'Nada aqui. Tente mais perto do cheiro.',
  falhou:'As penas vão voltar. Tente bem baixinho.', festa:'As doze marcas brilham juntas!',
}

const chave='formas-mapa-v1'
const porForma=Object.fromEntries(Object.keys(FORMAS).map(f=>[f,MARCAS.filter(m=>m.forma===f)]))
const distancia=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const pos=({x,y,z})=>({x,y,z})
const evento=(tipo,forma,id,extra)=>({tipo,forma,id,...extra})
const emTerra=e=>e.noChao && !e.nadando && !e.voando
const ocupado=e=>e.galeria?'galeria':e.ocupado
const proxima=e=>e.nadando?'golfinho':emTerra(e)?'urso':'falcao'

// Testar o segmento entre quadros evita perder um salto rápido ou uma pena.
function atravessa(a,b,m) {
  const u=Math.sin(m.giro),v=Math.cos(m.giro)
  const lado=p=>(p.x-m.x)*u+(p.z-m.z)*v
  const p=lado(a),q=lado(b)
  if (p===0 || p*q>0) return false
  const k=p/(p-q), x=a.x+k*(b.x-a.x), y=a.y+k*(b.y-a.y), z=a.z+k*(b.z-a.z)
  return y>0 && Math.hypot(x-m.x,y-m.y,z-m.z)<=.85
}
// A asa tem dois metros: para os lados há folga, na altura não. O difícil é voar baixinho.
const FOLGA=1.7, ALTURA=1.05
function tocou(a,b,p) {
  const s=FOLGA/ALTURA
  const x=b.x-a.x,y=(b.y-a.y)*s,z=b.z-a.z, h=(p.y-a.y)*s
  const k=((p.x-a.x)*x+h*y+(p.z-a.z)*z)/(x*x+y*y+z*z||1)
  const t=Math.max(0,Math.min(1,k))
  return Math.hypot(p.x-a.x-t*x,h-t*y,p.z-a.z-t*z)<=FOLGA
}

export class Formas {
  constructor(dados) {
    this.feitas=new Set()
    this.patadas=new Map()
    this.dicas=new Map()
    this.soltar()
    try {
      this.dados=dados===undefined?globalThis.localStorage:dados
      const lista=JSON.parse(this.dados?.getItem(chave)??'[]')
      if (Array.isArray(lista)) for (const m of MARCAS) if (lista.includes(m.id)) this.feitas.add(m.id)
    } catch { /* A partida continua em memória. */ }
  }

  soltar() {
    this.forma='menino'
    this.troca=1
    this.faro=this.espera=0
    this.perto=this.penas=this.anterior=this.ultimaCavada=null
    this.fila=[]
  }
  dourada(forma) { return porForma[forma]?.every(m=>this.feitas.has(m.id))??false }
  golpes(id) { return this.feitas.has(id) && porForma.urso.some(m=>m.id===id)?3:this.patadas.get(id)??0 }

  trocar(e) {
    if (this.troca<1) return {ok:false,forma:this.forma}
    let alvo=proxima(e)
    if (alvo==='urso' && this.forma==='urso') alvo='raposa'
    else if (alvo===this.forma || (alvo==='urso' && this.forma==='raposa')) alvo='menino'
    const bloqueio=ocupado(e) || (alvo==='falcao' && e.gruta && 'gruta')
    if (bloqueio) {
      const motivo=Object.hasOwn(TEXTOS,bloqueio)?bloqueio:'ocupado'
      this.fila.push(evento('recusa',this.forma,null,{texto:TEXTOS[motivo]}))
      return {ok:false,forma:this.forma,motivo}
    }
    this.mudar(alvo,e)
    return {ok:true,forma:alvo}
  }
  mudar(forma,e) {
    if (this.penas && !this.espera) this.falhar()
    this.forma=forma
    this.troca=this.faro=0
    this.anterior=pos(e)
    this.fila.push(evento(forma==='menino'?'voltou':'virou',forma,null))
  }
  marcar(m,lista) {
    if (this.feitas.has(m.id)) return
    this.feitas.add(m.id)
    try { this.dados?.setItem(chave,JSON.stringify([...this.feitas])) } catch { /* Sem armazenamento. */ }
    const {forma,id}=m
    lista.push(evento('marca',forma,id))
    if (this.dourada(forma)) lista.push(evento('dourada',forma,id))
    if (this.feitas.size===MARCAS.length) lista.push(evento('festa',forma,id,{texto:TEXTOS.festa}))
  }

  atualizarPerto(e) {
    this.perto=null
    this.faro=0
    if (!emTerra(e) || ocupado(e)) return
    if (this.forma==='raposa') {
      const d=this.cheiro(e)
      this.faro=Math.max(0,1-d/14)
    }
    const t=TOTENS.find(p=>distancia(e,p)<1.6)
    if (t) {
      const m=porForma[t.forma].find(p=>!this.feitas.has(p.id))
      this.perto={tipo:'totem',forma:t.forma,id:m?.id,dica:m?'F para ouvir uma pista':'Pelagem dourada!'}
      return
    }
    const m=porForma.urso.find(p=>!this.feitas.has(p.id) && distancia(e,p)<1.6)
    if (m) this.perto={tipo:'pedra',forma:'urso',id:m.id,dica:this.forma==='urso'?'F para dar uma patada':TEXTOS.pedra}
  }
  cheiro(e) {
    let d=Infinity
    for (const m of porForma.raposa) if (!this.feitas.has(m.id)) d=Math.min(d,distancia(e,m))
    return d
  }
  agir(e) {
    this.atualizarPerto(e)
    const eventos=[], p=this.perto
    if (p?.tipo==='totem') {
      const m=MARCAS.find(a=>a.id===p.id)
      const n=this.dicas.get(p.id)??0
      const texto=m?[m.adivinha,...m.dicas][n]:'Três luzes! Sua pelagem dourada já está pronta.'
      if (m) this.dicas.set(p.id,(n+1)%4)
      eventos.push(evento('adivinha',p.forma,p.id,{n,texto}))
    } else if (p?.tipo==='pedra') {
      if (this.forma!=='urso') eventos.push(evento('recusa',this.forma,p.id,{texto:TEXTOS.pedra}))
      else {
        const n=this.golpes(p.id)+1
        this.patadas.set(p.id,n)
        eventos.push(evento('patada','urso',p.id,{n}))
        if (n===3) {
          eventos.push(evento('partiu','urso',p.id))
          this.marcar(p,eventos)
        }
      }
    } else if (emTerra(e) && !ocupado(e) && this.forma==='raposa' && !this.dourada('raposa')) {
      const d=this.cheiro(e), antes=this.ultimaCavada
      const m=porForma.raposa.find(p=>!this.feitas.has(p.id) && distancia(e,p)<1.1)
      eventos.push(evento('cavou','raposa',m?.id))
      if (m) {
        this.ultimaCavada=null
        eventos.push(evento('achou','raposa',m.id))
        this.marcar(m,eventos)
      } else {
        const quente=antes===null?d<14:d<antes
        const tipo=quente?'quente':'frio'
        const texto=d===antes?TEXTOS.igual:antes===null&&!quente?TEXTOS.cavou:TEXTOS[tipo]
        eventos.push(evento(tipo,'raposa',null,{texto}))
        this.ultimaCavada=d
      }
    }
    this.atualizarPerto(e)
    return {usou:eventos.length>0,eventos}
  }

  falhar() {
    this.espera=1.5
    this.fila.push(evento('falhou','falcao',this.penas.id,{texto:TEXTOS.falhou}))
  }

  rasante(a,b) {
    if (this.espera) return
    if (b.y>3) {
      if (this.penas) this.falhar()
      return
    }
    // A primeira pena pode ser a de qualquer ponta da fila.
    if (!this.penas) {
      for (const m of porForma.falcao) {
        if (this.feitas.has(m.id)) continue
        if (tocou(a,b,m.penas[0])) this.sentido=1
        else if (tocou(a,b,m.penas[7])) this.sentido=-1
        else continue
        this.penas={id:m.id,apanhadas:new Set()}
        break
      }
    }
    if (!this.penas) return
    const {id,apanhadas}=this.penas
    const m=porForma.falcao.find(p=>p.id===id)
    const sinal=this.sentido
    while (apanhadas.size<8) {
      const i=sinal===1?apanhadas.size:7-apanhadas.size
      const alvo=m.penas[i]
      if (!tocou(a,b,alvo)) {
        const dx=b.x-alvo.x,dz=b.z-alvo.z
        const passou=sinal*(dx*Math.sin(m.giro)+dz*Math.cos(m.giro))
        if (passou>FOLGA || distancia(b,alvo)>8) this.falhar()
        return
      }
      apanhadas.add(i)
      this.fila.push(evento('pena','falcao',id,{n:apanhadas.size}))
    }
    this.fila.push(evento('passada','falcao',id))
    this.marcar(m,this.fila)
    this.penas=null
  }

  passo(dt,e) {
    const t=Number.isFinite(dt)?Math.max(0,dt):0
    this.troca=Math.min(1,this.troca+t/.33)
    if (this.troca>1-1e-9) this.troca=1
    if (this.espera>0) {
      this.espera=Math.max(0,this.espera-t)
      if (this.espera<1e-9) { this.espera=0; this.penas=null }
    }
    const a=this.anterior??e
    const volta=this.forma==='falcao'?e.noChao || e.nadando:
      this.forma==='golfinho'?emTerra(e):e.nadando
    if (this.forma!=='menino' && (volta || e.galeria)) this.mudar('menino',e)
    else if (this.forma==='golfinho') {
      for (const m of porForma.golfinho) if (!this.feitas.has(m.id) && atravessa(a,e,m)) {
        this.fila.push(evento('arco','golfinho',m.id))
        this.marcar(m,this.fila)
      }
    } else if (this.forma==='falcao') this.rasante(a,e)
    this.anterior=pos(e)
    this.atualizarPerto(e)
    const lista=this.fila
    this.fila=[]
    return lista
  }
}


import { Movimento } from '../heroi/controlo.js'
import { INICIO, MIRA, SINO, BANCA, ARCO, GRADE, ARENA, CENOURAS, ROTA, N,
  LARGADA, CAIXAS, casa, destinos, livre, perto, piso } from './plano.js'

const { min, max, abs, atan2, hypot, PI } = Math
const curva = t => t*t*(3-2*t)
const fixar = (a,b) => Math.min(b,Math.max(0,a))

class Caminhada extends Movimento {
  constructor(j) {
    super({raio:60, andar:1.9, correr:4.65, altura:1.17})
    this.j = j
    this.piso = piso
    this.colocar(INICIO)
  }
  colocar({x,z,rumo=PI}) {
    for(const p of [this.pos,this.fisica,this.publicada]) Object.assign(p,{x,z,y:0})
    this.vx=this.vy=this.vz=this.velocidade=this.saltoPendente=this.acumulador=0
    this.fracaoSalto=1
    this.estado='parado'
    this.noChao=true
    this.angulo=rumo
  }
  bloqueado(x,z) {
    if(!livre(x,z,this.j.feitos))return true
    if(this.j.grade<1&&z< -11.45)return true
    if(this.j.modo==='luta'&&(z< -28||z> -16.5))return true
    if(this.j.pisadas===3&&hypot(x+2.2,z+26)<.95)return true
    return false
  }
  mover(dt,v,a) {
    const p=this.fisica,{x,z}=p
    super.mover(dt,v,a)
    if(this.bloqueado(p.x,z)) {p.x=x;this.vx=0}
    if(this.bloqueado(p.x,p.z)) {p.z=z;this.vz=0}
    // sin(π) deixa um resíduo. Sem zerá-lo, o próximo passo o toma como rumo lateral.
    if(abs(this.vx)<1e-8)this.vx=0
    if(abs(this.vz)<1e-8)this.vz=0
    this.velocidade=hypot(this.vx,this.vz)
  }
}

// Um gato ocupa uma fileira contínua a partir da primeira casa.
export function encaixe(c,i,pos,vertical) {
  const {colunas:w,linhas:h,tamanhos}=c.forma
  const n=tamanhos[i]
  if(!n || !Number.isInteger(pos) || pos<0 || pos>=w*h) return null
  if(vertical ? Math.floor(pos/w)+n>h : pos%w+n>w) return null
  const celulas=Array.from({length:n},(_,k)=>pos+k*(vertical?w:1))
  return c.gatos.some((g,j)=>j!==i && g?.celulas.some(k=>celulas.includes(k))) ?
    null : {pos,vertical,celulas}
}

export function caixa(indice) {
  const forma=CAIXAS[indice]
  return {indice,forma,gatos:forma.tamanhos.map(()=>null),ativo:0,cursor:0,vertical:false}
}

// Tentar a primeira casa vazia evita permutações inúteis de posições.
export function resolver(c) {
  const {forma,gatos}=c, w=forma.colunas
  const ocupadas=new Set(gatos.flatMap(g=>g?.celulas??[]))
  let p=0
  while(ocupadas.has(p))p++
  if(p===w*forma.linhas) return gatos
  const usados=new Set()
  for(let i=0;i<gatos.length;i++) {
    if(gatos[i] || usados.has(forma.tamanhos[i])) continue
    usados.add(forma.tamanhos[i])
    for(const v of [false,true]) {
      const g=encaixe(c,i,p,v)
      if(!g)continue
      const copia=gatos.slice()
      copia[i]=g
      const sol=resolver({forma,gatos:copia})
      if(sol)return sol
    }
  }
  return null
}

// Primeiro salto do caminho mais curto até vencer o rival.
export function sugestao(j) {
  const cheia=(1<<CENOURAS.length)-1
  const rota=t=>ROTA[t%ROTA.length]
  const fila=[{i:j.indice,t:j.turno%ROTA.length,m:CENOURAS.reduce((s,c,k)=>s|(j.cenouras.has(c)?1<<k:0),0)}]
  const vistos=new Set()
  for(const s of fila){
    for(const i of destinos(s.i)){
      const primeiro=s.primeiro??i
      if(s.m===cheia){
        if(i===rota(s.t))return primeiro
      }else if(i===rota(s.t)||i===rota(s.t+1))continue
      const k=CENOURAS.indexOf(i),m=k<0?s.m:s.m|1<<k
      const t=m===cheia?s.t:(s.t+1)%ROTA.length
      const id=i+':'+t+':'+m
      if(!vistos.has(id)){vistos.add(id);fila.push({i,t,m,primeiro})}
    }
  }
  return null
}

const novoDuelo=()=>({fase:'espera',t:0,x:0,z:ARENA.z-2,rumo:0})
export class JogoFase6 {
  constructor(){
    this.eventos=[]
    this.mov=new Caminhada(this)
    // ritmo.js troca estes valores conforme o ritmo escolhido; estes são os originais
    this.ritmo={perto:false,alto:false,passo:1,aviso:1.35,investida:.44,joelho:4.8,pisa:1.24}
    this.guia=false
    this.zerar()
  }
  reiniciar(){ this.zerar();this.mov.colocar(INICIO);this.emitir('inicio') }
  zerar(){
    this.feitos=new Set()
    this.seguro={...INICIO}
    this.caixa=undefined
    this.tempo=this.pisadas=this.grade=this.arco=this.festa=0
    this.amuleto=this.terminada=false
    this.modo='rua'
    this.chefe=novoDuelo()
    this.cenouras=new Set()
    this.iniciarMesa()
  }
  emitir(tipo) { this.eventos.push(tipo) }
  marcar(tipo) {
    if(!this.feitos.has(tipo)){this.feitos.add(tipo);this.emitir(tipo)}
  }
  /** O mesmo lugar, com o nome do que falta fazer agora. */
  get objetivo(){
    const {id,x,z}=this.destino
    return {x,z,id:this.terminada?'fim':this.modo==='mesa'?(this.aviso===null?'rival':'mesa'):
      this.modo==='gatos'||this.modo==='cheia'?'gatos':id}
  }
  get destino(){
    if(!this.feitos.has('sino'))return SINO
    if(!this.feitos.has('grade'))return BANCA
    return this.pisadas<3 ? ARENA : ARCO
  }
  get juntoMira(){return perto(this.mov.pos,MIRA,2.95)}
  get rival(){return ROTA[this.turno%ROTA.length]}
  get aviso(){return this.cenouras.size===CENOURAS.length ? null : ROTA[(this.turno+1)%ROTA.length]}
  iniciarMesa(){
    this.indice=this.cursor=LARGADA
    this.turno=0
    this.salto=null
    this.saida=0
  }
  juntos(liga=this.guia){
    this.guia=liga
    if(!liga)return
    if(this.modo==='mesa'&&!this.salto&&!this.saida)this.cursor=sugestao(this)??this.cursor
    if(this.modo!=='gatos')return
    const c=this.caixa
    let sol
    // Sem saída, os últimos gatos descem da caixa até voltar a dar.
    while(!(sol=resolver(c)))c.gatos[c.gatos.findLastIndex(Boolean)]=null
    c.ativo=c.gatos.indexOf(null)
    c.vertical=sol[c.ativo].vertical;c.cursor=sol[c.ativo].pos
  }
  mesa(dt,e){
    const m=this.mov
    if(this.saida>0){
      this.saida+=dt
      const u=fixar((this.saida-.36)/.79,1),p=casa(this.indice)
      m.pos.x=p.x*(1-curva(u));m.pos.z=p.z+(-6.4-p.z)*curva(u)
      m.pos.y=2.3*4*u*(1-u)
      m.estado='saltar';m.fracaoSalto=u;m.noChao=false
      if(this.saida>=1.15){
        this.marcar('sino')
        this.modo='rua'
        m.colocar({x:0,z:-6.4})
      }
      return
    }
    if(this.salto){
      const s=this.salto,t=s.t=min(1,s.t+dt/.58)
      const a=casa(this.indice),b=casa(s.alvo)
      const longo=curva(min(1,t/.72)),curto=curva(max(0,(t-.52)/.48))
      const horizontal=abs(a.x-b.x)>abs(a.z-b.z)
      m.pos.x=a.x+(b.x-a.x)*(horizontal?longo:curto)
      m.pos.z=a.z+(b.z-a.z)*(horizontal?curto:longo)
      m.angulo=atan2(b.x-a.x,b.z-a.z)
      m.pos.y=1.96*4*t*(1-t)
      m.vy=1.96*4*(1-2*t)/.58
      m.fracaoSalto=t
      if(t<1)return
      m.colocar(b)
      const de=this.indice
      this.indice=s.alvo
      this.salto=null
      if(this.indice===this.rival && this.aviso===null){
        this.saida=.001;this.emitir('empurrou');return
      }
      if(this.indice===this.aviso || this.indice===this.rival){
        this.emitir('esbarrou')
        this.indice=this.cursor=this.ritmo.perto&&de!==this.aviso&&de!==this.rival?de:LARGADA
        m.colocar(casa(this.indice))
      } else if(CENOURAS.includes(this.indice)&&!this.cenouras.has(this.indice)){
        this.cenouras.add(this.indice);this.emitir('cenoura')
      }
      if(this.aviso!==null)this.turno++
      this.juntos()
      return
    }
    if(e.repor){this.iniciarMesa();m.colocar(casa(LARGADA));return}
    this.cursor=moverCursor(this.cursor,e,N,N)
    if(e.casa!=null)this.cursor=e.casa
    if(!e.confirmar && !e.saltar && e.casa==null)return
    if(!destinos(this.indice).includes(this.cursor)){this.emitir('invalida');return}
    this.salto={alvo:this.cursor,t:0}
    m.estado='saltar';m.noChao=false;m.fracaoSalto=0
    this.emitir('salto')
  }
  arrumar(e){
    const c=this.caixa
    const {colunas:w,linhas:h}=c.forma
    if(e.repor){this.caixa=caixa(c.indice);this.emitir('repor');return}
    if(e.carinho){
      this.festa=1
      this.emitir('carinho');return
    }
    if(e.dica){
      let sol=resolver(c)
      if(!sol){this.emitir('desfazer');return}
      c.ativo=c.gatos.indexOf(null)
      c.vertical=sol[c.ativo].vertical
      c.cursor=sol[c.ativo].pos
      this.emitir('dica');return
    }
    c.cursor=moverCursor(c.cursor,e,w,h)
    if(e.girar)c.vertical=!c.vertical
    if(e.proximo || e.gato!=null){
      const i=e.gato??(c.ativo+1)%c.gatos.length
      if(i<0||i>=c.gatos.length)return
      c.ativo=i
      if(c.gatos[i]){
        c.cursor=c.gatos[i].pos;c.vertical=c.gatos[i].vertical
        c.gatos[i]=null
      }
      this.emitir('escolheu');return
    }
    if(e.casa!=null)c.cursor=e.casa
    if(e.casa==null && !e.confirmar && !e.saltar)return
    const outro=c.gatos.findIndex(g=>g?.celulas.includes(c.cursor))
    if(outro>=0){this.arrumar({gato:outro});return}
    const g=encaixe(c,c.ativo,c.cursor,c.vertical)
    if(!g){this.emitir('apertado');return}
    c.gatos[c.ativo]=g
    c.ativo=c.gatos.indexOf(null)
    this.emitir('encaixou')
    if(c.ativo<0){this.festa=1.2;this.modo='cheia';this.emitir('cheia')}
    else {c.vertical=false;c.cursor=0;this.juntos()}
  }
  luta(dt,e,antes){
    const m=this.mov,p=m.pos,b=this.chefe
    b.t+=dt
    const mudar=f=>{b.fase=f;b.t=0;this.emitir(f)}
    if(b.fase==='espera'){
      if(b.t<1)return
      const d=hypot(p.x-b.x,p.z-b.z)
      b.rumo=atan2(p.x-b.x,p.z-b.z)
      if(d>4.5){
        b.x+=Math.sin(b.rumo)*dt*2.35*this.ritmo.passo;b.z+=Math.cos(b.rumo)*dt*2.35*this.ritmo.passo
        return
      }
      b.de={x:b.x,z:b.z}
      b.alvo={x:p.x,z:p.z}
      mudar('aviso')
    } else if(b.fase==='aviso' && b.t>=this.ritmo.aviso)mudar('investida')
    else if(b.fase==='investida'){
      const u=curva(min(1,b.t/this.ritmo.investida))
      b.x=b.de.x+(b.alvo.x-b.de.x)*u
      b.z=b.de.z+(b.alvo.z-b.de.z)*u
      if(u===1){
        if(perto(p,b,.98)&&p.y<.56){
          const lado=p.x>0?-1:1
          if(this.amuleto){
            this.amuleto=false
            this.emitir('escudo')
            b.x-=lado*.99
          }else{
            m.vx=lado*8
            this.emitir('recuo')
          }
        }
        mudar('ajoelhado')
      }
    } else if(b.fase==='ajoelhado'){
      if(antes>=.61 && p.y<.61 && m.vy<0 && perto(p,b,this.ritmo.pisa)){
        this.pisadas++
        m.fisica.y=m.pos.y=m.publicada.y=.61
        m.vy=4.4;m.fracaoSalto=.19;m.apice=0;m.cortado=m.cortePendente=false
        this.emitir('pisada')
        if(this.pisadas===3){this.marcar('solta');this.modo='rua';m.angulo=PI;mudar('livre')}
        else mudar('recupera')
      } else if(b.t>this.ritmo.joelho)mudar('recupera')
    } else if(b.fase==='recupera'){
      const u=b.t<.24?0:min(1,dt*3.8)
      b.x*=1-u;b.z+=(-24-b.z)*u
      if(b.t>1.3)mudar('espera')
    }
  }
  passo(dt,e={}){
    this.eventos.length=0
    this.tempo+=dt
    this.festa=max(0,this.festa-dt)
    if(this.terminada)return
    if(this.modo==='mesa'){this.mesa(dt,e);return}
    if(this.modo==='gatos'){this.arrumar(e);return}
    if(this.modo==='cheia'){
      if(e.carinho){this.festa=.9;this.emitir('carinho')}
      if(e.agir||e.confirmar||e.saltar){
        if(this.caixa.indice+1<CAIXAS.length){
          this.caixa=caixa(this.caixa.indice+1);this.modo='gatos';this.juntos()
        }else{this.marcar('grade');this.modo='rua'}
      }
      return
    }
    if(this.feitos.has('grade'))this.grade=min(1,this.grade+dt/1.35)
    if(this.feitos.has('solta')){
      this.arco=min(1,this.arco+dt/2.75)
      this.chefe.t+=dt
      if(this.arco===1)this.marcar('arco')
    }
    const m=this.mov,p=m.pos
    if(e.repor){
      if(this.pisadas<3)this.chefe=novoDuelo()
      m.colocar(this.pisadas===3?BOTAS_SEGURAS:this.modo==='luta'?{x:0,z:-18}:
        this.feitos.has('sino')?{x:0,z:-6.4}:INICIO)
      this.emitir('repor');return
    }
    const antes=p.y
    const saltos=m.saltos
    if(this.ritmo.alto&&this.modo==='luta')e={...e,segurarSalto:true}
    m.passo(dt,e,0)
    if(m.saltos!==saltos)this.emitir('salto')

    if(this.modo==='luta'){
      this.luta(dt,e,antes)
      const b=this.chefe,dx=p.x-b.x,dz=p.z-b.z,d=hypot(dx,dz)
      const raio=b.fase==='ajoelhado'?.77:.97
      if(p.y<.56&&d<raio&&b.fase!=='investida'&&b.fase!=='livre'){
        const x=b.x+(d>.01?dx/d:1)*raio
        const z=b.z+(d>.01?dz/d:0)*raio
        if(!m.bloqueado(x,z)){p.x=x;p.z=z}
        else {p.x=b.x+(p.x>0?-1:1)*raio;p.z=b.z}
      }
      return
    }
    if(this.grade===1&&p.z< -17&&this.pisadas<3){
      this.modo='luta';this.emitir('duelo');return
    }
    if(m.noChao&&!m.bloqueado(p.x,p.z))this.seguro={x:p.x,y:0,z:p.z,rumo:m.angulo}
    if(!e.agir||!m.noChao)return
    if(this.juntoMira){if(!this.feitos.has('mira')){this.marcar('mira');this.amuleto=true}this.emitir('recibo')}
    else if(this.destino===SINO&&perto(p,SINO,3.3)){
      this.modo='mesa';m.colocar(casa(LARGADA));this.emitir('mesa')
    } else if(this.destino===BANCA&&perto(p,BANCA,3.5)){
      // parado: com a caixa aberta o corpo não anda, e a velocidade ficaria presa
      m.vx=m.vz=m.velocidade=0
      this.caixa??=caixa(0);this.modo='gatos';this.emitir('banca')
    } else if(this.arco===1&&perto(p,ARCO)){
      this.terminada=true;this.marcar('fim')
    }
  }
}

const BOTAS_SEGURAS={x:0,z:-26}
function moverCursor(pos,e,w,h) {
  return fixar(pos%w+(e.dx||0),w-1)+w*fixar(Math.floor(pos/w)+(e.dz||0),h-1)
}

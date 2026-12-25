import { Movimento } from '../heroi/controlo.js'
import { ACORDAM, APOIOS, FIM, LADO, PASSADICO, PLACA, PONTES, PORTAO, RIOS, TROCA, altura } from './plano.js'

const { min, max, hypot, sin, cos, atan2, PI } = Math
const limitar = (n, a, b) => max(a, min(n, b))
const dist = (a, b) => hypot(a.x-b.x, a.z-b.z)
const raio = .32, vao = .68
const centro = (RIOS[2].z0 + RIOS[2].z1)/2
const meio = { x: PONTES[1].x, z: centro }
const travessias = [PONTES[0], PASSADICO, PONTES[1]]
const passos = ['placa', 'rio', 'ponte']
const alvos = [PLACA, {x: PASSADICO.x, z: PASSADICO.z0+.4}, meio, FIM]
export const RITMOS = [null, 1, 2, 3, 4, 5].map(n => n && ({
  alcance: 3.65 - n*.16, velocidade: .78 + n*.055, peso: n < 3 ? 4 : n < 5 ? 5 : 6,
}))
const naPonte = p => p.z < RIOS[2].z1 && p.z > RIOS[2].z0

class Caminhante extends Movimento {
  constructor(j) {
    super({raio: 150})
    this.j = j
    this.galeria = this
    this.piso = altura
  }
  bloqueado(x,z) { return !this.j.livre(x,z) }
  colocar(p) {
    const pos = this.pos
    Object.assign(this, new Caminhante(this.j), {pos})
    for (const pos of [this.pos,this.fisica,this.publicada]) Object.assign(pos, {x:p.x,z:p.z})
    this.angulo = PI
  }
  mover(dt, alvo, direcao) {
    const p = this.fisica, {x,z} = p
    super.mover(dt, alvo, direcao)
    this.j.deslizar(p,x,z)
  }
}

// Campo de distâncias de meio em meio metro. Só se refaz quando o menino
// muda de célula. Serve ao bando inteiro, inclusive na entrada estreita.
const colunas = LADO*4+1
const celula = (x,z) => Math.round(x*2)+LADO*2 + Math.round(12-z*2)*colunas
const xDe = i => (i%colunas)*.5-LADO
const zDe = i => 6-Math.floor(i/colunas)*.5
const vizinhos = [1,-1,colunas,-colunas]
class Trilha {
  constructor(j) {
    this.j = j
    const n = colunas*219
    this.custo = new Int16Array(n)
    this.fila = new Int16Array(n)
    this.chao = new Uint8Array(n)
    for (let i=0;i<n;i++) this.chao[i] = +j.livre(xDe(i),zDe(i),.38)
  }
  seguir(p) {
    const i = celula(p.x,p.z)
    if (i === this.origem) return
    this.origem = i
    const {custo,fila,chao} = this
    custo.fill(-1)
    let fim=0
    for (let x=-1;x<=1;x++) for (let z=-1;z<=1;z++) {
      const k = i+x+z*colunas
      if (chao[k]) { fila[fim++]=k; custo[k]=0 }
    }
    for (let a=0;a<fim;a++) {
      const k=fila[a]
      for (const v of vizinhos) if (chao[k+v] && custo[k+v]<0) {
        custo[k+v]=custo[k]+1
        fila[fim++]=k+v
      }
    }
  }
  alvo(p,b) {
    const d = dist(p,b)
    for (let t=.22;t<d;t+=.22) {
      if (this.j.livre(b.x+(p.x-b.x)*t/d,b.z+(p.z-b.z)*t/d)) continue
      const i=celula(b.x,b.z)
      let melhor=Infinity, alvo=p
      for (let x=-1;x<=1;x++) for (let z=-1;z<=1;z++) {
        const k=i+x+z*colunas, custo=this.custo[k]
        if (custo<0) continue
        const a={x:xDe(k),z:zDe(k)}
        const valor=custo+dist(p,a)*.1
        if (valor<melhor) { melhor=valor; alvo=a }
      }
      return alvo
    }
    return p
  }
}

export class JogoBrinquedo {
  constructor({casas=[]}={}) {
    this.casas=casas
    this.mov=new Caminhante(this)
    this.ritmo=RITMOS[3]
    this.eventos=[]
    this.reiniciar()
  }
  reiniciar() {
    this.tempo=0
    this.repor(0)
    this.eventos.length=0
  }
  get objetivo() { return {id:passos[this.apoio] ?? 'fim', ...alvos[this.apoio]} }
  get pronto() { return this.apoio===2 && this.range>=.99 && dist(this.mov.pos,meio)<1.55 }
  get peso() { return this.pedras.filter(b=>b.modo==='segue' && naPonte(b)).length }
  repor(i=this.apoio) {
    if (!APOIOS[i] || !Number.isInteger(i)) return false
    this.apoio=i
    this.seguro={...APOIOS[i],y:0,rumo:PI}
    this.feitos=new Set(passos.slice(0,i))
    this.mov.colocar(APOIOS[i])
    this.placa=this.portao=+(i>0)
    this.passadico=i>1?PASSADICO.pede:0
    this.modo=i===0?'chegada':'mapa'
    this.terminada=this.acordou=false
    this.range=this.golpe=this.pesando=this.encosto=0
    this.rangendo=this.verificarRio=false
    this.pedras=[]
    this.trilha=null
    if (i<3) this.preparar(i)
    return true
  }
  // O portão, a margem e a última tábua são barreiras de progresso,
  // inclusive durante o salto. Não há queda nem perda de progresso.
  livre(x,z,r=raio) {
    if (Math.abs(x)>LADO-r || z>6-r || z<-102+r) return false
    if (this.portao<.96 && z<PORTAO.z+r) return false
    if (this.apoio<3 && z<RIOS[2].z0+r) return false
    for (let i=0;i<3;i++) {
      const rio=RIOS[i], ponte=travessias[i]
      if (z>=rio.z1+r || z<=rio.z0-r) continue
      if ((i===1 && this.passadico<PASSADICO.pede) || Math.abs(x-ponte.x)>ponte.largura/2-r) return false
    }
    return !this.casas.some(c=>(x-c.x)**2+(z-c.z)**2 < (c.r+r)**2)
  }
  deslizar(p,x,z) {
    if (this.livre(p.x,p.z)) return
    if (this.livre(p.x,z)) p.z=z
    else if (this.livre(x,p.z)) p.x=x
    else {p.x=x;p.z=z}
  }
  preparar(i) {
    const a=ACORDAM[i]
    // Um arco de pedras ao lado do caminho, sem nascer em móveis.
    for (let k=0;k<a.quantas;k++) {
      const x=[-2.6,3,-1][i]+(k%2?1:-1)*(1.55+.45*(k>>1))
      const b={x,z:a.z-1-(k>>1)*.92,y:0,rumo:0,modo:'dorme',passo:0,trecho:i}
      this.recolocar(b)
      this.pedras.push(b)
    }
  }
  recolocar(b) {
    const {x,z}=b, p=this.mov.pos
    for (let i=0;i<500;i++) {
      const r=.31*Math.sqrt(i)
      const a={x:x+cos(i*2.4)*r,z:z+sin(i*2.4)*r}
      if (this.livre(a.x,a.z,.39) && dist(p,a)>1 &&
          !this.pedras.some(o=>o!==b && dist(o,a)<.81)) {
        Object.assign(b,a,{parada:0})
        return
      }
    }
    // Proteção se todos os lugares da vizinhança estiverem ocupados.
    Object.assign(b,APOIOS[b.trecho],{parada:0})
  }
  concluir(nome) {
    this.eventos.push(nome)
    this.feitos.add(nome)
    this.apoio++
    this.seguro={...APOIOS[this.apoio],y:0,rumo:PI}
    this.range=0
    this.trilha=null
    this.acordou=false
    this.pesando=0
    for (const b of this.pedras) if (b.modo!=='cai' && b.modo!=='fixa') b.modo='dorme'
  }
  atacar() {
    this.golpe=.57
    this.eventos.push('golpe')
    const p=this.mov.pos
    if (this.pronto) {
      for (const b of this.pedras) if (naPonte(b)) this.cair(b, b.x<meio.x?-1:1)
      this.concluir('ponte')
      return
    }
    let acertou=false
    for (const b of this.pedras) {
      const d=dist(p,b)
      if (b.modo!=='segue' || d>this.ritmo.alcance) continue
      acertou=true
      // Na beira, a borda arredondada desvia os impactos oblíquos para a água.
      const beira=this.apoio===1 && b.z<p.z && b.z<PASSADICO.z0+2.35 &&
        Math.abs(b.x-PASSADICO.x)<PASSADICO.largura/2
      const a=atan2((b.x-p.x)*(beira ? .52 : 1),b.z-p.z)
      Object.assign(b,{modo:'tonta',t:.63,vx:sin(a)*10,vz:cos(a)*10})
    }
    if (!acertou) return
    if (this.apoio===1) {
      this.verificarRio=true
      this.antesDoGiro=this.passadico
    } else this.eventos.push('tentou')
  }
  cair(b,lado=0) {
    Object.assign(b,{modo:'cai',t:0,de:{x:b.x,z:b.z},lado})
    if (!lado) b.lugar=PASSADICO.pede-1-this.passadico-this.pedras.filter(o=>o.modo==='cai' && o!==b && !o.lado).length
    this.eventos.push('queda')
  }
  moverPedra(b,dt,p) {
    const {x,z}=b
    if (b.modo==='cai') {
      const t=min(1,(b.t+=dt)/.74)
      b.y=sin(t*PI)*.64-(b.lado?t*t*1.6:0)
      b.x=b.lado?b.de.x+t*b.lado*2.3:b.de.x+(PASSADICO.x-b.de.x)*t
      b.z=b.lado?b.de.z:b.de.z+(PASSADICO.z0-(b.lugar+.5)*4/3-b.de.z)*t
      if (t===1) {
        b.modo='fixa'
        if (!b.lado && ++this.passadico===PASSADICO.pede) this.concluir('rio')
      }
      return
    }
    if (b.modo==='tonta') {
      b.t-=dt
      const k=max(0,b.t/.63)
      b.x+=b.vx*k*dt; b.z+=b.vz*k*dt
      if (b.trecho===1 && b.z<PASSADICO.z0+raio && Math.abs(b.x-PASSADICO.x)<PASSADICO.largura &&
          this.passadico+this.pedras.filter(o=>o.modo==='cai').length<PASSADICO.pede) {
        this.cair(b)
        return
      }
      if (b.t<=0) {
        b.modo='segue'
      }
    } else if (b.modo==='segue') {
      const a=this.trilha.alvo(p,b)
      b.rumo=atan2(a.x-x,a.z-z)
      if (dist(p,b)>.79) {
        b.x+=sin(b.rumo)*dt*this.ritmo.velocidade
        b.z+=cos(b.rumo)*dt*this.ritmo.velocidade
      }
    } else return
    this.deslizar(b,x,z)
    const andou=hypot(b.x-x,b.z-z)
    b.passo=(b.passo+andou*1.6)%1
    b.parada=andou<dt*.08 && dist(b,p)>3 ? b.parada+dt : 0
    if (b.parada>4 || dist(b,p)>25) {
      // Volta do lado do último apoio, mesmo se o menino voltou pela ponte.
      const apoio=APOIOS[b.trecho], d=dist(apoio,p)||1
      Object.assign(b,{x:p.x+(apoio.x-p.x)*5/d,z:p.z+(apoio.z-p.z)*5/d,modo:'segue'})
      this.recolocar(b)
    }
  }
  separar() {
    const p=this.mov.pos, lista=this.pedras
    for (let i=0;i<lista.length;i++) {
      const b=lista[i]
      if (b.modo==='fixa' || b.modo==='cai') continue
      for (let k=i+1;k<=lista.length;k++) {
        const o=lista[k] ?? p
        if (o.modo==='fixa' || o.modo==='cai' || (o===p && p.y>.45)) continue
        const d=dist(b,o)
        if (d>=vao) continue
        const dx=d?(b.x-o.x)/d:1, dz=d?(b.z-o.z)/d:0
        const mover=(a,v)=>{
          const {x,z}=a
          a.x+=dx*v; a.z+=dz*v
          this.deslizar(a,x,z)
        }
        // Um toque curto, nunca uma esteira que arraste o menino parado.
        if (o===p && this.encosto<=0 && b.modo==='segue') {
          mover(p,-.075)
          this.encosto=1.5
        }
        mover(b,max(0,vao-dist(b,o))*(o===p?1:.5))
        if (o!==p) mover(o,-max(0,vao-dist(b,o)))
        if (dist(b,o)<vao) mover(b,vao-dist(b,o))
      }
    }
  }
  bando(dt) {
    const p=this.mov.pos,i=this.apoio
    if (!this.pedras.length || this.pedras[0].trecho!==i) {
      for (const b of this.pedras) if (b.modo==='cai') this.moverPedra(b,dt,p)
      if (i===3 || p.z>APOIOS[i].z+1) return
      this.pedras=[]
      this.preparar(i)
    }
    if (!this.acordou && p.z<=ACORDAM[i].z) {
      this.acordou=true
      this.eventos.push('acordou')
      for (const b of this.pedras) b.modo='segue'
      this.trilha=new Trilha(this)
    }
    if (!this.acordou) { this.separar(); return }
    this.trilha.seguir(p)
    for (const b of this.pedras) this.moverPedra(b,dt,p)
    this.encosto=max(0,this.encosto-dt)
    for (let n=0;n<8;n++) this.separar()
    if (i===0) {
      const peso=this.pedras.filter(b=>dist(b,PLACA)<=PLACA.r).length
      this.placa=min(1,peso/PLACA.pede)
      this.pesando=peso>=PLACA.pede?this.pesando+dt:0
      if (this.pesando>.55) this.concluir('placa')
    }
    if (i===1 && this.verificarRio && !this.pedras.some(b=>b.modo==='tonta' || b.modo==='cai')) {
      this.verificarRio=false
      if (this.passadico===this.antesDoGiro) this.eventos.push('tentou')
    }
    if (i===2) {
      this.range=limitar(this.range+dt*(this.peso>=this.ritmo.peso?1.15:-2),0,1)
      if (this.range===1 && !this.rangendo) this.eventos.push('range')
      this.rangendo=this.range===1
    }
  }
  passo(dt,e={}) {
    this.eventos.length=0
    if (this.terminada) return
    if (e.repor) {this.repor();this.eventos.push('repor');return}
    dt=limitar(dt,0,.05)
    this.tempo+=dt
    this.golpe=max(0,this.golpe-dt)
    if (this.apoio>0) this.portao=min(1,this.portao+dt*1.2)
    if (!this.golpe && (e.golpe===0 || e.golpe===true)) this.atacar()
    // No tabuleiro a passada acompanha o bando. Shift mantém a corrida livre.
    this.mov.andar=this.mov.pos.z<TROCA.sobe && this.mov.pos.z>TROCA.desce ? 1.02 : 1.3
    const antes={...this.mov.pos}
    this.mov.passo(dt,e)
    this.deslizar(this.mov.pos,antes.x,antes.z)
    const n=Math.ceil(dt*60)
    for(let i=0;i<n;i++) this.bando(dt/n)
    if (this.apoio===3 && dist(this.mov.pos,FIM)<1.95) {
      this.terminada=true
      this.eventos.push('fim')
    }
  }
}

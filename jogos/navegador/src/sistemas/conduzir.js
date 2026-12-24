// O herói ao volante. A Frota (src/veiculos) decide como cada veículo anda;
// aqui só se entra, se sai e se leva a posição do veículo para a do herói.
export class Conducao{
  constructor(frota,noAr=()=>false){
    this.frota=frota
    this.noAr=noAr
    this.rumo=0
    this.velocidade=0
    this.camera={distancia:5,altura:2.4,avanco:1}
  }
  // A câmera de perseguição da asa serve também os veículos: lê estes campos.
  subida=0
  banco=0
  get ativo(){return !!this.frota?.ativo}
  get id(){return this.frota?.ativo?.id??null}
  get chao(){return this.id!=='nave'}
  get distancia(){return this.camera.distancia}
  get altura(){return this.camera.altura}
  // Veículo ao alcance da mão, a pé ou a nado.
  perto(m){
    if(!this.frota||this.ativo||m.galeria||m.emRecuo||m.agil.modo)return null
    const id=this.frota.perto(m.pos)
    return id?this.frota.veiculos.find(v=>v.id===id):null
  }
  // Kart e nave parados são sólidos. Quem já está dentro do círculo pode sair dele.
  ocupa(x,z,m){
    if(this.ativo)return false
    return this.frota.veiculos.some(v=>v.id!=='barco'&&Math.abs(m.pos.y-v.y)<1.2&&
      Math.hypot(x-v.x,z-v.z)<v.raio&&Math.hypot(m.pos.x-v.x,m.pos.z-v.z)>=v.raio)
  }
  entrar(m,camera){
    const v=this.perto(m)
    if(!v)return false
    this.frota.entrar(v.id)
    if(camera)this.camera=camera(v.id)
    m.nadando=false
    m.imersao=0
    m.saidaRocha=null
    m.plataforma=null
    m.saltoPendente=0
    this.levar(m)
    this.rumo=v.angulo
    return true
  }
  // Devolve false quando agora não há sítio seguro para pousar os pés.
  sair(m){
    const p=this.frota.sair()
    if(!p)return false
    this.colocar(m,p.x,p.y,p.z)
    m.angulo=p.angulo
    m.seguro={x:p.x,z:p.z}
    m.coyote=.12
    return true
  }
  passo(dt,m,e){
    this.frota.passo(dt,this.id==='nave'&&e.z>.1&&this.paredeAdiante()?{...e,segurarSalto:true}:e)
    m.tempo+=dt
    m.tabuleiros.passo(m.pos.x,m.pos.z,dt,false,0,0,m.tempo)
    this.levar(m)
    const v=this.frota.ativo,d=v.angulo-this.rumo
    this.rumo+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*5))
    this.velocidade=Math.abs(v.velocidade)
  }
  // Diante de rocha, casa ou árvore a nave sobe sozinha.
  paredeAdiante(){
    const {x,y,z,angulo,velocidade}=this.frota.ativo
    for(let d=1;d<3+velocidade*.55;d+=.8)
      for(const l of [-.75,0,.75])
        if(this.noAr(x+Math.sin(angulo)*d+Math.cos(angulo)*l,z+Math.cos(angulo)*d-Math.sin(angulo)*l,y-.3))return true
    return false
  }
  levar(m){
    const v=this.frota.ativo
    this.colocar(m,v.x,v.y,v.z)
    m.angulo=v.angulo
  }
  colocar(m,x,y,z){
    for(const p of [m.pos,m.fisica,m.publicada])Object.assign(p,{x,y,z})
    m.vx=m.vy=m.vz=m.velocidade=m.acelera=m.carga=0
    m.noChao=true
    m.derrapa=false
    m.fracaoSalto=1
    m.estado='parado'
  }
}

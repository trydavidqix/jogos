// Pescar: lança, espera, o peixe puxa, recolhe e dá XP. Não conhece a página:
// recebe a cana e o herói em cada chamada e devolve o que aconteceu.
export class Pesca {
  fase=null // null, 'lancar', 'esperar' ou 'puxar'
  tempo=0
  morde=0
  bonus=0
  lancar(cana){
    this.fase='lancar';this.tempo=this.bonus=0
    cana.soltar()
    return 'lancamento'
  }
  largar(cana){
    if(!this.fase) return
    this.fase=null
    cana.recolher()
  }
  // F durante a pesca: puxar na hora certa dá bónus, antes disso perde o peixe.
  puxar(cana){
    if(this.fase==='puxar'){this.bonus=40;this.tempo=Math.max(this.tempo,1.5);return null}
    if(this.fase==='esperar'){this.largar(cana);return 'fuga'}
    return null
  }
  // Devolve a força na linha (0..1) e, no passo em que o peixe sai, o XP ganho.
  passo(dt,cana,angulo,alcance,agua=0){
    if(!this.fase) return {forca:0,xp:0}
    this.tempo+=dt
    if(this.fase==='lancar'){
      if(this.tempo>.7 && cana.fase==='solta') cana.largar(angulo,alcance,agua)
      if(this.tempo>1.3){this.fase='esperar';this.tempo=0;this.morde=1.6+Math.random()*1.8}
      return {forca:0,xp:0}
    }
    if(this.fase==='esperar'){
      if(this.tempo>this.morde){this.fase='puxar';this.tempo=0;return {forca:.12,xp:0,evento:'mordida'}}
      return {forca:.12,xp:0}
    }
    if(this.tempo>2){
      const xp=20+this.bonus
      this.largar(cana)
      return {forca:0,xp,evento:'recompensa'}
    }
    return {forca:.75+.25*Math.sin(this.tempo*11),xp:0}
  }
}

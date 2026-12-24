// Tempo do contato medido a partir da pressão. Alcances em metros.
export const GOLPES=[
  {tecla:'J',nome:'Varredura',raio:5.7,abertura:-.31,tempo:.45,toque:.15,cor:0x87ffef},
  {tecla:'K',nome:'Laço de vento',raio:6.3,abertura:-1,tempo:.92,toque:.32,cor:0xffc258},
  {tecla:'L',nome:'Linha de luz',raio:13,abertura:.78,tempo:.74,toque:.23,cor:0xc2ff5b},
  {tecla:'I',nome:'Mil flores',raio:23,abertura:-1,tempo:2.22,toque:1.26,cor:0xff7ca9}
]
export const ESPECIAL=3
export const CARGA=80
export const emFoco=g=>g?.id===ESPECIAL&&g.t<GOLPES[ESPECIAL].toque-.06
export function atinge(g,dx,dz){
  const golpe=GOLPES[g.id],d=Math.hypot(dx,dz)
  return d<=golpe.raio&&(d<=1.55||dx*Math.sin(g.rumo)+dz*Math.cos(g.rumo)>=d*golpe.abertura)
}

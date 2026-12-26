// Valdora • a rua atravessa a praça de sul para norte. Unidade em metros.
export const INICIO = { x: 0, y: 0, z: 24, rumo: Math.PI }
export const ENTRADA = { x: 0, z: 27 }
export const MIRA = { x: -1.85, z: 16 }
export const SINO = { id: 'sino', x: 0, z: 8 }
export const BANCA = { id: 'banca', x: -2.35, z: -9 }
export const GRADE = { x: 0, z: -13 }
export const ARENA = { id: 'cavaleiro', x: 0, z: -22 }
export const ARCO = { id: 'arco', x: 0, z: -31 }
export const BOTAS = { x: 1.65, z: -26 }
export const CASAS = [-1,1].flatMap(l => [23,15,7,-1,-9,-18,-26].map((z,i) =>
  ({ x:l*(i<2?9.8:13.6), z, rumo:-l*Math.PI/2, lado:l })))
export const BANCAS = [-1,1].flatMap(l => [21,15,6,0,-6].map((z,i) =>
  ({ x:l*(i<2?5:9), z, rumo:-l*Math.PI/2 })))
export const PASSO = 2.24
export const N = 5
export const LARGADA = 22
export const CENOURAS = [15,6,13]
export const ROTA = [9,12,19,12] // o rival também só anda em L
export const casa = i => ({x: (i%N-2)*PASSO, z: (Math.floor(i/N)-2)*PASSO})
export function destinos(i) {
  const x = i%N, z = Math.floor(i/N), lista = []
  for (let k=0;k<N*N;k++) if (Math.abs(k%N-x)*Math.abs(Math.floor(k/N)-z)===2) lista.push(k)
  return lista
}
export const PELOS = [0xe98935,0x8586a0,0xf5dfb1,0x704445,0xed9b70,0x526576,0xb87a43]
export const CAIXAS = [
  {colunas:3, linhas:2, tamanhos:[3,3]},
  {colunas:4, linhas:3, tamanhos:[3,4,3,2]},
  {colunas:5, linhas:4, tamanhos:[4,3,4,2,2,3,2]}
]
export const piso = () => 0
export const perto = (a,b,r=2.65) => Math.hypot(a.x-b.x,a.z-b.z)<=r
export function livre(x,z,feitos) {
  if (z>26 || z< -31.4 || Math.abs(x)>(z>10?3.35:z< -14?8:7)) return false
  if ((Math.abs(z-GRADE.z)<1.6 || z< -29.8) && Math.abs(x)>2.35) return false
  if (Math.abs(z-8)<.58 && x>3 && x<3.96) return false
  if (z< -8.65 && z> -11.2 && x< -1.35 && x> -5.4) return false
  if (!feitos.has('sino') && z<7 || !feitos.has('grade') && z< -11.45) return false
  if (perto({x,z},MIRA,.7) || perto({x,z},BANCA,1.45)) return false
  return true
}

# Casa do Porto das Velas: contrato
Página própria `casa.html`. A casa é o checkpoint da ilha: guardar as coisas, cozinhar, melhorar armas e descansar. Depois de aprovada, cada ilha terá a sua, com o mesmo código e outro aspeto.

## Donos
| Quem | Ficheiros |
|---|---|
| Antigravity | `src/casa/pecas.js`, `src/casa/pecas/`, `src/casa/paineis.js`, `paineis.css` |
| Claude | tudo o resto de `src/casa/`, `casa.html`, `public/casa/`, `ferramentas/casa/`, `testes/casa-*.test.js` |
| Codex | valida no fim |

## A casa (`public/casa/casa.glb`)
Modelo pronto, pintado à mão, com a luz já na textura (material sem luz, `MeshBasicMaterial` com `alphaTest`). Unidades do ficheiro × **0,11** = metros (`ESCALA`). Y para cima, frente virada para **-z**. A malha `Object_6` é um céu pintado: esconder. A água do modelo é pintada: o mar do jogo fica à volta, com o nível em y = 5 do ficheiro.

Medidas em unidades do ficheiro (multiplicar por 0,11):
- Escada da frente: x 14 a 30, de z -104 (y 6, areia) a z -72 (y 26).
- Alpendre: x 0 a 55, z -72 a -26, y 27. Porta: x 20 a 34, z -25, livre até y 54.
- Sala: x 9 a 42, z -25 a 13, chão y 26, teto y 54. Não há cama no modelo: a rede de dormir é nossa (`fora.js`). São 3,6 × 4,2 m.
- Deck de trás: x -52 a 54, z 34 a 82, y 28 a 31. Tem três lagostas grandes à mesa.
- Alturas do chão: areia da frente 6 a 8, monte à volta 8 a 12, água abaixo de 5.

Outros modelos em `public/casa/`, todos com escalas de origem diferentes: medir com `Box3` ao carregar e ajustar à altura pedida.
| Ficheiro | Altura final | Lugar |
|---|---:|---|
| `bau.glb` (nó `Top_01...` é a tampa) | 0,55 m | sala, encostado à parede |
| `bancada.glb` | 1,7 m | alpendre, encostada à parede da casa, sem tapar a porta |
| `fogao.glb`, `panela.glb` | 1,3 / 0,3 m | deck de trás, ao lado da mesa das lagostas |
| `frutas.glb` (15 frutas, um nó cada), `carne.glb` | 0,12 a 0,3 m | comida para apanhar e na mesa |
| `utensilios.glb` (27 nós), `vaso.glb` | tamanho natural | prateleira, alpendre e corrimões |
| `bau-aberto.glb` | 0,55 m | reserva, se o outro não servir |

## API das peças (Antigravity)
```js
export const ESCALA = .11
export async function carregarPecas(T, GLTFLoader, base = '/casa/') // Promise<pecas>
pecas = {
  grupo,                        // tudo em metros, já na posição final
  colisores,                    // [{x,z,r,y0,y1}] ou caixas [{x0,x1,z0,z1,y0,y1}]
  pontos: { bau, cama, bancada, fogao, porta }, // {x,y,z,rumo}: onde o menino fica, virado para o objeto
  luzes,                        // [{x,y,z,cor,alcance,forca}]
  itens: { criar(tipo) },       // Object3D pequeno e novo para apanhar no chão
  atualizar(t, dt, estado),     // estado: {bauAberto 0..1, cozinhando 0..1, melhorando 0..1, noite 0..1}
  liberar(),
}
```
Tipos de item: `maca, banana, melancia, abacaxi, coco, peixe, carne, tempero, concha, madeira`. Se faltar uma fruta no pacote, usar a mais parecida e dizer qual.

## Regras
- `localStorage['mochila-v1']`: `{v:1, mochila:{tipo:n}, bau:{tipo:n}, casa:{ilha, visitas}, receitas:[ids]}`. Peixes e conchas de melhoria continuam a ser os de `armas-v1` (`InventarioArmas`): não criar uma segunda contagem.
- Comer só dá coisas boas e curtas. Não há fome nem castigo.
- Dados estragados ou gravação bloqueada nunca param o jogo.
- O chão vem medido da malha: `ferramentas/casa/chao.mjs` gera `public/casa/chao.bin`, lido por `plano.js`. Frestas entre tábuas são tapadas ao carregar.
- A andar não se cai do deck; para descer dali, salta-se.
- Dentro da sala a câmara olha da porta (`verSala` em `pagina.js`): atrás do menino não cabe.

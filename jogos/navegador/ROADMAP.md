# Roadmap do jogo completo

Retrato de 25 de dezembro de 2026. **O jogo está a 93%.**

Só conta como feito o que o David já aprovou e está em `main`. Cada parte tem um peso, que é uma estimativa do trabalho que dá; dentro da parte, todos os itens valem o mesmo. O app de iPhone e iPad fica fora da conta. As referências estão no `PLANO.md`, secções 10 a 12.

| Parte | Peso | Feito | |
|---|---:|---:|---|
| História, fase por fase | 40 | 13 de 14 • **93%** | █████████░ |
| Menino: corpo, roupas e movimento | 10 | 5 de 5 • **100%** | ██████████ |
| Mapa aberto | 12 | 7 de 7 • **100%** | ██████████ |
| Minijogos extra | 8 | 5 de 5 • **100%** | ██████████ |
| Coletar, casa e checkpoint | 10 | 6 de 6 • **100%** | ██████████ |
| Animais | 8 | 6 de 6 • **100%** | ██████████ |
| Cenários que mudam de estilo | 4 | 1 de 2 • **50%** | █████░░░░░ |
| Juntar e acabar | 8 | 4 de 7 • **57%** | ██████░░░░ |

## O que está feito e o que falta

### História, fase por fase • 93%
- [x] Fase 1: Porto das Velas
- [x] Fase 2: Bosque de Âmbar
- [x] Fase 3: Catedral de Nácar
- [x] Fase 4: Alto do Moinho e Enseada da Lua
- [x] Fase 5: Forte da Ressaca
- [x] Fase 6: Reino de Valdora
- [x] Fase 7: Floresta dos Antigos
- [x] Fase 8: Coração Vulcânico
- [x] Fase 9: Cordilheira de Cristal
- [x] Fase 10: Arquipélago Celestial
- [x] Fase 11: Deserto dos Ecos
- [x] Fase 12: Abismo Esquecido
- [x] Final no Porto (`final.html`)
- [ ] Cena final em vídeo

### Menino: corpo, roupas e movimento • 100%
- [x] Quatro idades
- [x] Quatro roupas
- [x] Correr, deslizar, escalar, nadar
- [x] Treze tipos de arma
- [x] Movimento mais humano: calcanhar e ponta do pé, último passo ao parar, peso numa perna quando quieto

### Mapa aberto • 100%
- [x] Oito ilhas no visual pintado
- [x] Chefes e inimigos
- [x] Noite com lobos
- [x] Kart, barco e nave
- [x] História e missões secundárias
- [x] Voo rasante no mapa, como falcão
- [x] Formas de animal no mapa: urso, raposa, golfinho e falcão, com 12 marcas (Tab)

### Minijogos extra • 100%
- [x] Batalha contra multidões
- [x] Mar Aberto com barco à vela e quatro pescas (`mar.html`)
- [x] Luta de legumes (`luta.html`)
- [x] A Minha Ilha: O Reino, com recursos, ajudantes, melhorias e terrenos por bioma (`reino.html`)
- [x] A Minha Ilha: criador de mapas (`ilha.html`)

### Coletar, casa e checkpoint • 100%
- [x] Melhorar armas com peixes, conchas e peças de chefe
- [x] Cada fase guarda onde parou
- [x] Mochila única para todas as fases (tecla B, três itens opcionais por fase, um deles escondido)
- [x] Comida: apanhar, cozinhar e comer
- [x] Casa em cada ilha, que serve de checkpoint (8 de 8; `casa.html?ilha=<id>`)
- [x] Baú para guardar as coisas

### Animais • 100%
- [x] Jogar como urso, golfinho, raposa e falcão
- [x] Ver pelos olhos da formiga
- [x] Montar animais e dragões (`montarias.html`)
- [x] Nadar com a arraia e a baleia (`montarias.html`)
- [x] Olhos de bicho em várias fases: abelha, esquilo e peixe (`olhos.html`)
- [x] Bichos que brincam, rolam e descansam (oásis da fase 11)

### Cenários que mudam de estilo • 100%
- [x] Quadros que se atravessam e mudam o mundo (fase 12)
- [x] Caminho de Brinquedo entre as fases 6 e 7: a câmera sobe e o caminho vira um mapa de brinquedo (`brinquedo.html`)

### Juntar e acabar • 57%
- [x] Ritmo, ajuda e modo calmo nas fases 1 a 9
- [x] Ligar as fases num só jogo, com ilha-maquete para escolher (`jogo.html`)
- [x] Uma gravação comum a tudo, com cópia em arquivo
- [x] Ouvir e acertar os sons (`sons.html`, aprovados em 25/12/2026)
- [ ] Medir a fluidez de todas as fases
- [x] Rever os créditos dos modelos (25/12/2026)
- [ ] Jogar do começo ao fim com a criança

## Ordem proposta
A casa vem antes da fase 11 para as fases que faltam já nascerem com ela.

1. **Fechar o que está aberto.** Feito: luta de legumes aprovada e crédito do modelo de Brasa em `CREDITOS.md`.
2. **Casa, mochila, comida e baú.** Primeiro uma casa no Porto das Velas; depois de aprovada, uma por ilha, cada uma com o seu aspeto.
3. **Montar animais.** Feito: 18 montarias. Os bichos que brincam, rolam e descansam vivem no oásis da fase 11.
4. **Fase 11, Deserto dos Ecos.** Feita e aprovada. Caça ao tornado, já com casa e montaria.
5. **Fase 12, Abismo Esquecido.** Feita e aprovada. Corrida a giz e quadros que se atravessam: em cada um, o mundo muda de estilo.
6. **Final no Porto.** Feito e aprovado. Oito lanternas, a última linha e a vez de voltar.
7. **Um jogo só.** Feito e aprovado, com botão de volta no mapa aberto e em Virar bicho. Ilha-maquete para escolher a fase, gravação comum e passagem de uma fase à outra.
8. **Olhos de bicho.** Feito e aprovado: abelha no Bosque de Âmbar, esquilo na Floresta dos Antigos, peixe na Catedral de Nácar. O voo rasante e as formas de animal no mapa também feitos e aprovados.
9. **Movimento mais humano.** Feito e aprovado: andar, correr, parar e ficar quieto.
10. **A Minha Ilha.** Criador de mapas feito e aprovado: um clique põe uma casa, segurar faz uma torre, com 12 peças secretas, 8 vizinhos e recados a pé. O Reino (`reino.html`) também feito e aprovado: seis terras com adivinhas e segredos, ajudantes, melhorias e o Grande Farol.
11. **Acabamento.** Fluidez, créditos e jogo completo com a criança.
12. **Cena final em vídeo.** Fica por último.

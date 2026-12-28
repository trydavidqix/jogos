<div align="center">

<img src="docs/imagens/capa.webp" alt="O herói de cartola no Porto das Velas, diante das pontes e cachoeiras" width="100%">

# O Segredo das Oito Ilhas

**Uma aventura 3D para PC no navegador. Um menino pescador e uma raposa exploram o Mar de Âmbar para desvendar o segredo das oito ilhas.**

[![Navegador](https://github.com/trydavidqix/jogos/actions/workflows/navegador.yml/badge.svg)](https://github.com/trydavidqix/jogos/actions/workflows/navegador.yml)
![Three.js](https://img.shields.io/badge/Three.js-0.188-1f8a83)
![Vite](https://img.shields.io/badge/Vite-8-1f8a83)
![PC](https://img.shields.io/badge/PC-navegador-1f8a83)

[Jogar](#jogar) · [Controles](#controles) · [O herói](#o-herói) · [Organização](#organização) · [Créditos](CREDITOS.md)

</div>

> **Looking for our current game?** *Tide Compass* (Bússola das Marés) is open to contributors at [trydavidqix/tide-compass](https://github.com/trydavidqix/tide-compass).

> Projeto pessoal, em desenvolvimento, sem fins comerciais. Parte dos sons: [elevenlabs.io](https://elevenlabs.io). Os modelos e sons de terceiros mantêm as suas licenças, listadas nos [créditos](CREDITOS.md): não os reutilize fora do jogo.

## Jogar

Precisa de [Node.js 26](https://nodejs.org).

```powershell
cd jogos/navegador
npm ci
npm run dev
```

| Página | Endereço | O que tem |
|---|---|---|
| **Mapa** | http://localhost:5180/mundo.html | O jogo: ilhas, mar, voo e pesca |
| Fase 1 | http://localhost:5180/fase1.html | Porto das Velas |
| Fase 2 | http://localhost:5180/fase2.html | Bosque de Âmbar |
| Fase 3 | http://localhost:5180/fase3.html | Catedral de Nácar |
| Fase 4 | http://localhost:5180/fase4.html | Alto do Moinho |
| Fase 5 | http://localhost:5180/fase5.html | Forte da Ressaca |
| Fase 6 | http://localhost:5180/fase6.html | Reino de Valdora |
| Fase 7 | http://localhost:5180/fase7.html | Floresta dos Antigos |
| Fase 8 | http://localhost:5180/fase8.html | Coração Vulcânico |
| Fase 9 | http://localhost:5180/fase9.html | Cordilheira de Cristal |
| Fase 10 | http://localhost:5180/fase10.html | Arquipélago Celestial |
| Fase 11 | http://localhost:5180/fase11.html | Deserto dos Ecos |
| Fase 12 | http://localhost:5180/fase12.html | Abismo Esquecido |
| Herói | http://localhost:5180/ | O personagem de perto, com roupas e idades |
| Veículos | http://localhost:5180/veiculos.html | O kart de dois lugares, na pista de teste |

## Controles

| Tecla | A pé | Voando |
|---|---|---|
| <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> | Andar | Subir, descer e virar |
| <kbd>Shift</kbd> | Correr | Frear e pousar |
| <kbd>Espaço</kbd> | Pular | Impulso |
| <kbd>G</kbd> | Voar | |
| <kbd>Q</kbd> | Mergulhar | |
| <kbd>F</kbd> | Interagir | |
| <kbd>M</kbd> | Mapa | Mapa |
| <kbd>T</kbd> / <kbd>C</kbd> | Estação / clima | |
| <kbd>B</kbd> | Campanha | |
| <kbd>H</kbd> | Esconder a ajuda | |

## O herói

Ele tem quatro idades: 3, 7, 12 e 17 anos. O jogo começa aos 7, com cinco roupas para escolher, e ele cresce com a experiência.

<img src="docs/imagens/roupas.webp" alt="As cinco roupas do herói: pescador, circo, explorador, treinador e palhaço" width="100%">

<table>
<tr>
<td width="50%"><img src="docs/imagens/voo.webp" alt="O herói de asa-delta sobre o farol e as montanhas"></td>
<td width="50%"><img src="docs/imagens/kart.webp" alt="O kart de dois lugares na linha de largada"></td>
</tr>
<tr>
<td align="center"><b>Voo</b> sobre as ilhas do Mar de Âmbar</td>
<td align="center"><b>Kart</b> para dois jogadores, ainda fora do mapa</td>
</tr>
</table>

## Organização

```text
jogos/
  navegador/        o jogo
    src/            código: heroi, companheiro, mapa, campanha, fauna, sistemas, visual, veiculos
    public/         assets: heroi, bichos, mapa, veiculos, audio
    testes/         testes automáticos
    ferramentas/    scripts que geram o herói e os veículos
  base3d/           modelo Godot, em pausa
  ilhas-do-sopro/   jogo Godot, em pausa
ferramentas/        scripts de apoio
docs/imagens/       imagens deste README
```

Um ramo por área. Tudo chega ao `main` por pull request, com os testes passando.

| Ramo | Área |
|---|---|
| `main` | A versão junta, pronta para jogar |
| `claude` | Personagem e integração |
| `codex` | Cenário e mapa |
| `bussola-das-mares` | Bússola das Marés, o jogo atual (Godot) |
| `antigravity` | Veículos |

| Documento | Para quê |
|---|---|
| [AGENTS.md](AGENTS.md) | Regras, arquitetura e limites de peso |
| [CONTRATO.md](jogos/navegador/CONTRATO.md) | Quem cuida de cada arquivo |
| [WORKFLOW.md](WORKFLOW.md) | Passo a passo de cada tarefa |
| [CREDITOS.md](CREDITOS.md) | Fontes e licenças |

## Testar

```powershell
cd jogos/navegador
npm test
npm run build
```

## Licença

O **código** escrito para este projeto está sob a [licença MIT](LICENSE): `src`, `testes`, `ferramentas` e `scripts`, em cada jogo e na raiz.

A MIT **não** cobre:

- **O herói, a história e as imagens** (`public/heroi`, `HISTORIA.md`, `docs/imagens`): todos os direitos reservados.
- **Modelos, texturas e sons** (`public`, `arte`, `sons`): cada um segue a licença indicada nos [créditos](CREDITOS.md). Sem licença indicada, todos os direitos reservados.
- **Skills de terceiros** (`.claude/skills`, `.agents/skills`): mantêm as licenças dos seus autores, indicadas nos [créditos](CREDITOS.md).

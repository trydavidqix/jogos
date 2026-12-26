# Plano: o que fazer depois da live

Anotado em 2026-12-23, a pedido do David. Riscar ao terminar. Fortnite é só inspiração: nada copiado (modelos, texturas, animações, sons, nomes).

## 1. Conferir o que já está pronto (primeiro)
- [x] Abrir as três páginas (herói, mapa, veículos) com as pastas novas: nada em falta, sem erros na consola.
- [x] Inimigos vistos em ação nas fases 3, 5, 6, 7 e 8 em 2026-12-24. Corrigidos: vespa de costas, serpe e dragão baixos, patas do cervo enterradas e queda de quem não a tinha. Aprovado pelo David.
- [x] Medir quadros por segundo: 81 a 158 em 2026-12-24.
- [x] Mandar imagens ao David: raposa, Brasa, inimigos, veículos. Com o "Aprovado", juntar o PR 11 em `main` e atualizar os quatro ramos.

## 2. Baixar os 103 modelos de uma vez (cerca de 906 MB)
- [x] Baixados em 2026-12-24: números 1 a 67 e armas 68 a 103, com `python ferramentas/baixa-modelos.py`. Baixar, conferir e guardar em `_downloads/modelos` por pasta (lista em `LISTA.md`). Limpar os Downloads.
- [ ] Reduzir com `ferramentas/reduz-modelo.mjs` e pôr no jogo por região, dentro dos tetos do `AGENTS.md`. Registar em `CREDITOS.md`.

## 3. Movimento no estilo Fortnite
Já existe: andar, correr, salto alto ou baixo conforme se segura, planar (G), nadar à superfície e mergulhar (Q). Salto duplo e arrancada existem só na fase do Forte (`campanha/forte.js`): aproveitar no mapa todo.

| Movimento | Tecla proposta | Como deve sentir-se |
|---|---|---|
| Correr | W A S D | Passa a ser o normal; resposta imediata, curva fechada |
| Arrancada | Shift | Bem mais rápida, gasta uma barra de fôlego que volta sozinha; a câmara abre |
| Deslizar | C, a correr | Baixa e escorrega; mais longe a descer; salto a meio guarda a velocidade |
| Escalar beirada | Espaço contra a beira | Agarra e sobe sozinho até à altura da cabeça mais um braço |
| Saltar obstáculo | Correr contra ele | Passa por cima de muros e troncos baixos sem parar |
| Rolar na queda | Shift ao aterrar | Queda alta não trava; sai a correr |
| Impulso na parede | Espaço no ar, junto à parede | Um salto extra para longe da parede |
| Nadar depressa | Shift na água | Braçada forte, gasta fôlego |
| Salto de golfinho | Espaço a nadar depressa | Sai da água, faz arco e volta a entrar |
| Sair da água | Espaço na margem | Sobe para a margem ou o cais num só gesto |

- [x] Primeiro grupo feito em 2026-12-24 e aprovado pelo David: correr é o normal, arrancada (Shift), deslizar (C), rolar na queda alta com Shift, pó nos pés e barra de fôlego. Clima passou para V. Código em `src/heroi/agil.js` e `pose-agil.js`.
- [x] Alcance do salto na idade 2: 2,35 m a correr e 3,36 m com arrancada.
- [x] Segundo grupo feito e aprovado pelo David em 2026-12-24: escalar beiradas (saltar e segurar Espaço contra a parede), passar por cima de pedras e muros baixos a correr, braçada forte (Shift na água), salto de golfinho (Shift + Espaço à tona) e subir da água para a margem alta.
- [x] Movimento nas ilhas completo com o impulso na parede. No ar, aperte Espaço de novo junto à pedra. A beirada tem prioridade e cada face dá um impulso até o pouso. As rotas e o templo mantêm os próprios saltos.
- [x] Animações nas quatro idades, com e sem cana. A pose de apoio e saída usa os ossos dos modelos existentes.
- [x] A câmera abre na arrancada, baixa ao deslizar e amortece o pouso de quedas altas. Respeita a preferência por movimento reduzido. O impulso reutiliza o pó dos pés e o som de salto.
- [x] Barra de fôlego pequena, visível enquanto se gasta e até se recuperar.

Cuidados:
- Não usar Ctrl para deslizar: Ctrl+W fecha o separador do navegador. A tecla C hoje muda o clima: passar o clima para outra tecla.
- Os saltos do mapa foram medidos com a velocidade atual. A velocidade nova não pode saltar por cima de fases inteiras: medir nas 4 idades e ajustar plataformas.
- `Movimento` e `Travessia` servem o mapa, o templo, o Forte e a bancada: testar todos. Manter `mover` e `atualizarSalto`.
- Comando: arrancada no analógico esquerdo, deslizar no B.

## 4. Visual pintado e colorido
Provas em `_downloads/estilo` (texturas e simulação de cor).
- [x] Texturas pintadas: relva, terra, rocha, madeira, areia e casca. Corrigir as pedrinhas cortadas da terra.
- [x] Água: turquesa no raso, azul no fundo, espuma branca limpa na margem, brilhos desenhados, salpicos e rasto ao nadar; debaixo de água mais claro.
- [x] Relva em tufos largos da cor do chão; copas das árvores cheias.
- [x] Luz: sol quente, sombra azulada, céu limpo; tirar as bordas escuras e a névoa cinzenta.
- [x] Porto das Velas aprovado pelo David em 2026-12-24 (ramo codex).
- [x] Levar o mesmo estilo às outras ilhas, com cor própria em cada uma. Aprovado pelo David em 2026-12-24.

## 5. Armas de pescador
Ideias do arpão, da lança e das iscas: Axa. Modelos 68 a 103 em `_downloads/modelos/LISTA.md` (imagem `selecao-armas.jpg`), a baixar com os outros.
Hoje só existe a cana, e o ataque da campanha acerta sozinho no inimigo mais perto.

| Arma | Como se usa | Nível 1 → 2 → 3 |
|---|---|---|
| Cana | Chicotada e puxão; é a principal | Bambu → carreto → a lendária, feita por nós |
| Arpão | Atira, prende e puxa o inimigo ou o herói | De mão → de mergulho → de pressão |
| Lança | Estocada longa, também se atira | Simples → de ferro → de cristal |
| Tridente | Três pontas; onda de água no golpe forte | Ferro → dourado |
| Rede | Prende inimigos pequenos por uns segundos | Pequena → grande, apanha vários |
| Âncora | Lenta e pesada, atordoa e parte pedras | Enferrujada → com corrente, gira à volta |
| Estilingue | Tiro rápido de longe | Madeira → reforçado, três tiros |
| Bolhas | Prende o inimigo numa bolha que flutua | Uma → várias |
| Lança-água | Empurra e apaga fogo | Pistola → canhão |
| Baiacu-bomba | Atira, incha e rebenta | Pequeno → grande |
| Remo, espada, escudo | Golpe rápido e defesa | Variações de aspeto |
| Gancho | Sobe a sítios altos e atravessa buracos | Um só |

Iscas (trocam o efeito da cana e do arpão, e o peixe que aparece):
- Minhoca: comum. Colher: brilha e atrai inimigos. Peixinho: mais dano.
- Articulada: nada sozinha em ziguezague e distrai o inimigo. Não há modelo livre bom: cortar uma isca em três partes e animar no Blender.
- Fogo, gelo, raio e veneno: a mesma isca com cor e efeito próprios.

Melhorias:
- Cada arma sobe com peixes, conchas e peças dos chefes, na bancada da caixa de pesca. Muda dano, alcance ou efeito, e também o aspeto.
- Três armas de cada vez: teclas 1, 2 e 3 ou a roda do rato; clique ataca, segurar dá o golpe forte.
- Sem sangue: os inimigos rebentam em água e bolhas.
- [x] Primeiro grupo: cana, arpão, lança e quatro iscas. Modelos aprovados pelo David em 2026-12-24; regras e campo de treino em `armas.html` (ramo antigravity). 
- [x] Sete armas ligadas ao herói, com golpes nas 4 idades, e aos inimigos da campanha (`src/sistemas/armas.js`, `pose-arma.js`, `arma-na-mao.js`). Aprovado pelo David em 2026-12-24.
- [x] Segundo e terceiro grupos: 13 tipos de arma e iscas de fogo, gelo, raio e veneno. Aprovado pelo David em 2026-12-24.
- [x] Peso: uma arma carregada de cada vez, até 5 mil triângulos e textura de 1024.

## 6. Depois
- [x] História [A raposa que pescou um menino](HISTORIA.md) aprovada pelo David em 24/12/2026. Etapa 1, A aposta, no jogo e aprovada em 24/12/2026. Etapa 2, A folha (diário com o bilhete), no jogo e aprovada em 24/12/2026. Etapa 3, Oito nós (conversas dos chefes e recibo da Mira), no jogo em 24/12/2026. Etapa 4, O verso e a volta (revelação e final), no jogo e aprovada em 24/12/2026. Etapa 5, Os desvios (doze missões secundárias, lendas e página das lembranças em M e L), no jogo e aprovada em 24/12/2026. Etapa 6, revisão, sons da história e página das sessões (`revisao.html`), aprovada em 24/12/2026. Falta jogar com a criança, seguindo `REVISAO.md`, e ouvir a mistura dos sons.
- [x] Noite, com seis lobos só de noite. Feito em 2026-12-24. Aprovado pelo David.
- [x] Casas, forjas, aqueduto, naufrágio e animais do mar. Aprovado pelo David em 2026-12-24.
- [x] Seis argolas no mapa para o gancho puxar o herói. Feito em 2026-12-24. Aprovado pelo David.
- [x] Kart, barco e nave no mapa. Feito em 2026-12-24. Aprovado pelo David. O vagonete ficou só em `veiculos.html`: nenhuma ilha tem espaço para o trilho.
- [x] Sons das armas, dos movimentos novos e dos veículos (`ferramentas/sons.py`). Aprovado pelo David em 2026-12-24.
- [x] Som contínuo do kart, barco e nave no mapa, e do vagonete em `veiculos.html` (`src/veiculos/motores.js`). Aprovado pelo David em 2026-12-24.

## 7. Dois amigos, cinco formas
Pedido do David em 2026-12-24. Inspiração: a troca de formas de Split Fiction e as habilidades diferentes por jogador de It Takes Two. Personagens, salas e regras são nossos.

O menino e a raposa atravessam salas juntos. Cada forma abre um caminho que as outras não abrem.

| Quem | Forma | Só ela consegue |
|---|---|---|
| Menino | Menino | Mexer em alavancas e manivelas; subir escadas |
| Menino | Urso | Empurrar pedras, segurar portões pesados, partir muros rachados |
| Menino | Golfinho | Nadar por túneis debaixo de água |
| Raposa | Raposa | Passar em tocas baixas, cavar terra fofa |
| Raposa | Falcão | Voar curto, subir em correntes de ar, soprar velas com as asas |

- A um jogador, Tab troca de boneco; quem fica continua a fazer o que estava a fazer. A dois, cada um controla o seu, no mesmo teclado ou com comando.
- Mudar de forma é livre e rápido, menos onde a nova forma não cabe.
- Cair não castiga: volta-se logo ao último lugar seguro.
- [x] Primeira fase, com seis salas, em página própria (`animais.html`). Entrou na versão principal em 2026-12-24, a pedido do David.
- [ ] Levar ao mapa e à história, depois de o David jogar e aprovar.

## 8. Fase 1 no novo nível visual
Pedido do David em 2026-12-24: chegar ao nível de imagem do CRITTERZ com arte nossa ou CC0. Página própria, `fase1.html`.
- [x] Do Porto ao Jardim das Marés: aldeia, pedras do riacho, raízes, cristal, mirante e voo pelas argolas até à praça. Aprovada pelo David em 2026-12-24. É o padrão visual a repetir.
- [x] Ouvir os sons da fase na página montada.
- [ ] Mais folhagem nas paredes das cabanas e mais objetos perto da câmera.

## 9. O jogo todo no nível da fase 1
Decisão do David em 2026-12-24: fazer o jogo inteiro assim, **fase por fase**. A seguinte só começa depois de ele aprovar a anterior. Antes de mostrar: jogar do começo ao fim, comparar em imagem com a fase 1 e testar.
Ordem proposta, pela `HISTORIA.md`:
- [x] 1. Porto das Velas e Jardim das Marés.
- [x] 2. Bosque de Âmbar e Gruta das Correntes. Aprovada pelo David em 2026-12-24.
- [x] 3. Catedral de Nácar, Fenda das Medusas e Santuário da Guardiã (debaixo de água). Aprovada pelo David em 2026-12-24.
- [x] 4. Alto do Moinho, cozinha do moinho (avião de corda) e Enseada da Lua (canais, farol): `fase4.html`. Aprovada pelo David em 2026-12-24.
- [x] 5. Forte da Ressaca (vila do cais, fuga do polvo gigante, torre do Tenaz): `fase5.html`. Aprovada pelo David em 2026-12-24.
- [x] 6. Reino de Valdora (feira, tabuleiro vivo, gatos da Mira, cavaleiro de bronze): `fase6.html`. Aprovada pelo David em 2026-12-24. A luta de legumes (`luta.html`) foi aprovada em 2026-12-25.
- [x] 7. Floresta dos Antigos (furgão de corda, olhos de formiga, modo batalha, enigmas, conforto e ritmo): `fase7.html`. Aprovada pelo David em 2026-12-24. O conforto já está nas fases 1 a 9 (o da fase 6 aprovado em 2026-12-24).
- [x] 8. Coração Vulcânico (válvula, corrida de carrinhos, enigmas, besouros, Brasa): `fase8.html`. Aprovada pelo David em 2026-12-24.
- [x] 9. Cordilheira de Cristal (trotinete em miniatura, helicóptero, sinos e braseiro, ponte de gelo, flocos, Lobo da geada): `fase9.html`. Aprovada pelo David em 2026-12-24.
- [x] 10 a 12. Arquipélago Celestial, Deserto dos Ecos e Abismo Esquecido: `fase10.html`, `fase11.html` e `fase12.html`. Aprovadas pelo David em 2026-12-24 e 2026-12-25.
- [x] Final no Porto (oito lanternas, ondas do cais, farol, linhas dos guardiões, convite à raposa e festa): `final.html`. Aprovado pelo David em 2026-12-25.

## 10. As 14 brincadeiras que o David escolheu
Pedido de 2026-12-24: todo este material dentro do jogo, dividido pelas fases. Cada fase ganha uma brincadeira forte, com regra, arte, sons e nomes nossos. Os posts são inspiração: nenhum ficheiro, personagem, marca ou código deles entra sem licença que o permita.

| Fase | Brincadeira no nosso mundo | De onde vem a ideia |
|---|---|---|
| 2. Bosque de Âmbar | Acender o cristal faz a floresta brotar numa onda de flores à volta do menino | [magia da floresta](https://x.com/andrew_dizenzo/status/2135822304135516455) |
| 3. Santuário da Guardiã | Lavar com jato de água os mosaicos cobertos de lodo; o desenho limpo conta a história e abre a porta | [lavagem a jato](https://x.com/8x8x8_x/status/2136039681464672581) |
| 4a. Alto do Moinho | Aviãozinho de corda dentro da cozinha do moinho, a proteger um trenzinho | [avião na cozinha](https://x.com/itsfazley/status/2135948587766890953) |
| 4b. Enseada da Lua | Cavar canais na areia para levar a água até ao farol; por onde passa, a praia floresce | [canais na areia](https://x.com/wherewatergoes/status/2135791980697293127) |
| 5. Forte da Ressaca | Fuga a correr pelo cais e pelos navios, com o polvo gigante atrás | [corrida do Kraken](https://x.com/VolcanicQT/status/2135908596668039212) |
| 6a. Valdora, a feira | Tabuleiro vivo: saltar como o cavalo do xadrez, juntar cenouras e empurrar o rival | [tabuleiro de cavalos](https://x.com/threejs/status/2135897769172955434) |
| 6b. Valdora, a banca da Mira | Arrumar gatos compridos numa caixa sem sobrar espaço, e fazer festas neles | [gatos na caixa](https://x.com/zuohai/status/2135733413290086516) |
| 7a. Floresta dos Antigos | Furgão de corda do correio: lama, chuva e peso da carga mudam a condução | [entregas em miniatura](https://x.com/fuzzwaa/status/2135855222354546728) |
| 7b. Floresta dos Antigos | Ver o mundo pelos olhos de uma formiga, entre a relva e as gotas | [olhos de formiga](https://x.com/Jeremybtc/status/2135816896213864585) |
| 8. Coração Vulcânico | Corrida de carrinhos na bancada da forja, com rampas de ferramentas | [corrida de miniaturas](https://x.com/threejs/status/2135894179083587661) |
| 9. Cordilheira de Cristal | O menino minúsculo numa trotinete, da cabana do batedor ao quintal com neve; o helicóptero de brinquedo vem buscar | [uma polegada de altura](https://x.com/j_h_h_3/status/2135912569659621801) |
| 10. Arquipélago Celestial | Equilibrar-se numa roda por pontes estreitas acima das nuvens, contra o relógio | [roda nas nuvens](https://x.com/offxaii/status/2136036908019147244) |
| 11. Deserto dos Ecos (**feita e aprovada em 2026-12-24**) | Caça à tempestade: ganha quem chega mais perto do tornado sem ser levado | [caça ao tornado](https://x.com/Pixel369/status/2135591660533002438) |
| 12. Abismo Esquecido (**feita e aprovada em 2026-12-25**) | O menino vira desenho a giz na parede; o apagador gigante tenta apagar tudo | [corrida a giz](https://x.com/devteamdrew/status/2135798342521430476) |

A corrida, o tornado e o tabuleiro pedem dois jogadores: primeiro contra rivais do computador e depois a dois no mesmo PC. Jogar pela internet precisa de servidor e fica para decidir com o David.

Técnica a aproveitar: relva calculada na placa em vez de guardada, chão montado à volta do jogador e peças novas carregadas aos poucos.

## 11. Escolhas novas do David (2026-12-24)
Escolhidas a dedo: a sensação de jogo, a câmera e a composição do ecrã devem ficar bem parecidas com a referência. Personagens, nomes, desenhos, textos, sons e código são nossos. Cada uma só começa quando o David aprovar a fase anterior ou a pedir.

| Onde entra | O que tem de ficar parecido | Referência |
|---|---|---|
| **Fase extra: A Minha Ilha** (feita: o criador em `ilha.html` e o reino em `reino.html`, aprovado em 2026-12-25) | Vista de cima inclinada sobre uma ilha verde em peças, com mar à volta. Apanhar recursos, erguer casinhas, chamar ajudantes pequenos e redondos, árvore de melhorias em quadrados e comprar terrenos novos, cada um com o seu bioma | [reino de recolectores](https://x.com/nichegamer/status/2135803137004834911) |
| **A Minha Ilha: criador de mapas** (feito em `ilha.html`, aprovado em 2026-12-25) | Mar turquesa transparente com ilhotas. Pôr ilha, ponte, caminho, palmeiras, casas de palafita, bancas e bichos, com uma lista do que já foi construído. Depois descer e jogar logo nesse mapa a pé, com conversa e missão curta | [construir e jogar](https://x.com/hakimel/status/2135742981277729253) |
| **Fase 10, Arquipélago Celestial: voo nos desfiladeiros** (pedida como fase) | Montaria alada vista por trás, muito rápida, sobre um mar de nuvens douradas entre penhascos com cascatas. Argolas de luz contadas, luzes para apanhar, impulso no rasto de um gigante, velocímetro à direita, minimapa redondo à esquerda e bússola em cima. A roda nas pontes estreitas fica como segunda parte | [voo nos desfiladeiros](https://x.com/qatnology/status/2135739201282834706) |
| **Fase 6, Valdora: luta de legumes** (minijogo da feira, depois de a fase base estar aprovada) | Luta de lado, um contra um, numa bancada de cozinha realista com luz quente. Lutadores de legume com cara. Andar, três socos seguidos, defender, aparar no momento certo, rondas com tempo. Um braço ou perna de legume solta-se, serve de arma e volta a crescer. Cómico, sem sangue. Dois jogadores no mesmo teclado; pela internet só com novo pedido | [luta de batatas](https://x.com/argofowl/status/2135783406533525662) |
| **Mapa e fase 10: voo rasante** (no mapa feito como falcão, aprovado em 2026-12-25) | Sair a pé da ponte da vila, saltar para uma vara voadora, subir ao sol, mergulhar e passar rente ao rio com rasto na água, até pousar a andar | [voo de vassoura](https://x.com/oddava/status/2136079088989221249) |
| **Modo batalha** (jogabilidade de combate, a estrear na fase 7) | Campo de relva aberto com multidões de bichinhos redondos. Golpes largos que varrem dezenas, contador de sequência grande à direita, aviso a cada cem, quatro golpes em losango no canto, golpe especial com plano curto da cara e flores a rebentar. Medir o peso: multidão por instâncias | [batalha contra multidões](https://x.com/Dr_okome_like/status/2135896066621161792) |
| **Modo telemóvel** (feito pelo Grok, ver `GROK.md`) | Alavanca redonda em baixo à esquerda, atalhos de itens ao centro, botões redondos à direita, vida e nível em cima à esquerda, minimapa redondo em cima à direita com a missão por baixo, nomes por cima dos bichos | [aventura com cascatas](https://x.com/nuvolore/status/2135807630560158092) |

## 12. Casa, animais e cenários que mudam (2026-12-24)
Pedidos do David. Percentagens e ordem no `ROADMAP.md`. Tal como na secção 11, a sensação e a composição seguem a referência; desenhos, nomes, sons e código são nossos.

| O que entra | O que tem de ficar parecido | Referência |
|---|---|---|
| **Casa em cada ilha**: checkpoint, baú, cozinha e bancada de melhorias. A do Porto das Velas (`casa.html`) foi aprovada em 2026-12-24 e as das outras sete ilhas (`casa.html?ilha=<id>`) em 2026-12-25 | Casinha de madeira sobre estacas no mar, gasta e cheia de vida: vasos, árvore no telhado, luzes, escada, ondas a bater | [casa no mar](https://x.com/thebuggeddev/status/2135974865534681542) |
| **A Minha Ilha: criador de mapas** (feito em `ilha.html`, aprovado em 2026-12-25) | Clicar põe uma casa, segurar faz uma torre, fechar um vão cria uma peça especial; estilos por cor, noite com luzes, segredos por descobrir. Sem o globo nem as capitais | [cidade na maré](https://x.com/chirovisuals/status/2136167495530840419) |
| **Movimento mais humano** (andar, correr, parar e quieto aprovados em 2026-12-25; de lado, para trás e agachar por fazer) | Andar, correr, andar de lado e para trás, agachar e ficar quieto, estudados pose a pose | [estudo de movimentos](https://x.com/mauriciouser/status/2135897406587707559) |
| **Ilha-maquete para escolher a fase** (feita: `jogo.html`, aprovada em 2026-12-25) | Ilha flutuante em miniatura entre nuvens: comboio à volta, aldeia, rio, farol e luz que muda com a hora | [ilha com comboio](https://x.com/askKlaus/status/2136027183525113959) |
| **Animais para montar** | **Feito e aprovado pelo David em 2026-12-24:** Vale das Montarias, 18 bichos (`montarias.html`). Ideia de partida: dragão vivo: rola na relva, abre as asas, descansa e olha. Também peixes e arraia | [dragão a rolar](https://x.com/Heirwyrm/status/2136180292184641856) |
| **Mar Aberto: barco à vela e pesca** | **Feito e aprovado pelo David em 2026-12-24** (`mar.html`): ondas que levam o barco, baleia que emerge ao lado, 12 peixes, 4 tesouros e quatro maneiras de pescar (vara, rede, corso e gancho) | [mar pintado](https://x.com/berna7224/status/2135639046005174544) |
| **Olhos de bicho em várias fases** (feito: `olhos.html`, aprovado em 2026-12-25) | Ver as patas à frente, sair da toca, correr pelos ramos e agarrar a bolota. É um filme feito no Blender; no jogo tem de correr ao vivo | [olhos de esquilo](https://x.com/adamdived1/status/2136039500673351883) |
| **Olhos de abelha** (feito: `olhos.html?bicho=abelha`) | Antenas à vista, voar entre girassóis e lavanda, pousar e entrar na colmeia. Já é Three.js | [abelha](https://x.com/Octoberry/status/2136118386258047263) |
| **Quadros que mudam o mundo** (fase 12) | Atravessar uma moldura e continuar o mesmo caminho noutro estilo de pintura, com o companheiro ao lado | [passeio pelos quadros](https://x.com/kuroqnt/status/2136181391956009438) |
| **O mundo muda enquanto se avança** (feito em `brinquedo.html`, entre as fases 6 e 7, aprovado em 2026-12-25) | A câmera sobe e o caminho vira um mapa de brinquedo visto de cima: rio, pontes, árvores de outono, um bando de pedras vivas atrás do menino, que as atrai para a ponte e as derruba com um golpe em círculo. Depois a câmera desce e o jogo volta ao normal, já noutro cenário | [mapa visto de cima](https://x.com/netherglaive/status/2135895598255538605) |

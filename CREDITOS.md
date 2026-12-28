# Créditos d’O Segredo das Oito Ilhas

Licenças dos modelos do Sketchfab confirmadas uma a uma em 25 de dezembro de 2026. Tudo o que vem da Poly Haven é CC0.

Só o código do projeto está sob a [licença MIT](LICENSE). Os recursos desta lista seguem a licença de cada um; o que fica de fora da MIT está no [README](README.md#licença).

- Efeitos de pesca e gameplay em `jogos/navegador/public/audio`, incluindo `movement-footstep.mp3`: gerados com ElevenLabs CLI no plano Free (elevenlabs.io), só para uso não comercial. `fish-reward.mp3` foi gerado via CLI em sessão anterior e aprovado pelo usuário. [Termos de publicação](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform).
- Sons `weapon-*`, `element-*`, `vehicle-*` e `movement-dash`, `-slide`, `-roll`, `-climb` e `-vault`: feitos por síntese em `jogos/navegador/ferramentas/sons.py`, originais do projeto.
- Céu, texturas e modelos de `jogos/base3d/arte`: [Poly Haven](https://polyhaven.com), CC0. Lista exata em `ferramentas/assets.json`.
- Skills: [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) (Apache-2.0), [blender-skills](https://github.com/arjun988/blender-skills) (MIT; nomes com prefixo `blender-`), [EL4CTEO/blender-skills](https://github.com/EL4CTEO/blender-skills) (MIT; `character-rigging`, `asset-qa`, `texture-baking`, `stylized-npr`, `facial-shapekeys`, `hair-grooming`), [sculta](https://github.com/wrong-nebula/sculta) (GPL-3.0). Licenças das duas primeiras em `licencas/`.
- Motor: [Godot](https://godotengine.org/license), MIT. Incluir o aviso de licença no ecrã de créditos do jogo.

## Ilhas do Sopro
Tudo original e feito aqui, sem recursos de terceiros: modelos (`ferramentas/gerar_arte.py`), mapa (`ferramentas/gerar_mundo.gd`), música e sons (`ferramentas/gerar_sons.py`).

## Jogo de navegador
Efeitos originais de virar bicho no mapa em `jogos/navegador/public/mapa/sons/forma-*.mp3` gerados com OpenAI Sound. Edição, níveis e ciclo de vento com JavaScript e FFmpeg.
Efeitos originais do Reino da ilha em `jogos/navegador/public/mapa/sons/reino-*.mp3` gerados com OpenAI Sound, editados e mixados com FFmpeg e JavaScript.
Alternativas de escuta em `jogos/navegador/public/mapa/novos/` geradas com OpenAI Sound, com edição de duração, timbre e volume para comparação em `sons.html`.
Efeitos e ambientes originais em `jogos/navegador/public/mapa/sons/` e `jogos/navegador/public/mapa/acoes/` gerados com OpenAI Sound para O Segredo das Oito Ilhas. Edição de níveis, cortes, sobreposições e emendas para reprodução contínua com FFmpeg e NumPy. O mapa usa o segundo conjunto para os 48 eventos do catálogo antes reproduzidos a partir de `public/audio/`. A restrição do acervo antigo continua registrada acima.

Texturas do Mar de Âmbar em `jogos/navegador/public/mapa/materiais`: pinturas originais feitas por código em `jogos/navegador/src/visual/pintar.py`, sem imagens de entrada.

Cenário e texturas da bancada e do herói (`public/heroi/tecidos`) feitos por código em `jogos/navegador/ferramentas`. Motor Three.js (licença MIT).

- Raposa companheira: [Stylized Fox | Rigged & Animated](https://sketchfab.com/3d-models/stylized-fox-rigged-animated-7a60da544da841cdbd1e83b790946aed), de Talariand31, licença Sketchfab Free Standard, marcada NoAI (não usar em IA generativa nem treino, nem redistribuir solta). Cenário retirado e cores reforçadas por `jogos/navegador/ferramentas/raposa.py`.
- Veículos em `jogos/navegador/public/veiculos` (barco, kart, nave e vagonete): modelos originais feitos por código nosso em `jogos/navegador/ferramentas/veiculos`.
- Roupas do herói em `jogos/navegador/public/heroi/roupas`: modelos originais do projeto, feitos em `jogos/navegador/ferramentas/heroi`.
- Herói: desenhos originais gerados com IA (Codex) a partir de descrições nossas; forma 3D feita no PC com [TripoSG](https://github.com/VAST-AI-Research/TripoSG) (código e pesos MIT); pintura, esqueleto, cana, chapéu e animações por código nosso.
- Inimigos em `jogos/navegador/public/bichos`, do Sketchfab, licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), com malha, texturas e animações reduzidas por nós:
  - alce/cervo da Floresta: [Realistic Animated Elk 3D Model](https://sketchfab.com/3d-models/realistic-animated-elk-3d-model-787834f9caa2474d9f1814b807c072d7), de WildMesh 3D.
  - lobisomem azul e lobos: [Werewolf Stylized Animated](https://sketchfab.com/3d-models/werewolf-stylized-animated-16cefdf83e5e457eb6e53f1fbd97edb5), de imitate.
  - lobisomem escuro (`pesadelo`): [Stylized Nightmarish Werewolf](https://sketchfab.com/3d-models/stylized-nightmarish-werewolf-53e21af08b8c495cb67a9fbd95750071), de Stylized Builder.
  - crocodilo: [Crockie VGDC](https://sketchfab.com/3d-models/crockie-vgdc-6796169a50144a598991b81bca162378), de MooKorea; a descrição diz "free for personal use": manter só em uso pessoal.
  - dragão: [Animated Dragon Three Motion Loops](https://sketchfab.com/3d-models/animated-dragon-three-motion-loops-eca98cf6cd084c1596cecf716e110c29), de LasquetiSpice.
  - leviatã: [Emerald Leviathan](https://sketchfab.com/3d-models/emerald-leviathan-stylized-animated-model-1edc6281744846eca9924ce3dd2d19b5), de Meleagors.
  - cogumelo: [Mushroom Creature](https://sketchfab.com/3d-models/mushroom-creature-e8bf595e106242e9b2e094f6f84402f0), de len.rocketdan.
  - espírito: [Servant of Spirits](https://sketchfab.com/3d-models/servant-of-spirits-07810783d2a644c1b09df1ed9c2fdff6), de gabriel.dutrafraga, inspirado num desenho de Olekzandr Zahorulko.
  - vespa: [Flying Hornet](https://sketchfab.com/3d-models/flying-hornet-7f095f24fa284cf1bb6be19c3ee800f4), de Ashley Aslett.
- Formas de animal (`animais.html`), em `jogos/navegador/public/bichos`, do Sketchfab, licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), com texturas e animações reduzidas por nós:
  - urso: [Realistic Animated Bear 3D Model](https://sketchfab.com/3d-models/realistic-animated-bear-3d-model-bffc3c87d2d148ff8533e1cc8a11c9f1), de WildMesh 3D.
  - falcão: [Stylized Falcon](https://sketchfab.com/3d-models/stylized-falcon-769f1d695bce4e1baed49747665cd995), de elysseeum.
  - golfinho: [Game-Ready dolphin (Swimming)](https://sketchfab.com/3d-models/game-ready-dolphin-swimming-b621ec8894734bc79c04338edff3cd0d), de Allie2k.
- Montarias (`montarias.html`), em `jogos/navegador/public/montarias`, do Sketchfab, licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), com malha, texturas e animações reduzidas por nós:
  - tirano: [Animated Tyrannosaurus Rex Dinosaur Running Loop](https://sketchfab.com/3d-models/38007d947ae74dea83988cb0b08ee053), de LasquetiSpice.
  - raptor: [PBR Velociraptor (Animated)](https://sketchfab.com/3d-models/8f1744af7b0847a2aabe3df90be802f0), de Ferocious Industries.
  - estego: [PBR Stegasaurus (Animated)](https://sketchfab.com/3d-models/ec254ea1554941fe8a131f62db0faf3d), de Ferocious Industries.
  - gigante: [Animated Argentinosaurus (Free)](https://sketchfab.com/3d-models/e5f130a58bb04eb18520bc25f9f01576), de Anees Animates.
  - couraca: [Animated Sauropelta (Free)](https://sketchfab.com/3d-models/c6373f12f3954facb8d5fe48055c9161), de Anees Animates.
  - pterano: [Male Pteranodon - Natural Locomotion Rig](https://sketchfab.com/3d-models/cfc9ae11a807447dbcaece3753ded59f), de Animal Animator (AnimalAnimator.com).
  - pisto: [Pistosaur Animated](https://sketchfab.com/3d-models/773667575a264c7baa4ec404115a044b), de RickStikkelorum.
  - mamute: [Cartoon Wooly Mammoth (animated)](https://sketchfab.com/3d-models/fa0fe76dea934feeb3254b4fb360b274), de Jungle Jim.
  - arraia: [Cartoon Manta Ray (animated)](https://sketchfab.com/3d-models/3f56886ab5fe4c7b8b151ea0974bf5b3), de Jungle Jim.
  - pegaso: [Pegasus](https://sketchfab.com/3d-models/62f6e4c9dcc4489b98729661e51cfadc), de Batuhan13.
  - grifo: [Cragle](https://sketchfab.com/3d-models/595defc6c81e40ddbca435b78e0ae9f7), de ChamberSu.
  - hipocampo: [Hippocampus Model](https://sketchfab.com/3d-models/c53735b8133849d7b9a0be5898411a03), de CaitlinRoseBlain.
  - sagitario: [Centaur](https://sketchfab.com/3d-models/564621800fb24beaa6d49167034ae47c), de Grigorii Ischenko.
  - dragao-longo: [Chinese dragon](https://sketchfab.com/3d-models/a5ad5ec06f43461f95bb93e95fe7553b), de MAXDESIGN-3D.
  - dragao-bronze: [Prowler Dragon Variant Rig](https://sketchfab.com/3d-models/7ee71aaf323d426bbbdf28d73d55bbd9), de DM-913.
  - riku: [Baby Dragon RIKU](https://sketchfab.com/3d-models/608f023dc57f46c89af93cb5a051b3f0), de BlueMesh.
  - baleia-mitica: [Mythic Whale - Stylized Animated model](https://sketchfab.com/3d-models/124137f938ec4f5390ddde6dffd7c62e), de Meleagors.
  - jubarte: [Ballena](https://sketchfab.com/3d-models/8554d9c0cea14e30a5ac1dc220cabf66), de pepetrincado.
- Armas e iscas em `jogos/navegador/public/armas` (reduzidas, orientadas e estilizadas por `jogos/navegador/ferramentas/armas/`):
  - `cana_3.glb` (Cana Lendária) e `arpao_2.glb` (Arpão de Mergulho): modelos originais feitos por código nosso em `jogos/navegador/ferramentas/armas/gerar_autorais.py`.
  - `tridente_1.glb`, `rede_1.glb`, `rede_2.glb` e `estilingue_1.glb`: modelos originais feitos por código nosso em `jogos/navegador/ferramentas/armas/gerar_grupo2.py`.
  - `bolhas_1.glb`: modelo original feito por código nosso em `jogos/navegador/ferramentas/armas/gerar_grupo3.py`. Demais peças do Grupo 3 processadas em `gerar_grupo3.py`; as quatro iscas elementais (`isca_fogo`, `isca_gelo`, `isca_raio`, `isca_veneno`) reaproveitam `isca_articulada.glb` apenas com cor e material próprios.
  - Modelos base do Sketchfab, licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (CC Attribution):
    - `cana_1.glb`: [Bamboo Fishing Rod](https://sketchfab.com/3d-models/none-43d7c0540bb3468f837b23543882434e), de Total_Marginal.
    - `cana_2.glb`: [Fishing Rod](https://sketchfab.com/3d-models/none-86c77e3d23d341cd90245c21402f68b9), de emelyarules.
    - `arpao_1.glb`: [Harpoon](https://sketchfab.com/3d-models/none-1a423a25bc444c9eb2a104fbc6d5f280), de Sophie (com pega de corda e anéis adicionados por nós).
    - `arpao_3.glb`: [Harpoon rifle](https://sketchfab.com/3d-models/none-5456adeff51947d5bf66a4563bb3821f), de Horizzon.
    - `lanca_1.glb`: [Stylized Low-poly Spear](https://sketchfab.com/3d-models/none-ce73d01a55364da6b25a17caf67c05a8), de Rocco Giandomenico.
    - `lanca_2.glb`: [Stylized Spear 2](https://sketchfab.com/3d-models/none-0289b47254b7410e985f1f2e8651323a), de Sir Erdees.
    - `lanca_3.glb`: [Stylized Fantasy Spear - Hand-painted 3D Weapon](https://sketchfab.com/3d-models/none-8c34518db2544b1a896455aa4e06d5cc), de IGANIX_ART.
    - `isca_minhoca.glb`: [Cartoon Worm](https://sketchfab.com/3d-models/none-49459cda658440d980507e960cf350a2), de TunDuo.
    - `isca_colher.glb`: [Fishing Lures](https://sketchfab.com/3d-models/none-6257dfdbeacc459fb660f3ae7f84534f), de Mikhail Antonov.
    - `isca_peixinho.glb`: [Fishing lure Chubby 38 #3](https://sketchfab.com/3d-models/none-209706089c414a73b4c2907f2d34024d), de Zverev Kirill.
    - `isca_articulada.glb`: [Fishing Lures #2](https://sketchfab.com/3d-models/none-a778025e1a494cb1ade613d18cbe033e), de Mikhail Antonov (cortada em 3 partes e animada com o clipe `nadar` por nós).
    - `tridente_2.glb`: [Stylized trident](https://sketchfab.com/3d-models/none-eb37a1a2d91744169721812d97c2507c), de Lisnik234.
    - `estilingue_2.glb`: [Slingshot](https://sketchfab.com/3d-models/none-7c00a1667b2c4413b4dcb24500f05892), de justincrazyeyes.
    - `bolhas_2.glb`: [The Super Bubbler](https://sketchfab.com/3d-models/none-7c7f055848d14bf182872b0c947b595c), de maddhattpatt (bolhas soltas removidas por nós).
    - `lanca_agua_1.glb`: [Water gun sketch](https://sketchfab.com/3d-models/none-183248090e3b48a880baedeb9aa2e2f6), de Yratz (contornos e textura removidos e pintado com cores lisas por nós).
    - `lanca_agua_2.glb`: [Water Gun](https://sketchfab.com/3d-models/none-3fd818df2fa740dea108ca3b8bb1a5d0), de Tomas Peralta (logótipo removido e pintado com cores lisas por nós).
    - `baiacu_1.glb` e `baiacu_2.glb`: [Pufferfish from Poly by Google](https://sketchfab.com/3d-models/none-e1126f79f86741b4a209d4ff3d1778f6), cópia guardada por IronEqual do modelo do Google Poly (`baiacu_2.glb` ampliado, inchado, com espinhos alongados e recolorido por nós).
    - `remo_1.glb`: [Boat Oar](https://sketchfab.com/3d-models/none-4ef4122011094310b3e8e415782d12da), de Zach Varmette.
    - `escudo_1.glb`: [Tower Shield (Stylized Shield)](https://sketchfab.com/3d-models/none-c5761deee7e94ff787d45d58fea891c4), de Moon Cube Studios.
    - `gancho_1.glb`: [Grappling Hook](https://sketchfab.com/3d-models/none-86e25eac0bce48f8a03bacf48c4ec468), de Leafdroid.
  - Modelo base do Sketchfab em domínio público (CC0 Public Domain):
    - `ancora_1.glb` e cabeça de `ancora_2.glb`: [Pirate Ship Anchor](https://sketchfab.com/3d-models/none-eda31f8630934737b17a44aa343fcb32), de Stuffin3D.com, marcado pelo autor como gerado com IA (em `ancora_2.glb`, com punho, corrente e detalhes de latão adicionados por nós).

- [Infernal Magma Hound](https://sketchfab.com/3d-models/infernal-magma-hound-free-lava-creature-asset-bd8290074df34eb99f174edb176fcc46), de Yury Misiyuk, licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Brasa, o cão de lava; malha reduzida.

## Trilha sonora do jogo de navegador

Músicas de **Komiku**, em domínio público (CC0 1.0), baixadas do archive.org em 2026-12-25 com o acordo do David. Cortadas em até 2:30, niveladas e comprimidas em Opus para `jogos/navegador/public/musica/`.

- [It's time for adventure](https://archive.org/details/Komikuitstimeforadventure): `abertura` (Fouler l'horizon), `vila` (Le Grand Village), `mar` (Barque sur le lac), `piratas` (Pirates libertaires), `reino` (La Citadelle), `deserto` (Un désert), `vitoria-curta` (Trop la win).
- [Volume 2](https://archive.org/details/Komiku-ItsTimeForAdventureVol2): `gelo` (Frozen Jungle), `luta` (Battle Theme), `fuga` (Fight, run, breath deeply), `chefe` (This one is tough), `final` (Victory).
- [Volume 3](https://archive.org/details/Komiku01ChildhoodScene): `mapa` (Big person, tiny cities), `noite` (Childhood scene).
- [A tale is never forgotten](https://archive.org/details/komiku-a-tale-is-never-forgotten): `floresta` (Walk in the forest).
- [Incredible Kart Game](https://archive.org/details/komiku-incredible-kart-game): `kart` (Rock'n Roll Circuit).

## Povoamento do Mar de Âmbar

Modelos do Sketchfab sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). As adaptações em `jogos/navegador/public/mapa/acervo` usam recortes de malha, texturas reduzidas, novas proporções e ajustes de cor.

- [Medieval village scene](https://sketchfab.com/3d-models/medieval-village-scene-5203eda39dcc4eb9a9395efe4c9a4351), de Speed. Feira e casario de Valdora (`public/mapa/valdora/feira.glb`), no mapa e na fase 6: seleção de peças, malha e texturas reduzidas, materiais e escala ajustados.
- [Pirate building](https://sketchfab.com/3d-models/pirate-building-158b1c2284464854b1ae5c333e9b0544), de makcutka250, com desenho de base de krzyma. Sobrado do Porto das Velas.
- [Casual Village Buildings Pack](https://sketchfab.com/3d-models/none-3c4999b06eb04e89bea65144302cebcb), de Kelni. Casa azul do Porto e forjas de Valdora.
- [Temple Ruins Asset Pack](https://sketchfab.com/3d-models/none-d1e25cdbe51e467a87baf94ead0afa63), de Bl4ckGh0st. Arcos, cornijas e panos de muralha montados no aqueduto de Valdora.
- [Stylized Pirate Ship](https://sketchfab.com/3d-models/none-1c62191534174bf7a67470fb02b97db1), de Maksim Batyrev. Escuna naufragada, sem o mar original, velame e canhões. Mastro quebrado e materiais reunidos em um atlas.
- [Patsy the Turtle](https://sketchfab.com/3d-models/none-142e5d430b214ceba8510e47452bd910), de LordCinn. Tartaruga com nado amostrado em poses.
- [Cartoon Manta Ray (animated)](https://sketchfab.com/3d-models/none-3f56886ab5fe4c7b8b151ea0974bf5b3), de Jungle Jim. Raia com ondulação amostrada em poses.
- [Game-Ready dolphin (Swimming)](https://sketchfab.com/3d-models/none-b621ec8894734bc79c04338edff3cd0d), de Allie2k. Golfinho com nado amostrado em poses.
- [Animated Swimming Tropical Fish School Loop](https://sketchfab.com/3d-models/none-62ccf83b35c744d7b5ffb7be80d4ea99), de LasquetiSpice. Um peixe isolado do modelo, instanciado com movimento próprio.

## Fase 1 (Porto das Velas)

Modelos e texturas do [Poly Haven](https://polyhaven.com), em domínio público (CC0), reduzidos e recoloridos por nós em `jogos/navegador/public/fase1`:

- Plantas: `fern_02`, `celandine_01`, `shrub_sorrel_01`, `weed_plant_02`, `dandelion_01`, `grass_medium_01`, `grass_medium_02`, `flower_empodium`, `periwinkle_plant`, `nettle_plant`, `shrub_01`, `shrub_04`, `fir_sapling`.
- Pedras e objetos: `rock_moss_set_01`, `rock_moss_set_02`, `dead_tree_trunk_02`, `tree_stump_01`, `wooden_lantern_01`, `wicker_basket_01`, `wicker_basket_02`, `wine_barrel_01`, `planter_pot_clay`.
- Texturas: `japanese_cedar_bark`, `bark_brown_02`, `forest_leaves_03`, `mud_forest`, `stony_dirt_path`, `mossy_rock`, `river_small_rocks`, `thatch_roof_angled`, `wood_planks_dirt`.

Feitos por nós: relevo, árvores, cabanas, água, cristal, flores, samambaia, hera, musgo, parede trançada e céu.

## Cordilheira de Cristal • Fase 9

Cenário, peças, efeitos visuais e desenhos originais do projeto. Reutiliza os modelos do menino e da raposa, materiais e efeitos sonoros do acervo do jogo. Sem novos recursos externos.

## Casa do Porto das Velas
Modelos do Sketchfab, licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Todos reduzidos e com texturas comprimidas para o jogo.
- [Sea House](https://sketchfab.com/3d-models/sea-house-bc4782005e9646fb9e6e18df61bfd28d), de Alyona Shek: casa, ilhota e cais; malha simplificada, céu escondido.
- [Stylized Treasure Chest](https://sketchfab.com/3d-models/none-dbeae8db89eb433f832d0ef48f12480e), de Tom Verbeeck: baú.
- [Stylised Treasure Chest](https://sketchfab.com/3d-models/none-c492e72b752d47c480232eb572eac308), de ElliotGriffiths: baú de reserva.
- [Stylised Asset - Cooking Pot](https://sketchfab.com/3d-models/none-b50f00df58024a68851c6fd9af0a3998), de Lucie Borgmann, com desenho de base de Bryan van der Linden: panela.
- [stylized cooking cast iron stove.](https://sketchfab.com/3d-models/none-3391abf601bd4a2891d228c748201e8f), de meumh: fogão, gerado com IA (Meshy) segundo o autor.
- [Fantasy Stylized Workbench](https://sketchfab.com/3d-models/none-f14c96bab08345ada35790be5a98bbb8), de jia0: bancada.
- [Free Pack - Fruits](https://sketchfab.com/3d-models/none-ae101b55893843d7aacc6f2809fec387), de PolyOne Studio: frutas.
- [Stylized basil pot plant](https://sketchfab.com/3d-models/none-ecc5bdf2230946f2a92cf5be4cf3a34c), de sauti: vasos.
- [Utensils & Clutter Props](https://sketchfab.com/3d-models/none-0428a83f692a4fc191f183e9903c2009), de Hermit1_CG: utensílios.
- [Meat](https://sketchfab.com/3d-models/none-7863fa8fb96c4028a67dccc882595c67), de leha_pu: carne.

## Casas das outras ilhas

Todas do Sketchfab, CC BY 4.0, com o chão retirado, medidas e texturas ajustadas ao jogo.

- [Viking fisherman house](https://sketchfab.com/3d-models/none-009e0fdee2d2499e9596c2115d7a9ae3), de Johan Pindeville: Forte da Ressaca, malha simplificada.
- [The Neko Stop-off](https://sketchfab.com/3d-models/the-neko-stop-off-hand-painted-diorama-a5ea0bf252884fceabf1007e8050f3fc), de Art by Kidd: Reino de Valdora.
- [Treehouse concept](https://sketchfab.com/3d-models/none-2cb9edf4c11a4d52b4e3b0e8ac0d4fd9), de Piotr Pisiak: Floresta dos Antigos.
- [Chinese Fireworks Shop](https://sketchfab.com/3d-models/chinese-fireworks-shop-8acedb4adb1841979de9031e369c9072), de Salome_Vandereyt: Coração Vulcânico.
- [Cabin On The Edge](https://sketchfab.com/3d-models/none-f37c87c9bf2d417d927f8859e057eacb), de Keppu: Cordilheira de Cristal, areia trocada por neve.
- [stylised sky player home dioroma](https://sketchfab.com/3d-models/none-6597e6c9a5184f07a638ac33c08c2ad5), de Sander Vander Meiren: Arquipélago Celestial.
- [Stylized Egyptian Embalmer](https://sketchfab.com/3d-models/stylized-egyptian-embalmer-6baf039826e242a69dbb44d643b84002), de BenVanhaelst: Deserto dos Ecos.

## Arquipélago Celestial • Fase 10

Ilhas, criaturas, voo, nuvens, instrumentos e desenhos originais do projeto. Reutiliza a vegetação, as texturas e os materiais já creditados, o menino, a raposa e os efeitos do acervo do jogo.

## Final no Porto

Praça, cais, farol, lanternas, enigmas, ondas e efeitos sonoros originais do projeto. Reutiliza a aldeia, as plantas, as pedras, os materiais e os guardiões das fases anteriores, já creditados.

## Luta de Legumes, ilha-maquete, A Minha Ilha, O Reino e Caminho de Brinquedo
Modelos e texturas originais, gerados por código. Sons por código ou do acervo creditado acima. Usam a luz, os desenhos, o menino e a raposa já existentes do jogo. Sem outros ficheiros de terceiros.

## Bússola das Marés: movimentos dos personagens
Universal Animation Library 1 e 2 (versões Standard), de Quaternius, CC0: https://quaternius.itch.io/universal-animation-library e https://quaternius.itch.io/universal-animation-library-2. O menino usa o esqueleto de 65 ossos deste pacote, ajustado às medidas dele, e animações do pacote; os outros personagens usam o nosso esqueleto com animações adaptadas. Os modelos do pacote não são usados.

A passada de andar do menino foi ajustada com o walk_fit, de syrma0001-ui, licença MIT: https://github.com/syrma0001-ui/walk_fit. O programa não vai no jogo.

## Bússola das Marés: arte do porto

### Origem e licença
Todas as fontes de terceiros abaixo são [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). O material já veio nas pastas locais. A identificação dos mapas do Poly Haven segue os nomes registrados em `baixa.py` e a licença informada na encomenda. Os dois conjuntos da Stylized Textures têm a identificação exata nos nomes de arquivo e a licença indicada em `PEDIDO2.txt`. A aquarela inclui o documento de licença em `livres/aquarela/LICENCE.txt`.

|Código|Fonte|Arquivos usados|
|---|---|---|
|cal2|Poly Haven, [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall)|materiais/cal2_*.jpg|
|pedra|Poly Haven, [Rock Face 03](https://polyhaven.com/a/rock_face_03)|materiais/pedra_*.jpg|
|madeira2|Poly Haven, [Rough Wood](https://polyhaven.com/a/rough_wood)|materiais/madeira2_*.jpg|
|barro|Poly Haven, [Clay Plaster](https://polyhaven.com/a/clay_plaster)|materiais/barro_*.jpg|
|areia|Poly Haven, [Coast Sand 01](https://polyhaven.com/a/coast_sand_01)|materiais/areia_*.jpg|
|falesia|Poly Haven, [Cliff Side](https://polyhaven.com/a/cliff_side)|materiais/falesia_*.jpg|
|erva2|Poly Haven, [Grass Ground](https://polyhaven.com/a/grass_ground)|materiais/erva2_*.jpg|
|lajes2|Stylized Textures, Stylized Stone Floor 002|livres/lajes2/Stylized_Stone_Floor_002_*.png|
|rochas2|Stylized Textures, Stylized Rocks 002|livres/rochas2/Stylized_Rocks_002_*.png|
|aquarela|Jonas Voland, Hand-Painted Watercolor Terrain Texture Pack, distribuído pela Voxel Core Lab GmbH|livres/aquarela/Dirt_03.png, Grass_03.png, Stone_01.png e Water_01.png|

Cada grupo de JPG usa os quatro sufixos diff, alt, nor e ao. Cada grupo da Stylized Textures usa basecolor, height, normal, ambientOcclusion e roughness a 4096² reduzidos por média de área para 1024². A pintura usa o relevo, a cor e a oclusão para formar campos tonais, suavizados por Kuwahara com quadrantes ponderados, sobrepostos a pinceladas e manchas com semente fixa. Só as pastas materiais e livres fornecem imagens aos geradores.


### Vegetação e pedras do porto

Quaternius, Ultimate Stylized Nature, [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). Arquivos recebidos em `livres/natureza/`. O cabeçalho genérico da dedicatória em `License.txt` diz “Ultimate Platformer Pack” e identifica Quaternius e CC0. O título do conjunto de natureza e a licença para o lote também estão registrados em `PEDIDO2.txt` pelo fornecedor.

|Peças e mapas de origem|Uso nesta versão|
|---|---|
|glTF/Bush_Flowers, Flower_1_Clump e Grass_Large_Extruded, com os respectivos arquivos .bin|Arbustos com flor, flores e touceiras adaptados para instâncias.|
|glTF/Bush_Leaves.png e Flowers.png|Atlas de folhas e pétalas com mipmaps. A máscara de folhas também serve à copa.|
|fbx/PalmTree_1.fbx, PalmTree_2.fbx e NormalTree_3.fbx|Duas palmeiras e uma árvore de copa verde. Malha com raízes prolongadas e vento por vértice.|
|glTF/PalmTree_Trunk.jpg, PalmTree_Trunk_Normal.png, NormalTree_Bark.jpg, NormalTree_Bark_Normal.png e PalmTree_Leaves.png|Casca e fibra com relevo pintado, palhas recortadas.|
|fbx/Rock_1.fbx e Rock_2.fbx|Seixos claros facetados das três margens.|

### Trabalho original do cenário

A trama do tecido, as manchas e pinceladas adicionais, o relevo da costa, o céu, o mar, o vento, as samambaias, as trepadeiras, as conchas e a iluminação foram desenvolvidos em código para esta vila. As referências de direção de arte ficam fora dos recursos do jogo. As imagens comparativas são material de análise interna.

Mapas e etapas de conversão documentados em `prova/pintura.md`, `prova/flora.md` e `prova/seixos.md`, na pasta de trabalho.

### Objetos da feira e da ferraria da cidade

Quaternius, Fantasy Props MegaKit (edição Standard), [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/): https://quaternius.com. Dezoito peças em `jogos/bussola/mundo/kit/objetos/`, adaptadas em escala, apoio, cores e textura compartilhada.

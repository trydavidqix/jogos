# O Segredo das Oito Ilhas para iPhone e iPad

App Xcode que corre o mesmo jogo de `jogos/navegador`. A versão de navegador fica intacta.

## Abordagem

O jogo já é Three.js no navegador. O app iOS abre um ecrã de escolha num `WKWebView` e serve os arquivos empacotados pelo esquema `ambar://`, porque o Vite usa caminhos absolutos (`/mapa`, `/heroi`, `/assets`). De lá dá para abrir a travessia (`mundo.html`) e as fases 1 a 7.

Os controlos de toque em `web/toque.js` disparam as teclas que o jogo já lê. Nas fases 1, 2 e 7, o botão Conforto abre o mesmo painel da tecla O. Na batalha da Fase 7, quatro botões em losango disparam J, K, L e I. `web/qualidade.js` baixa a resolução no iPhone e no iPad e abre a travessia no modo leve já existente. Nas fases 6 e 7, que desenham no tamanho da vista, `preparar.sh` aplica essa escala só na cópia do iPad e reduz o tamanho das sombras. O visual do PC não muda.

Não há publicação na App Store.

## Abrir e correr

Precisa de Xcode, Node e Python 3.

```sh
cd jogos/ios
./preparar.sh
xcodegen generate
open MarDeAmbar.xcodeproj
```

No Xcode, escolha um simulador de iPhone ou iPad e rode. O script `preparar.sh` também corre sozinho antes de cada compilação.

Pela linha de comando:

```sh
xcodebuild -project MarDeAmbar.xcodeproj -scheme MarDeAmbar \
  -destination 'platform=iOS Simulator,name=iPhone 17' \
  -configuration Debug
```

## O que o app faz

- Mostra um ecrã de escolha e, a partir dele, a travessia e as fases 1 a 7.
- Empacota o `dist` gerado a partir de `jogos/navegador`.
- Acrescenta controlos de toque.

A bancada do herói e a página de veículos continuam só no navegador.

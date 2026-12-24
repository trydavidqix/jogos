# O Segredo das Oito Ilhas para iPhone e iPad

App Xcode que corre o mesmo jogo de `jogos/navegador`. A versão de navegador fica intacta.

## Abordagem

O jogo já é Three.js no navegador. O app iOS abre `mundo.html` num `WKWebView` e serve os arquivos empacotados pelo esquema `ambar://`, porque o Vite usa caminhos absolutos (`/mapa`, `/heroi`, `/assets`).

Os controles de toque em `web/toque.js` são **provisórios**: só disparam as teclas que o jogo já lê. O design ainda não definiu o esquema de toque.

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

- Mostra o mapa (`mundo.html`), que é o jogo.
- Empacota o `dist` gerado a partir de `jogos/navegador`.
- Acrescenta um direcional e botões de toque marcados como provisórios.

A bancada do herói e a página de veículos continuam só no navegador.

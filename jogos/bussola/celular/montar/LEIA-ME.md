# Montar a Bússola no iPhone e no iPad

Precisa de um Mac com Xcode 26.x. O Xcode 27 pode fechar a app no arranque.

Na pasta `jogos/bussola/celular/montar`:

```bash
bash ipa.sh
bash simulador.sh
```

`ipa.sh` gera `saida/Bussola-das-Mares-iphoneos-arm64.ipa`, sem assinatura, arm64, renderizador Mobile.

`simulador.sh` compila o Godot 4.8-stable para o simulador arm64, abre primeiro um projeto mínimo (quadrado magenta e o print `MINIMO PRONTO`), depois uma cena 3D de prova (cubo azul e o print `MEIO PRONTO`) e depois o jogo em Compatibility no iPhone e no iPad simulados. Grava fotos e registos em `saida/`. O jogo só conta como aberto quando o próprio jogo escreve `MENU PRONTO` ou `VILA PRONTA` e a foto não é o ecrã inicial nem o arranque do Godot. A captura do iOS 26 sai em pé; a rotação é tentada e fica no registo. A espera máxima é 8 minutos; senão o comando falha.

Na cópia de teste a abertura e a vila são ligadas por grupos (chão, casas, plantas, água, personagens, céu, sombras, efeitos) e cada grupo é fotografado. A foto do jogo é lida inteira: a redução para 320 px baixa as cores do chão abaixo do mínimo. A troca para Compatibility vive só na cópia de teste. O `project.godot` do repositório não muda. Team ID, perfis e chaves ficam fora do Git. Instalação num iPhone a partir de um PC com Windows: `INSTALAR-IPHONE.md`.

Sem Mac: o fluxo `.github/workflows/ios.yml` corre estes dois comandos.

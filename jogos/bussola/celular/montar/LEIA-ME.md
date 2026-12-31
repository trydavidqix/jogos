# Montar a Bússola no iPhone e no iPad

Precisa de um Mac com Xcode 26.x. O Xcode 27 pode fechar a app no arranque.

Na pasta `jogos/bussola/celular/montar`:

```bash
bash ipa.sh
bash simulador.sh
```

`ipa.sh` gera `saida/Bussola-das-Mares-iphoneos-arm64.ipa`, sem assinatura, arm64, renderizador Mobile.

`simulador.sh` compila o Godot 4.8-stable para o simulador arm64 e abre o mínimo (quadrado magenta e `MINIMO PRONTO`) e o cubo azul (`MEIO PRONTO`) no iPhone e no iPad simulados. A foto da vila e da abertura é **só em iPhone real**: o simulador não a trata como prova. A troca para Compatibility vive só na cópia de teste. O `project.godot` do repositório não muda. Team ID, perfis e chaves ficam fora do Git. Instalação num iPhone a partir de um PC com Windows: `INSTALAR-IPHONE.md`.

Sem Mac: o fluxo `.github/workflows/ios.yml` corre estes dois comandos.

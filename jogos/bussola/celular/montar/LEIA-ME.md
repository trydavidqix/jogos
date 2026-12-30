# Montar a Bússola no iPhone e no iPad

Precisa de um Mac com Xcode 26.x. O Xcode 27 pode fechar a app no arranque.

Na pasta `jogos/bussola/celular/montar`:

```bash
bash ipa.sh
bash simulador.sh
```

`ipa.sh` gera `saida/Bussola-das-Mares-iphoneos-arm64.ipa`, sem assinatura, arm64, renderizador Mobile.

`simulador.sh` compila o Godot 4.8-stable para o simulador arm64, abre o jogo em Compatibility no iPhone e no iPad simulados e grava fotos e registos em `saida/`. Depois de abrir, fotografa de 10 em 10 s até a imagem sair do arranque do Godot, no máximo 8 minutos; se a foto não mostrar o jogo, o comando falha.

A troca para Compatibility vive só na cópia de teste. O `project.godot` do repositório não muda. Team ID, perfis e chaves ficam fora do Git.

Sem Mac: o fluxo `.github/workflows/ios.yml` corre estes dois comandos.

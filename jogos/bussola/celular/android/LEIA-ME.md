# APK de teste no celular Android

O ficheiro `bussola-debug-arm64.apk` é um pacote de **teste**, assinado com a chave de depuração da máquina que o montou. Serve para abrir o jogo num celular. Não é versão de loja.

## O que precisa
- Um celular Android 64 bits (quase todos os aparelhos desde 2017).
- O APK: sai de `sh jogos/bussola/celular/android/exportar.sh`, ou do artefacto **bussola-apk-arm64** da ação manual **Android** no GitHub, válida por 14 dias.
- Um cabo USB, ou outro meio de passar o ficheiro (nuvem, cartão, mensagem para si).

## Passar o APK
1. No computador, ligue o celular com o cabo. No celular, aceite a ligação de ficheiros se o Android perguntar.
2. Copie `bussola-debug-arm64.apk` para a pasta **Download** ou **Transferências** do celular.
3. Sem cabo: envie o APK para o próprio celular (armazenamento na nuvem ou cartão) e descarregue-o para **Download**.

## Abrir
1. No celular, abra **Ficheiros** ou **Os meus ficheiros** e toque no APK.
2. Se o Android bloquear, abra **Definições → Segurança** (ou **Aplicações → Acesso especial**) e permita **Instalar apps desconhecidas** só para a aplicação que está a abrir o ficheiro (Ficheiros, Chrome ou Drive).
3. Toque em **Instalar** e depois em **Abrir**.
4. Deite o celular: o jogo está feito para ecrã deitado. Use o dedo: alavanca à esquerda, câmara à direita, botões à direita.

Na primeira vez o Android pode avisar que o pacote não veio da loja. Isso é esperado neste APK de teste.

## Se não abrir
- Confirme que o aparelho é Android e não iPhone.
- Apague uma instalação antiga do mesmo jogo e volte a instalar: chaves de depuração diferentes não atualizam uma por cima da outra.
- Este pacote não pede internet. Não precisa de conta.

## Montar de novo
Na raiz do repositório, com Godot 4.8 e JDK:

```sh
sh jogos/bussola/celular/android/exportar.sh
```

O guião baixa os modelos oficiais do Godot e o SDK oficial do Android se faltarem, cria a chave de depuração em `jogos/bussola/.godot/` (fora do Git) e grava o APK em `jogos/bussola/celular/android/saida/`. A pasta `saida/` e a chave não entram no Git.

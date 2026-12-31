# Instalar a Bússola num iPhone a partir de um PC com Windows

O ficheiro `Bussola-das-Mares-iphoneos-arm64.ipa` sai **sem assinatura**. Um iPhone de verdade **não abre** um `.ipa` sem assinatura. A Apple não oferece, no Windows, uma ferramenta oficial para assinar e instalar esse ficheiro.

Fontes oficiais: [Godot 4.8, exportar para iOS](https://docs.godotengine.org/en/4.8/tutorials/export/exporting_for_ios.html) (compilar iOS pede macOS com Xcode); [Apple Devices no Windows](https://support.apple.com/guide/devices-windows/install-the-apple-devices-app-mchl5ded2763/windows) (sincroniza, copia de segurança, atualiza e restaura; não instala `.ipa`); [conta Apple Developer](https://developer.apple.com/help/account/basics/about-your-developer-account) (teste no aparelho com Xcode; Team pessoal gratuito durante 7 dias); [programa pago](https://developer.apple.com/programs/whats-included/) (99 USD por ano; TestFlight e App Store); [Modo de programador](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device); [TestFlight](https://developer.apple.com/testflight/); [instalar IPA com Xcode](https://help.apple.com/xcode/mac/current/en.lproj/devade83d1d7.html).

Não grave Apple ID, Team ID, certificados nem perfis neste repositório.

## O que o PC com Windows consegue fazer

1. Descarregue o artefacto `bussola-ipa-arm64` da corrida iOS deste ramo. Dentro está o `.ipa` sem assinatura.
2. No iPhone: Definições → Privacidade e segurança → Modo de programador, se o interruptor já aparecer. A Apple só o mostra depois de o aparelho ter sido emparelhado para desenvolvimento.
3. Instale **Apple Devices** pela Microsoft Store e ligue o iPhone por cabo. Serve para reconhecer o aparelho, não para instalar o `.ipa`.

Com só o Windows, o caminho oficial para o jogo abrir no iPhone é o **TestFlight**. Isso exige o **Apple Developer Program pago**. Sem essa conta, o Windows não fecha o ciclo.

## Caminho oficial com um Mac (conta gratuita ou paga)

O Godot e a Apple pedem macOS com Xcode para assinar e instalar.

1. No Mac, abra o Xcode e entre com a conta Apple. Sem programa pago, o Xcode trata a conta como Team pessoal: até 3 aparelhos, até 3 apps, e o perfil caduca em 7 dias. É preciso voltar a instalar depois disso.
2. Ligue o iPhone, confie no computador e ligue o Modo de programador.
3. A compilação deste repositório gera o `.ipa` com `CODE_SIGNING_ALLOWED=NO`. No Mac, o caminho estável é exportar o projeto iOS e assinar no Xcode: preencha o Team ID **só na máquina**, nunca no Git. No Xcode: Signing & Capabilities, escolha a equipe, Product → Destination o iPhone, Run.
4. Em alternativa, se já tiver um `.ipa` **assinado** para aquele aparelho: Xcode → Window → Devices and Simulators → o iPhone → Installed Apps → + → o `.ipa`.
5. No iPhone, abra **Bússola das Marés**. Na primeira vez pode ser preciso confiar no programador em Definições → Geral → VPN e gestão de dispositivos.

A foto da vila no aparelho real ainda não foi medida. O simulador deste ramo não a substitui.

## O que exige conta Apple paga

- TestFlight e App Store Connect.
- Certificados, identificadores e perfis no portal Certificates, Identifiers & Profiles.
- Distribuição para outras pessoas sem as reinstalar de 7 em 7 dias.
- O programa custa 99 USD por ano, ou o valor local indicado pela Apple.

Conta Apple gratuita chega para o Team pessoal no Xcode, no Mac, com as limitações de 7 dias acima. Não chega para TestFlight.

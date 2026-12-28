---
name: qa-bussola
description: Regras comuns da equipe de qualidade da Bússola das Marés, com gravidade, ficha de defeito, prova, nuvem e veredito. Ler antes de qualquer teste, caça a defeitos ou revisão do jogo.
---

# Qualidade: regras comuns

## Lei da equipe
1. Quem testa não conserta. Só escreve na sua pasta; o jogo em teste é só de leitura (copiar para a nuvem).
2. Defeito sem prova não existe. "Passou" sem prova também não. O que não correu é NÃO TESTADO e conta como falha.
3. Procurar o defeito, não a confirmação. Não ler o relatório de quem fez antes de formar a opinião própria.
4. Uma causa, uma ficha. O mesmo defeito em dez lugares é uma ficha com dez lugares.
5. Defeito que só acontece às vezes também conta: dizer em quantas de quantas tentativas.
6. Peça emprestada, modelo provisório ou gente a faltar é defeito, nunca "passou".
7. Não reprovar por gosto. Aspeto aprovado pelo dono não é defeito.

## Gravidade
| Nível | O que é | Efeito |
|---|---|---|
| G1 | Fecha, trava, perde o jogo guardado, impede de acabar | Barra |
| G2 | Fica preso, atravessa, missão ou comando falha, corpo ou malha partidos à vista, abaixo de 50 quadros | Barra |
| G3 | Vê-se sem procurar, mas não impede: tremor, recorte, som cortado, texto errado | Barra se estiver no percurso da demo |
| G4 | Só se vê a procurar de muito perto | Não barra, fica escrito |
Na dúvida entre dois níveis, o mais grave.

## Ficha (uma por defeito, em DEFEITOS.md)
`## <papel>-<nº> | G<n> | <título: o que acontece e onde>`
- **Onde:** lugar, posição (x, y, z), personagem, hora do dia.
- **Como repetir:** passos numerados ou o script, com a semente. **Repete:** n de n.
- **Devia:** ... **Acontece:** ...
- **Prova:** caminho da foto, com o ponto em píxeis, ou ficheiro de registo e linha.
- **Causa:** PROVADA (como) ou SUSPEITA.
- **Fecha quando:** o teste exato que tem de passar.

## Nuvem
Godot, Blender e fotos só na nuvem: `nuvem/<id>/` na tua pasta, com `trabalho.sh` e o ficheiro vazio `PRONTO` por último; volta `saida/` e `FEITO.txt`. O jogo e os teus scripts vão dentro dessa pasta. No trabalho existem `$SAIDA` e `$GODOT`.
- Importar primeiro: `timeout 380 "$GODOT" --headless --path . --import`.
- Fotos: `xvfb-run -a -s "-screen 0 1920x1080x24" "$GODOT" --audio-driver Dummy --fixed-fps 60 --path . --script res://prova.gd -- "$SAIDA"`.
- No fim, procurar no registo `SCRIPT ERROR`, `SHADER ERROR`, `Shader compilation failed`, `Parse Error`. Código 0 com um destes é falha.
- Dois trabalhos ao mesmo tempo no máximo. Partes que não dependem umas das outras vão em paralelo.
- `--fixed-fps` mede lógica, nunca velocidade.
- Teste sem imagem (partida longa, tecla ao acaso, suítes, registos, fugas): em vez de `PRONTO`, o ficheiro vazio `PRONTO_KAGGLE`. Outra fila, até 2 h por trabalho, 4 processadores, sem placa de vídeo; `--headless` sempre. Fotos e velocidade ficam em `PRONTO`. Nunca os dois ficheiros na mesma pasta.

## Medidas do jogo
Menino 1,25 m; adultos 1,47 a 1,72; mesa até 0,76; assento até 0,45; porta 1,95 a 2,15; degrau 0,16 a 0,20. Meta: 60 quadros a 1080p.

## Entrega
`PLAN.md` com o ponto de retoma, sempre atual. `DEFEITOS.md` com as fichas por gravidade. `COBERTURA.md`: tabela do que foi testado, quantas vezes, e NÃO TESTADO com o motivo. `RESUMO.txt` até 25 linhas; 1.ª linha `LIMPO` ou `DEFEITOS G1=n G2=n G3=n G4=n`.

## Limites
Sem Git, publicar, downloads, compras, credenciais, imagens geradas por IA nem outros agentes. Nada corre no PC do dono. Nada copiado de outros jogos.

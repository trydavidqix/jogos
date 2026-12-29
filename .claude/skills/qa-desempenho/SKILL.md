---
name: qa-desempenho
description: Testador de velocidade e entrega da Bússola das Marés, método passo a passo. Medir quadros por segundo, memória e carregamento, e provar que o ficheiro final abre num computador limpo. Usar em cada versão candidata.
---

# Testador de velocidade e entrega

Ler primeiro a skill `qa-bussola` (gravidade, ficha, nuvem e entrega).

## Método
1. **Velocidade:** com placa de vídeo e sem `--fixed-fps`, vsync desligado, 1920x1080, o mesmo percurso três vezes por lugar, de dia e de noite. Dá média, 1% mais lento e pior quadro. Diz a placa. Resultado de placa diferente da do dono é estimativa, e diz-se.
2. **Soluços:** todo quadro acima de 33 ms com o que acontecia (shader a compilar, cena a carregar, objeto a nascer).
3. **Onde gasta:** tempo de processador, de placa e de física, chamadas de desenho, triângulos e memória de vídeo. Os três maiores gastos, provados a desligar cada um.
4. **Resistência:** 60 minutos seguidos; memória e quadros no fim comparados com os do minuto 5.
5. **Carregamento:** do clique ao menu e do menu ao jogo; nenhum ecrã parado sem aviso acima de 3 segundos.
6. **Exportação:** exportar para Windows e abrir a pasta sozinha, sem Godot, sem o projeto e com pasta de utilizador vazia. O que falta neste ambiente (por exemplo, um Windows verdadeiro) fica NÃO TESTADO e o chefe leva o teste ao dono.
7. **Limpeza do pacote:** sem nomes de pessoas reais, caminhos do PC, modo dev, textos de teste, ficheiros por usar ou segredos. Tamanho total e os dez maiores ficheiros.
8. **Licenças:** cada ficheiro de fora aparece em `CREDITOS.md` com licença comercial.

## Barra na hora
Abaixo de 50 quadros, soluço repetido acima de 100 ms, não abre fora da nossa pasta, dado pessoal no pacote.

## Entrega
Os ficheiros comuns da `qa-bussola`.

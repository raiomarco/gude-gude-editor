# A boca e os pinos do funil procuram só por perto

O rascunho local `pr/funis-js` (3cdfa50c67489908dc3020986179390914945195) tem dois commits sobre a v2.7 (`0741412`) e altera só `fisica.js`. A grade mantém a ordem dos pinos de cada funil e limita as consultas aos pinos e aos buracos que ficam perto da bolinha. O sorteio preserva a sequência da v2.7.

O índice das bocas nasce na primeira vez que um cano tenta liberar uma bolinha. Nessa hora, quem já passou pelo laço tem a posição nova e quem ainda vai passar conserva a anterior. A lista de cada boca é feita na primeira tentativa daquele passo. As posições dos integrantes são lidas na hora de testar a vaga, e quem sai do cano entra na lista no mesmo passo.

Pistas sem pinos de funil mantêm os campos iniciais das bolinhas da v2.7. O contador de toques e o índice de pinos só são preparados quando a pista tem esses pinos. Pistas sem canhões pulam a consulta à grade dos gatilhos.

## O custo nos controles

Maratona tem 14 funis sem pinos e Cima1 tem zero funis. Com 200 bolinhas, nenhuma entrou num cano nos primeiros 720 passos. Na Maratona, a versão anterior preparava o índice das bocas no primeiro passo e chamava `atualizar` 144 mil vezes. A função voltava logo de início porque ninguém havia tentado sair. Em Cima1, a chamada já era pulada. Nas duas, `semGiro` era acrescentado a cada bolinha sem ser usado.

Um perfil por cenário e versão na CPU 20 deixou entre 60% e 66% das amostras do passo no WASM do Rapier. Em Cima1, o V8 registrou três `wrong map` em `passo` em cada versão. Na Maratona, registrou um em cada. A ablação de três rodadas mostrou variação de sinal ao retirar os campos ou adiar a preparação do índice separadamente. O custo extra do caminho comum é verificável. A atribuição dos 8,3% e 5,1% do spike anterior a uma única causa ficou inconclusiva. [Diagnóstico e controles](../spike-funis/diagnostico-10c.txt), [medição anterior](../spike-funis/partes.md)

## Medição na CPU 20

Surge, Node 26.13.1, semente 123456789. Cinco pares alternados por cenário, com um processo novo por corrida. Funis e Funil com pinos rodaram 1.800 passos. Maratona e Cima1 rodaram 720 passos. Cada célula mostra a mediana das corridas, v2.7 → revisão. Tempos em ms. O ganho usa a mediana das diferenças percentuais por par na média do passo. A faixa mostra o menor e o maior ganho por par.

| Pista | Bolinhas | Média | p95 | p99 | Pico | Passos > 16,7 ms | Ganho por par [faixa] |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Funis | 200 | 6,96 → 5,31 | 17,20 → 11,30 | 32,60 → 23,33 | 155,77 → 168,94 | 94 → 37 | 27,2% [15,0 a 55,4%] |
| Funis | 1.000 | 19,60 → 11,95 | 43,56 → 24,33 | 84,55 → 39,36 | 249,49 → 138,16 | 733 → 270 | 39,0% [30,5 a 49,9%] |
| Funil com pinos | 200 | 1,32 → 1,11 | 5,26 → 3,99 | 11,48 → 8,57 | 61,06 → 51,08 | 5 → 4 | 18,8% [2,1 a 31,3%] |
| Funil com pinos | 1.000 | 8,54 → 7,03 | 23,16 → 19,67 | 38,12 → 30,20 | 109,12 → 124,05 | 241 → 142 | 12,0% [−23,9 a 26,6%] |
| Maratona | 200 | 4,24 → 4,40 | 10,82 → 11,19 | 21,35 → 23,41 | 120,86 → 123,10 | 16 → 13 | −34,3% [−45,8 a 47,5%] |
| Maratona | 1.000 | 14,64 → 13,10 | 29,01 → 24,10 | 47,93 → 38,43 | 210,80 → 192,39 | 95 → 78 | 10,6% [−15,3 a 26,0%] |
| Cima1 | 200 | 3,49 → 2,67 | 9,21 → 6,79 | 16,36 → 13,09 | 66,30 → 51,12 | 7 → 4 | 19,6% [4,3 a 56,2%] |
| Cima1 | 1.000 | 11,25 → 11,94 | 24,22 → 28,21 | 37,26 → 39,39 | 121,58 → 116,97 | 88 → 96 | −8,2% [−68,3 a 11,4%] |

Funis melhorou a média nos cinco pares de cada lotação. Com 1.000 bolinhas, o ganho por par foi de 39,0% e o p99 caiu de 84,55 para 39,36 ms. No Funil com pinos com 1.000, o ganho por par foi de 12,0% e o p99 caiu de 38,12 para 30,20 ms. O pico mediano subiu nessa pista e em Funis com 200 bolinhas. Em Cima1 com 200, a média melhorou nos cinco pares.

A média mediana da Maratona com 200 subiu 0,16 ms na matriz. Em Cima1 com 1.000 subiu 0,69 ms. Rodamos a própria v2.7 dos dois lados para medir quanto os resultados variam com o mesmo código. Na Maratona com 200, a média variou de 11,5% de piora a 4,2% de ganho em três pares A/A. Em Cima1 com 1.000, a piora aparente foi de 7,7% a 17,5%. O p99 também variou com código idêntico.

Na repetição A/B, a média melhorou nos três pares dos dois controles. A Maratona com 200 foi de 3,11 para 2,69 ms, com ganho mediano de 15,5% por par e 10,8% no tempo de CPU da thread. Cima1 com 1.000 foi de 10,71 para 9,83 ms, com ganhos de 8,2% e 5,5%, respectivamente. Em Cima1, o p95 subiu de 23,19 para 24,10 ms e o p99 de 32,05 para 32,35 ms na repetição. Essas diferenças de cauda ficaram abaixo das oscilações observadas no A/A. A matriz e a repetição dão evidência de ganho nos funis e de que a perda média nos controles não se repetiu. [Tomadas A/A e A/B adicionais](../spike-funis/diagnostico-10c.txt)

[Ordem, carga, métricas e assinaturas das corridas](../spike-funis/medidas-10c.jsonl)

## Provas na v2.7

As 43 referências de `bancada-2.7` e os 14 snapshots do Rapier bateram. As assinaturas bateram em todas as corridas do A/B. Os arquivos de referência são os de `d7d9966`. A conferência desta rodada foi feita em Node. A prova de pixels está pendente. [Saída dos conferidores e hashes](../spike-funis/provas-10c.txt)

## Encaixe com os PRs

O merge simulado com `pr/leituras-rapier` pede levar `velocidadeEm` e `leitura` para a função do pino. Com `pr/preparar-pista`, a criação do mundo usa os dados do preparo compartilhado e precisa inicializar `toquesNoPino` nos mundos com pinos de funil.

`pr/pas-rapidas` e `pr/queda-ladrilhos` já conflitam com a v2.7. As demais branches verificadas aceitam o merge textual. [Recibo por head](../spike-funis/encaixes-10c.json)

A [parte 2](funis.md) troca o Rapier separadamente.

## Reprodução

Exporte localmente as duas revisões com `git archive`. Com a CPU 20 reservada e a carga registrada, rode o A/B com os scripts da bancada.

```bash
taskset -c 24-27 node bancada/ab.mjs "$base" "$novo" 20 cima4,cima1 200,1000 12 5
taskset -c 24-27 node bancada/ab.mjs "$base" "$novo" 20 funis,funil-com-pinos 200,1000 30 5
```

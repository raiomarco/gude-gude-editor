# O Rapier 0.21 roda mais leve com 1.000 bolinhas e muda a corrida

Com 1.000 bolinhas, o SIMD reduziu de **20,5% a 38,3%** o tempo por passo em relação ao otimizado. O deterministic reduziu de **15,7% a 27,4%**. São medianas das reduções pareadas por rodada. A troca muda quem vence e quem cai.

## Tempo por passo

Valores em **ms/passo**. Menor é melhor.

| Pista | Bolinhas | v2.7 | Otimizado | + deterministic | + SIMD | A/A |
|---|---:|---:|---:|---:|---:|---:|
| Circuito Espacial | 200 | 0,877 | 0,720 | 0,752 | 0,658 | 9,9% |
| Circuito Espacial | 1.000 | 6,026 | 4,630 | 3,460 | 3,260 | 17,9% |
| Salões e Turbos | 200 | 0,934 | 0,699 | 0,797 | 0,781 | 6,0% |
| Salões e Turbos | 1.000 | 4,766 | 4,240 | 3,078 | 2,618 | 5,6% |
| Grande Prêmio | 200 | 1,490 | 1,343 | 1,040 | 1,020 | 9,4% |
| Grande Prêmio | 1.000 | 4,840 | 5,272 | 4,198 | 3,335 | 15,3% |
| Maratona | 200 | 1,443 | 1,270 | 1,074 | 1,088 | 10,1% |
| Maratona | 1.000 | 4,914 | 4,417 | 3,725 | 3,572 | 14,9% |

**A/A geral de 10,5%** em 26 pares. Com 1.000 bolinhas, o deterministic ganhou do otimizado em 12 de 12 pares e o SIMD em 10 de 12. Com 200, a ordem dos tempos mudou entre tomadas em vários cenários. [Dados de todas as tomadas](medicoes-2.7.jsonl).

## O que muda para quem assiste

Nas oito combinações da tabela, a v2.7 e o otimizado repetiram as mesmas assinaturas e eventos. Deterministic e SIMD também coincidiram entre si nas oito, com a semente usada. A assinatura final mudou em todas quando a base passou da 0.14 para a 0.21.

- **Circuito Espacial, 200 bolinhas.** A primeira chegada passou de 33,9 s para 38,9 s. A v2.7 teve 200 chegadas e zero quedas até 60 s. Com 0.21 foram 196 chegadas, três quedas (14, 174 e 74) e uma bolinha ainda na pista.
- **Circuito Espacial, 1.000 bolinhas.** A 972 foi a primeira chegada registrada na v2.7 e caiu com 0.21. Só 21 bolinhas caíram nas duas versões, de 64 quedas na v2.7 e 67 com 0.21. A quantidade de chegadas aos 60 s ficou próxima, de 580 para 576.
- **Salões e Turbos, 1.000 bolinhas.** As primeiras chegadas vieram por volta dos 35 s nas duas versões. Só 17 bolinhas caíram nas duas, de 131 na v2.7 e 115 com 0.21, e a primeira chegada registrada mudou de 211 para 969.
- **Grande Prêmio.** Com 1.000 bolinhas, a 991 venceu na v2.7 e caiu aos 38,8 s na 0.21, em que venceu a 990. O último cruzamento passou de 138,6 s para 146,9 s. As chegadas foram de 999 para 996 e as quedas de uma para quatro. Com 200 bolinhas, a primeira mudou da 44 para a 27.
- **Maratona.** Com 1.000 bolinhas, no primeiro minuto caíram as bolinhas 553 e 801 na v2.7 e a 160 na 0.21. O pelotão ainda estava na pista. Na prova a partir do checkpoint final, as 30 chegaram em até 2,74 s nas duas versões. A primeira mudou da bolinha 2 para a 0. A corrida inteira desde a largada ficou fora da janela medida.
- **Portal e encontro, 200 bolinhas.** O portal continuou levando as bolinhas ao trecho de saída. As passagens foram de 199 para 200, com 21 bolinhas atravessando no mesmo passo nas duas versões. As quedas diminuíram de sete para cinco. Só as bolinhas 58 e 86 caíram nas duas, em momentos diferentes. A primeira a cruzar a chegada mudou da 173 para a 164.
- **Queda de blocos.** Com a agenda de cortes da bancada, Portal e encontro e Apocalipse repetiram a ordem dos cortes e os mesmos IDs e passos de queda. Houve 200 quedas em cada pista. A única passagem de portal no ensaio com cortes ocorreu com a bolinha 199, no mesmo passo em todas as variantes.

As provas de queda usam a agenda da bancada. O ensaio em Node cobre a física, sem o desenho e a cadência do jogo fechado. Os segundos de corrida acima são simulados. [Dados das provas de compatibilidade](compatibilidade-2.7.jsonl).

## Como foi medido

- **v2.7** é `0741412` com Rapier 0.14.0. **Otimizado** é `96ccda2` com o mesmo motor.
- **Deterministic** e **SIMD** usam `96ccda2` com as builds do Rapier 0.21.0. O carregador adapta a chamada que passou a receber `softBodies`.
- A Maratona é a quarta pista oficial (`cima4`). A matriz tem quatro pistas com 200 e 1.000 bolinhas.
- Cada tomada abre um Node 26.13.1 na CPU 14 do surge e mede 3.600 passos fixos de 1/60 s a partir da largada, com semente `123456789`. O cronômetro cobre o passo completo da simulação. A carga inicial e o desenho ficam fora da medição.
- Cada rodada intercala as quatro variantes com uma repetição da v2.7 (A/A). A ordem gira entre as rodadas. A tabela usa a mediana das médias por passo da v2.7 A e de cada variante. O A/A mede quanto a tomada B da v2.7 diferiu da A, em valor absoluto, por par.
- Os dados da F36 foram reaproveitados. O Circuito Espacial com 200 bolinhas tem cinco rodadas completas. O cenário de 1.000 inclui três rodadas completas e duas tomadas avulsas da quarta, preservadas no arquivo bruto. A tabela usa rodadas completas.
- As pistas de estresse ficaram fora desta rodada.

### Reprodução

Com as duas bases exportadas para diretórios locais e o Node disponível na unidade do usuário:

```sh
python3 bancada/rapier-novo/baixar.py
systemd-run --user --unit=gude-f36b-serie --wait --collect -p 'CPUAffinity=14 15' \
  --working-directory="$PWD" /usr/bin/python3 bancada/rapier-novo/serie-2.7.py \
  "$ORIGINAL" "$OTIMIZADO" bancada/rapier-novo/medicoes-2.7.jsonl
python3 bancada/rapier-novo/resumir-2.7.py bancada/rapier-novo/medicoes-2.7.jsonl
```

Depois da série, rode o mesmo script com `--compatibilidade` e o destino `bancada/rapier-novo/compatibilidade-2.7.jsonl`. Ele registra as chegadas com os tempos simulados, o ID e passo de cada queda, as passagens de portal e os cortes que a bancada aplicou. Os dois modos gravam e sincronizam cada tomada antes de iniciar a próxima.

# M162: o tempo da F146 (puxar da biblioteca) e da F145 (setas) no Chrome, no buck

Escrito em 24/12/2026, antes de qualquer número. O código do editor não muda. Resultado em `RESUMO.md`.

| Medida | Base (V) | Candidata (C) | Pistas |
|---|---|---|---|
| Puxar Reta, Turbo solto e Canhão | `d0b95eca` | `9a5d6bb0` | cima1, tudo-caro e canhoes-198 a 4×; tudo-caro também a 1× |
| Ligar as setas 6 vezes | `d0b95eca` | `c73eca2c` | maratona, tudo-caro e longa a 4× |

- **Envio do mouse:** de dentro do Chrome (`gpuBenchmarking`), 120 movimentos a 60 por segundo, como a Q161 provou. Mais de 3 movimentos seguidos sem quadro invalida a tomada.
- **Ordem:** 8 rodadas de 4 tomadas (V C C V, depois C V V C), um Chrome novo por tomada e um por vez.
- **CPU alheia:** medida antes, durante e depois de cada tomada, sobre os 18 processadores. Acima de 25% em qualquer uma, a tomada é descartada e refeita na mesma posição. As descartadas ficam nos dados.
- **Prioridade:** o Chrome nasce na normal; o node de cada tomada baixa a dele logo depois.
- **Controles:** `igual` (base contra base, 8 rodadas) e `atraso` (base contra base com 5 ms plantados por montagem, ou em `prepararSetas`, no lado C; 2 rodadas). O de puxar é na cima1; o das setas, na tudo-caro.
- **Jogo ou tela cheia:** o lote para.

- **Mudança às 07h52, depois do controle `igual` de puxar e antes de qualquer número de candidata ou das setas:** 24 de 56 tomadas caíram pela carga alheia, e o plano não cabia no prazo. O controle das setas passou de três pistas para uma, e a ordem virou: puxar na tudo-caro a 4×, setas (tudo-caro, maratona, longa), puxar na cima1, na canhoes-198 e na tudo-caro a 1×. As contas passaram a arredondar em 3 casas, para um resto de ponto flutuante não contar como diferença. A regra não mudou.

## Regra

- **Ruído:** mediana, nas 8 rodadas, da diferença entre as duas tomadas da base.
- **GANHO:** a mediana passa do ruído e ao menos 7 de 8 rodadas também.
- **PIORA:** qualquer métrica cuja mediana passe do ruído para o lado ruim. Vai no relato mesmo com ganho em outra.
- `igual` com GANHO: tudo vira indício. Cabe uma repetição do controle, e as duas aparecem.
- Encontros abertos num lado e fechados no outro em 2 ou mais rodadas: célula sem conclusão.
- Estado final diferente entre os lados descarta a medida inteira. Nas setas, o estado é a lista inteira de setas, não só o número.

## Rodar

```sh
bash bancada/m162/rodar.sh 2026-12-24T08:30:00-03:00   # blocos de até 3 min; continua de onde parou
node bancada/m162/contas.mjs                           # as tabelas
```

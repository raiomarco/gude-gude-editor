# Rapier na bancada da v2.0

## Rodada 2 — v2.0

O editor da v2.0 (`6e572f1`) usa Rapier 0.14.0. A largada ganhou folga e
novo espaçamento, os limites para pular paredes mudaram e o motor ganhou
portais e queda de blocos. Por isso, a comparação da versão do motor usa
a mesma física da v2.0 em todos os grupos. Nas três variantes 0.21.0,
o carregador de laboratório acrescenta `mundo.softBodies` à chamada de
`physicsPipeline.step`, a mesma adaptação da F5. O Testar continua carregando
a 0.14.0.

As quatro pistas usam 3.600 passos desde a largada, semente `123456789`,
200 e 1.000 bolinhas. Cada combinação de versão e rodada abre um processo
Node 26.13.1, na CPU 18 do surge, com três rodadas. O cronômetro cobre o
passo completo da corrida. Os números históricos da 1.95 vêm do README
da F5 no commit `58023c0`, com cinco pares na CPU 22. As diferenças entre
rodadas incluem a geometria, a carga do surge e a CPU usada.

### Desempenho e determinismo

Cada célula mostra **p50 / p99 em ms na 1.95 → v2.0**. São medianas dos
percentis calculados por processo. [Dados das 96 corridas](medicoes-v2.jsonl).

| Pista | Bolinhas | 0.14.0 | 0.21.0 estável | 0.21.0 SIMD | 0.21.0 deterministic |
|---|---:|---|---|---|---|
| cima1 | 200 | 1,095 / 7,557 → 1,294 / 9,340 | 0,581 / 13,289 → 0,647 / 15,078 | 0,588 / 13,802 → 0,584 / 14,466 | 0,612 / 13,091 → 0,731 / 13,054 |
| cima1 | 1000 | 6,065 / 13,235 → 7,573 / 19,332 | 3,534 / 7,910 → 3,892 / 11,799 | 3,025 / 6,412 → 3,474 / 12,451 | 3,747 / 8,066 → 4,118 / 11,954 |
| cima2 | 200 | 1,058 / 1,813 → 1,487 / 2,274 | 0,614 / 2,396 → 0,699 / 1,507 | 0,529 / 2,314 → 0,591 / 1,242 | 0,657 / 2,386 → 0,721 / 1,359 |
| cima2 | 1000 | 6,193 / 10,513 → 6,882 / 15,289 | 3,530 / 6,562 → 4,401 / 9,087 | 2,996 / 5,074 → 3,436 / 6,412 | 3,895 / 6,714 → 4,593 / 8,238 |
| cima3 | 200 | 1,358 / 8,709 → 1,390 / 8,276 | 0,734 / 8,420 → 0,838 / 8,605 | 0,677 / 7,740 → 0,800 / 6,840 | 0,812 / 8,797 → 0,894 / 8,179 |
| cima3 | 1000 | 7,729 / 12,071 → 8,862 / 12,838 | 4,178 / 7,254 → 5,281 / 8,124 | 4,053 / 6,431 → 4,864 / 9,991 | 4,819 / 8,660 → 5,495 / 9,375 |
| cima4 | 200 | 3,306 / 13,194 → 3,436 / 15,508 | 1,297 / 16,083 → 1,436 / 12,111 | 1,350 / 15,289 → 1,716 / 13,550 | 1,545 / 16,669 → 1,514 / 10,007 |
| cima4 | 1000 | 16,946 / 23,676 → 16,879 / 25,849 | 8,421 / 12,134 → 9,112 / 13,777 | 7,733 / 12,420 → 9,520 / 16,313 | 9,352 / 13,127 → 9,449 / 20,301 |

Na Maratona com 1.000 bolinhas, a 0.21.0 estável reduziu p50 de 16,879 para
9,112 ms e p99 de 25,849 para 13,777 ms. No Circuito Espacial com 200, o p99
subiu nas três variantes 0.21.0, embora o p50 tenha caído.

A 0.14.0 com o editor intacto deu `IGUAL` nos oito casos oficiais do
conferidor da v2.0. Os builds 0.21.0 repetiram a assinatura final nas três
rodadas e coincidiram entre si nos oito cenários. As oito assinaturas
diferiram da 0.14.0. Nenhuma das 96 corridas deixou posições inválidas.
A troca continua sendo uma medição isolada do motor.

Uma prova sem cronômetro exercitou dois casos novos da v2.0 com 200
bolinhas. Em `portal-e-encontro`, as três variantes 0.21.0 registraram
200 passagens e 5 quedas, ante 199 e 7 na 0.14.0. Em `apocalipse`, as
quatro versões executaram os nove cortes da referência e terminaram
com a assinatura final `a1f7514e`. [Dados da prova](compatibilidade-v2.jsonl).

### Rapier 0.21.0 deterministic com otimizado-2.0

O ensaio integrado usou `bae28456c04fd1e78ebaaea27fb438a761b512d5` com as mesmas
quatro pistas, duas lotações e três rodadas. As assinaturas finais
coincidiram com a 0.21.0 deterministic na base da v2.0. Na Maratona com
1.000 bolinhas, o p50 passou de 9,449 para 5,516 ms e o p99 de 20,301 para
9,442 ms. [Dados das 24 corridas](medicoes-otimizado-v2.jsonl).

p50 / p99, em ms por passo.

| Pista | Bolinhas | Deterministic na v2.0 | Deterministic + otimizado-2.0 |
|---|---:|---|---|
| cima1 | 200 | 0,731 / 13,054 | 0,550 / 14,931 |
| cima1 | 1000 | 4,118 / 11,954 | 3,137 / 8,585 |
| cima2 | 200 | 0,721 / 1,359 | 0,516 / 1,051 |
| cima2 | 1000 | 4,593 / 8,238 | 3,203 / 5,747 |
| cima3 | 200 | 0,894 / 8,179 | 0,674 / 5,643 |
| cima3 | 1000 | 5,495 / 9,375 | 3,905 / 8,012 |
| cima4 | 200 | 1,514 / 10,007 | 1,034 / 13,071 |
| cima4 | 1000 | 9,449 / 20,301 | 5,516 / 9,442 |

### Reprodução

```sh
python3 bancada/rapier-novo/baixar.py
bash bancada/rapier-novo/serie-v2.sh rapier-v2.jsonl .
bash bancada/rapier-novo/serie-v2.sh rapier-integrado.jsonl "$OTIMIZADO" deterministic-otimizado
```

A terceira opção de `serie-v2.sh` aceita uma lista de variantes separadas
por vírgula. `intermediaria` reproduz o ensaio com 0.19.3, registrado na F5
histórica. Ela ficou fora da matriz desta rodada.

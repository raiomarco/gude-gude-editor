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

### Reprodução

```sh
python3 bancada/rapier-novo/baixar.py
bash bancada/rapier-novo/serie-v2.sh rapier-v2.jsonl .
bash bancada/rapier-novo/serie-v2.sh rapier-integrado.jsonl "$OTIMIZADO" deterministic-otimizado
```

A terceira opção de `serie-v2.sh` aceita uma lista de variantes separadas
por vírgula. `intermediaria` reproduz o ensaio com 0.19.3, registrado na F5
histórica. Ela ficou fora da matriz desta rodada.

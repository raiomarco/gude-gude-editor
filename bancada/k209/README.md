# K209: lados das paredes só perto do que mudou

Candidata: `v300/lados-perto` `78bb473b`. Base da ideia: junção de `origin/pr/lados-faixas` (8fa6db14) com `origin/pr/reuso-editor` (defe1f9f), sobre a v3.0 `4c7ba5b6`. A = essa junção, sem o patch. B = a candidata.

A ideia segue: na Tudo Caro, os lados ainda são 33% a 44% da montagem e 13% a 16% do gesto no Chrome com RTX.

Tempos com o surge carregado são só dimensionamento. load1 anotado nos JSONL. A/B/B/A no mesmo processo (Node) e em páginas A e B abertas juntas (Chrome).

## Reproduzir

```bash
# tarefa 1, fração dos lados
bash bancada/k209/gude-rodar-medida.sh
bash bancada/k209/gude-rodar-gesto-chrome.sh placa

# prova
bash bancada/k209/gude-rodar-prova.sh
bash bancada/k209/gude-rodar-refs.sh

# tempo
bash bancada/k209/gude-rodar-tempo.sh
```

As árvores `k209-arvores/` ficam fora do git: v3.0, junção A e cópias com erro plantado.

## Prova

- 22 pistas, 880 edições sorteadas (semente 2409): 0 diferenças por `Object.is` contra a v3.0.
- 64 referências da v3.0: 64 IGUAL.
- 4 erros plantados, 4 acusados: sem vizinhas, paredes diferentes, sem o lugar antigo, índice global.

## Tempo (segunda rodada, load1 16 a 33)

Node, mediana A → B, ganho positivo = B mais rápido:

| Pista | Soltar | Girar | Apagar |
|---|---:|---:|---:|
| Tudo Caro | 190 → 156 ms (+18%) | 133 → 129 ms (+4%) | 124 → 96 ms (+23%) |
| Cima4 | 120 → 104 ms (+14%) | 132 → 117 ms (+11%) | 102 → 86 ms (+15%) |
| Cima1 | 4,4 → 3,7 ms (+15%) | 4,4 → 3,7 ms (+15%) | 4,3 → 3,7 ms (+14%) |

Chrome RTX, só `reanalisar`. Diferenças da Tudo Caro e da Cima4 ficaram dentro do ruído A (máx−mín). Amostra única na Tudo Caro: A 256 ms, B 178 ms.

Não foi provado: imagem no Chrome, gesto real de mouse, máquina folgada.

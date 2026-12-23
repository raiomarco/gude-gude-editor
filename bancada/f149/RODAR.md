# F149: o que rodar na fase 2

**Nenhum roteiro daqui foi executado**, salvo o 3 e o 8. Se o controle ou a fumaça reprovar, desconfie primeiro do roteiro.

Na raiz da worktree, na branch `aud/f149`, com `git fetch origin` antes, Node 22 ou mais novo e sem instalar nada. No surge, ponha `systemd-run --user --scope --slice=app-carga.slice` na frente e só comece com load1 abaixo de 60. Os passos de navegador precisam de `PLAYWRIGHT_CORE` (o `index.mjs` do playwright-core) e `CHROMIUM` (o executável do Chrome). `ARGS_DO_CHROME` aceita opções a mais (no surge, as do Vulkan usadas na F116).

## Primeiro, a medida que decide (navegador, um por vez, nada mais rodando)

| # | Comando | Esperado | Reprova |
|---|---|---|---|
| 1 | `node bancada/f149/medir.mjs /tmp/f149-controle.jsonl --controle` | `CONTROLE OK` | `CONTROLE FALHOU`: não meça; o roteiro não enxerga a fila ou inventa uma |
| 2a | `node bancada/f149/medir.mjs /tmp/f149-v.jsonl --pistas tudo-caro --cpu 1` | uma linha por tomada e a decisão parcial | `INVÁLIDA`: envio irregular (P95 acima de 50 ms), evento perdido ou não real. Repita a célula |
| 2b | o mesmo com `--pistas tudo-caro --cpu 4` | idem | idem |
| 2c | o mesmo com `--pistas cima1 --cpu 1,4` | idem | idem |
| 2d | o mesmo com `--pistas canhoes-198 --cpu 1`, depois `--cpu 4` | idem | idem |
| 2e | `node bancada/f149/medir.mjs /tmp/f149-v.jsonl --resumo` | a linha `DECISÃO` das 6 células | `incompleta` |

O gesto: 1 toque, 500 ms de espera, 60 repetições a 30 por segundo (2 s) e solta. Uma peça do meio da pista, zoom 0,45, um Chrome novo por tomada, 3 tomadas por célula, placa de vídeo.

O que cada tomada anota: tempo do evento por repetição (`eventoMs`), tempo e número de montagens, tempo do quadro e intervalo entre quadros, atraso no início e no fim, repetições atrasadas (esperaram mais de 33,3 ms), **pendentes ao soltar**, e quantos px e ms a peça ainda anda na tela depois do `keyup`.

### Regra de arquivar

- **Há fila numa célula** (pista × CPU) quando 2 ou mais repetições ficam pendentes ao soltar, em mais da metade das tomadas válidas (mínimo de 3). Uma pendente é o evento que nasceu durante o último quadro: não é fila.
- **Nenhuma das 6 células com fila: ARQUIVAR.** Entregar só a medição, sem rodar o resto.
- Fila só com CPU 4×: seguir, e dizer que o ganho é de PC lento.
- Máquina carregada invalida a resposta «há fila»: repita com folga. «Sem fila» sob carga vale. No Windows `load1` é sempre 0; anote a carga à parte.

Só para informar, sem decidir a candidata: `node bancada/f149/medir.mjs /tmp/f149-e.jsonl --tecla e --pistas tudo-caro --cpu 1,4` mede o Q/E.

## Depois, só se houver fila: provas em Node (até 4 em paralelo a partir do 5)

| # | Comando | Esperado | Reprova |
|---|---|---|---|
| 3 | `node bancada/f149/arvores.mjs` | `árvores prontas: V C E1 … E6` | qualquer erro |
| 4a | `node bancada/f149/dirigido.mjs V` e `node bancada/f149/dirigido.mjs C` | `ok: true`: 61 montagens na V, 16 na C; 61 passos e 610 px nas duas | saída 1 |
| 4b | `node bancada/f149/prova.mjs V cima1 1 3` | `IGUAL`: a v2.97 contra ela mesma | qualquer diferença: roteiro com defeito |
| 5 | os seis erros, abaixo | `DIFERENTE`, saída 1 | `IGUAL`: a prova é cega para aquele erro. Saída 2 é queda, não acusação |
| 6a | `node bancada/f149/prova.mjs C cima1,cima2,cima3 1 12`, e com semente 2 | `IGUAL`, saída 0, `montouMais: false` | `DIFERENTE`; `primeira` diz o evento, os 4 anteriores e os campos |
| 6b | `node bancada/f149/prova.mjs C pecas-v25,botao-e-porta,portal-e-encontro,bumper-e-caixa 1 12`, e com semente 2 | idem | idem |
| 6c | `node bancada/f149/prova.mjs C canhoes-8,canhoes-cruzados,apocalipse 1 12`, e com semente 2 | idem | idem |
| 6d | `node bancada/f149/prova.mjs C tudo-caro 1 1`, com sementes 1 a 4 | idem | idem |
| 6e | `node bancada/f149/prova.mjs C canhoes-198 1 1`, com sementes 1 a 4 | idem | idem |
| 7 | `git diff --stat d0b95eca eadb04c5` | só `editor.js`, +11/−1. Física e desenho têm os mesmos bytes; os 57 casos do `conferir.mjs` não passam pelo editor e ficam para o fim, se a liderança pedir | outro arquivo |
| 8 | `node bancada/f149/mesclas.mjs` | `conflitosNossos: 0` | saída 1 |

### Erros plantados (já prontos em `arvores/`)

| Erro | O que faz | Comando |
|---|---|---|
| E1 | outra ação não conclui a montagem pendente | `node bancada/f149/prova.mjs E1 cima1 1 6` |
| E2 | a repetição não grava o passo do desfazer | `node bancada/f149/prova.mjs E2 cima1 1 6` |
| E3 | o quadro não conclui: a tela fica velha | `node bancada/f149/prova.mjs E3 cima1 1 6` |
| E4 | o quadro faz a montagem rápida, não a completa | `node bancada/f149/prova.mjs E4 cima1 1 6` |
| E5 | o mouse andando não conclui | `node bancada/f149/prova.mjs E5 cima1 1 6` |
| E6 | no arrasto, a rápida antes da completa | `node bancada/f149/prova.mjs E6 cima1 1 6` |

Se E5 ou E6 der `IGUAL`, suba para 20 sequências antes de concluir: dependem de o mouse cair entre uma repetição e o quadro.

## Por fim, a candidata no navegador (um por vez)

| # | Comando | Esperado | Reprova |
|---|---|---|---|
| 9 | `node bancada/f149/medir.mjs /tmp/f149-vc.jsonl --lados V,C --pistas tudo-caro --cpu 4 --rodadas 1`, repetido 3 vezes; idem nas outras células com fila | C com até 1 pendente ao soltar, e `estado final …: iguais` | `ESTADO FINAL DIFERENTE`; C ainda com fila; C com intervalo entre quadros pior que V acima do ruído |
| 10 | `node bancada/f149/imagem.mjs /tmp/f149-img.jsonl --pistas cima1 --dpr 1`; idem `tudo-caro` e `canhoes-198`, e DPR 2 | `PASSOU` | `V=C` com false; `V=V2` com false é ruído do roteiro; `V=X` com true é prova cega |

Com `--rodadas 1`, a ordem é sempre V, C. Para espelhar, alterne `--lados V,C` e `--lados C,V`.

## Quanto demora

| Passos | Estimativa | De onde saiu |
|---|---|---|
| 1 e 2 | 6 a 9 min | Conta: 20 tomadas de 15 a 25 s (abrir o Chrome, aquecer, 2,5 s de tecla e a fila escoar) |
| 3 a 8 | 8 a 15 min com 4 processos | A F144 gastou ~0,3 s por estado do editor nas pistas grandes; aqui são ~100 eventos e ~60 quadros por sequência. Nunca medido |
| 9 e 10 | 12 a 20 min | Conta: 12 a 36 tomadas de ~20 s, e 24 tomadas de ~30 s de imagem |

Total: 10 min se arquivar; 30 a 45 min se houver fila. Com a máquina carregada, conte o dobro. Se um comando passar de 2 minutos, divida por pista ou baixe as sequências.

No fim, apague `bancada/f149/arvores` e os `/tmp/f149-*`.

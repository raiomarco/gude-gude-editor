> **23/12: a F151 foi ARQUIVADA** pela regra do passo 2 (dados em `dados-medida/junta.jsonl`, load1 de 34 a 70). Pule os passos 7 e 9.

# F151 (X da junta) e F152 (Ctrl+Z e Ctrl+Y segurados): o que rodar na fase 2

**Só houve fumaça, na cima1** (23/12, surge, load1 de 50 a 66). Nada aqui está medido nem provado no acervo. Os números da fumaça não valem para decidir.

- F152: `v297/desfazer-segurado` (15e11c52), sobre a F149 (551fbc38), `editor.js` +36/−14.
- F151: `v297/junta-tentativas` (68b951b9), sobre a v2.97 (`d0b95eca`), `editor.js` +2/−2.

Na raiz da worktree, na branch `aud/f151`, com `git fetch origin` antes, Node 22 ou mais novo, sem instalar nada. No surge, só comece com load1 abaixo de 60 e ponha isto antes:

```bash
S="systemd-run --user --slice=app-carga.slice --scope -q"
export PLAYWRIGHT_CORE=<index.mjs do playwright-core> CHROMIUM=/usr/bin/google-chrome-stable
export ARGS_DO_CHROME="--use-gl=angle --use-angle=vulkan --enable-features=Vulkan,VulkanFromANGLE"
```

## 1. Primeiro, a medida que decide a F152 (um comando por vez, nada mais rodando)

| # | Comando | Esperado | Reprova |
|---|---|---|---|
| 1 | `$S node bancada/f151/medir.mjs /tmp/f152-controle.jsonl --controle` | `CONTROLE OK` | `CONTROLE FALHOU`: não meça |
| 2a | `$S node bancada/f151/medir.mjs /tmp/f152-v.jsonl --pistas cima1 --cpu 1` e depois `--cpu 4` | 2 linhas por tomada (Ctrl+Z e Ctrl+Y) | `INVÁLIDA`: envio irregular, evento perdido ou foto repetida. Repita |
| 2b | o mesmo com `--pistas canhoes-198 --cpu 1 --rodadas 1`, 3 vezes; depois `--cpu 4` | idem | idem |
| 2c | o mesmo com `--pistas tudo-caro --cpu 1 --rodadas 1`, 3 vezes; depois `--cpu 4` | idem | idem |
| 2d | `$S node bancada/f151/medir.mjs /tmp/f152-v.jsonl --resumo` | `DECISÃO` das 12 células | `incompleta` |

O gesto: 81 fotos distintas prontas (80 passos na pilha), 1 toque, 500 ms, 60 repetições a 30 por segundo, solta. Espera a página tratar tudo e faz o mesmo com Ctrl+Y.

**Regra:** há fila numa célula (pista × CPU × sentido) quando 2 ou mais comandos ficam pendentes ao soltar em mais da metade de 3 tomadas válidas.
**Sem fila nas 12 células: ARQUIVAR a F152** e pular os passos 3, 5, 6 e 8. «Sem fila» sob carga vale; «há fila» sob carga precisa ser repetido com folga.

Na mesma rodada, só informam e não têm candidata (só v2.97):

| # | Comando | O que olhar |
|---|---|---|
| 2e | `$S node bancada/f151/medir.mjs /tmp/f152-info.jsonl --gestos q,e --rodadas 1 --pistas cima1 --cpu 1` (depois as outras células, 3 vezes) | pendentes ao soltar |
| 2f | o mesmo com `--gestos barra` | `keydown/input/change` e montagens completas. Um `change` só, ou nenhuma fila: arquivar a ideia 4 da A37 |

O 2f mostra a peça e a barra usadas. Se o valor não mudar, ou bater no limite, a tomada não serve.

## 2. A medida da F151 (também sozinha)

| # | Comando | Esperado | Reprova |
|---|---|---|---|
| 4 | `$S node bancada/f151/medir-junta.mjs /tmp/f151-v.jsonl --pistas cima1 --cpu 1`, depois `--cpu 4`; repita com `tudo-caro` e com `cima4` | tentativas, tempo do clique ao quadro e tempo de abrir encontros. A cima1 não tem circuito, e o roteiro avisa | `o clique não soltou a junta` |
| 4b | `$S node bancada/f151/medir-junta.mjs /tmp/f151-v.jsonl --resumo` | `DECISÃO` | falta pista, CPU ou caso na lista |

**Regra:** a F151 vale numa célula se o tempo de abrir encontros nas tentativas passa do ruído (distância entre quartis) e de 5% do clique ao quadro. **Nenhuma célula: ARQUIVAR a F151** e pular o passo 7 e o 9.
Se valer, repita com `--lados V,J --rodadas 4`: a J tem de sair mais rápida acima do ruído, sem `RESULTADO DIFERENTE`.

## 3. Provas em Node (no máximo 2 comandos juntos: cada um abre 2 processos)

| # | Comando | Esperado | Reprova |
|---|---|---|---|
| 3 | `node bancada/f151/arvores.mjs` | `árvores prontas: V D J D1 … J3` | erro. Roda antes de 5, 6 e 7 |
| 5a | `$S node bancada/f151/prova.mjs V cima1 1 2`; `$S node bancada/f151/prova.mjs V cima1 1 2 --juntas` | `IGUAL` | roteiro com defeito |
| 5b | os erros, abaixo | `DIFERENTE`, saída 1 | `IGUAL`: a prova é cega. Saída 2 é queda, não acusação |
| 6a | `$S node bancada/f151/prova.mjs D cima1,cima2,cima3 1 6`; repita com semente 2 | `IGUAL`, `montouMais: false` | `DIFERENTE`; `primeira` diz o evento, os 4 anteriores e os campos |
| 6b | `$S node bancada/f151/prova.mjs D botao-e-porta,portal-e-encontro,pecas-v25,bumper-e-caixa 1 6`; semente 2 | idem | idem |
| 6c | `$S node bancada/f151/prova.mjs D canhoes-8,canhoes-cruzados,apocalipse 1 6`; semente 2 | idem | idem |
| 6d | `$S node bancada/f151/prova.mjs D tudo-caro 1 1`; sementes 2, 3 e 4 | idem | idem |
| 6e | `$S node bancada/f151/prova.mjs D canhoes-198 1 1`; sementes 2, 3 e 4 | idem | idem |
| 7a | `$S node bancada/f151/prova.mjs J cima1,cima2,cima3,canhoes-4,canhoes-8,canhoes-16,canhoes-198,apocalipse,botao-e-porta,bumper-e-caixa,canhoes-cruzados,funil-com-pinos,pecas-v25,portal-e-encontro 1 1` (se passar de 2 min, divida por pista) | `IGUAL` | idem |
| 7b | as pistas grandes, em 24 partes: o laço abaixo | 24 × 7 vezes `IGUAL` | idem |

```bash
export S; for p in tudo-caro cima4 funis longa roletas diagonal diagonal-200; do for i in $(seq 24); do echo "J $p $i 24"; done; done \
  | xargs -P2 -I{} bash -c '$S node bancada/f151/prova.mjs {}' > /tmp/f151-7b.txt; grep -c '^IGUAL' /tmp/f151-7b.txt; grep -v '^IGUAL' /tmp/f151-7b.txt | grep -v '"diferentes":0' | head
```

O `diagonal-602` ficou de fora do 7b: passa do limite de 200 peças do editor. Rode por último, se sobrar tempo.

**O que a prova compara.** F152: depois de cada evento, peças, tema, pilhas inteiras, próximo ID, escolha, opção aberta, câmera, arrasto e recados. Em cada quadro e em cada evento que conclui a montagem, também a análise, as setas, a âncora, a coluna de opções, o painel, o tema e a situação. No quadro, ainda os comandos do canvas. F151: em cada tentativa, os lugares, `ligacoes` e `cruzados`; no fim, a posição, a análise, o histórico e o recado.
Um ponto fica fora de propósito: `left` e `top` de elemento **escondido**. A coluna de opções guarda o lugar do último passo em que apareceu, e ele é refeito quando ela volta.

### Erros plantados

| Erro | O que faz | Comando |
|---|---|---|
| D1 | outra ação não conclui a montagem pendente | `node bancada/f151/prova.mjs D1 cima1 1 2` |
| D2 | o passo que apaga uma peça escolhida não monta na hora | `node bancada/f151/prova.mjs D2 cima1 1 2` |
| D3 | o quadro não conclui | `node bancada/f151/prova.mjs D3 cima1 1 2` |
| D4 | a foto que ganha porta não conclui o passo anterior | `node bancada/f151/prova.mjs D4 cima1 1 2` |
| D5 | o painel não é refeito no fim | `node bancada/f151/prova.mjs D5 cima1 1 2` |
| D6 | a seta logo depois do Ctrl+Z não o conclui | `node bancada/f151/prova.mjs D6 cima1 1 2` |
| D7 | a repetição pula uma foto da pilha | `node bancada/f151/prova.mjs D7 cima1 1 2` |
| D8 | com a pilha vazia, a âncora dos botões não é esquecida | `node bancada/f151/prova.mjs D8 cima1 1 2` |
| J1 | a montagem que fica sai sem abrir encontros | `node bancada/f151/prova.mjs J1 cima1 1 4` |
| J2 | a tentativa não olha se bate em outra peça | `node bancada/f151/prova.mjs J2 cima1 1 4` |
| J3 | o mesmo, na junta em circuito | `node bancada/f151/prova.mjs J3 tudo-caro 15 360` |

## 4. As candidatas no Chrome

| # | Comando | Esperado | Reprova |
|---|---|---|---|
| 8a | `$S node bancada/f151/medir.mjs /tmp/f152-vd.jsonl --lados V,D --pistas tudo-caro --cpu 1 --rodadas 1`; depois `--lados D,V`, e V,D de novo; idem nas outras células com fila | D com até 1 pendente e `estado final …: igual nos dois lados` | `ESTADO FINAL DIFERENTE`, ou D ainda com fila |
| 8b | `$S node bancada/f151/imagem.mjs /tmp/f152-img.jsonl --candidata D --pistas cima1 --dpr 1`; idem `tudo-caro` e `canhoes-198`, e `--dpr 2` | `PASSOU` | `V=C` false. `V=V2` false é ruído do roteiro; `V=X` true é prova cega |
| 9 | o mesmo com `--candidata J`, em `cima1`, `tudo-caro` e `cima4` | `PASSOU` | idem |

A imagem abre 4 Chromes juntos. Com a máquina cheia, use `--um-por-vez`. Tempo (passos 1, 2, 4 e 8a) nunca roda junto com nada.

## Quanto demora

| Passos | Estimativa | De onde saiu |
|---|---|---|
| 1 e 2a a 2d | 25 a 45 min | conta: 18 tomadas com dois gestos. Na F149, a mesma tecla levou de 12 a 90 s para esvaziar a fila nas pistas grandes |
| 2e e 2f | 20 a 40 min | conta, pelo mesmo motivo; 54 tomadas de um gesto. Para encurtar, meça só a tudo-caro e a cima1 |
| 4 | 8 a 12 min | conta: 6 Chromes, até 24 cliques cada |
| 3, 5 e 6 | 12 a 20 min | fumaça: 2 a 4 s por 2 sequências na cima1; pistas grandes por conta |
| 7 | 40 a 70 min | fumaça: 9 s para 4 cliques na tudo-caro, com a carga dos módulos |
| 8 e 9 | 25 a 40 min | fumaça: ~30 s por imagem na cima1; pistas grandes por conta |

Total: ~1 h se as duas forem arquivadas; de 2h10 a 3h45 se as duas seguirem. Alguns comandos das pistas grandes com CPU 4× podem passar de 2 min por causa da fila da própria v2.97.

No fim, apague `bancada/f151/arvores` e os `/tmp/f151-*` e `/tmp/f152-*`.

## Onde cada candidata pode estar errada

**F152**
1. Quem ler a análise entre a repetição e o quadro por um caminho fora da lista de eventos (`pointer*`, `click`, `input`, `change`, `keydown`) lê a anterior. A roda do mouse e o `blur` não concluem: pela leitura, não usam a análise.
2. O passo do meio não refaz o painel. O único efeito que achei e que sobrevive ao passo é fechar a opção aberta, tratado à parte. Outro efeito escondido passaria pela leitura.
3. `faltaPorta` repete a regra de `arrumarBotoes`. Se o Felps mudar uma e não a outra, a porta pode nascer com o giro errado. Pelas fotos do editor o caso não acontece: elas são gravadas já arrumadas.

**F151**
1. Vale enquanto `cruzados` não olhar as paredes. Se um dia olhar, a tentativa decide diferente.
2. O ganho pode ser pequeno: abrir encontros é só uma parte de cada tentativa.
3. Sem abrir encontros, a tentativa calcula a caixa e a marca de botão na parede com as paredes inteiras. Hoje ninguém lê isso ali.

# F146, fase 2: o que rodar

Nada daqui foi rodado como prova. Na fase 1 rodaram só `contraexemplo.mjs` (4 s) e a fumaça de `prova.mjs` e `tempo.mjs`, **base contra ela mesma**, para achar defeito no roteiro. `navegador.mjs` nunca rodou.

Na raiz do repo, em `aud/f146`, depois de `git fetch origin`. Node 22 ou mais novo. Cada comando é independente depois do 0.

```sh
T=$HOME/f146-arvores          # pasta nova
G1=vazia,cima1,cima2,cima3,canhoes-4,canhoes-8,canhoes-16,apocalipse,botao-e-porta,bumper-e-caixa,canhoes-cruzados,funil-com-pinos,pecas-v25,portal-e-encontro
G2=cima4,tudo-caro; G3=canhoes-198; G4=diagonal,funis; G5=longa,roletas; G6=diagonal-200,diagonal-602
```

## 0. Árvores (segundos)

`sh bancada/f146/arvores.sh $T`

Cria `base`, `cand`, `reuso`, `reuso-cand` (sobre `v297/arrasto-reuso`), `grade`, `grade-cand` (sobre `v297/ima-grade`) e os 5 erros plantados. Se um trecho não for achado, ele para com erro.

## 1. Primeiro: o contraexemplo, que decide qual versão fica

`node bancada/f146/contraexemplo.mjs $T/base $T/pura $T/cand`

Esperado, igual a `dados/contraexemplo.txt`: `pura.choqueDiferente` 9 de 102, `cand.choqueDiferente` 0, `lugarDiferente` 0 nas duas.

**Decisão da liderança:** ficar com a guarda (imagem idêntica, já na branch) ou aceitar a `pura` como correção de um defeito da v2.97 (ver o README). Reprova a guarda: qualquer número diferente de 0 em `cand`.

## 2. Prova (até 4 em paralelo)

Um comando por grupo, `$G1` a `$G6`. Cada `prova.mjs` abre 2 processos, então **no máximo 2 comandos por vez**.

```sh
node bancada/f146/prova.mjs $T/base $T/cand 1461 --imagem --pistas $G1     # repetir com $G2 ... $G6
node bancada/f146/prova.mjs $T/reuso $T/reuso-cand 1462 --pistas $G1       # idem
node bancada/f146/prova.mjs $T/grade $T/grade-cand 1463 --pistas $G1       # idem
```

Os seis grupos somam 23 pistas × 21 peças × 8 = **3.864 movimentos** por par de árvores, fora o soltar.

- Esperado: `diferentes: 0`, saída 0; `base` com 2 montagens em todo movimento; `cand` com 1, salvo dois dedos e a vez do choque no Canhão (2).
- Reprova: `diferentes` maior que 0. **Pare e entregue o `dif`.**
- Também reprova a prova: `encaixesNoPrimeiro`, `comDoisDedos` ou `comChoque` zerado na soma dos grupos (o caso não foi exercitado).
- `choqueForaDaTela` pode ser maior que 0: ver o README, «O que muda e a tela não mostra».

## 3. Erros plantados: todos têm de sair com 1

```sh
node bancada/f146/prova.mjs $T/base $T/pura 1464 --pistas canhoes-8,canhoes-16 --pecas canhao --voltas 20
node bancada/f146/prova.mjs $T/base $T/sem-dois-dedos 1464 --pistas cima1,cima2 --pecas turbo_solto,reta --voltas 20
node bancada/f146/prova.mjs $T/base $T/sem-fim 1464 --pistas cima1 --pecas reta
node bancada/f146/prova.mjs $T/base $T/sem-primeiro 1464 --pistas cima1,cima2 --pecas reta,curva --voltas 10
node bancada/f146/prova.mjs $T/base $T/giro-acumula 1464 --pistas cima1 --pecas reta,curva --voltas 5
```

Esperado em `porCampo`: `choques` na `pura`; `lugar` nos outros, e só com `passo: 0` no `sem-primeiro`. Se um não acusar, repita com `--voltas 60`; se continuar, o defeito é da prova e ela não vale.

## 4. Relógio solto (só descreve, sai sempre com 0)

`node bancada/f146/prova.mjs $T/base $T/cand 1465 --solto --pistas cima4,tudo-caro,canhoes-8`

Anote `porCampo`. São esperadas diferenças em `peca` e `choques` (ver o README). `lugar` tem de continuar sem diferença.

## 5. Tempo em Node (sozinho na máquina; anote o load1)

```sh
node bancada/f146/tempo.mjs $T/base $T/cand --pistas tudo-caro       # e cima4, e canhoes-198
node bancada/f146/tempo.mjs $T/base $T/cand --pistas tudo-caro --encontros nao
node bancada/f146/tempo.mjs $T/reuso $T/reuso-cand --pistas tudo-caro   # e cima4, e canhoes-198
```

Esperado: `montagensPorMovimento` 2 → 1 em `reta` e `turbo_solto`, e 2 → perto de 1,13 em `canhao`. Só vale ganho maior que `ruidoAA`. Se passar de 2 min, separe com `--pecas`.

## 6. Física: 57/57 (por último)

```sh
for r in "" -extra -estresse -queda -botao-e-porta -v295 -v296 -v297; do echo $r; node bancada/conferir.mjs comparar $T/cand bancada/referencia-d0b95ec$r.json; done
```

Rode um arquivo por vez. Na F142: `estresse` 142 s, o único acima de 2 min; o sem sufixo 48 s, `extra` 32 s, `queda` 21 s, os outros menos de 1 s. O diff só toca `editor.js`, que a física não importa: é confirmação.

## 7. Navegador (a liderança marca a máquina)

```sh
node bancada/f146/navegador.mjs $T/base $T/cand saida-sw.jsonl --trios 7
node bancada/f146/navegador.mjs $T/base $T/cand saida-gpu.jsonl --trios 7 --raster gpu
node bancada/f146/navegador.mjs $T/base $T/cand saida-4x.jsonl --trios 7 --cpu 4
```

Repita com `reuso` e `reuso-cand`. Comece com `--trios 1 --casos cima4:reta`: é a primeira execução do roteiro. São 63 Chromes por linha; separe por `--casos` para ficar abaixo de 2 min.
Descarte trios marcados com «ENCONTROS EM ESTADO DIFERENTE». `encaixes` tem de ser igual nos três lados.

## Duração

| Parte | Estimativa | De onde saiu |
|---|---|---|
| 0 e 1 | 5 s | medido no buck, load1 perto de 12 |
| 2, por par de árvores | 3 a 5 min em sequência; `--imagem` custa mais | fumaça no buck: `vazia`, `canhoes-8` e `cima1` em 1,4 s; `tudo-caro` com 3 das 21 peças em 2,3 s |
| 3 | 1 min | mesma fumaça |
| 4 | 1 min | mesma fumaça |
| 5 | 8 a 15 min | conta: 9 casos × 8 tomadas × 150 movimentos; sem medida |
| 6 | 4 min | `bancada/f142/dados/fisica/tempos.txt`, mesma física |
| 7 | não estimada | nunca rodou |

Total sem o navegador: **cerca de 25 a 40 min** com a máquina livre; no surge carregado, conte o dobro ou mais. O `canhoes-198` não foi cronometrado e pode estourar os 2 min: nesse caso, separe com `--pecas`.

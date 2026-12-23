# F145: resultado em Node (23/12/2026, surge)

- **Decisão:** fica sem cache (S, 32cb1bec) com o conserto da borda (B, da24db76). `dados/S` e `dados/B` têm as saídas.
- **Achado na S:** 29 de 40.000 estados inventados diferentes (ponto 1 ulp fora da caixa da zona). Na B: 60.000 iguais, sementes 1, 2 e 3 (saída só no terminal; repetir com `dirigidos.mjs B <semente> 20000`).
- **Prova da B, semente 2:** 7.495 estados iguais em `prova.mjs`; editor inteiro com 0 diferenças em quatro rodadas. Física 57 de 57 na S; o `fisica.js` da B tem os mesmos bytes.
- **Erros plantados:** os sete acusados em `prova.mjs` e `dirigidos.mjs`. No editor inteiro, o `mut-so-x` passou (só afeta o cache, descartado); `mut-chave` e `mut-vizinha` foram acusados, 8 diferenças cada.
- **Tempo, Tudo Caro:** 75,5 -> 19,3 ms contra o `pr/setas-caixa`, 102,3 contra a v2.97. Surge ocupado: só dimensionamento.
- **Falta:** o tempo no Chrome, com CPU 4x, como a tabela do PR.

# F145: o que rodar na fase 2

Nada daqui foi rodado com a candidata. Código em `v297/setas-reuso`, dois commits sobre `v297/setas-caixa` (`f3e4ad08`):

- **S** = `32cb1bec`: sem cache.
- **R** = `3a6d6563`: S + os pontos das zonas guardados entre um quadro e outro.

Rode da raiz da `aud/f145`, com Node 22.7 ou mais novo, `git` e `tar`. Antes: `git fetch origin`, porque as árvores saem dos commits.
O comando 1 monta as árvores em `<tmp>/gude-f145` (12 pastas); os outros usam as mesmas. `--pasta=<caminho>` troca o lugar. Nenhum abre navegador.

## 1. A medida que decide (sozinho, antes de tudo)

```
node bancada/f145/medir.mjs
```

Imprime uma linha por pista (Tudo Caro, Cima4, 198 canhões) e a linha `DECISÃO`:

| `DECISÃO` | O que fazer |
|---|---|
| `PARE` (a base faz em menos de 4 ms na Tudo Caro) | Entregar só a medição. Sem PR, sem o resto daqui. |
| `fica só o 1º commit` (S cai 60% ou mais) | Descartar R: a branch volta para `32cb1bec`. Rodar o resto com **S** no lugar de R. |
| `ficam os dois commits` | Rodar o resto com **R**. |
| `nenhuma chega a 60%` | Parar e devolver à liderança. |

- A queda que decide é contra a base (`quedaDaBase`). `quedaDaV297` sai junto.
- `ruidoVcontraV2` compara a v2.97 com ela mesma. Se passar de 10% para qualquer lado, repita.
- `load1` sai antes e depois de cada pista. Máquina carregada: o número é só dimensionamento. No Windows ele é sempre 0; anote a carga à parte.
- `partesDaV297`: cada parte rodada sozinha (grade, `dentroDoPoligono`, chave de texto, `direcao`, e a chave numérica para comparar). A soma não precisa bater com o total.

## 2. A prova (até 4 em paralelo)

```
node bancada/f145/prova.mjs R leves 1 120
node bancada/f145/prova.mjs R tudo-caro 1 100
node bancada/f145/prova.mjs R cima4 1 100
node bancada/f145/prova.mjs R canhoes-198,diagonal,diagonal-200 1 100
node bancada/f145/prova.mjs R longa,funis 1 100
node bancada/f145/prova.mjs R roletas,diagonal-602 1 100
node bancada/f145/dirigidos.mjs R 1 20000
node bancada/f145/dirigidos.mjs R 2 20000
```

- São 4.020 edições em 35 pistas, e mais estados que isso, porque cada arrasto tem de 1 a 4 quadros além do soltar.
- Esperado: última linha `IGUAL: …` e saída 0. **Reprova:** `DIFERENTE` (saída 1; `primeira` diz passo, operação, seta e campo) ou qualquer exceção.
- Confira também `semMontar`: perto de 0. Estado que não monta não é comparado.
- `dirigidos` pode acusar uma diferença de 1 ulp (risco 1 do README). Se acontecer, guarde a linha `primeira` e devolva à liderança, sem ajustar a prova.

## 3. O editor de verdade, em Node (até 4 em paralelo)

O `editor-node.mjs` da F142 abre o editor com DOM e canvas de mentira. Nele toda chave começa ligada, então as setas entram nos comandos do canvas comparados.
`<P>` é o caminho que `node bancada/f145/arvores.mjs` imprime.

```
node bancada/f142/editor-node.mjs <P>/V <P>/R 14501 --passos 40 --pistas cima1,cima2,cima3,apocalipse,portal-e-encontro,pecas-v25,botao-e-porta
node bancada/f142/editor-node.mjs <P>/V <P>/R 14502 --passos 10 --pistas tudo-caro
node bancada/f142/editor-node.mjs <P>/V <P>/R 14503 --passos 10 --pistas cima4
node bancada/f142/editor-node.mjs <P>/V <P>/R 14504 --passos 10 --pistas canhoes-198
```

Esperado: `"diferentes":0`, saída 0. **Reprova:** outro número. Se passar de 2 minutos, baixe `--passos`.

## 4. Os erros plantados (até 4 em paralelo)

Já vêm prontos nas árvores `mut-*`. Aqui o certo é **acusar**: `DIFERENTE` e saída 1. Saída 0 com `IGUAL` quer dizer que a prova é cega para aquele erro e tem de ser consertada.

| Erro | Comando |
|---|---|
| A zona vizinha não toma a direção do ponto dividido | `node bancada/f145/dirigidos.mjs mut-vizinha 1 5000 --parar` |
| `iz` da última zona, não da primeira | `node bancada/f145/dirigidos.mjs mut-iz 1 5000 --parar` |
| `iz` velho, guardado com os pontos | `node bancada/f145/prova.mjs mut-iz-velho cima1 1 120 --parar` |
| Direção velha (o polígono igual, a zona mudou) | `node bancada/f145/dirigidos.mjs mut-direcao-velha 1 5000 --parar` |
| Não vê a zona que só andou na vertical | `node bancada/f145/prova.mjs mut-so-x cima1 1 120 --parar` |
| -0 igual a 0 | `node bancada/f145/dirigidos.mjs mut-zero 1 5000 --parar` |
| Chave numérica que junta pontos | `node bancada/f145/prova.mjs mut-chave cima1 1 120 --parar` |
| O editor em Node enxerga as setas | `node bancada/f142/editor-node.mjs <P>/V <P>/mut-so-x 14501 --passos 40 --pistas cima1` (`diferentes` maior que 0, saída 1) |

`mut-chave` parte da S; os outros, da R. Se só S ficar, valem `mut-chave` e, como teste da própria prova, os demais.

## 5. Física: os 57 casos (as 4 partes em paralelo)

`fisica.js` só ganhou um `export`, mas mudou.

```
node bancada/f145/fisica.mjs R 1
node bancada/f145/fisica.mjs R 2
node bancada/f145/fisica.mjs R 3
node bancada/f145/fisica.mjs R 4
```

Esperado: 4 + 3 + 12 + 38 = 57 iguais, 0 falhas. **Reprova:** saída 1 ou outra soma.

## Quanto demora

| Passo | Estimativa | De onde saiu |
|---|---|---|
| 1 | 20 a 60 s | Conta: 180 quadros, cada um com uma montagem e 5 chamadas de até ~40 ms (22 a 38 ms no brief) |
| 2 | 10 a 60 s cada | A prova da F144 levou 37 a 80 s por 100 edições nas pistas pesadas, com duas montagens completas por edição. Aqui é uma, rápida, por estado |
| 3 | não sei | A F142 não registrou o tempo. Os `--passos` são cautela minha |
| 4 | segundos cada | Param na primeira diferença |
| 5 | até ~80 s cada | Tempos da F142: estresse 142 s, base 48 s, extra 32 s, queda 21 s. A divisão da estresse em 3 é por contagem, não por tempo |

Total: uns 5 a 10 minutos com 4 processos. Com a máquina carregada, conte o dobro.

No fim, apague só a pasta `<tmp>/gude-f145`.

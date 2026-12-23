# F147: o que rodar na fase 2

**Nenhum roteiro daqui foi executado.** Só `node --check`, a extração das árvores e o carregamento dos módulos no DOM de mentira. Se a fumaça reprovar, desconfie primeiro do roteiro.

Na raiz da worktree, na branch `aud/f147`, com Node 22 ou mais novo e sem instalar nada. No surge, ponha `systemd-run --user --scope --slice=app-carga.slice` na frente e só comece com load1 abaixo de 60.

`fila.mjs` usa até 4 processos, para sozinho em 110 s e sai com 3 se faltar unidade: **repita o mesmo comando até aparecer COMPLETO**. Rode um lote por vez. `--resumo` só lê.

| # | Comando | Esperado | Reprova | Estimativa |
|---|---|---|---|---|
| 0 | `node bancada/f147/arvores.mjs` | «árvores prontas», 13 nomes | qualquer erro | 1 s |
| 1 | `node --expose-gc bancada/f147/memoria.mjs C2 tudo-caro` (depois `cima4` e `canhoes-198`; e as três com `R`) | `custoDaSegundaMB` até 30; `depoisDeCadaEdicao` estável entre a 2ª e a 3ª | sai com 1: passou do corte | 10 a 30 s cada |
| 2 | `node bancada/f147/fila.mjs fumaca` | 4 de 4, 0 diferentes | qualquer diferença, inclusive na R (é a base contra ela mesma: roteiro com defeito) | 10 s |
| 3 | `node bancada/f147/dirigidos.mjs C2`; idem `C1` e `J` | `reprovados: 0` | sai com 1 | 5 s cada |
| 4 | `node bancada/f147/fila.mjs controle` | E1 a E8, cada um acusado em pelo menos 1 | algum com 0 de N: a prova não vale | 2 min |
| 5 | `node bancada/f147/fila.mjs prova` | 85 unidades, 1.002 sequências, 0 diferentes | qualquer diferença | 8 a 12 min |
| 6 | `node bancada/f147/fila.mjs juncao` | idem, sobre a junção com a F144 | idem | 8 a 12 min |
| 7 | `node bancada/f147/fila.mjs c1` | 26 unidades, 0 diferentes (o 1º commit sozinho) | idem | 1 a 2 min |
| 8 | `node bancada/f147/fila.mjs contagem` | tabela de montagens por ação. C1 cai em desfazer e refazer; C2 também em tema e renomear | C1 ou C2 maior que R numa ação; coluna «vezes» é da R | 2 min |
| 9 | `node bancada/f147/fila.mjs fisica` | 8 de 8 com `diferentes: 0` | sai com 1; com 2, o Testar recusou a pista | 1 min |
| 10 | `node bancada/f147/fila.mjs conferir` | 17 unidades com código 0 (os 57 casos) | qualquer código diferente de 0 | 2 a 4 min |
| 11 | `node bancada/f147/tempo.mjs R C2 cima1`, um por vez, sem mais nada rodando | desfazer, refazer e tema bem abaixo; girar dentro do ruído | girar piora acima do ruído | 10 s |
| 12 | `node bancada/f147/tempo.mjs R C2 tudo-caro 8`; idem `cima4 8`, `canhoes-198 8`; e `R C1` nas três | idem | idem | 60 a 100 s cada |

Total: 40 a 50 min com vaga. Os passos 1 a 4 decidem se vale seguir.

**Decisões:**
- **Passo 1:** passou de 30 MB em alguma pista, pare e leve à liderança. Limite proposto: não guardar a segunda se a pista tiver mais paredes do que a maior que coube nos 30 MB.
- **Passo 12:** `soDimensionamento: true` quer dizer load1 acima de metade dos núcleos. O número serve só de dimensionamento.
- O tempo com os 198 canhões inclui a conta dos choques no ar, que continua sendo feita a cada ação. O ganho em % ali deve ser menor.

**De onde saiu a estimativa:** dados da F144 no surge em 23/12, madrugada: 4.500 estados do editor em 402 s com 4 processos, ~0,3 s por estado nas pistas grandes; e os tempos por referência da F142 (142 s na de estresse, aqui dividida por caso). Com load1 perto de 60, conte o dobro.

## Erros plantados (já prontos em `arvores/`)

| Erro | O que faz | Sozinho |
|---|---|---|
| E1 | nome e tema velhos ficam na pista | `node bancada/f147/prova.mjs E1 cima1 1 6` |
| E2 | a chave não vê x e y | `node bancada/f147/prova.mjs E2 cima1 1 6` |
| E3 | usa a penúltima sem conferir a chave | `node bancada/f147/prova.mjs E3 cima1 1 6` |
| E4 | os avisos de choque vão parar na guardada | `node bancada/f147/prova.mjs E4 canhoes-cruzados 1 6` |
| E5 | voltar à lista não solta nada | `node bancada/f147/dirigidos.mjs E5` |
| E6 | escreve o tema na pista guardada, em vez de copiar | `node bancada/f147/prova.mjs E6 cima1 1 6` |
| E7 | o Testar perde o nome e o tema | `node bancada/f147/prova.mjs E7 cima1 1 15` |
| E8 | F144 sem refazer as paredes vizinhas | `node bancada/f147/prova.mjs E8 cima3 1 12` |

Todos têm de sair com 1 e JSON na saída. Código 1 sem JSON é queda do roteiro, não acusação.

## Limites desta prova

- O DOM é de mentira: compara os comandos de canvas, não os pixels.
- A Cima4 passa do tamanho do campo, então o Testar a recusa; ali só o editor é provado.
- `lerPista` monta em `codigo.js`, fora do contador. As contagens são do `editor.js` e do `externo.js`.
- O 3D não entra em Node. `pista.tema` no 3D só é conferido no navegador.

## Navegador (depois, marcado pela liderança)

Partir de `origin/aud/f144-juncao:bancada/f144-navegador` (`comum.mjs`, `tempo.mjs`, `imagem.mjs`, `lote.ps1`). Em `REFS`: P = c74bdf8b, C = 746fbffd, 1 = 45f331a9; X = C com 1 pixel plantado; Z = C com o erro E1.

1. **Tempo:** acrescentar as ações `refazer` (Ctrl+Y) e `tema` (clique num botão de `#ed-temas` já aberto; o fim é o primeiro quadro pintado depois de `reanalisar`). E o fluxo «nova → Testar → Gerar código → Testar», até o primeiro quadro do Testar com a simulação pronta. Cima1, Tudo Caro, Cima4 (sem Testar) e 198 canhões; CPU 1× e 4×; 7 blocos espelhados P C C P.
2. **Imagem:** para cada tema disponível, clicar e fotografar o editor no quadro seguinte e 1 s depois, a lista de temas, o Testar 2D e o 3D. Depois Ctrl+Z e Ctrl+Y, com as mesmas fotos. Software e RTX, DPR 1 e 2. Z e X têm de ser acusados.
3. **Memória:** 20 edições com desfazer no meio, na Tudo Caro. Heap depois do GC e memória do processo da página, P contra C: é onde aparecem os `Path2D` da segunda pista.

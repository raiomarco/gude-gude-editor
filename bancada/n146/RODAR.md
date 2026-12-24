# N146: o que rodar no Chrome para a F146 e a F147

**Nada medido ainda.** Só houve uma fumaça de cada roteiro, na cima1, com gestos curtos e load1 perto de 40. O número dela não vale. Depois dela mudaram o lugar de aquecimento da F147 e a conferência de montagens; o caminho completo nunca rodou no Chrome.

| Frente | Base (V) | Candidata (C) |
|---|---|---|
| F146, puxar peça da biblioteca | `d0b95eca` (v2.97) | `9a5d6bb0` |
| F147, penúltima montagem, nome e tema | `16e03bc9` (reuso-editor) | `7bf0bd0a` |

Os arquivos saem de `git show`; não há árvore para montar.

## Preparar (no surge, na raiz da worktree, branch `aud/n146`)

```bash
git fetch origin
export PLAYWRIGHT_CORE=/home/raiomarco/.npm/_npx/9833c18b2d85bc59/node_modules/playwright-core/index.mjs
export CHROMIUM=/usr/bin/google-chrome-stable
export ARGS_DO_CHROME="--use-gl=angle --use-angle=vulkan --enable-features=Vulkan,VulkanFromANGLE"
S="systemd-run --user --slice=app-carga.slice --scope -q"; D=/tmp/n146-dados; mkdir -p $D
node bancada/n146/arvores.mjs     # 4 linhas com «sonda ok»
node bancada/n146/conferir.mjs    # «regra ok»
```

A pasta `_npx` é um cache: se sumiu, aponte para outro `playwright-core/index.mjs`.

## 1. Imagem (pode ir em paralelo, até 3 por vez)

A comparação é contada em eventos, então a carga atrasa mas não muda o resultado. Bloco A, depois o mesmo com `F147`:

```bash
for p in cima1 tudo-caro canhoes-198; do for d in 1 2; do echo "$p $d"; done; done | $S xargs -P3 -L1 sh -c 'node bancada/n146/imagem.mjs '$D'/img-F146-$0-$1.jsonl --frentes F146 --pistas $0 --dpr $1 --guardar '$D'/png'
```

- **Esperado:** 6 linhas `PASSOU` por frente (9 cenas na F146, 8 na F147).
- **Reprova:** `V=C` ou `estado V=C`. Os PNGs das cenas que diferem ficam em `$D/png`.
- **Roteiro com defeito, não a candidata:** `V=V2` falhou (ruído) ou `pixel acusado` falhou (prova cega).

As cenas: cada peça na mão, solta e desfeita; girar, desfazer, refazer, tema, tema desfeito e refeito, três setas com desfazer e refazer, e nome trocado antes de girar. Nas cenas «na mão», o relógio da página só anda com o mouse. Assim a espera de 120 ms do choque no ar cai no mesmo movimento nos dois lados.

## 2. Controle do tempo (um por vez, nada mais rodando)

```bash
$S node bancada/n146/tempo.mjs $D/igual.jsonl  --controle igual  --pistas cima1 --rodadas 4 --esperar 1 --minutos 3
$S node bancada/n146/tempo.mjs $D/atraso.jsonl --controle atraso --pistas cima1 --rodadas 2 --esperar 1 --minutos 3
```

- `igual` (a base contra ela mesma): nenhum `GANHO`. `PIORA` isolada numa métrica secundária é possível pelo acaso; em «evento» ou «até o quadro», não meça.
- `atraso` (5 ms plantados por análise no lado C): `PIORA` em «evento» nas três peças e em «até o quadro» nas quatro ações. Sem isso, o roteiro é cego.

## 3. Tempo (um por vez, nada mais rodando)

Um comando por célula. **Repita o mesmo comando até sair 0 ou 1**: ele pula as rodadas prontas.

```bash
T="$S node bancada/n146/tempo.mjs $D/tempo.jsonl --esperar 1 --minutos 3"
$T --frentes F147 --pistas cima1
$T --frentes F147 --pistas cima1 --cpu 1     # a suspeita de 0,35 ms a mais ao girar, vista em Node
$T --frentes F146 --pistas cima1
$T --frentes F146 --pistas tudo-caro
$T --frentes F146 --pistas canhoes-198
$T --frentes F147 --pistas tudo-caro
$T --frentes F147 --pistas canhoes-198
node bancada/n146/tempo.mjs $D/tempo.jsonl --resumo
```

| Saída | Quer dizer | O que fazer |
|---|---|---|
| 0 | terminou | seguir |
| 1 | `PIORA` acima do ruído | seguir medindo e levar à liderança |
| 2 | erro, `ESTADO DIFERENTE` ou `montagens inesperadas` | parar e avisar |
| 3 | load1 ≥ 10 | esperar e repetir; a rodada cortada é refeita inteira |
| 4 | o bloco acabou | repetir o comando |

O limite muda com `--carga-max N`. O load1 inclui o próprio Chrome. Acima de 10, só vale como indício: diga o limite usado junto do número. `INVÁLIDA` é envio irregular do mouse (P95 acima de 50 ms); a rodada não conta.

Placa, CPU 4×, um Chrome novo por tomada, 8 rodadas de 4 tomadas espelhadas (V C C V, depois C V V C).

- **F146:** Reta, Turbo solto e Canhão a 60 movimentos por segundo por 2 s. Tempo do evento, intervalo entre quadros (mediana e P95) e quadros perdidos. A pista perde a peça do meio, para haver onde encaixar, e as de 200 perdem as 4 últimas.
- **F147:** do evento ao fim do primeiro quadro pintado, com 1 pixel lido; e só a análise. 6 lugares na cima1, 2 nas grandes.

## Regra, escrita antes do número

- **Ruído** = mediana, nas 8 rodadas, da diferença entre as duas tomadas da base na mesma rodada.
- **Ganho só vai a PR** se, em pelo menos uma pista, o «evento» (F146) ou o «até o quadro» (F147) ganhar mais que o ruído, o geral e o da própria rodada, em **7 de 8 rodadas**. O resumo escreve `GANHO`.
- **Piora acima do ruído em qualquer ação ou métrica volta para a liderança**, mesmo com ganho em outra. O resumo escreve `>>> PIORA <<<`. A régua da piora é mais sensível de propósito: basta a mediana das rodadas passar do ruído geral.
- **Encontros diferentes:** a v2.97 deixa de abrir os encontros no arrasto quando a última conta passou de 8 ms. Se V e C caírem em lados diferentes dessa regra, a rodada não conta a favor. Se acontecer em 2 ou mais, a célula vai à liderança sem conclusão.
- Imagem ou estado diferente reprova, com qualquer tempo.

### Leitura da madrugada de 24/12 (escrita em 23/12, antes de qualquer número)

O `igual` tem até duas tentativas (`madrugada.ps1 -Armar -IgualVezes 2`), porque a regra o reprova por acaso em cerca de 40% das vezes; com duas, em 15% a 21%.

- **`igual` reprovado por `PIORA` na 1ª e aprovado na 2ª:** a noite vale, e as duas tentativas aparecem no resumo.
- **`igual` reprovado por `GANHO` em qualquer tentativa:** a noite inteira é só indício.
- **`ESTADO DIFERENTE` no log:** descarta a frente inteira, mesmo que a tabela diga `GANHO`.

## Quanto demora (estimativa, por contagem de gestos; nunca medido)

| Bloco | Tempo |
|---|---|
| Imagem, duas frentes, 3 por vez | 10 a 15 min, em 2 blocos de 5 a 8 min |
| Controles | 10 a 12 min |
| F147 na cima1, 4× e 1× | 20 min |
| F146, três pistas | 27 min |
| F147 na tudo-caro e na canhoes-198 | 27 min |

**Total: cerca de 1h40**, fora a espera por load1 abaixo de 10. Se um bloco de imagem passar de 5 min, rode uma pista por comando.

No fim, copie os `.jsonl` para `bancada/n146/resultados/`, faça commit e apague `/tmp/n146-dados`.

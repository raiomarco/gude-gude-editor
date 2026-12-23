# F148: arrumar cinco PRs (seis branches)

**Estado: escrito e não testado.** Só a comparação «código sem comentários», o `merge-tree`, o `node --check` e a carga dos módulos no DOM de mentira rodaram.

| Branch `aud/f148-…` | Sobre | O que mudou | Linhas |
|---|---|---|---:|
| `choques-cache` | `pr/choques-cache` | `sairDaConstrucao` esvazia os voos guardados, depois da confirmação | +1/−0 |
| `reuso-editor` | `pr/reuso-editor` | sai o parâmetro `falha` da volta do Testar | +2/−3 |
| `desenho-cache` | `pr/desenho-cache` | texturas só dos dois últimos temas | +7/−4 |
| `miniatura-cache` | `pr/miniatura-cache` | comentário de 09/12 devolvido | +3/−0 |
| `montagem-editor` | `pr/montagem-editor` | comentário ENCONTRO DE PISTAS devolvido | +3/−0 |
| `preparar-pista` | `pr/preparar-pista` | comentários do lado da rampa e dos narizes devolvidos | +2/−2 |

Os textos do Felps voltaram palavra por palavra. Só a posição e o recuo mudaram.

## Preparar (em sequência, uns 10 s)

Na raiz da `aud/f148`, depois de `git fetch origin`:

```bash
A=/tmp/f148-arvores; P=/tmp/f148-partes; S=bancada/f148/dados
bash bancada/f148/arvores.sh $A
node bancada/f148/mutantes.mjs $A         # 10 erros plantados
node bancada/f148/dividir.mjs $P          # tem de dizer «casos: 57»
mkdir -p $S
```

## 1. Rápidas (até 4 em paralelo)

Saída 0 passa e 1 reprova. Saída 2 é o roteiro que quebrou: conserte o roteiro, não conte como prova.

| Comando | Esperado | Duração (estimativa) |
|---|---|---|
| `bash bancada/f148/comentarios.sh $A` | três `"igual":true`, três controles `"igual":false`, `reprovou=0` | 3 s (medido) |
| `bash bancada/f148/mescla.sh` | `pares=117 mudaram=0`, sem linha de CONFLITO; nas duas sequências só `codificar-rapido` fica fora | 2 s (medido) |
| `node bancada/f148/choques.mjs $A/v297 $A/choques-cache` | `diferentes:0, falhas:0` | até 1 min |
| `node bancada/f148/voltar.mjs $A/v297 $A/reuso-editor` | `diferentes:0, falhas:0` | até 1 min |
| `node bancada/f148/voltar.mjs $A/pr-reuso-editor $A/reuso-editor` | `diferentes:0, falhas:0` | até 1 min |
| `node bancada/f148/texturas.mjs $A/v297 $A/desenho-cache` | `diferentes:0, falhas:0` | até 1 min |

Se `v297 × reuso-editor` acusar só `analise`, veja o campo antes de culpar o commit: rode `pr-reuso-editor × reuso-editor`. Igual aí quer dizer que a diferença já estava no PR.

## 2. Erros plantados (até 4 em paralelo; cada um tem de sair 1, com `diferentes` ou `falhas` acima de 0)

```bash
node bancada/f148/choques.mjs  $A/v297 $A/M-choques-nao-zera      # falha «saiu: N voos no cache»
node bancada/f148/choques.mjs  $A/v297 $A/M-choques-zera-antes    # falha «não confirmou»
node bancada/f148/choques.mjs  $A/v297 $A/M-choques-chave-frouxa  # voos diferentes
node bancada/f148/voltar.mjs   $A/v297 $A/M-voltar-sem-aviso      # aviso da volta
node bancada/f148/voltar.mjs   $A/v297 $A/M-voltar-sem-quadro     # quadros marcados: 0
node bancada/f148/voltar.mjs   $A/v297 $A/M-voltar-sem-montagem   # montagem não reaproveitada
node bancada/f148/texturas.mjs $A/v297 $A/M-temas-tres            # três guardados
node bancada/f148/texturas.mjs $A/v297 $A/M-temas-fila            # ordem de chegada, não de uso
node bancada/f148/texturas.mjs $A/v297 $A/M-temas-zera            # textura estragada com o desenho aberto
node bancada/f148/texturas.mjs $A/v297 $A/M-temas-nao-esquece     # sobra depois da restauração
node bancada/f148/choques.mjs  $A/v297 $A/pr-choques-cache        # o PR como está hoje: também tem de acusar
node bancada/f148/texturas.mjs $A/v297 $A/pr-desenho-cache        # idem: guarda os 8 temas
```

Um que saia 0 é defeito da prova.

## 3. Memória (4 processos por vez, 4 árvores × 2 pistas × 3 repetições)

```bash
for k in 1 2 3; do printf '%s\n' v297 mem-preparar mem-preparar-reuso mem-preparar-reuso-fina; done | xargs -P4 -I{} node --expose-gc bancada/f148/memoria.mjs $A/{} tudo-caro | tee $S/memoria-tudo-caro.jsonl
for k in 1 2 3; do printf '%s\n' v297 mem-preparar mem-preparar-reuso mem-preparar-reuso-fina; done | xargs -P4 -I{} node --expose-gc bancada/f148/memoria.mjs $A/{} cima4 | tee $S/memoria-maratona.jsonl
```

Cada linha: MiB a mais que o editor aquecido, em `aberta`, `testando`, `voltou`, `editou`, `saiu` e `abriuOutra`. `reaproveitou` tem de ser `true` nas árvores com `reuso` e `false` nas outras. Estimativa: 10 s por processo, uns 30 s por pista. É heap depois do GC, não tempo: rodar em paralelo não muda o número. Confira que saíram 12 linhas por pista.
Não há reprovação: é medida. **Decisão da liderança:** o que `voltou` e `saiu` têm a mais em `mem-preparar-reuso` é o que o corpo do `reuso-editor` precisa dizer.

- **A Maratona não passa pelo Testar do editor público**: tem 37.399 × 51.950 px, e o limite é 32.000. A medida dela usa um campo ampliado só na cópia temporária e não descreve um caso real. A Tudo Caro (200 peças) passa.
- **`saiu` deve continuar alto em `mem-preparar-reuso`.** Lido no código: `sairDaConstrucao` zera `montagemCompleta`, mas `analise` continua apontando para a mesma pista, e o preparo vive enquanto ela viver. O commit «solta a montagem guardada ao voltar pra lista» não solta a pista. Não mexi, por estar fora do pedido; o conserto provável é `analise = null` ali, com prova de que nada lê `analise` na lista.
- A memória do WebAssembly (o mundo do Rapier) não entra na conta.

## 4. Física (por último)

```bash
bash bancada/f148/fisica.sh $A/montagem-editor $P $S 4
bash bancada/f148/fisica.sh $A/preparar-pista $P $S 4
bash bancada/f148/fisica.sh $A/reuso-editor $P $S 4
bash bancada/f148/fisica.sh $A/juncao $P $S 4
```

Cada um: `iguais=57 diferentes=0` e saída 0. Um por vez, porque cada um já usa 4 processos. A F142 mediu 243 s somando os 57 casos em série: com 4 processos dá de 1 a 2 min por árvore. Com a máquina cheia, passe de 2 min trocando a pasta de partes por uma só com parte dos arquivos.
Nas duas primeiras o código é idêntico ao do PR, provado em `comentarios.sh`; se faltar vaga, a `juncao` é a que mais vale.

## 5. Navegador (a liderança marca)

```bash
node bancada/f148/imagem-temas.mjs $A/pr-desenho-cache $A/desenho-cache software 1
node bancada/f148/imagem-temas.mjs $A/pr-desenho-cache $A/desenho-cache gpu 2
node bancada/f148/imagem-temas.mjs $A/pr-desenho-cache $A/M-temas-zera software 1    # tem de sair diferente de 0
```

**Refeita em 23/12, 15h55:** com 33 fotos, o `M-temas-zera` passava (o padrão copia a textura no primeiro uso). A 34ª foto usa outro canvas; nela o `M-temas-zera` lança InvalidStateError, e o `M-temas-trocado` (textura do tema mais antigo) muda 26 fotos. A candidata: 34 iguais.

34 imagens por lado, `diferentes:0` e `distintas` de pelo menos 16. Estimativa, sem medida: 1 a 2 min cada (2 lados × 33 fotos × 60 quadros). Precisa de `PLAYWRIGHT_CORE` e do Chrome, como na F142.
À mão, falta ver a perda do canvas com o 3D aberto: a tela tem de voltar igual.

**Duração total:** uns 20 min com 4 vagas, sem o navegador. É conta minha a partir dos tempos da F142, não medida.

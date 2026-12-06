# F65 · O A/A da Maratona na RTX ainda não é estável

Em 06/12/2026 no surge, a repetição da v2.7 `0741412` contra ela mesma voltou a divergir no primeiro quadro de carregamento da Maratona, em modo simples, DPR 2 e custo interno de 2 ms. **Ainda não identificamos a causa nem uma condição válida que estabilize esse quadro.** Assim, `43b00b2` não passou pela prova integral pedida e não está pronto para publicação por esta frente.

## Diagnóstico novo

Chromium 159, janela Xvfb, RTX NVIDIA com Canvas 2D acelerado e ANGLE Vulkan, viewport 1280 × 720, relógio lógico fixo, barreira no WASM e duas composições nativas antes da captura, como na F64. O roteiro compara RGBA sem tolerância e usa fontes prontas antes de abrir.

| Experimento | Pares A/A | Resultado |
|---|---:|---|
| Repetição da F64 | 3 | 3 divergiram, somente no primeiro quadro de carregamento; canvas e janela; estado e física iguais |
| Leitura síncrona de um pixel do canvas depois do desenho e antes da captura | 3 | 3 divergiram no mesmo quadro |
| Leitura síncrona de um pixel antes do primeiro desenho | 2 | 2 divergiram no mesmo quadro |
| Leitura após cada `fill`, `stroke`, `clip` e `drawImage`, enquanto carrega | 1 | A/A igual, mas também mudou o RGBA de quadros posteriores em relação à coleta original |
| Mesmo procedimento com cópia para canvas auxiliar e leitura nele | 1 | A/A igual, mas também mudou o RGBA de quadros posteriores; coleta interrompida após o primeiro par |

As duas últimas intervenções não são uma condição aceita: mudam o resultado em relação à execução de referência e podem mudar a estratégia de renderização. Uma leitura após o desenho não corrigiu a divergência, mas isso não prova que todas as formas de sincronização da GPU sejam irrelevantes. Fonte e imagem assíncrona também não foram isoladas de forma suficiente para afirmar ou excluir uma causa. A F64 registrou os mesmos 2.054 comandos e argumentos de Canvas 2D nos lados comparados, mas isso não abrange necessariamente todos os estados internos ou recursos da GPU.

[Coletas JSONL](evidencias/) incluem hashes da janela e do canvas, estados e assinaturas. No teste com canvas auxiliar, os dois registros completos são válidos; a unidade foi interrompida antes de uma segunda repetição, sem utilizar os registros parciais como prova.

## Limites e próximos passos

A F64 em `spike/abrir-testar` (`70c2a17`) já havia registrado A/A e candidata sem divergências para Cima1 e a pista de 200 peças na RTX, e para as três pistas em software, agregando simples e 3D, DPR 1 e 2 e custos de 2 e 9 ms. Na Maratona RTX, o A/A da própria v2.7 divergiu; aqueles números não comprovam a paridade integral. Os dados históricos e o método estão em `bancada/abrir-testar/README.md` e `evidencias.tar.gz` naquela branch.

A próxima investigação deve registrar o estado completo do contexto e dos recursos usados no primeiro desenho, além dos comandos, e testar a sincronização sem mudar os quadros posteriores; uma alternativa é comparar traces de GPU dos três hashes recorrentes observados. Só após A/A estável por perfil e DPR cabe repetir a matriz completa, provar a página nas duas pontas e criar as branches de entrega. Não foram criadas `otimizado-2.7-abrir` nem `pages-2.7-abrir`; não houve push.

## Física independente

O conferidor da F64, com semente 123456789, 200 bolinhas, 3.600 passos e checkpoints a cada 60 passos, comparou `43b00b2` à v2.7 em 3/3 cenários iguais: Cima1 `8560450a`, Maratona `f2a77bc2` e Diagonal de 200 peças `bf54f5b3`. A Diagonal é a pista sintética do conferidor, distinta da montagem de 200 peças usada no navegador. [Registro](evidencias/fisica.log) · [referência](evidencias/fisica.json).

## Reprodução do diagnóstico visual

Extraia `0741412` em `<temp>/v27`. O roteiro desta pasta é uma cópia da F64 com as intervenções experimentais `F65_SYNC`, `F65_PRE`, `F65_EACH` e `F65_AUX`. Por exemplo, com `<temp>` já criado, rode cada comando sob uma unidade systemd separada, sem outra carga GUDE, após conferir load1 abaixo de 60:

```bash
systemd-run --user --unit=gude-f65-aa --collect --wait \
  --setenv=F64_PISTAS=cima4 --setenv=F64_MODOS=simples \
  --setenv=F64_DPRS=2 --setenv=F64_CUSTOS=2 \
  bancada/abrir-rtx/executar.sh rgba rtx <temp> v27 v27aa v27 v27aa v27 v27aa
```

Acrescente `--setenv=F65_SYNC=1`, `--setenv=F65_PRE=1`, `--setenv=F65_EACH=1`, ou ambos `--setenv=F65_EACH=1 --setenv=F65_AUX=1` para repetir as respectivas sondas. O navegador roda em escopo de 4 GiB e CPUs 4–11, e Node na CPU 2; o lançador registra e remove a linha própria de carga.

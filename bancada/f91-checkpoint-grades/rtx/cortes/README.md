# F91 · Seis cortes pararam na instabilidade do A/A da Maratona

A comparação na RTX de `ff9bc63` com `a174470` parou na Maratona em DPR 2, a 9 ms, com o Worker desligado. Nos três primeiros quadros da fase da porteira, a segunda tomada de `a174470` produziu os mesmos hashes RGBA da candidata. A primeira tomada de `a174470` produziu três hashes diferentes. A câmera efetiva, as poses e a assinatura da física coincidiram nos 93 quadros. A abertura em modo Simples coincidiu. [Hashes e câmera](divergencia.json) · [Tomadas a 9 ms](f91-cortes-rtx-ab-9-0.jsonl.gz)

| DPR | Custo | Cortes | RGBA candidata/base | RGBA A/A | Estado e câmera A/A e candidata/base |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 2 ms | 12 | 186/186 | 186/186 | 186/186 |
| 2 | 2 ms | 12 | 186/186 | 186/186 | 186/186 |
| 1 | 9 ms | 6 | 93/93 | 93/93 | 93/93 |
| 2 | 9 ms | 6 | 90/93 | 90/93 | 93/93 |

A 2 ms, Maratona e Tudo Caro completaram seus seis cortes em cada DPR. A 9 ms, a série alcançou apenas Maratona. As seis aberturas coincidiram e são contabilizadas à parte. O único aceite de RGBA anterior é o quadro 31 da fita de checkpoint de Cima1. A série encerrou na primeira falha, antes dos cortes da otimizada e das medições de janela. [Tomadas a 2 ms](f91-cortes-rtx-ab-2-0.jsonl.gz) · [Contagens](resumo.jsonl) · [Unidade systemd](unidade.log)

## Reprodução

Prepare o roteiro da F85 com `preparar-f85.sh` da F92, em `28e9915`, numa pasta vazia `/tmp/gude-rtx3-*`. Na pasta gerada `f85-exec/prova/f81/3d`, copie `perfil.mjs` e instale `chromium-cortes.sh` como `chromium.sh` executável. Aplique `python3 adaptar-cortes-rtx.py <pasta-da-F85>`. Crie `logs` na raiz do preparo. Use a unidade de carga com diretório de trabalho no checkout, chamando `bash cortes.sh <raiz-do-preparo> f91`. O roteiro preserva a comparação de câmera e quadros da F85 e usa Chromium em janela com NVIDIA Vulkan verificado por CDP.

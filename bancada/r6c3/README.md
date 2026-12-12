# R6c-3 · Abertura da Maratona na RTX

Caso da [R6c-2](../r6c2/README.md) em `0807e466e98b7b6a2d3e31504d0e0b7629562afb`. A [tabela histórica](../r6c2/evidencias/conjuntos.tsv) registra 4.519 aberturas `f983f813…`, 16 `ff4d4710…` e zero `1709cc59…` na base. O alvo apareceu na primeira tomada da candidata e em nenhuma das 630 repetições intactas.

A [sonda em janela](evidencias/gpu.json) confirmou Chromium 159.0.8154.6, NVIDIA RTX 4090 Laptop via ANGLE/Vulkan 1.4.357, Canvas 2D e raster acelerados. A leitura de um pixel vermelho devolveu RGBA [255, 0, 0, 255]. [Unidade](evidencias/gpu.log)

## Como reproduzir

Na raiz do clone, com as dependências locais da R6c e os commits da auditoria disponíveis, rode em um diretório novo.

```bash
r=bancada/r6c3/roteiros
t=/tmp/gude-r6c3-local
bash "$r/preparar.sh" "$t"
systemd-run --user --unit=gude-r6c3-gpu --collect --working-directory="$PWD" --wait --pipe \
  bash "$t/carga.sh" gpu bash "$t/sonda-gpu.sh" "$t"
bash "$r/fila.sh" "$t" candidata
```

Cada grupo tem uma unidade, Xvfb próprio, Chromium em janela num escopo limitado a 4 GiB e reserva exclusiva do GUDE. O script gerado reutiliza o controle da R6c-2 e verifica a carga sob lock antes de iniciar. A F73 usa 1.920 × 1.080 CSS, DPR 2, motor principal, custo interno fixo de 2 ms e a pista `cima4-queda-2`. Para repetir o ambiente em que duas reversões produziram o alvo, os lotes usam quatro contextos novos da mesma revisão, CPUs 4 a 11 e carga de 25 ms a cada 100 ms na CPU 6. A abertura de referência local fica fora das frequências.

## Candidata intacta

Nas [300 tomadas adicionais](evidencias/candidata.jsonl.gz) da candidata `5299be87ce43086fd786c780f135676cb8c8be94`, 296 aberturas deram `f983f813…` e quatro deram `ff4d4710…`. Zero deram `1709cc59…`. Foram três reaberturas antes da inicialização do Testar, sem RGBA coletado nessas tentativas. A soma com os retestes anteriores dá 919, 11 e zero em 930 retestes. A ocorrência na F73 original continua fora desses totais. [Frequências](evidencias/frequencias.tsv) · [Unidade](evidencias/candidata.log)

O roteiro lê as revisões pelo Git e roda a F73 da R6c-2 sem reversões. A abertura é o RGBA do canvas no fim da primeira chamada a `f69Quadro(16.75)`, antes da física. A busca confere câmera, dimensões e SHA-256. Uma ocorrência do alvo segue na mesma página pelos 90 quadros, com câmera efetiva, poses, assinatura física e agenda de cortes comparadas à referência.

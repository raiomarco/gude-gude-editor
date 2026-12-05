# Pirâmide esticada do Spike 5

A liderança retirou esta variante da proposta às 23h55 de 04/12. O critério passou a ser conservar cada pixel durante o gesto. O código do experimento está em `spike/zoom-piramide-5-esticada` (`ec280f0`).

A prova do novo critério encontrou **94 de 580 quadros do gesto idênticos**, com a câmera, o passo e o relógio alinhados. [Hashes RGBA por quadro](hashes-gestos-spike5.jsonl.gz)

## Comportamento do experimento

No Testar 3D, a pista inteira ganha três imagens em resoluções diferentes, preparadas uma vez em um Worker. Durante zoom, pinça ou arrasto, o desenho pode mostrar uma **versão esticada e mais leve** de parte da cena. Em DPR 2, a composição do arrasto usa 1× CSS e a aproximação também pode baixar temporariamente a resolução das bolinhas.

Quando a câmera para, os ladrilhos nítidos voltam do centro para as bordas, com a pirâmide cobrindo os espaços ainda sem ladrilho. O quadro termina na resolução nominal, com o pintor original. A prova de pixels abaixo registra as diferenças devidas à reciclagem de canvas da v2.7.

## Bancada

Surge, Intel Core i9-13980HX, RTX 4090 Laptop, Chromium 157.0.8103.38 com Canvas 2D acelerado e ANGLE/Vulkan, viewport CSS de 1.280 × 720. Chromium e processo GPU nas CPUs 16–17 em escopo do systemd com 4 GiB. Node na CPU 18. Grupos e carga de início e fim de cada roteiro estão nos JSONL.

A bancada usa Maratona e Longa, 1.000 bolinhas, DPR 1 e 2, semente e passo fixos. A rodada com queda usa o agendador da bancada e exercita os cortes no renderer original. A da pista toda mede os quadros depois de Home. Em zoom e pinça, a janela de pausa inclui os trechos sem entrada no meio do roteiro.

### O que travava na volta

Na Longa DPR 1, o Spike 4 tinha um pico histórico de **156,3 ms** após o zoom, ante **33,9 ms** na v2.7. Em duas novas tomadas, os picos do Spike 4 foram 96,5 e 93,1 ms, ambos no primeiro quadro nativo das bolinhas. No quadro de 96,5 ms, 72,9 ms caíram no trecho de composição das bolinhas, 6,8 ms na montagem do atlas e 5,0 ms na criação do ladrilho. O Spike 5 conserva a resolução das bolinhas em DPR 1 e evita iniciar a pintura de um ladrilho no mesmo quadro em que as bolinhas voltam à resolução nativa em DPR 2. [Perfil do Spike 4](../spike-zoom/perfil-volta-spike4.jsonl.gz)

Na Maratona DPR 1, outro perfil isolou **211 ms na rampa** de um único ladrilho no vai e volta. O Spike 5 divide a pintura nativa em etapas, com uma meta de 5 ms de preparo por quadro e uma cota menor durante o arrasto. Um passo do Canvas pode ultrapassar esse orçamento, como ocorreu no perfil da Longa. O ensaio que moveu também os ladrilhos nativos para o Worker diferiu em até 1,07% dos pixels parados da Maratona DPR 2, mesmo com canvas novo na referência. [Perfil da Maratona](../spike-zoom/perfil-maratona-spike5.jsonl.gz) · [Ensaio do Worker](../spike-zoom/worker-nativo-spike5.jsonl.gz)

Na tomada dedicada do rascunho, a Longa DPR 1 teve **137,4 → 100,3 ms** no pior quadro entre as três pausas, **137,4 → 39,3 ms** na pausa perto e **222,0 → 125,1 ms** no p95 durante o zoom. O intervalo máximo de RAF nas pausas caiu de **266,7 para 233,4 ms**.

A pausa aberta ficou em **24,9 → 68,4 ms** e o trecho parado final em **23,5 → 100,3 ms**. Nesse último pico, uma etapa do ladrilho levou 81,1 ms. A meta de igualar ou melhorar cada pausa continua aberta. O load de 1 minuto variou de 82,54 a 95,42 nessa tomada. [Perfil do rascunho](../spike-zoom/perfil-volta-spike5.jsonl.gz)

### Tempos no Xvfb após a mudança de critério

Pico / p95 do desenho em ms, no meio de cada gesto. Uma tomada por combinação, Chromium com janela X11 e ANGLE/Vulkan. A carga de 1 minuto nas amostras foi de 12,69 a 21,91. [Dados brutos](x11-esticada-vs-indice-spike5.jsonl.gz)

| Pista | DPR | Gesto | v2.7 | Esticada | Índice espacial |
| --- | --- | --- | --- | --- | --- |
| Maratona | 1 | pan | 17,0 / 14,1 | 25,7 / 13,0 | 25,9 / 19,0 |
| Maratona | 1 | zoom | 96,6 / 34,4 | 27,1 / 23,0 | 60,7 / 31,7 |
| Maratona | 1 | pinca | 32,7 / 25,4 | 33,6 / 12,6 | 36,3 / 28,4 |
| Maratona | 2 | pan | 17,9 / 14,7 | 33,9 / 20,1 | 16,1 / 14,3 |
| Maratona | 2 | zoom | 71,9 / 52,1 | 30,2 / 23,7 | 97,1 / 50,4 |
| Maratona | 2 | pinca | 42,5 / 33,8 | 24,8 / 15,4 | 38,7 / 22,5 |
| Longa | 1 | pan | 11,7 / 9,7 | 9,1 / 7,2 | 9,3 / 8,5 |
| Longa | 1 | zoom | 38,8 / 24,8 | 15,9 / 14,4 | 33,7 / 21,5 |
| Longa | 1 | pinca | 25,8 / 22,5 | 7,4 / 7,3 | 30,3 / 20,7 |
| Longa | 2 | pan | 9,8 / 8,4 | 23,0 / 17,6 | 9,3 / 8,2 |
| Longa | 2 | zoom | 210,1 / 84,3 | 20,8 / 18,2 | 213,2 / 89,8 |
| Longa | 2 | pinca | 15,1 / 14,8 | 6,1 / 5,8 | 13,2 / 12,6 |

### Memória no zoom

MiB, v2.7 → Spike 5. Cada tomada começou em um Chromium novo. O RSS soma os processos do escopo e o PSS rateia as páginas compartilhadas. O heap usado vem de `Runtime.getHeapUsage` no renderer. A coluna RGBA soma as superfícies conhecidas do desenho e a pirâmide. A VRAM vem de `nvidia-smi pmon` para o PID da GPU.

| Pista | DPR | Pose | RSS | PSS | Heap JS usado | RGBA conhecido | Pico do escopo | VRAM do processo GPU |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Maratona | 1 | perto | 1362,6 → 1311,5 | 854,7 → 800,4 | 47,4 → 55,3 | 139,3 → 80,8 | 714,1 → 826,9 | 16 → 16 |
| Maratona | 1 | longe | 1392,3 → 1310,8 | 889,3 → 799,6 | 42,2 → 44,3 | 145,5 → 80,8 | 714,1 → 826,9 | 16 → 16 |
| Maratona | 2 | perto | 1478,1 → 1393,5 | 934,9 → 849,1 | 40,5 → 36,3 | 189,5 → 89,7 | 770,6 → 709,3 | 16 → 16 |
| Maratona | 2 | longe | 1483,8 → 1298,9 | 942,2 → 805,2 | 47,3 → 34,5 | 187,0 → 96,0 | 770,6 → 709,3 | 16 → 16 |
| Longa | 1 | perto | 1367,4 → 1320,1 | 855,0 → 813,0 | 31,3 → 32,5 | 129,8 → 81,2 | 665,6 → 687,0 | 16 → 16 |
| Longa | 1 | longe | 1411,2 → 1343,0 | 897,6 → 834,6 | 52,9 → 56,3 | 136,2 → 82,4 | 665,6 → 687,0 | 16 → 16 |
| Longa | 2 | perto | 1458,5 → 1398,4 | 917,2 → 854,6 | 28,4 → 36,9 | 178,9 → 93,2 | 696,9 → 714,9 | 16 → 16 |
| Longa | 2 | longe | 1471,6 → 1427,9 | 787,4 → 882,8 | 41,7 → 53,6 | 186,0 → 101,7 | 696,9 → 714,9 | 16 → 16 |

As poses, os passos e o roteiro do zoom sem queda foram iguais. Perto foi amostrado após nove quadros de pausa. Longe foi amostrado após o fim da volta e mais 48 quadros. Nas duas poses, ainda havia ladrilhos na fila do spike. A tabela mede a memória durante essa recuperação e o volume RGBA pode subir até a fila terminar.

O Chrome usou até 826,9 MiB no escopo. Os contadores de limite e OOM ficaram em zero nas 16 amostras. A API `measureUserAgentSpecificMemory` ficou indisponível sem isolamento entre origens. Os 16 MiB do processo GPU têm resolução insuficiente para atribuir memória aos canvas individuais. [Recibo de memória](../spike-zoom/memoria-spike5.jsonl.gz)

### Física

O conferidor da `bancada-2.7` marcou **18 de 18 iguais**. Na Maratona e na Longa foram 1.000 bolinhas por 12 s de simulação, com posições, rotações, velocidades, eventos e assinatura iguais. As assinaturas foram `773446e1` e `0f209d83`, respectivamente.

Os 16 casos oficiais com queda cobrem oito pistas, com 200 e 1.000 bolinhas. Todos mantiveram assinaturas, ordem dos cortes, grades e estados de desenho. [Resultado do conferidor](../spike-zoom/fisica-spike5.log.gz) · [Referência sem queda](../spike-zoom/fisica-sem-queda-spike5.json.gz) · [Referência com queda](../spike-zoom/fisica-com-queda-spike5.json.gz)

### Reprodução no surge

Os comandos rodam na branch da bancada. `PLAYWRIGHT_MODULE` aponta para o Playwright instalado na máquina, e `pasta` deve apontar para um diretório de trabalho separado. A referência de canvas novo troca apenas o reaproveitamento de tela na v2.7.

```sh
export PLAYWRIGHT_MODULE=/caminho/para/node_modules/playwright
pasta=$(mktemp -d)
candidato=spike/zoom-piramide-5-esticada
mkdir -p "$pasta/pixels" "$pasta/controle" "$pasta/base" "$pasta/candidato"
bancada/spike-zoom/carga.sh --base 0741412 --candidato "$candidato" --pistas longa --dpr 1 --roteiros zoom --pausa-tempos 48 --repeticoes 1 --perfil > "$pasta/volta.jsonl"
bancada/spike-zoom/carga.sh --base 0741412 --candidato "$candidato" --queda nao,sim --roteiros pan,zoom,pinca,vai-volta,toda --pausa-tempos 48 --repeticoes 1 > "$pasta/tempos.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/tempos.jsonl"
bancada/spike-zoom/carga.sh --base 0741412 --candidato "$candidato" --roteiros zoom --pausa-tempos 48 --repeticoes 1 --memoria > "$pasta/memoria.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/memoria.jsonl" --memoria
bancada/spike-zoom/carga.sh --base 0741412 --candidato "$candidato" --queda nao,sim --roteiros pan,zoom,pinca,vai-volta,toda --pausa-pixels 112 --pixels-sem-raf --repeticoes 1 --imagens "$pasta/pixels" > "$pasta/pixels.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/pixels.jsonl" "$pasta/pixels" --jsonl "$pasta/diferencas.jsonl"
bancada/spike-zoom/carga.sh --base 0741412 --candidato "$candidato" --base-canvas-novo --pistas cima4 --dpr 2 --roteiros pan,zoom,pinca,vai-volta,toda --pausa-pixels 112 --pixels-sem-raf --repeticoes 1 --imagens "$pasta/controle" > "$pasta/controle.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/controle.jsonl" "$pasta/controle"
git archive 0741412 | tar -x -C "$pasta/base"
git archive "$candidato" | tar -x -C "$pasta/candidato"
bancada/spike-zoom/fisica.sh "$pasta/base" "$pasta/candidato" "$pasta/fisica"
```

## Compatibilidade e reversão

A base é a v2.7 (`0741412`). Para reverter a mudança inteira, use `git revert ec280f04b1f778d3e151aeb9e4b1ed8195fa61a4`. O commit do experimento contém apenas `desenho.js`, `externo.js` e `piramide-worker.js`.

`git merge-tree --write-tree` encontrou cinco conflitos textuais. A simulação usou o SHA local de cada branch e o seu SHA revalidado na v2.7. As duas pontas deram o mesmo resultado para todos os 13 PRs. [Inventário da rodada](../provas-0741412/prs.tsv) · [Recibo dos merges simulados](../spike-zoom/conflitos-spike5.tsv)

| Arquivo | PRs com conflito |
| --- | --- |
| `desenho.js` | 12 Queda rampa, 13 Desenho cache |
| `externo.js` | 14 Reuso editor, 16 Diagnóstico Testar, 17 Worker Testar |

Os PRs 3, 4, 5, 7, 8, 9, 10 e 11 juntam sem conflito textual. Os PRs 6 e 15 são obsoletos. O PR 17 e este rascunho alteram a abertura, a saída e o ciclo de vida do Testar. Se os dois entrarem, a resolução precisa conservar a liberação do Worker de raster e do motor da física.

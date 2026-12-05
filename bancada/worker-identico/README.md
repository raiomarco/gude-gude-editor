# F46 · O Worker entrega o passo que a v2.7 desenharia

A física roda no Worker experimental do Testar, com `?worker=1`. Na Maratona com 1.000 bolinhas, o perfil B foi de **11,1 para 20,6 FPS no simples** e de **3,2 para 6,3 FPS no 3D**. **4.520 de 4.520 quadros RGBA idênticos em software.** A prova na RTX fica pendente.

## Como a v2.7 escolhe o quadro

- O passo `h` vale 1/60 s. A cada RAF, a página soma ao acumulador o intervalo desde o RAF anterior em segundos. A pausa soma zero e a câmera lenta soma 20% do intervalo. O saldo fica limitado a `4h`.
- Enquanto o saldo é pelo menos `h`, a página avança a física e subtrai `h` uma vez. No checkpoint antes de Largar, só subtrai. Depois de cada iteração, consulta `performance.now()`. Se a física passou de 25 ms, zera o saldo e encerra o laço.
- O quadro usa `saldo / h`. Para a posição, o par é o anterior gravado pela física e o atual de cada bolinha. O 3D faz a mesma interpolação angular com ajuste da volta. O retrato guarda os dois valores, inclusive os ajustes de posição anterior feitos pela física em casos como portais.
- Os estados discretos vêm do último passo consumido. A câmera e o relógio do desenho vêm do RAF. Porteira, pista, voo, cano, chegadas, quedas e fragmentos podem mudar no mesmo quadro em que o passo muda.

O PR 17 `1edac0c` subtraía os passos do saldo, enfileirava o lote e desenhava no mesmo RAF com o retrato que já tinha. A fila pendente era limitada a quatro e o caminho Worker pulava o orçamento de 25 ms. Com o retrato já entregue, `motor.fracao` ainda subtraía um passo inteiro da fração em velocidade normal e 0,2 em câmera lenta. Por exemplo, com saldo de `0,375h` e fila vazia, o Worker desenhava com fração 0. Se o retrato ainda estivesse em trânsito, nem o par de posições correspondia. A F44 relatou 56/96 quadros diferentes em software. O head bruto do PR parte da v2.5 e também difere no desenho simples. A passagem para a v2.7 repõe `editor.js`, `versao.js` e os dois desenhadores do Testar dessa referência.

## Protótipo

1. **Janela de passos futuros.** O Worker antecipa até oito passos após Largar. Cada resposta transfere um vetor Float64 numerado com os valores atuais e anteriores. A página consome na ordem, mantém os objetos das bolinhas estáveis e aplica o mesmo laço de tempo da v2.7. Se faltar o próximo passo, o quadro espera sua resposta e a cota de 25 ms continua valendo. Antes de Largar, há passos sob demanda. Essa é a versão testada.
2. **Worker com pedido por RAF.** A página poderia esperar o lote em todo quadro. É uma alternativa mais curta que põe a latência de ida, simulação e volta no caminho crítico mesmo quando o Worker poderia ter calculado durante o desenho anterior.
3. **Dois mundos ou checkpoints completos.** Um Rapier na página resolveria faltas, mas exigiria manter outro mundo atualizado. Checkpoints que permitam recuar a qualquer passo teriam de guardar também as listas, a grade, o estado JS e as referências do Rapier. A janela com reprodução a partir da semente testa a ideia com menos mecanismo.

A fila só expõe eventos até o passo consumido. O retrato leva rotores, caixas, pedaços, bumpers, voo e seus vínculos com as peças, funis, eventos de queda, chegadas, mortes, clarões e toques nos pinos. O Testar público da v2.7 tem câmera livre e não toca áudio. O roteiro conduz a câmera para seguir uma bolinha e confere os eventos enviados. A grade atualizada de pisos acompanha o corte e mantém as consultas de pouso e de queda do 3D no mesmo estado.

A largada e o corte são ordenados na fronteira do quadro consumido. Se um corte da bancada chegar depois de o Worker atravessar a fronteira, ele descarta os retratos futuros, refaz a física desde a semente até o passo visível e aplica o corte ali. O custo dessa reprodução cresce com o passo. A queda no Testar é induzida pela bancada. A versão pública não tem agendador de queda. Recomeçar e Voltar invalidam mensagens da rodada anterior, inclusive enquanto há uma espera. A memória numérica da janela para 1.000 bolinhas fica em cerca de 438 KiB, mais as peças e os eventos.

## Provas

A matriz chama o RAF real do Testar com relógio injetado, intervalos irregulares e uma amostra que passa de 25 ms na segunda iteração. Usa a mesma semente, o mesmo roteiro de câmera, zoom, pausa, câmera lenta e os controles Largar, Recomeçar e Voltar. Compara por quadro o SHA-256 de todos os bytes RGBA, o passo, a fração, o estado físico, a pose e o placar. Cada célula roda v2.7 duas vezes em contextos diferentes antes do Worker.

| Roteiro | Células | Quadros idênticos A/B | Diferenças A/A |
|---|---:|---:|---:|
| Cima1 e Maratona, 200 e 1.000, simples e 3D, com e sem queda, DPR 1 e 2 | 32 | 2.112/2.112 | 0 |
| Checkpoint perto do Final, simples e 3D, DPR 1 e 2 | 4 | 864/864 | 0 |
| Caixa, canhões, funil e portal no 3D, DPR 1 | 4 | 1.544/1.544 | 0 |
| **Total** | **40** | **4.520/4.520** | **0** |

Os 16 casos com queda confirmaram a reprodução da física no passo do corte. [Amostras de pixels](evidencias/pixels.jsonl).

A volta ao Testar passa por um RAF do editor. Na sonda que saiu e reabriu no mesmo bloco JavaScript, a v2.7 ainda tinha o RAF anterior na fila. O controle desenhou duas vezes com o mesmo timestamp e inicializou ladrilhos antes, gerando cinco quadros diferentes no 3D com assinatura física e fração iguais. A candidata cancela o RAF ao sair.

A prova usa relógio comum também para as chamadas a `performance.now()` que decidem a cota física e a geração de ladrilhos. Sob relógio real, o custo medido da física, a cadência de RAF e a latência de abertura variam entre as duas versões. A paridade cobre a sequência de quadros a partir da simulação pronta, em software.

**Física.** `bancada/conferir.mjs` confirmou os 43 casos, incluindo 16 com queda. A física, a montagem da pista e o Rapier da candidata também coincidem byte a byte com a v2.7. No navegador, cada retrato comparado traz ainda a assinatura do mundo Rapier do próprio Worker. O teste compara a pose anterior e a atual de cada bolinha em Float64. [Saída do conferidor](evidencias/fisica.txt).

Os roteiros extras exercitam 30 chegadas no checkpoint, 12 fragmentos de caixa, 63 choques no ar, até 65 bolinhas no cano e até 126 em voo de portal. Os cenários da matriz também observam a queda de bolinhas e descartam a previsão antes do corte.

## Cadência com janela

Maratona, 1.000 bolinhas, pista toda e sem queda. Cinco pares A/B e cinco pares A/A por modo, com alternância da ordem. Cada tomada abre uma nova página, prepara a pista fora da medição e conta os quadros desenhados em cerca de 2,2 s. O ritmo compara o passo do último quadro desenhado com o tempo real.

| Modo | FPS v2.7 → Worker | Mediana do ganho pareado | Maior diferença absoluta A/A | Pares acima de A/A | Ritmo v2.7 → Worker | p95 do intervalo |
|---|---:|---:|---:|---:|---:|---:|
| Simples | 11,13 → 20,56 | +9,40 FPS | 0,69 FPS | 5/5 | 27,5% → 97,7% | 100,0 → 50,1 ms |
| 3D | 3,21 → 6,26 | +3,23 FPS | 0,68 FPS | 5/5 | 9,4% → 41,8% | 1.166,7 → 183,4 ms |

O menor ganho pareado foi de +6,80 FPS no simples e +2,87 FPS no 3D. Os números são das tomadas no surge com as CPUs 20–27. A diferença de desempenho frente ao Worker antigo da F34 fica sem uma nova comparação pareada. A série A/B usa a v2.7 como controle. [Amostras do perfil B](evidencias/perfil-b.jsonl).

## Reprodução

No surge, `executar.sh` registra a carga sob o lock comum. Chromium com janela X11 nas CPUs 20–27, Node na 28 e o escopo do navegador com `MemoryMax=4G`. O lançador usa o Xvfb e encerra o navegador ao fim. Só a porta local da bancada é acessada. As tomadas com relógio real usam o perfil B da F34, CDP 4× e DPR 1.

```bash
pasta=$(mktemp -d /tmp/gude-f46.XXXXXXXX)
systemd-run --user --unit=gude-f46-prova --collect \
  -p StandardOutput=append:"$pasta/pixels.jsonl" -p StandardError=append:"$pasta/pixels.err" \
  "$PWD/bancada/worker-identico/executar.sh" "$pasta" pixel
```

O modo `pixel` aceita `F46_PARALELO=1` para rodar os três contextos da célula em paralelo com o relógio injetado. O último caso da matriz foi repetido sozinho num display separado após a desconexão do Xvfb.

Os modos `fisica` e `tempo` usam o mesmo lançador. O filtro opcional dos pixels é `pista/bolinhas/modo/queda/DPR`. O de tempo é `pista/modo`. A opção `F46_PR=1` inclui o Worker original reaplicado à v2.7, `5047756`, a revisão aferida na F34.

A correção local está em `fix/pr-worker-testar-identico`, no commit `ff40219f474ecf46b012f113c6af12c7a3bb86c3`, filho direto de `1edac0c`. O relatório e a bancada ficam em `spike/worker-identico`.

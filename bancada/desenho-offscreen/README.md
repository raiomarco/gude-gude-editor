# F57 · Desenho do Testar em OffscreenCanvas

**O Worker acelerou o 3D no perfil B. A imagem completa ainda diverge da v2.7, mesmo com a física idêntica.**

Spike local de 06/12/2026 no surge, sobre a `otimizado-2.7` em `316d0cf`. A régua da prova é a v2.7 do Felps, `0741412`. O modo experimental abre com `?worker=1&desenhoWorker=1`. O zoom, os gestos, o relógio da física e o placar ficam na página.

## Prova mínima

Chromium 159.0.8154.6 com janela Xvfb. O controle desenhou duas vezes em `HTMLCanvasElement`. A candidata desenhou o mesmo código no canvas transferido com `transferControlToOffscreen()`, usando um Worker dedicado. A prova comparou cada canal com `getImageData` e conferiu a captura do canvas apresentado antes da leitura. A fonte de ícones foi carregada com `FontFace` nos dois contextos e usou o glifo da bandeira da pista. As fontes de `drawImage` foram PNG e canvas procedural. No caso PNG foram usados `HTMLImageElement` na página e `ImageBitmap` no Worker.

| Primitiva | Software DPR 1 / 2 | RTX DPR 1 / 2 |
| --- | --- | --- |
| `drawImage`, PNG | 0 / 0 | 0 / 0 |
| `drawImage`, canvas procedural | 0 / 0 | 0 / 0 |
| Paths com curva, traço e preenchimento | 0 / 0 | 0 / 0 |
| Gradientes linear e radial | 0 / 0 | 0 / 0 |
| `shadowBlur` | 0 / 0 | 0 / 0 |
| `filter: blur(6.35px)` | 0 / 0 | 0 / 0 |
| Composições `source-over`, `darken`, `destination-in`, `multiply`, `destination-out`, `source-atop` | 0 / 0 | 0 / 0 |
| Texto `system-ui` e Tabler Icons | 0 / 0 | 0 / 0 |
| `createPattern`, canvas procedural | 0 / 0 | 0 / 0 |
| `createPattern`, PNG com alfa, HTMLImageElement → ImageBitmap | 0 / 0 | **578 / 22.908** |
| `createPattern`, PNG com alfa, ImageBitmap dos dois lados | 0 / 0 | **578 / 22.908** |

Os números contam pixels diferentes, em superfícies com 92.400 pixels no DPR 1 e 369.600 no DPR 2. O PNG também divergiu na tela apresentada, com maior diferença de 39 e 47 níveis em um canal, respectivamente. O PNG repetiu exatamente a divergência com ImageBitmap também na página, isolando a troca de contexto nesse caso. Os padrões do Testar atual são procedurais. [Software](primitivas-software.jsonl) · [RTX](primitivas-rtx.jsonl)

## Desenhos considerados

1. **Canvas transferido e retratos consumidos pela página, implementado primeiro.** A página escolhe o passo como na F55. Assim que consome um retrato, encaminha o buffer numérico por transferência de propriedade e envia câmera, fração e instante para pintar. O Worker reutiliza o decodificador de retratos. Há só um quadro de desenho em voo. Se ele ainda estiver ocupado, a física e a entrada continuam e o próximo pedido de desenho usa o estado mais recente.
2. **Canal direto física → desenho.** A página manda só o passo confirmado e a câmera. O desenho retém retratos por rodada, revisão e passo, inclusive os necessários para aplicar as ações e eventos acumulados. Pode poupar tráfego na página. A rasterização do canvas continuaria a mesma.
3. **Camadas de referência na página.** Manter o Canvas 2D da v2.7 nos passes que divergem e transferir seu resultado como `ImageBitmap` para compor com as camadas que já batem. O ganho depende de quantas camadas exigem o caminho original e do custo de transferir e compor texturas na RTX.

O porte mantém os algoritmos simples e 3D em código compartilhado com a página. O Worker cria os canvases auxiliares e os padrões procedurais. As texturas de topo de pino usam o mesmo `ImageBitmap` gerado originalmente. O Testar usa bolinhas de cor. A aba do editor continua com o canvas HTML original, e se o Worker de desenho falhar o Testar volta ao desenho local.

## Prova do Testar

Cada perfil roda 32 cenários. A fita cruza Cima1 e Maratona, 200 e 1.000 bolinhas, simples e 3D, com e sem queda, nos DPRs 1 e 2. São 24 quadros por cenário, a cada 20 ms fixos. A fita aciona a rodinha e um arrasto de câmera pelas rotas de entrada do Testar. Ela usa a mesma semente e o mesmo relógio de desenho. A queda corta o bloco de largada pelo motor e exercita o tremor antes do corte.

Cada cenário compara duas tomadas da v2.7 e uma do spike. O RGBA bruto de cada quadro é convertido em SHA-256. A comparação de física verifica a assinatura do motor e a pose interpolável de todas as bolinhas, incluindo posição, ângulo e estado. O Worker de desenho também precisa confirmar que pintou o mesmo passo selecionado pela página. O código da física e o Worker que a executa são os de `316d0cf`.

| Perfil | Modo | DPR 1 idênticos | DPR 2 idênticos |
| --- | --- | ---: | ---: |
| Software | Simples | 40/192 | 44/192 |
| Software | 3D | 0/192 | 0/192 |
| RTX | Simples | 190/192 | 192/192 |
| RTX | 3D | 116/192 | 160/192 |

Física e pose idênticas nos **1.536/1.536 quadros**, com 16 cortes executados em cada perfil. Os controles A/A tiveram **1.536/1.536 quadros idênticos**. [Software](quadros-software.jsonl) · [RTX](quadros-rtx.jsonl)

Na Cima1 com 200 bolinhas, sem queda, software e DPR 1, a otimizada com desenho local bateu nos 24 quadros em cada modo. A leitura do canvas apresentado e a leitura dentro do Worker coincidiram nos quadros 0, 8 e 20 nos dois modos. No simples, as diferenças nessas amostras ficaram entre 1 e 3 pixels. No 3D, foram 20.546, 2.570 e 2.045 pixels, com diferenças de até 14 níveis nos canais RGB. A câmera e o alfa permaneceram iguais.

| Controle na mesma página, em software | Divergências no simples | Divergências no 3D |
| --- | ---: | ---: |
| Candidata otimizada com canvases HTML | 0/24 | 0/24 |
| OffscreenCanvas só nos auxiliares | 0/24 | 24/24 |
| OffscreenCanvas no destino e nos auxiliares | 19/24 | 24/24 |

Com o destino e as superfícies auxiliares em OffscreenCanvas, a página reproduziu os 24 quadros do Worker em cada modo. Nos três quadros inspecionados do 3D, apenas trocar as superfícies auxiliares já reproduziu todos os pixels do Worker, mesmo com destino HTML. No simples, o destino OffscreenCanvas foi necessário para reproduzir a divergência da sonda. [Amostras e controles](diagnostico-software.jsonl)

## Medição com janela

Maratona com 1.000 bolinhas, DPR 1. Para cada modo e perfil, são cinco pares de 20 s A/B contra `316d0cf?worker=1` e cinco pares A/A usando a mesma referência. Os lados e as séries alternam a ordem, cada tomada abre um contexto novo. FPS conta os quadros concluídos pelo código de desenho, com confirmação do Worker quando ativo. Essa confirmação antecede a composição e o refresh do monitor. O P95 mede o intervalo entre essas conclusões. Ritmo compara o tempo acumulado da simulação com o tempo de parede. O resultado de ganho é a mediana das diferenças pareadas. O maior desvio absoluto dos controles A/A serve de referência para a oscilação.

O perfil B usa CPU 4× via CDP no alvo da página e Canvas 2D e raster em software. A configuração CDP tem escopo de alvo, então o ganho mede a receita do perfil B e a transferência de trabalho para o Worker nesse perfil. A RTX usou a NVIDIA GeForce RTX 4090 Laptop GPU via ANGLE/Vulkan com raster e Canvas 2D acelerados. O navegador usou CPUs 20–27 em software e 4–11 na RTX, o Node usou CPU 28. Cada Chromium rodou em escopo systemd com limite de 4 GiB.

| Perfil | Modo | FPS referência → spike | Ganho pareado | Maior A/A | Pares acima do A/A | Ritmo referência → spike | P95 entre desenhos |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| B | Simples | 20,14 → 59,55 | +39,51 (+196,2%) | 3,36 FPS | 5/5 | 98,1% → 100,2% | 60,10 → 18,00 ms |
| B | 3D | 8,11 → 25,44 | +17,59 (+221,0%) | 1,27 FPS | 5/5 | 54,0% → 100,1% | 142,50 → 42,60 ms |
| RTX | Simples | 59,95 → 60,00 | +0,10 (+0,2%) | 1,55 FPS | 1/5 | 99,9% → 100,1% | 17,50 → 17,80 ms |
| RTX | 3D | 53,24 → 54,50 | +1,66 (+3,7%) | 8,05 FPS | 0/5 | 97,2% → 97,7% | 24,60 → 25,40 ms |

O ganho apareceu nos dois modos do perfil B. Na RTX, os ganhos medianos ficaram dentro da oscilação A/A. No 3D da RTX, uma tomada da referência no A/A foi descartada pela guarda de erro, pausa ou falta de quadros. A série foi retomada a partir do par 2, refeito com os quatro lados. A tabela usa as 40 tomadas válidas de cada perfil. [Perfil B](tempo-software.jsonl) · [RTX](tempo-rtx.jsonl)

## Próximo passo

O resultado fica na bancada. O primeiro teste da próxima rodada seria manter o canvas HTML nos auxiliares 3D que mudam os pixels, começando pelos ladrilhos e máscaras de piso, e transferir suas imagens prontas para o desenho remoto. Para o simples, vale isolar o primeiro comando que muda os poucos pixels no canvas de destino. O ganho atual mede o porte divergente. A correção precisa repetir a matriz RGBA e a medição pareada.

## Reprodução

Rode no surge, na raiz da branch. Use um diretório novo para cada tomada e aguarde a unidade anterior sair da fila antes de iniciar outra. Os roteiros usam o Chromium do Playwright instalado no surge. É possível trocar o executável por `F57_CHROMIUM` e o módulo do Playwright por `PLAYWRIGHT_CORE`.

```bash
bancada/desenho-offscreen/rodar.sh software primitivas /tmp/f57-primitivas-software
bancada/desenho-offscreen/rodar.sh rtx primitivas /tmp/f57-primitivas-rtx
bancada/desenho-offscreen/rodar.sh software testar /tmp/f57-prova-software pixel
bancada/desenho-offscreen/rodar.sh rtx testar /tmp/f57-prova-rtx pixel
```

As séries longas foram executadas como unidades com `--collect`. O argumento `software` pode ser substituído por `rtx` na comparação de tempo.

```bash
systemd-run --user --wait --collect --unit=gude-f57-tempo-software \
  "$PWD/bancada/desenho-offscreen/rodar.sh" software testar /tmp/f57-tempo-software tempo
python3 -I bancada/desenho-offscreen/resumir.py bancada/desenho-offscreen/quadros-*.jsonl bancada/desenho-offscreen/tempo-*.jsonl
F57_DIAGNOSTICO=1 bancada/desenho-offscreen/rodar.sh software testar /tmp/f57-diagnostico \
  pixel '^cima1/200/1/(simples|3d)/0$'
```

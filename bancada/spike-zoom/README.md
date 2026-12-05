# Pirâmide da pista no Testar 3D

## Spike 5 · recuperação em etapas no renderer da v2.7

O rascunho local usa apenas as mudanças da pirâmide sobre a v2.7. Em DPR 1, as bolinhas continuam na resolução nativa durante o zoom. No retorno, a rampa de cada ladrilho é retomada em etapas na thread principal. A prévia cobre as regiões ainda sem ladrilho e o arrasto pode adiantar uma etapa enquanto o nível fica estável.

O [recibo da variante esticada](esticada-spike5.md) reúne os perfis e a comparação de memória. A decisão repassada às 23h55 de 04/12 exige paridade visual também durante o gesto. A variante esticada ficou na bancada. O [índice espacial](indice-spike5.md) preservou 1.632/1.632 quadros e ficou na bancada após as duas tomadas em X11.

## Spike 4 · pan em 1× e ladrilhos nítidos do centro para fora

O Testar usa 1× CSS no arrasto em DPR 2. A composição volta ao DPR nominal após 120 ms sem mexer na câmera. O zoom e a pinça continuam com a redução do Spike 2 quando as bolinhas têm pelo menos 8 px de diâmetro na tela.

Ao parar, o Testar repinta até um ladrilho nativo por quadro na thread principal, começando pelo mais próximo do centro. A pirâmide cobre a plataforma até todos os ladrilhos visíveis ficarem prontos. A rampa e as duas sombras da imagem nítida continuam na thread principal. O Worker segue montando a pirâmide e antecipando os bitmaps que só entram no gesto.

### O que mostrou o controle de pixels

Cada ladrilho nativo deste spike nasce num Canvas novo com o contexto padrão da v2.7. No diagnóstico da Maratona em DPR 2, os ladrilhos repintados em Canvas novo da referência e do spike deram os mesmos hashes. A tela da v2.7 original usava ladrilhos de Canvas reciclados. Tirar a plataforma zerou as diferenças nas duas poses de zoom do diagnóstico.

Na pose aberta, os ladrilhos `-5|-1|1` e `-5|0|0` divergiram. A investigação do Spike 2 já tinha localizado o primeiro hash diferente na pintura do material do piso. O Spike 3 confirmou que `clearRect` conservava o efeito do reuso e que `reset()` ou reatribuir a largura restaurava o resultado de Canvas novo. A textura de origem tinha o mesmo hash.

### Como foi medido

Roteiros F25 nas duas pistas, com 1.000 bolinhas, viewport CSS de 1.280 × 720, DPR 1 e 2, sem queda. Uma passada por combinação com ordem rotativa entre v2.7 (`0741412`), Spike 2 (`97401ea`), Spike 3 (`f4d4317`) e Spike 4 (`c798a46`).

O Chromium 157 rodou com RTX 4090 Laptop, Canvas acelerado e ANGLE/Vulkan. O navegador e a GPU tiveram afinidade 16–17 e limite de 4 GiB no escopo do systemd, conferidos em `/proc` e no cgroup. O Node rodou na CPU 18.

Pico e p95 medem desenho síncrono nos quadros intermediários do gesto. As pausas incluem as duas pausas internas do zoom, a pausa interna da pinça e os 64 quadros finais. Os intervalos entre RAFs também incluem física, compositor e a entrega de eventos pelo Playwright.

Para os pixels, cada versão usou a mesma pose, semente, relógio lógico e passo de física. A pausa final e a pose próxima duraram 96 quadros. A leitura do PNG foi feita numa superfície separada. O percentual conta qualquer diferença RGBA no quadro inteiro. A coleta de imagens rodou em sessões separadas após a interrupção inicial do processo do benchmark.

### Gestos e pausas

Em DPR 2, os três gestos reduziram pico e p95 frente à v2.7 nas duas pistas. A volta do zoom ficou mais cara que na v2.7. Frente ao Spike 2, a pior pausa do zoom caiu nas duas pistas em DPR 2 e subiu na Longa em DPR 1.

| Pista | DPR | Gesto | v2.7 pico / p95 | Spike 2 pico / p95 | Spike 3 pico / p95 | Spike 4 pico / p95 | Pico nas pausas v2.7 → S2 → S3 → S4 |
| --- | ---: | --- | ---: | ---: | ---: | ---: | --- |
| Maratona | 1 | Pan | 34,7 / 30,1 | 26,0 / 22,6 | 23,1 / 20,7 | 40,9 / 24,9 | 25,0 → 22,3 → 19,3 → 37,5 |
| Maratona | 1 | Zoom | 314,8 / 138,2 | 42,7 / 33,9 | 31,2 / 25,4 | 30,1 / 25,1 | 50,1 → 226,9 → 42,9 → 120,4 |
| Maratona | 1 | Pinça | 212,0 / 172,4 | 16,1 / 15,6 | 13,8 / 13,4 | 22,1 / 16,5 | 101,9 → 31,5 → 16,6 → 38,7 |
| Maratona | 2 | Pan | 65,2 / 56,8 | 94,8 / 60,5 | 43,6 / 26,9 | 55,0 / 47,6 | 57,2 → 55,0 → 48,3 → 46,4 |
| Maratona | 2 | Zoom | 226,2 / 141,7 | 46,4 / 35,7 | 43,4 / 35,5 | 44,0 / 39,8 | 46,4 → 148,9 → 34,2 → 102,9 |
| Maratona | 2 | Pinça | 168,0 / 99,0 | 25,6 / 24,5 | 26,3 / 24,9 | 27,4 / 27,1 | 74,0 → 21,0 → 21,4 → 24,3 |
| Longa | 1 | Pan | 22,7 / 14,8 | 20,5 / 18,1 | 20,0 / 19,0 | 23,6 / 14,6 | 15,2 → 25,4 → 15,1 → 19,4 |
| Longa | 1 | Zoom | 153,1 / 103,8 | 31,8 / 30,2 | 28,1 / 25,3 | 32,9 / 28,1 | 33,9 → 28,4 → 80,7 → 156,3 |
| Longa | 1 | Pinça | 161,6 / 131,6 | 9,7 / 9,7 | 11,0 / 9,9 | 11,1 / 9,1 | 38,7 → 34,1 → 13,1 → 18,2 |
| Longa | 2 | Pan | 75,7 / 71,5 | 72,6 / 58,2 | 42,4 / 30,5 | 54,7 / 31,5 | 67,2 → 76,0 → 61,9 → 56,4 |
| Longa | 2 | Zoom | 551,3 / 292,9 | 51,7 / 42,3 | 47,5 / 42,6 | 49,1 / 43,2 | 118,0 → 164,3 → 58,8 → 129,1 |
| Longa | 2 | Pinça | 124,8 / 92,8 | 38,6 / 23,1 | 27,9 / 22,8 | 26,8 / 26,6 | 42,4 → 33,0 → 21,7 → 37,9 |

Tempos em ms. Na Longa DPR 1, os dois quadros mais caros da volta do zoom ainda mostravam a pirâmide. Num perfil isolado da Longa DPR 2, a rampa ocupou 40,7 ms de um quadro de 59,2 ms. Fatiar também a rampa por grupos no Canvas principal elevou o pico para 91,4 ms em outro ensaio isolado e estendeu a transição. A versão medida na matriz divide por ladrilho.

### Tempo até sair da prévia depois do último evento

Cada célula indica o primeiro quadro em resolução nominal com todos os ladrilhos nativos, seguido da soma dos intervalos entre RAFs até esse quadro, em ms. Os tempos incluem a cadência da bancada e servem para comparar as três filas da pirâmide. A v2.7 serve de referência para o pico nas pausas da tabela anterior.

| Pista | DPR | Gesto | Spike 2 | Spike 3 | Spike 4 |
| --- | ---: | --- | ---: | ---: | ---: |
| Maratona | 1 | Pan | 8 / 350 | 1 / 50 | 8 / 500 |
| Maratona | 1 | Zoom | 1 / 67 | 2 / 117 | 2 / 100 |
| Maratona | 1 | Pinça | 8 / 350 | 8 / 283 | 8 / 317 |
| Maratona | 2 | Pan | 10 / 817 | 25 / 1.600 | 24 / 1.467 |
| Maratona | 2 | Zoom | 4 / 583 | 11 / 617 | 11 / 767 |
| Maratona | 2 | Pinça | 8 / 433 | 8 / 350 | 8 / 467 |
| Longa | 1 | Pan | 8 / 283 | 1 / 50 | 11 / 333 |
| Longa | 1 | Zoom | 1 / 50 | 2 / 150 | 2 / 200 |
| Longa | 1 | Pinça | 8 / 200 | 8 / 233 | 8 / 217 |
| Longa | 2 | Pan | 16 / 1.300 | 37 / 2.533 | 36 / 2.550 |
| Longa | 2 | Zoom | 6 / 1.016 | 16 / 1.133 | 16 / 1.533 |
| Longa | 2 | Pinça | 8 / 400 | 8 / 383 | 8 / 417 |

### Memória e montagem

A ordem em cada célula é v2.7 / Spike 2 / Spike 3 / Spike 4. O cache extra mostra o maior volume RGBA observado da fila do Worker. O escopo inclui todos os processos do Chromium e foi amostrado no zoom perto. A leitura de VRAM por processo da GPU registrou 16 MiB nas quatro versões.

| Pista | DPR | Montagem da pirâmide (ms) | Pirâmide (MiB) | Cache extra (MiB) | Escopo (MiB) |
| --- | ---: | --- | --- | --- | --- |
| Maratona | 1 | — / 375 / 228 / 264 | — / 2,4 / 2,4 / 2,4 | 0 / 49,5 / 19,6 / 49,5 | 732 / 918 / 674 / 644 |
| Maratona | 2 | — / 193 / 225 / 203 | — / 2,4 / 2,4 / 2,4 | 0 / 61,9 / 13,4 / 62,9 | 1.191 / 731 / 1.119 / 1.145 |
| Longa | 1 | — / 594 / 520 / 498 | — / 4,0 / 4,0 / 4,0 | 0 / 49,5 / 24,8 / 49,5 | 1.022 / 808 / 1.003 / 1.126 |
| Longa | 2 | — / 617 / 630 / 560 | — / 4,0 / 4,0 / 4,0 | 0 / 62,9 / 22,7 / 62,9 | 729 / 767 / 631 / 865 |

Na abertura pela interface, na Longa DPR 2, o maior intervalo de RAF foi de 1.148,6 / 468,5 / 260,5 / 740,2 ms. Do clique até o primeiro quadro nativo foram 1.148,6 / 2.711,2 / 3.041,9 / 3.370,3 ms. A troca para 2D liberou o desenho do Spike 4 e Esc fechou o Testar nas quatro versões.

### Pixels na mesma pose e no mesmo passo

**13/16 capturas paradas idênticas à v2.7 original.** Os três resíduos ficaram na Maratona DPR 2. O maior atingiu 2,193% da tela no zoom perto, com até dois níveis por canal. O pan parado ficou idêntico nas quatro combinações. Nas mesmas capturas, o Spike 2 também fez 13/16 e o Spike 3 fez 2/16 contra a v2.7.

**Controle da origem:** ao trocar apenas o reaproveitamento de Canvas na v2.7 por Canvas novo, os quatro pares parados da Maratona DPR 2 ficaram idênticos ao Spike 4. O controle reutilizou os mesmos PNGs do Spike 4 da matriz.

A tabela compara o Spike 4 com cada referência. As 16 capturas paradas do Spike 4 já tinham retornado aos ladrilhos nativos e ao DPR nominal.

| Pista | DPR | Referência | Pan durante | Pan parado | Zoom meio | Zoom perto | Zoom parado aberto | Zoom parado perto | Pinça durante | Pinça parada |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Maratona | 1 | v2.7 | 0,000% | 0,000% | 20,172% | 49,565% | 0,000% | 0,000% | 12,343% | 0,000% |
| Maratona | 1 | Spike 2 | 0,000% | 0,000% | 0,161% | 0,000% | 0,000% | 0,000% | 0,045% | 0,000% |
| Maratona | 1 | Spike 3 | 0,160% | 0,120% | 0,161% | 0,000% | 1,740% | 0,047% | 0,045% | 1,728% |
| Maratona | 2 | v2.7 | 53,957% | 0,000% | 20,131% | 46,842% | 0,102% | 2,193% | 12,360% | 0,258% |
| Maratona | 2 | Spike 2 | 42,503% | 0,000% | 0,121% | 0,000% | 0,000% | 0,000% | 0,035% | 0,043% |
| Maratona | 2 | Spike 3 | 0,000% | 0,074% | 0,121% | 0,000% | 1,013% | 0,024% | 0,035% | 1,011% |
| Longa | 1 | v2.7 | 0,000% | 0,000% | 24,044% | 23,033% | 0,000% | 0,000% | 23,299% | 0,000% |
| Longa | 1 | Spike 2 | 0,000% | 0,000% | 0,000% | 0,000% | 0,000% | 0,000% | 0,000% | 0,000% |
| Longa | 1 | Spike 3 | 23,851% | 0,040% | 0,000% | 0,000% | 2,689% | 0,000% | 0,000% | 2,696% |
| Longa | 2 | v2.7 | 47,692% | 0,000% | 23,947% | 23,589% | 0,000% | 0,000% | 23,411% | 0,000% |
| Longa | 2 | Spike 2 | 47,692% | 0,000% | 0,000% | 0,000% | 0,000% | 0,000% | 0,000% | 0,000% |
| Longa | 2 | Spike 3 | 0,000% | 0,029% | 0,000% | 0,000% | 0,439% | 0,000% | 0,000% | 0,434% |

### Recomendação

Manter na bancada. A proposta de imagem idêntica parada depende de estabilizar o pintor de referência. A volta do zoom ainda teve pico de 156,3 ms na Longa DPR 1. O pan DPR 2 da Longa demorou 36 quadros para completar a imagem nítida na bancada.

O primeiro próximo teste é uma mudança isolada que estabilize a textura dos ladrilhos na v2.7, com prova de pixels em Canvas novo e reutilizado. Para reduzir a pausa, vale medir a antecipação de ladrilhos nativos fora do quadro do gesto ou dividir os ladrilhos de vista geral em peças menores e conferir as junções.

Dados em [tempos e memória](tempos-spike4.jsonl.gz), [poses e capturas](pixels-spike4.jsonl.gz), [diferenças e hashes RGBA](diferencas-spike4.jsonl.gz), [abertura no Testar](abertura-spike4.jsonl.gz) e [diagnóstico e controle com Canvas novo](diagnostico-spike4.jsonl.gz).

### Reproduzir o Spike 4

```sh
export PLAYWRIGHT_MODULE=/caminho/para/node_modules/playwright
bancada/spike-zoom/carga.sh --base 0741412 --anterior 97401ea --terceiro f4d4317 --candidato c798a46 --repeticoes 1 --memoria --pausa-tempos 64 > tempos.jsonl
python3 bancada/spike-zoom/resumir.py tempos.jsonl
mkdir -p capturas controle
bancada/spike-zoom/carga.sh --base 0741412 --anterior 97401ea --terceiro f4d4317 --candidato c798a46 --repeticoes 1 --pausa-pixels 96 --imagens capturas > pixels.jsonl
python3 bancada/spike-zoom/resumir.py pixels.jsonl capturas --jsonl diferencas.jsonl
bancada/spike-zoom/carga.sh --base 0741412 --base-canvas-novo --candidato c798a46 --pistas cima4 --dpr 2 --repeticoes 1 --pausa-pixels 96 --imagens controle > controle.jsonl
python3 bancada/spike-zoom/resumir.py controle.jsonl controle
bancada/spike-zoom/carga.sh --base 0741412 --anterior 97401ea --terceiro f4d4317 --candidato c798a46 --pistas longa --dpr 2 --repeticoes 1 --abertura > abertura.jsonl
```

## Spike 2 · aproximação e volta à resolução nativa

O perfil da Longa em DPR 2 colocou o pior quadro da aproximação do Spike 1 em 135,9 ms. Desenhar as bolinhas e seus efeitos custou 103,2 ms, copiar a pirâmide custou 27,3 ms e montar o atlas custou 4,8 ms. O quadro não gerou ladrilhos. Antecipar só a plataforma deixaria a maior parte do custo no mesmo lugar.

No Spike 2, a plataforma tem uma pirâmide mais leve, montada no Worker. O nível mais alto tem metade da resolução por eixo do Spike 1. A prévia abre mão das sombras internas e da rampa das paredes. O Worker recebe no máximo uma solicitação de ladrilho por vez. A fila leva em conta a área visível e a posição estimada dois quadros à frente, com uma cota por quadro durante o gesto. Nessa fase, os ladrilhos prontos podem substituir a pirâmide. Durante o zoom, a partir de 8 px de diâmetro por bolinha, o quadro é desenhado em 65% da resolução CSS e ampliado. O pan mantém a resolução nativa para as bolinhas. Enquanto a pirâmide é montada, o Testar já desenha em 2D.

Após 120 ms de câmera parada, o desenho volta à resolução nativa e monta os ladrilhos no Canvas principal. O Worker pinta na escala nominal, mas uma prova por ladrilho encontrou até 18 níveis de diferença. Por isso os bitmaps do Worker só entram no caminho aproximado. O atlas nativo conserva o histórico de tamanhos do renderer, com rasterização adiada durante a aproximação.

### Origem do resíduo

Na Maratona DPR 2, trocar de tela para a captura preservou o resíduo. Retirar a plataforma zerou a diferença. Os hashes da textura do piso, da sombra interna, do cenário e da sombra externa coincidiram. Na abertura, as duas versões copiaram os mesmos 15 ladrilhos na mesma escala. Dois diferiram. O primeiro estágio que mudou o hash foi a pintura do material do piso. Pintar esses dois ladrilhos num Canvas novo produziu o mesmo hash nas duas versões. Pintá-los num Canvas que já havia pintado naquela escala reproduziu os hashes divergentes da base. Para os dois ladrilhos próximos inspecionados, reutilizar o Canvas após pintar à escala de 1/32 reproduziu os hashes da base. A diferença depende do histórico de reutilização do Canvas. A paridade com o histórico de rasterização do renderer original segue como critério de promoção do spike.

### Provas do Spike 2

Os tempos usam 1.000 bolinhas, viewport de 1.280 × 720, DPR 1 e 2 e os gestos F25. Chromium 157 com canvas acelerado, ANGLE/Vulkan e RTX 4090 Laptop. A bancada verificou o limite de 4 GiB e a afinidade 16–17 em `/proc` para o processo do navegador e da GPU. O Node fica na CPU 18. Pico e p95 abaixo medem o tempo síncrono de desenho entre os quadros intermediários de cada trecho. O intervalo real entre RAFs e as pausas depois do gesto ficam nos dados brutos. As capturas com o relógio lógico comparam quadros com a mesma pose e o mesmo passo de física. O PNG sai de uma segunda superfície, para que a leitura dos pixels não altere o Canvas do Testar.

A rodada abaixo usa uma tomada por combinação, com o controle do Spike 1 e a versão final do Spike 2 em passadas sucessivas. Na aproximação da Longa em DPR 2, o pico caiu de **133,8 para 38,3 ms** e o p95 de **112,8 para 34,6 ms**. Ao afastar, o pico caiu de 121,8 para 32,5 ms. O retorno à imagem nativa ainda teve um pico de 131,8 ms nas pausas dessa pista. O pan em DPR 2 ficou mais caro nas duas pistas.

| Pista | DPR | Gesto | Spike 1 pico / p95 (ms) | Spike 2 pico / p95 (ms) | Pico nas pausas (ms) |
| --- | ---: | --- | ---: | ---: | ---: |
| Maratona | 1 | Pan | 15,7 / 14,5 | 16,9 / 15,7 | 14,0 → 20,0 |
| Maratona | 1 | Zoom | 21,9 / 15,5 | 21,1 / 16,8 | 15,2 → 123,2 |
| Maratona | 1 | Pinça | 13,0 / 9,4 | 16,5 / 9,6 | 36,3 → 30,1 |
| Maratona | 2 | Pan | 45,3 / 38,9 | 78,4 / 59,1 | 49,4 → 44,6 |
| Maratona | 2 | Zoom | 43,2 / 40,5 | 37,2 / 31,7 | 54,6 → 128,8 |
| Maratona | 2 | Pinça | 23,1 / 22,2 | 26,1 / 20,8 | 34,5 → 42,8 |
| Longa | 1 | Pan | 14,4 / 14,4 | 16,4 / 15,9 | 19,6 → 19,6 |
| Longa | 1 | Zoom | 66,5 / 38,4 | 31,7 / 27,5 | 18,1 → 63,0 |
| Longa | 1 | Pinça | 9,9 / 9,1 | 8,2 / 7,8 | 29,5 → 27,0 |
| Longa | 2 | Pan | 40,4 / 36,8 | 66,2 / 48,9 | 62,7 → 55,9 |
| Longa | 2 | Zoom | 133,8 / 112,8 | 38,3 / 33,9 | 130,6 → 131,8 |
| Longa | 2 | Pinça | 19,1 / 18,4 | 18,8 / 18,6 | 31,4 → 24,4 |

| Pista | Montagem em DPR 1 / 2, Spike 1 → Spike 2 (ms) | Pirâmide RGBA, Spike 1 → Spike 2 | Memória do escopo durante o zoom próximo, Spike 1 → Spike 2 |
| --- | --- | --- | --- |
| Maratona | 1.685 → 180 / 2.036 → 188 | 9,6 → 2,4 MiB | 586 → 772 MiB (DPR 1) · 624 → 739 MiB (DPR 2) |
| Longa | 1.425 → 419 / 1.437 → 425 | 15,8 → 4,0 MiB | 619 → 729 MiB (DPR 1) · 669 → 802 MiB (DPR 2) |

Além dos níveis da pirâmide, o cache do Worker reteve de 49,5 a 64,0 MiB de bitmaps durante o zoom. A amostragem de VRAM por processo registrou 16 MiB nos dois lados, sem detectar aumento. A memória do escopo contabiliza todo o Chromium, incluindo o processo da GPU. A medição da montagem acima antecede os gestos da bancada.

Na interface do Testar, com a Longa em DPR 2, do clique em 3D até receber a pirâmide foram 3,27 s no Spike 1 e 0,73 s no Spike 2. O maior intervalo de RAF enquanto aguardava caiu de 1.033 para 66,7 ms. Depois de receber a pirâmide, a primeira transição para o desenho nativo ainda teve um intervalo de 399,9 ms. Voltar ao 2D liberou o desenho, e Esc fechou o Testar nas duas tomadas.

| Pista | DPR | Zoom no meio | Zoom perto | Parada aberta | Parada perto | Pinça durante | Pinça parada | Pan durante | Pan parado |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Maratona | 1 | 18,075% | 23,601% | 0% | 0% | 12,337% | 0% | 0% | 0% |
| Maratona | 2 | 18,060% | 22,231% | 0,188% | 0% | 12,379% | 0,189% | 27,695% | 0% |
| Longa | 1 | 23,094% | 23,466% | 0% | 0% | 23,299% | 0% | 0% | 0% |
| Longa | 2 | 22,977% | 23,640% | 0% | 0% | 23,411% | 0% | 0,087% | 0% |

Contra a v2.7 original (`0741412`), **14 de 16 capturas paradas ficaram idênticas**. Nas duas restantes, a pilha já usava os ladrilhos nativos. O máximo foi de 1/2/1/0 em R/G/B/A. O percentual usa todos os pixels da tela, contando qualquer diferença de canal.

O resultado ainda pede uma rodada antes de virar proposta. O próximo passo é tirar a rasterização nativa do caminho síncrono de retorno e fixar o comportamento da textura entre superfícies novas e reutilizadas. A revisão também precisa validar o custo do pan e reduzir a retenção de bitmaps na aproximação.

Dados em [tempos](tempos-spike2.jsonl.gz), [capturas e poses](pixels-spike2.jsonl.gz), [diferenças e hashes RGBA](diferencas-spike2.jsonl.gz), [diagnóstico](diagnostico-spike2.jsonl.gz) e [abertura pela interface](abertura-spike2.jsonl.gz).

```sh
export PLAYWRIGHT_MODULE=/caminho/para/node_modules/playwright
bancada/spike-zoom/carga.sh --base afea99d --repeticoes 1 --memoria --lados base > controle-spike2.jsonl
bancada/spike-zoom/carga.sh --base afea99d --repeticoes 1 --memoria --lados spike > candidato-spike2.jsonl
cat controle-spike2.jsonl candidato-spike2.jsonl > tempos-spike2.jsonl
python3 bancada/spike-zoom/resumir.py tempos-spike2.jsonl
mkdir -p capturas-spike2
bancada/spike-zoom/carga.sh --base 0741412 --repeticoes 1 --imagens capturas-spike2 > pixels-spike2.jsonl
python3 bancada/spike-zoom/resumir.py pixels-spike2.jsonl capturas-spike2
```

Para localizar a diferença dentro do ladrilho, use `--pistas cima4 --dpr 2 --roteiros zoom --repeticoes 1 --imagens capturas-spike2 --diagnostico --rastro` com a base padrão `40fba21`. Para reproduzir só a prova da superfície reutilizada, use `--pistas cima4 --dpr 2 --repeticoes 1 --lados spike --sonda`. As opções `--perfil` e `--abertura` medem, respectivamente, as partes do renderer e a transição do Testar para 3D.

## Spike 1 · registro histórico

Spike local de 04/12/2026 sobre `otimizado-2.7` (`40fba21`). A v2.5 já guardava ladrilhos de longe no carregamento do modo M (`MAXIMO_GUARDADO`), mecanismo mantido na v2.7. O spike reaproveita o pintor da plataforma num Worker e guarda três imagens da pista inteira. A maior tem até 4.096 px por eixo e aproximadamente 6 MP. As outras têm metade e um quarto da resolução em cada eixo.

Durante o movimento da câmera, o Testar usa os ladrilhos nítidos se já cobrem a tela. Se faltar algum, copia da pirâmide a região visível, na escala disponível mais próxima que cubra a resolução da tela, ou na maior escala. Após 120 ms sem movimento, o gerador original volta a preencher o cache. A troca para os ladrilhos acontece assim que todos os visíveis estão prontos. Cenário, sombra externa, bolinhas e elementos animados continuam sendo compostos a cada quadro. Até a montagem acabar, ou se o Worker falhar, vale o desenho original.

## Medição

Roteiros da F25 no surge, com 1.000 bolinhas, passo fixo de física e sem queda de blocos. Duas rodadas por combinação, alternando base e spike. Chromium com ANGLE/Vulkan na RTX 4090 Laptop, CPUs 16–17, escopo de 4 GiB e Node na CPU 18. A pirâmide foi montada antes dos gestos. Pico e p95 medem o tempo síncrono do desenho no meio de cada trecho do gesto, como na bancada de câmera. O tempo de entrega dos eventos pelo Playwright entra no intervalo de RAF e fica no JSONL.

| Pista | DPR | Gesto | Base pico / p95 (ms) | Spike pico / p95 (ms) | Pico depois do gesto base → spike (ms) |
| --- | --- | --- | --- | --- | --- |
| Maratona | 1 | Pan | 15,7 / 14,1 | 15,1 / 13,3 | 17,2 → 15,2 |
| Maratona | 1 | Zoom | 158,2 / 54,5 | 25,5 / 17,0 | 19,4 → 14,9 |
| Maratona | 1 | Pinça | 116,3 / 98,1 | 13,0 / 10,0 | 13,4 → 15,7 |
| Maratona | 2 | Pan | 62,8 / 52,5 | 45,9 / 36,1 | 45,3 → 48,8 |
| Maratona | 2 | Zoom | 240,8 / 153,4 | 39,0 / 36,1 | 29,4 → 19,8 |
| Maratona | 2 | Pinça | 141,1 / 75,8 | 20,0 / 19,1 | 23,7 → 24,5 |
| Longa | 1 | Pan | 20,2 / 15,8 | 16,5 / 14,0 | 13,4 → 28,5 |
| Longa | 1 | Zoom | 137,4 / 83,7 | 60,9 / 41,5 | 14,1 → 11,3 |
| Longa | 1 | Pinça | 140,5 / 108,0 | 8,9 / 8,7 | 11,3 → 9,2 |
| Longa | 2 | Pan | 64,6 / 55,7 | 36,0 / 34,8 | 47,7 → 60,5 |
| Longa | 2 | Zoom | 395,8 / 212,0 | 132,6 / 107,7 | 14,3 → 18,0 |
| Longa | 2 | Pinça | 87,5 / 68,4 | 18,4 / 18,2 | 21,1 → 14,0 |

O custo de voltar à imagem nítida aparece também na pausa curta ao terminar de abrir o zoom da Longa em DPR 2. O pico nessa pausa foi de 95,9 → 118,1 ms, antes dos 32 quadros finais da tabela.

| Pista | Níveis em pixels | Bitmaps RGBA | Montagem até receber os bitmaps |
| --- | --- | --- | --- |
| Maratona | 295 × 409, 590 × 817, 1.179 × 1.633 | 10,1 MB (9,64 MiB) | 1,71–1,74 s |
| Longa | 470 × 421, 939 × 842, 1.877 × 1.684 | 16,6 MB (15,83 MiB) | 1,41–1,54 s |

Nas amostras por processo, `nvidia-smi pmon` mostrou 16 MiB de VRAM no processo GPU do Chromium antes da montagem, após a montagem e durante o zoom próximo, tanto na base quanto no spike. A leitura não detectou aumento nessas amostras. A conta dos bitmaps é o volume RGBA retido e o pico das superfícies de trabalho do Worker fica pendente.

O spike reduz os travamentos do fundo ao movimentar a câmera. Na Longa em DPR 2, a curva de custo da aproximação seguiu parecida com a base, mesmo com a pirâmide em uso. A reconstrução do atlas de bolinhas a cada mudança de tamanho é a primeira hipótese para esse custo. Vale perfilar o atlas, antecipar os ladrilhos exatos que vão entrar na tela e colocar a rasterização dos faltantes fora do quadro que os exibe. O formato esticado atual suaviza o gesto ao custo de perder o detalhe de perto.

## Diferença de imagem

A captura roda à parte, com o relógio lógico da F25. Cada par tem a mesma pose e o mesmo passo. A porcentagem usa o quadro todo em resolução nativa e conta qualquer diferença RGBA. As capturas com a câmera parada foram feitas 32 quadros após terminar o roteiro e 40 quadros após voltar à pose próxima.

| Pista | DPR | Aproximação no meio | Aproximação perto | Parada aberta | Parada perto |
| --- | --- | --- | --- | --- | --- |
| Maratona | 1 | 11,827% · 130/128/125/0 | [5,267% · 143/143/137/0](comparacoes/cima4-1-durante-perto.png) | [0% · 0/0/0/0](comparacoes/cima4-1-parado-aberto.png) | [0% · 0/0/0/0](comparacoes/cima4-1-parado-perto.png) |
| Maratona | 2 | 11,975% · 162/161/155/0 | [5,236% · 143/143/137/0](comparacoes/cima4-2-durante-perto.png) | [0,204% · 1/2/1/0](comparacoes/cima4-2-parado-aberto.png) | [0,111% · 2/2/2/0](comparacoes/cima4-2-parado-perto.png) |
| Longa | 1 | 18,088% · 101/97/93/0 | [13,206% · 125/124/118/0](comparacoes/longa-1-durante-perto.png) | [0% · 0/0/0/0](comparacoes/longa-1-parado-aberto.png) | [0% · 0/0/0/0](comparacoes/longa-1-parado-perto.png) |
| Longa | 2 | 18,228% · 111/109/105/0 | [13,018% · 126/124/118/0](comparacoes/longa-2-durante-perto.png) | [0% · 0/0/0/0](comparacoes/longa-2-parado-aberto.png) | [0% · 0/0/0/0](comparacoes/longa-2-parado-perto.png) |

Cada célula mostra a proporção de pixels diferentes e as diferenças máximas em R/G/B/A (0–255). O Testar já havia retornado aos ladrilhos nítidos nas oito capturas com a câmera parada. Seis ficaram idênticas. Na Maratona em DPR 2 ficou um resíduo de até 2 níveis por canal. O controle da base contra ela mesma em DPR 2 deu 0% nas quatro capturas. A causa da diferença residual do spike continua em aberto.

Dados brutos em [medidas.jsonl.gz](medidas.jsonl.gz), [pixels.jsonl.gz](pixels.jsonl.gz) e [controle A/A](controle.jsonl.gz). A checagem da interface abriu o código da Longa no editor, acionou Testar → 3D, aplicou a roda, observou o retorno aos ladrilhos e conferiu a liberação da pirâmide ao alternar para 2D e sair com Esc.

## Reproduzir

```sh
export PLAYWRIGHT_MODULE=/caminho/para/node_modules/playwright
bancada/spike-zoom/carga.sh > medidas.jsonl
python3 bancada/spike-zoom/resumir.py medidas.jsonl
mkdir -p capturas
bancada/spike-zoom/carga.sh --roteiros zoom --repeticoes 1 --imagens capturas --memoria > pixels.jsonl
python3 bancada/spike-zoom/resumir.py pixels.jsonl capturas comparacoes
```

Para o controle, use `--controle --pistas cima4 --dpr 2` no comando de captura. Os dois lados carregam o mesmo commit da base.

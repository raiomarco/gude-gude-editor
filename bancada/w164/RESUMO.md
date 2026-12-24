# W164 · custo das bolinhas em 3D na v2.97

**Com 1.000 bolinhas, DPR 1 e CPU 1×, retirar a pintura economizou 0,794 ms de JS por quadro e não encurtou o intervalo entre quadros.** Os 24 ensaios válidos tiveram exatamente 300 quadros nos 5 s medidos. A mediana ficou no limite de 60 Hz. O P95 também não melhorou pela regra registrada em fbcb4ae8.

A economia na chamada JS superou o ruído de 0,053 ms nos seis pares. A espera de 5 ms apareceu como 4,995 ms adicionais no JS, também em seis pares. Sobrou tempo para manter a cadência mesmo com a espera. O controle não passou a regra no intervalo nem no P95.

T conserva a física e a pintura da pista. O custo evitado inclui a preparação específica das bolinhas no chão. A diferença em JS não mede o tempo da GPU separadamente. O teste limita o benefício que se pode observar nessa cadência, sem prever quanto custaria um novo renderizador WebGL.

## Alcance da medida

Em CPU 4×, o único trio válido V, T e V2 indica redução de 13,310 ms no intervalo e 3,380 ms no desenho JS. O ruído observado em um só par V/V2 foi de 0,275 e 0,055 ms, respectivamente. Não houve tomada A válida nessa célula. São zero rodadas completas e não há confirmação pela regra. T avançou 434 passos até o fim da janela, V avançou 409 e V2 avançou 404. A assinatura coincidiu ao completar 500 passos em todos os braços.

O prazo de 75 minutos e a carga alheia impediram medir 200 e 5.000 nos dois DPRs e 1.000 em DPR 2. A série priorizou 1.000 em DPR 1 nas duas CPUs. A porta de 5.000 está no roteiro, sem validação em execução. A primeira tentativa de abertura sem a exceção de campo da F143b expirou antes da corrida e não gerou tomada. Os descartes por CPU permanecem nos dados brutos para auditoria.

## Medidas em ms

Célula indica bolinhas / DPR / CPU. V, T, V2 e A são medianas entre rodadas completas. As diferenças são medianas dos pares. R é o ruído de cada métrica. Quando ainda não há rodada completa, a linha parcial mostra as tomadas disponíveis da primeira rodada e diferenças individuais, sem decisão. A contagem mostra quantos pares superam R e ✓ marca aprovação pela regra prévia.

| Célula | Métrica | V | T | V2 | A | R | V − T | Pares | A − V | Pares |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1000/1/1 | Intervalo | 16,665 | 16,675 | 16,668 | 16,668 | 0,012 | -0,013 | 0/6 | 0,005 | 1/6 |
| 1000/1/1 | P95 | 18,175 | 18,212 | 18,255 | 18,288 | 0,125 | -0,015 | 0/6 | 0,172 | 4/6 |
| 1000/1/1 | JS | 1,719 | 0,932 | 1,701 | 6,717 | 0,053 | 0,794 | 6/6 ✓ | 4,995 | 6/6 ✓ |
| 1000/1/4 parcial | Intervalo | 41,570 | 28,260 | 41,845 | — | 0,275 | 13,310 | — | — | — |
| 1000/1/4 parcial | P95 | 51,955 | 36,170 | 49,895 | — | 2,060 | 15,785 | — | — | — |
| 1000/1/4 parcial | JS | 7,370 | 3,990 | 7,425 | — | 0,055 | 3,380 | — | — | — |

## Conferência

Chrome 159.0.8154.6. ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Max, Version 27.3 (Build 26C62)). Canvas 2D enabled. 27 tomadas aceitas, 32 descartadas por CPU. Máximo de CPU alheia aceito de 25%. Câmera e assinatura física do passo 500 idênticas entre tomadas válidas de cada célula. O número de passos até o fim da janela pode variar com o tempo real de cada quadro.

| Célula | Rodadas | Passos até o fim | Zoom | Canvas físico |
|---|---:|---:|---:|---:|
| 1000/1/1 | 6 | 475–479 | 0.012444956738743759 | 1280 × 720 |
| 1000/1/4 | 0 | 404–434 | 0.012444956738743759 | 1280 × 720 |

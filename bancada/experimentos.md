# Experimentos (spikes) do GUDE GUDE

Regra do Marco (04/12/2026): protótipo rápido antes do desenho final; ao menos 1 experimento por semana, com o resultado. Spike vive em `spike/<ideia>`, sem o rito completo; só vira entrega se passar nas provas.

| Data | Spike | Ideia (mesmo maluca) | Resultado | Próximo passo |
|---|---|---|---|---|
| 04/12/2026 | `spike/zoom-piramide` | Pré-renderizar a pista toda em três resoluções num Worker e esticar a região visível enquanto faltarem ladrilhos nítidos. | Pico de zoom 158,2 → 25,5 ms na Maratona DPR 1 e 395,8 → 132,6 ms na Longa DPR 2. Montagem em 1,41–1,74 s e 10,1–16,6 MB de bitmaps. Imagem parada idêntica em seis de oito pares, com resíduo de até 2 níveis por canal nos outros dois. [Medições e imagens](spike-zoom/README.md). | Perfilar o custo que sobra na aproximação, antecipar os ladrilhos exatos e investigar o resíduo da Maratona em DPR 2. |

# Experimentos (spikes) do GUDE GUDE

Regra do Marco (04/12/2026): protótipo rápido antes do desenho final; ao menos 1 experimento por semana, com o resultado. Spike vive em `spike/<ideia>`, sem o rito completo; só vira entrega se passar nas provas.

| Data | Spike | Ideia (mesmo maluca) | Resultado | Próximo passo |
|---|---|---|---|---|
| 04/12 | `spike/zoom-piramide` | O zoom do 3D trava ao trocar de nível de ladrilho (150–500 ms). Em vez de gerar ladrilhos do nível novo na hora, pré-renderizar a pista INTEIRA uma vez, em segundo plano (OffscreenCanvas num Worker), numa pirâmide de resoluções (tipo mipmap), e mostrar o nível mais próximo esticado enquanto o ladrilho nítido não fica pronto. Primeiro sem ligar para pixel idêntico, só para ver se o zoom fica liso e quanto custa de memória. | FUNCIONOU (`spike/zoom-piramide` afea99d): pior quadro do zoom 158 → 25,5 ms na Maratona DPR 1 e 396 → 133 ms na Longa DPR 2 (a aproximação na Longa ainda engasga); montar a pirâmide 1,4–1,7 s, 10–17 MB de bitmaps; durante o zoom 5–18% dos pixels diferem (esticado); parado, 6 de 8 pares idênticos e 2 com até 2 níveis por canal | spike 2: antecipar os ladrilhos exatos, perfilar o engasgo da Longa e zerar o resíduo parado em DPR 2; se ficar idêntico parado, levar ao Felps como «zoom liso, imagem esticada só durante o gesto» |

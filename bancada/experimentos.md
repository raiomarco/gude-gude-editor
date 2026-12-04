# Experimentos (spikes) do GUDE GUDE

Regra do Marco (04/12/2026): protótipo rápido antes do desenho final; ao menos 1 experimento por semana, com o resultado. Spike vive em `spike/<ideia>`, sem o rito completo; só vira entrega se passar nas provas.

| Data | Spike | Ideia (mesmo maluca) | Resultado | Próximo passo |
|---|---|---|---|---|
| 04/12 | `spike/zoom-piramide` | O zoom do 3D trava ao trocar de nível de ladrilho (150–500 ms). Em vez de gerar ladrilhos do nível novo na hora, pré-renderizar a pista INTEIRA uma vez, em segundo plano (OffscreenCanvas num Worker), numa pirâmide de resoluções (tipo mipmap), e mostrar o nível mais próximo esticado enquanto o ladrilho nítido não fica pronto. Primeiro sem ligar para pixel idêntico, só para ver se o zoom fica liso e quanto custa de memória. | em andamento | se o zoom ficar liso, achar o jeito de o quadro final ser idêntico (ou levar ao Felps como «muda o visual durante o zoom») |

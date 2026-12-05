# Experimentos (spikes) do GUDE GUDE

Regra do Marco (04/12/2026): protótipo rápido antes do desenho final; ao menos 1 experimento por semana, com o resultado. Spike vive em `spike/<ideia>`, sem o rito completo; só vira entrega se passar nas provas.

| Data | Spike | Ideia (mesmo maluca) | Resultado | Próximo passo |
|---|---|---|---|---|
| 04/12 | `spike/zoom-piramide` | O zoom do 3D trava ao trocar de nível de ladrilho (150–500 ms). Em vez de gerar ladrilhos do nível novo na hora, pré-renderizar a pista INTEIRA uma vez, em segundo plano (OffscreenCanvas num Worker), numa pirâmide de resoluções (tipo mipmap), e mostrar o nível mais próximo esticado enquanto o ladrilho nítido não fica pronto. Primeiro sem ligar para pixel idêntico, só para ver se o zoom fica liso e quanto custa de memória. | FUNCIONOU (`spike/zoom-piramide` afea99d): pior quadro do zoom 158 → 25,5 ms na Maratona DPR 1 e 396 → 133 ms na Longa DPR 2 (a aproximação na Longa ainda engasga); montar a pirâmide 1,4–1,7 s, 10–17 MB de bitmaps; durante o zoom 5–18% dos pixels diferem (esticado); parado, 6 de 8 pares idênticos e 2 com até 2 níveis por canal | spike 2: antecipar os ladrilhos exatos, perfilar o engasgo da Longa e zerar o resíduo parado em DPR 2; se ficar idêntico parado, levar ao Felps como «zoom liso, imagem esticada só durante o gesto» |
| 04/12 | `spike/zoom-piramide-2` | Spike 1 + antecipar ladrilhos na direção do zoom, pirâmide também na aproximação, montar num Worker | AVANÇOU (97401ea): Longa DPR 2, pior quadro da aproximação 134 → 38 ms (p95 113 → 35); o resto do custo era desenhar as bolinhas; montar 180–425 ms, pirâmide 2,4–4,0 MiB (+ até 64 MiB de cache de ladrilhos no Worker); parado, 14 de 16 pares idênticos (2 resíduos na Maratona DPR 2, ≤0,19% da tela, 2 níveis). Pioras a resolver: pan em DPR 2 (78 ms de pico na Maratona) e pico de 132 ms na volta à nitidez | spike 3: zerar o resíduo parado, suavizar a volta à nitidez, recuperar o pan em DPR 2 |
| 04/12 | `spike/zoom-piramide-3` | Spike 2 + arrasto em 1× CSS no DPR 2, rampas e sombra externa no Worker | MISTO (f4d4317): pan DPR 2 de pico 87 → 42 ms (Maratona) e 53 → 41 ms (Longa); volta à nitidez na Longa DPR 2 131 → 51 ms e 1º quadro 3D 439 → 88 ms; MAS a rampa feita no Worker muda até 2,7% da tela parada (só 2 de 16 iguais, pior que os 14 de 16 do spike 2) | spike 4: base spike 2 (rampa na thread principal, 14/16 iguais) + só o arrasto em 1× CSS do spike 3; atacar os 2 pares que sobram |
| 04/12 | `spike/zoom-piramide-4` | Spike 2 + só o arrasto em 1× CSS do spike 3; rampa e sombra na thread principal; reconstrução espalhada; canvas novo | MELHOR ATÉ AGORA (2bde3c7): p95 DPR 2 Maratona/Longa: pan 57→48 / 72→32 ms, zoom 142→40 / 293→43 ms, pinça 99→27 / 93→27 ms; parado 13/16 iguais à v2.7. ACHADO: os 3 resíduos (Maratona DPR 2, ≤2 níveis) somem quando a REFERÊNCIA também usa canvas novo — a própria v2.7 desenha diferente quando recicla telas de ladrilho (reciclagem da v2.5). Pendentes: volta do zoom na Longa DPR 1 piorou (34 → 156 ms); Chromium 644–1.145 MiB no zoom perto | decidir com o Marco se vira proposta («zoom e arrasto lisos, imagem leve só durante o gesto»); spike 5 se for: espalhar a volta à nitidez e medir memória contra a v2.7 |

## Fila (puxar daqui quando não houver frente em voo)

Ordem sugerida; quem puxar marca «em voo» e depois move para a tabela acima com o resultado.

1. Pirâmide de zoom (spikes 5) — em voo.
2. Bolinhas em WebGL instanciado (spike 6) — em voo.
3. Física do passo em WASM (Rust): portar o laço de forças por bolinha para o mesmo build do Rapier 0.14 (a F1b provou que recompilar dá física idêntica); risco: `Math.hypot` × `hypot` do Rust — medir se a assinatura fica idêntica.
4. Celular de verdade: com CPU 4× lenta a corrida não acompanha o tempo real; spike de «modo leve automático» (menos DPR, sem sombras, simples) quando o quadro passa do orçamento — muda o visual, só como proposta.
5. Rapier 0.21 deterministic + otimizado-2.7: medir a soma completa (física muda; só para o Felps decidir).
6. Catálogo `aud/catalogo-2.5`: top 10 abertos (setas do editor, encontros e sobreposições, ciclo de vida do Testar, funis com pinos que quase não melhoraram).
7. Ferramentas da comunidade (`bancada/IDEIAS.md`): MCP do GUDE GUDE, curadoria das pistas do formulário — só registro até o Marco pedir.

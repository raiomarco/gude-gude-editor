# AGENTS.md — fork de trabalho do GUDE GUDE (raiomarco)

Vale para a Liderança do GUDE GUDE e para toda executora que trabalhar neste fork.
O editor é do Felps (upstream FelpsFelpsFelps/gude-gude-editor, só leitura); aqui é a bancada do Marco.

## Cultura (regra do Marco, 04/12/2026, 18h31)

«Programação é criatividade… tudo é possível, sempre… então não existe um *não dá pra fazer*, só um *não achamos um caminho ainda*.»

1. **Nunca responder «não dá».** Responder «ainda não achamos o caminho», com 2 ou 3 ideias, mesmo malucas, e qual testar primeiro.
2. **Protótipo rápido antes do desenho final.** Spike, gambiarra ou hack em branch descartável (`spike/<ideia>`), sem o rito completo, só para validar a ideia e medir. O rigor (física e imagem idênticas, provas, medição oficial) entra quando a ideia vira entrega: `otimizado-*`, `pr/*` ou qualquer coisa que vá ao Felps.
3. **Inventar e propor.** Trazer experimentos e ideias de otimização sem esperar pedido. Toda semana, ao menos 1 experimento registrado em `bancada/experimentos.md`, com o resultado (mesmo que tenha dado errado).
4. **Ninguém fica ocioso** (ordem permanente do Marco, 04/12/2026, 23h10). Sem trabalho em voo, puxar o próximo item da fila (`bancada/experimentos.md`, seção «Fila») ou um experimento novo e lançar. Esperar decisão do Marco só segura a ENTREGA a terceiros, nunca a bancada. O check-in de hora em hora (vigia agendado) avisa a liderança quando não há frente em voo.
5. **Roteiro sistemático nunca depende de gesto humano do Marco** (vigia, sincronização com o upstream, rebase, medições: tudo automático).

**O que NÃO afrouxa:** segredos; ações irreversíveis; e tudo o que é entregue ou publicado para terceiros (PRs e comentários no repo do Felps, página pública). Para isso continua valendo: física e imagem idênticas à versão do Felps, provas, nada de contato com o Felps sem o Marco, e nunca escrever `#número` em commit ou texto que vá ao GitHub (vira referência visível no repo dele).

## Como medir desenho

- Para tempos de desenho, FPS ou cadência, rode o Chromium em janela X11 sob Xvfb com GPU. Use headless só para provas de pixel.
- Confirme pelo CDP Canvas 2D e rasterização na GPU via ANGLE/Vulkan. Confirme no trace da cena o swap do Skia e zero `SoftwareRenderer::DoDrawQuad`. O status `gpu_compositing` sozinho não valida a saída.
- No surge, Chromium nas CPUs 4–11 em um scope systemd de 4 GiB, Node na CPU 2 e registro de carga sob o lock compartilhado. O [README](README.md#como-medir-desenho) tem o comando e a evidência da mudança.

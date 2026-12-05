# Reaproveita os caminhos do simples quando um bloco cai

## Rodada v2.7

O modo simples guarda os trechos do piso, das paredes e dos postes na ordem de desenho. Quando um bloco cai, só recompõe os caminhos que passam pelos seus trechos. O pintor adianta a montagem dos trechos em intervalos ociosos de até 2 ms. No primeiro corte, monta o caminho já com o bloco removido. Os cortes atualizam também os obstáculos e as demais peças visíveis.

**A/B em janela.** De `0741412` a `b9a55de`, o p95 da principal caiu nos oito cenários com queda. Em Tudo Caro de perto, DPR 1, foi de 57,3 → 12,3 ms. Em Maratona de perto, DPR 2, o primeiro corte foi de 11,8 → 9,4 ms e melhorou nos três pares. Em DPR 1, o primeiro corte ficou misto na matriz. O perfil instrumentado contra `20ef72f` foi de 22,0 → 16,9 ms nesse corte. Os controles sem queda ficaram em empate ou com pares mistos pelas margens da bancada. [Matriz em janela](../janela/f33/matriz.md).

Medi no surge com Chromium em ANGLE/Vulkan, 1.000 bolinhas, viewport de 1.280 × 720 e DPR 1 e 2. Foram três pares alternados por cenário, com 42 quadros medidos por tomada. [Roteiro e dados](../janela/f33/README.md).

**Prova.** Os 924 quadros de 22 cenários coincidiram com a v2.7, incluindo arrasto, zoom e as transições das camadas. A ordem dos comandos coincidiu em 54 cortes e 54 retornos de blocos. As assinaturas e os estados intermediários coincidiram nos 24 casos de física. [Pixels](../janela/f33/dados/pixels-caminhos.jsonl.gz) · [Física](../janela/f33/dados/fisica.log.gz).

**Conflitos.** `pr/testar-ciclo` conflita em `externo.js` no trecho que inicializa as camadas e o recorte do teste. A mesclagem com a proposta das fases dos turbos é limpa. [Branches e SHAs conferidos](../janela/f33/conflitos.tsv).

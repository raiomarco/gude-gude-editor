# F101 · Ciclo do Testar na v2.95

`v295/testar-ciclo` em `c12d046edc5d0238bdb2e284a12d052eedf25f05`, filho de `b340a53`. Porte de `2723077` sobre `a174470` com a correção de enquadramento da F100. Os números de linha abaixo são da base b340a53.

- **Desenho e pista.** Em externo.js 243–251, sair só libera a simulação. Ficam o canvas de teste, a pista e o desenho criado em 425–427. O Simples mantém a pista e até duas telas na fábrica em editor.js 3055–3077, usada em externo.js 455 e 467. A fábrica do editor é independente (editor.js 3079–3080).
- **3D.** desenho.js 782–792 já libera ladrilhos, sombras, atlas, fotos e topos quando chamado. Faltavam as globais de 95 e 185 e as fases dos turbos de 2096–2122. A tela de 2058 não recebe valor e a de 2829 não é criada com a configuração de 2833–2838. As texturas de tema são compartilhadas. As mudanças de queda em 853 e 1788–1833, porteira e portal em 1117–1140 e orientação de pisos na miniatura não criam outro cache. As fotos da queda continuam em d.fotos.
- **Aviso e quadros.** externo.js 264–273 deixa um timer de 30 s vivo no editor. A candidata cancela na saída e respeita o prazo original ao voltar. Em 212 e 385–387, um callback antigo ainda pode encontrar rodando verdadeiro após a reentrada.
- **Carga.** externo.js 215–218 verifica a saída só depois do init. A candidata valida o pedido antes de iniciar e depois da espera. Se a inicialização já começou, ela é compartilhada. A primeira montagem válida ainda enquadra a bandeira (220–236 e 253), mesmo com Recomeçar pendente.
- **Integração.** 12 pares limpos entre 17 em [merge-tree.tsv](evidencias/merge-tree.tsv). Código 1 indica conflito. Nenhuma mescla foi aplicada.

[Leitura no fork](evidencias/readback.tsv) · [Diff](evidencias/diff-stat.txt) · [RTX em Xvfb](evidencias/gpu.log) · [Etapas](evidencias/etapas.tsv)

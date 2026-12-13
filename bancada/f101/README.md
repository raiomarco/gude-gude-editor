# F101 · Ciclo do Testar na v2.95

`v295/testar-ciclo` em `c12d046edc5d0238bdb2e284a12d052eedf25f05`, filho de `b340a53`. Porte de `2723077` sobre `a174470` com a correção de enquadramento da F100. Os números de linha abaixo são da base b340a53.

- **Desenho e pista.** Em externo.js 243–251, sair só libera a simulação. Ficam o canvas de teste, a pista e o desenho criado em 425–427. O Simples mantém a pista e até duas telas na fábrica em editor.js 3055–3077, usada em externo.js 455 e 467. A fábrica do editor é independente (editor.js 3079–3080).
- **3D.** desenho.js 782–792 já libera ladrilhos, sombras, atlas, fotos e topos quando chamado. Faltavam as globais de 95 e 185 e as fases dos turbos de 2096–2122. A tela de 2058 não recebe valor e a de 2829 não é criada com a configuração de 2833–2838. As texturas de tema são compartilhadas. As mudanças de queda em 853 e 1788–1833, porteira e portal em 1117–1140 e orientação de pisos na miniatura em 2751–2764 não criam outro cache. As fotos da queda continuam em d.fotos.
- **Aviso e quadros.** externo.js 264–273 deixa um timer de 30 s vivo no editor. A candidata cancela na saída e respeita o prazo original ao voltar. Em 212 e 385–387, um callback antigo ainda pode encontrar rodando verdadeiro após a reentrada.
- **Carga.** externo.js 215–218 verifica a saída só depois do init. A candidata valida o pedido antes de iniciar e depois da espera. Se a inicialização já começou, ela é compartilhada. A primeira montagem válida ainda enquadra a bandeira (220–236 e 253), mesmo com Recomeçar pendente.
- **Integração.** 12 pares limpos entre 17 em [merge-tree.tsv](evidencias/merge-tree.tsv). Código 1 indica conflito. Nenhuma mescla foi aplicada.

[Leitura no fork](evidencias/readback.tsv) · [Diff](evidencias/diff-stat.txt) · [RTX em Xvfb](evidencias/gpu.log) · [Etapas](evidencias/etapas.tsv)

## Reprodução

Em um checkout do fork que tenha o histórico da bancada, copie os roteiros para uma pasta nova. A preparação extrai as seis referências de 6b8e269 e os dois produtos usando git archive. A matriz reaproveita a R6b-3, a F100 (66f5c17), a F90 e a F94 (5093620). O servidor de teste entrega o código da candidata intacto no braço síncrono, exceto pelos ganchos de medição. Só no braço Worker usa o adaptador da F94 sobre 6ff4580, as rotinas de liberação da candidata e a instrumentação dos cortes da F100. Esse braço mede a compatibilidade visual, sem produzir uma mescla para uso no produto.

```bash
t=/tmp/gude-f101-reproduzir
mkdir -m 700 "$t"
cp -R bancada/f101/roteiros "$t/"
bash "$t/roteiros/preparar.sh" "$t"
systemd-run --user --unit=gude-f101-reproduzir --collect --working-directory="$PWD" \
  bash "$t/roteiros/rodar.sh" "$t" gpu fisica checkpoint superficies fria a17 fluxo r5 seis-cortes memoria
```

Cada etapa registra a carga no início, usa a trava comum do GUDE e devolve a vaga na saída. O Chromium roda em janela X11 própria e escopo limitado a 4 GiB. Os testes de imagem controlam os custos internos a 2 e 9 ms. O fluxo usa os botões reais da Maratona e Longa, com a carga suspensa por três quadros, zoom, duas reentradas e o vencimento do aviso. Apenas para a Maratona a bancada estende o limite do campo do editor. A câmera registrada vem da chamada de desenho. A R5 mantém o intervalo de 200 ms da F100 nas cenas F52 da RTX. Os seis cortes usam as pistas Maratona e Tudo Caro, com três câmeras seguindo a bolinha e três junto ao piso. Um hash só passa se a base o produzir no mesmo quadro, com câmera e estado iguais.

Na primeira tentativa em software, a variável VK_DRIVER_FILES ainda apontava para a NVIDIA. A verificação do renderer interrompeu a etapa antes de abrir a pista. O roteiro passou a fixar o driver apenas para RTX. O registro da primeira tentativa está em renderer-inicial.err.

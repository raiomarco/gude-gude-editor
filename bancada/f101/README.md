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

## Resultados contra b340a53

As 39 etapas fecharam com código zero na última execução. A [carga](evidencias/carga.tsv) de um minuto na entrada chegou a 41,07. Chromium 159.0.8154.6, Xvfb próprio, RTX 4090 Laptop com ANGLE NVIDIA Vulkan 1.4.357 e Canvas e raster acelerados. No braço em software, ANGLE Google Vulkan SwiftShader com Canvas e raster em software.

| Prova | Resultado |
|---|---|
| [Física](evidencias/fisica.log) | 44/44 casos e 6/6 sondas da v2.95 |
| [Bandeiras](evidencias/checkpoint.log) | 6/6 em Maratona e Tudo Caro, 30 bolinhas, 300 passos e comparação por Object.is |
| [Recomeçar durante a carga](evidencias/a17.log) | 21/21 quadros em sete posições, duas montagens na base e uma na candidata. Mesmo zoom, câmera e RGBA inclusive após a roda e o 3D |
| [Carga fria](evidencias/fria.log) | Duas bases e uma candidata. Ao sair durante o download, 1/1/0 chamadas ao init do Rapier e 1/1/0 instanciações Wasm. Ao reentrar durante o download, 2/2/1 montagens. Nenhuma montagem tardia ao sair durante a instanciação já iniciada |
| Superfícies | Nos quatro perfis, as três camadas da rampa, os turbos e as duas camadas do Simples zeraram. As duas camadas do editor e o RGBA da miniatura ficaram iguais |
| Reentrada rápida | 12 tomadas. Dois callbacks por quadro na base e um na candidata. O aviso e o callback pendente saíram da fila imediatamente nas 180 saídas da candidata |

| Imagem | RTX | SwiftShader | Total |
|---|---:|---:|---:|
| Fluxo real | 512 | 512 | 1.024 |
| R5 | 3.136 | 3.136 | 6.272 |
| Seis cortes | 1.504 | 1.504 | 3.008 |
| Total | 5.152 | 5.152 | 10.304 |

Cada linha da [verificação de imagem](evidencias/verificacao.json) cobre os 16 perfis de raster, DPR, custo e motor. Os 10.304 quadros coincidiram, sem variantes na base nem diferenças de câmera ou estado. As provas específicas de superfícies estão em [RTX DPR 1](evidencias/superficies-rtx-1.log), [RTX DPR 2](evidencias/superficies-rtx-2.log), [software DPR 1](evidencias/superficies-software-1.log) e [software DPR 2](evidencias/superficies-software-2.log).

## Memória e reentrada

[Dados por tomada](evidencias/memoria.jsonl). RTX, DPR 1, 1280 × 720. Três pares por pista em ordem AB, BA, AB com um Chromium novo por tomada, 360 ciclos ao todo. O sufixo do arquivo identifica a rodada e o campo lado vale 0 para a base e 1 para a candidata. Medianas de três tomadas. A/A é a diferença absoluta máxima entre tomadas da base. O heap e o PSS são coletados após GC pelo CDP no ciclo 30. O PSS soma os processos do navegador. O devolvido é a diferença dentro da mesma tomada entre o Testar aberto e o editor após Voltar. O total de canvas considera toda a página após sair, incluindo o editor. A reentrada mede do clique ao fim do primeiro quadro 3D e usa a mediana dos ciclos 2 a 30 em cada tomada.

| Pista | Medida | Base | Candidata | A/A máx. |
|---|---|---:|---:|---:|
| Maratona | Heap JS fora, MiB | 51,41 | 17,41 | 0,48 |
| Maratona | PSS fora, MiB | 511,82 | 227,34 | 300,77 |
| Maratona | PSS devolvido, MiB | 14,06 | 88,46 | 8,81 |
| Maratona | Canvas, pixels | 28.667.451 | 5.085.616 | 112 |
| Maratona | Sombras, pixels | 18.002.142 | 0 | 0 |
| Maratona | Reentrada, s | 3,87 | 5,31 | 1,60 |
| Longa | Heap JS fora, MiB | 44,63 | 13,27 | 6,99 |
| Longa | PSS fora, MiB | 298,44 | 516,16 | 279,32 |
| Longa | PSS devolvido, MiB | 7,23 | 53,23 | 3,63 |
| Longa | Canvas, pixels | 24.535.861 | 997.528 | 1.563.516 |
| Longa | Sombras, pixels | 18.003.032 | 0 | 0 |
| Longa | Reentrada, s | 3,24 | 3,16 | 0,99 |

A redução de heap e o aumento do PSS devolvido excedem a variação A/A nas duas pistas. O PSS total fora do Testar oscilou em sentidos opostos e dentro do A/A. Não há ganho confirmado na reentrada. Na Maratona os três pares ficaram mais lentos em 1,07 s, 0,08 s e 2,01 s. A diferença entre medianas foi 1,44 s, dentro dos 1,60 s do A/A. Uma regressão continua possível.

O verificador final pode ser executado sobre esta pasta de evidências com os comandos abaixo.

```bash
node roteiros/verificar.mjs evidencias
python3 -I roteiros/memoria.py evidencias fria
python3 -I roteiros/memoria.py evidencias resumo
```

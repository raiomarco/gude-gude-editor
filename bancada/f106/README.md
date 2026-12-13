# F106 · Testar na v2.95

**A candidata de diagnóstico passou nas provas de física e nos 10.304 quadros da matriz.** A candidata de memória reduziu o heap e a área dos canvases nas duas pistas. Uma rodada da Longa excedeu o limite de tempo cru. O desvio ficou dentro do limite após normalizar pela frequência e não se repetiu em três trios adicionais. [Controle detalhado](CONTROLE.md) · [Reprodução](REPRODUZIR.md) · [Verificação da matriz](evidencias/verificacao.json)

## Diagnóstico do Testar

`v295/diagnostico-testar-3` em [26be2356e633a677e910f89552a4dd84587f6538](https://github.com/raiomarco/gude-gude-editor/commit/26be2356e633a677e910f89552a4dd84587f6538), filho de `dda352a`. [Contra o porte anterior](evidencias/anterior.txt), apenas externo.js (+19/−6). [Contra b340a53](evidencias/base.txt), editor.js (+2/−1) e externo.js (+81/−21). Nenhuma alteração em pr/* ou no upstream.

O pedido de enquadramento sobrevive ao Recomeçar durante a carga. A falha da tentativa atual e o fim da montagem consomem esse pedido. A carga verifica a abertura vigente antes de iniciar o Rapier. Se init já começou, a promessa continua compartilhada. Permanecem as verificações de WebAssembly e Canvas, a recuperação de erro e o retorno ao 2D com aviso. O descarte das quatro referências de a630813 fica fora deste porte.

| Ensaio | Resultado |
|---|---|
| [Física](evidencias/fisica.log) | 44/44 casos + 6/6 sondas v2.95 |
| [Checkpoints](evidencias/checkpoint.log) | 6/6, com 30 bolinhas e 300 passos por caso, comparados por Object.is |
| [A17](evidencias/a17.log) | 21/21 em sete posições na RTX. Recomeçar durante a carga cria um mundo, contra dois na v2.95. Na reta, X 2849,6 e zoom 0,548 nas duas versões |
| A18 [RTX](evidencias/a18-rtx.log) e [SwiftShader](evidencias/a18-software.log) | 24/24 após falha de carga ou montagem e Recomeçar, nos dois DPRs. X 1359 e zoom 0,256 como na v2.95. O controle negativo dda352a mudou câmera e RGBA em todos os oito casos |
| [F100](evidencias/diagnostico.log) | 14/14 diagnósticos com controle da v2.95 |
| [Carga fria](evidencias/fria.log) | 12/12, quatro cenários por versão. Ao sair antes de init, chamadas 1/1/0 na base, em dda352a e na candidata. Uma inicialização ao reabrir. Sair durante a instanciação não monta um mundo tardio |
| Fluxo Testar → Voltar | 1.024/1.024 quadros |
| R5 | 6.272/6.272 quadros |
| Seis cortes | 3.008/3.008 quadros. Três seguindo a bolinha e três com câmera fixa por pista, com tremor e queda |

Nos três últimos ensaios cada linha cobre 16 perfis. Xvfb, Chromium 159, [RTX 4090 Laptop com ANGLE NVIDIA Vulkan](evidencias/gpu.log) e SwiftShader, DPR 1 e 2, custo 2 e 9 ms, síncrono e Worker de bancada. Câmera efetiva, estados e RGBA coincidiram. Nenhuma variante de imagem no A/A da matriz. A primeira A17 produziu todas as cenas, mas uma edição do script de fila durante a execução causou erro na saída. A [lista de etapas](evidencias/etapas.tsv) preserva esse código 2 e a repetição integral com código 0. Os logs de imagem das duas execuções da A17 eram idênticos byte a byte. A evidência publicada é a da repetição.

## Memória em a630813

A série principal usou seis trios com a v2.95 nas duas pontas. Na confirmação foram mais três trios da Longa. Os 810 ciclos válidos têm carga e frequência. Uma tentativa foi descartada por pico de carga e repetida. Os tempos abaixo são medianas dos Δ pareados em ms, acompanhadas pelo maior |A − A2|. As demais colunas mostram os Δ medianos no ciclo 30 após Voltar e GC.

| Pista | Cru / limite | A 3 GHz / limite | Heap MiB | PSS MiB | Canvas Mpx |
|---|---:|---:|---:|---:|---:|
| Maratona | −157,40 / 761,10 | +2,90 / 80,51 | −28,95 | −77,20 | −20,89 |
| Longa | +17,35 / 197,10 | −2,65 / 64,33 | −23,38 | −57,04 | −20,51 |
| Longa, confirmação | −44,45 / 378,20 | −15,25 / 66,09 | −23,46 | −44,87 | −20,51 |

A segunda rodada da Longa teve Δ cru +968,70 ms, levando o Δ médio a +312,00 ms. Durante B a mediana de frequência do núcleo do renderer foi 3.164 MHz, contra 4.787 e 4.594 MHz em A e A2. O Δ normalizado foi −1,61 ms nessa rodada. O achado é compatível com efeito da frequência. A coleta não determina a causa histórica da F103.

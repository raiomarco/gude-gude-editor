# F121 · Sombras do piso com recorte à direita

**Reprovada.** A v2.97 publicada não reproduziu 13 hashes em 71.264 comparações. Três deles ocorreram sem Worker, na porteira da Cima4. A camada inteira de sombras coincidiu nos dois rasters. Essa igualdade, isoladamente, não garantiu a mesma imagem composta em tela.

- Base `d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b`. Candidata única `v297/sombras-direita`, commit `217e8843b86090269f930c20d17d7315f36babda`.
- Sem Worker, o ensaio usa o próprio commit. Com Worker, a árvore `01c770feb418f22d7fadfec369582a63c468250a` integra a candidata ao Worker `7bf25bcb9138860082cd94c5825d9a6ac21dacce`. Como na F109b, a referência nos dois casos é a v2.97 publicada sem Worker.
- A coleta no surge em 20/12/2026 durou aproximadamente 7 h 51 min até o fechamento. Chrome for Testing 159.0.8154.6 em Xvfb, com canvas e raster verificados. Cada grupo passou pelos 16 perfis de RTX 4090 Laptop e SwiftShader, DPR 1 e 2, relógio interno de 2 e 9 ms, com e sem Worker na candidata.

## Comparações do único porte

| Prova | Casos por perfil | Comparações | Exclusivas |
| --- | ---: | ---: | ---: |
| R5 completa, incluindo 912 comparações de arena | 26 | 10.304 | 7 |
| Seis cortes, três seguindo e três com câmera parada | 5 | 7.520 | 1 |
| F73, corrida com e sem queda e zoom final | 40 | 53.440 | 5 |
| Total | 71 | 71.264 | 13 |

A arena passou nas 912 comparações. Foram 35.632 comparações por modo do Worker, com três exclusivas sem Worker e dez com ele. A R5 inclui os 26 casos do roteiro, ampliando a seleção da F109b que executava apenas a arena nesse grupo.

Cima4 e Tudo Caro mantiveram 1.000 bolinhas. Apocalipse e Peças v2.5, as outras pistas de teste com obstáculos, receberam 200 porque a distribuição encontrou 470 e 871 posições separadas, respectivamente. Nos dois roteiros, cada uma das quatro pistas soma 14.864 comparações. Portal-bumper-v295 acrescenta 1.504 nos seis cortes, com 200 bolinhas. Os seis cortes exigem o centro do piso tremendo em tela. Cada fita tem a abertura, três quadros na porteira e seis sequências de 15 quadros. A F73 usa 1280 × 720, 320 × 239, 585 × 464, 911 × 697 e 1920 × 1080 CSS. Nas duas pistas acrescentadas, os centros das pedras complementam os focos de zoom até três. Peças v2.5 também usa o ponto médio entre as duas pedras.

## Casos reprovados

Índices a partir de zero. A coluna de controles conta quantas vezes a base reproduziu o hash da candidata nas tomadas comuns e extras daquele quadro. Pixels mede a diferença para a primeira base. A [tabela de exclusivas](dados/exclusivas.tsv) guarda os SHA-256 completos, a contagem de canais, a diferença máxima e o primeiro pixel diferente. As frequências de cada variante estão em [frequencias.tsv](dados/frequencias.tsv).

| Perfil | Caso | Índice | SHA-256 da candidata | Controles | Pixels |
| --- | --- | ---: | --- | ---: | ---: |
| RTX, DPR 2, 9 ms, com Worker | R5 3D, 759 px | 5 | `cec87a597e2b` | 0/305 | 2.062 |
| SwiftShader, DPR 1, 2 ms, com Worker | R5 Recomeçar, 759 px | 6 | `c392ae27e9e1` | 0/302 | 1 |
| SwiftShader, DPR 1, 2 ms, com Worker | R5 Recomeçar, 760 px | 6 | `133678b77212` | 0/302 | 2 |
| SwiftShader, DPR 1, 2 ms, com Worker | R5 Recomeçar, 761 px | 6 | `7883cd0461a2` | 0/302 | 12 |
| SwiftShader, DPR 1, 9 ms, com Worker | R5 Recomeçar, 759 px | 6 | `3d3455bd3401` | 0/302 | 1 |
| SwiftShader, DPR 1, 9 ms, com Worker | R5 Recomeçar, 760 px | 6 | `b6121e480eae` | 0/302 | 2 |
| SwiftShader, DPR 1, 9 ms, com Worker | R5 Recomeçar, 761 px | 6 | `44b3b3db0f46` | 0/302 | 12 |
| RTX, DPR 2, 2 ms, com Worker | Tudo Caro, tremor do bloco 130 | 20 | `fea009ef432d` | 0/305 | 1.403 |
| RTX, DPR 1, 2 ms, com Worker | Cima4, 1920 × 1080, zoom | 69 | `608ffeef3a3b` | 0/305 | 55 |
| RTX, DPR 1, 2 ms, com Worker | Cima4, 1920 × 1080, zoom | 72 | `d01e8ee7967e` | 0/305 | 4 |
| RTX, DPR 2, 2 ms, sem Worker | Cima4, 1920 × 1080, porteira | 1 | `1d6af7dbb45b` | 0/305 | 55.327 |
| RTX, DPR 2, 2 ms, sem Worker | Cima4, 1920 × 1080, porteira | 2 | `bcd6f21d2357` | 0/305 | 55.327 |
| RTX, DPR 2, 2 ms, sem Worker | Cima4, 1920 × 1080, porteira | 3 | `2540bd95817d` | 0/305 | 55.326 |

A matriz registrou 9.277 tomadas da base, incluindo 23 lotes de 300. Das 27 ocorrências sem correspondência inicial, 14 apareceram depois nos controles. As sondas fizeram ainda 48 fitas originais e 20.700 repinturas integrais. Cada uma das seis exclusivas de cortes e F73 ficou em 0/3.150 repinturas e 0/6 fitas da sonda, além de 0/305 controles. A conferência reconstruiu 229 imagens RGBA sem perda. Os resultados por caso estão em [ausentes.tsv](dados/ausentes.tsv) e [final.json](dados/final.json).

**Diagnóstico de Recomeçar.** O Worker isolado sobre a v2.97, sem o recorte, reproduziu cada um dos seis hashes do SwiftShader em 2/2 tomadas. O resultado se repetiu em 2/2 ao suprimir a limpeza da superfície no passo zero. Esses seis desvios já existem na integração do Worker sobre a base. A pista usada pela janela é Botão e Porta, sem pedras. A [sonda de diagnóstico](dados/diagnostico.tsv) não substitui os controles da versão publicada.

## Camada e física

A comparação direta de `d.sombrasDoPiso.canvas` examinou 1.718.494.880 bytes por versão em 48 pares, sem diferenças entre a primeira base, a segunda e a candidata. São as quatro oficiais, nove JSON de teste, o código antigo, nove pistas de estresse e a pista composta de portal e bumper. Sete das 24 pistas têm obstáculos. Consulte [inventário](dados/pistas.tsv) e [camadas](dados/camadas.jsonl).

A física passou nas 57 referências e nos dois casos de desvio da bancada `39535c19b2e2a7419da390d8d965c381053ea816`. Os dois controles negativos falharam da mesma forma na base e na candidata. Veja [registro de física](dados/fisica-direita.log) e [roteiro de reprodução](REPRODUZIR.md).

# F98b · Variantes de imagem na RTX

**Manter 5299be8 e ajustar a proposta antes de nova avaliação.** A revisão 39f4f3b continua reprovada. A base reproduziu seis dos nove hashes da F98 no mesmo caso. Foram 2.136 tomadas novas da base nos seis casos e 90 da candidata, além de 24 contextos de apoio. O critério é pertencer ao conjunto produzido pela base naquele quadro, inclusive sob perturbação de tempo. Não há tolerância de pixels. Nenhuma publicação ou candidata foi modificada.

## 1. Sem Worker

O fluxo normal entregue calcula a mesma pista, as mesmas opções e a mesma simulação, na mesma tarefa. A chamada síncrona a prepararPista passa para dentro do callback async já existente, no ramo anterior ao primeiro await. A criação da função de revisão e da Promise passa à frente do preparo. Não há tarefa ou microtask adicional no percurso de sucesso. O parâmetro padrão false e um curto-circuito novo não criam a lista de checkpoint nem chamam noCheckpoint outra vez localmente. A soma dos dois módulos carregados aumenta 205 bytes sem compressão. Sem o callback opcional, outro hospedeiro perderia o aquecimento. Se o preparo lançar uma exceção, a candidata rejeita a Promise ignorada. [Análise de cada trecho](leitura.md).

A [sonda local](tempo.mjs) em Chromium na RTX usa três páginas A/B/A′, com dois controles de 5299be8, e alterna a ordem dos controles. Reutiliza as funções das revisões e o trecho do editor a partir de podeTestar em uma montagem válida da Maratona. Compara opções pelo Início, sem os lugares sintéticos da F73, e o corpo do callback ocioso com preparo já em cache. Não mede a espera pelo agendador, a montagem fria nem a compilação. Foram cinco trios de aquecimento e 51 medidos por operação. Tempos por chamada em ns, derivados do lote. Delta positivo significa tempo adicional da candidata.

| Trecho | Chamadas por lote | A / B / A′, medianas | Mediana de B − (A + A′)/2 | Mediana de abs(A − A′) |
| --- | ---: | ---: | ---: | ---: |
| Opções | 20.000 | 760 / 830 / 665 | +27,5 | 125 |
| Callback quente | 100.000 | 27 / 24 / 26 | −2,5 | 1 |

A variação entre os controles supera o delta das opções. O pequeno delta do callback quente não se aplica às tomadas da F73. A fita oculta o editor, não aciona o preparo ocioso e substitui a fila por 1.000 posições espalhadas. O Worker da candidata devolve esses pares no retrato pronto. Não há o deslocamento do preparo da bandeira que a F98 mediu em outro fluxo. [Tempos brutos](dados/tempo.jsonl).

## 2 a 4. Evidência por hash e decisão

Raster acelerado em todas as linhas, ANGLE NVIDIA Vulkan, RTX 4090 Laptop, Chromium 159.0.8154.6. Janela em pixels CSS. Custo é o parâmetro da série em ms. Abertura em Simples no quadro 0, porteira 3D em 1–3 e turbo de perto em 64–65. Os prefixos apontam para as imagens. Frequências abaixo só da base nesta investigação. O [histórico da F98](historico.tsv) já tinha 602 controles da abertura de 1920 e 332 dos demais, todos sem o alvo no próprio caso.

| SHA-256 RGBA | Janela / DPR | Pista e modo | Worker | Custo | Quadro | Base F98b | Decisão |
| --- | --- | --- | --- | ---: | ---: | ---: | --- |
| [4412a666f11](imagens/4412a666f1/) | 1920×1080 / 2 | Tudo Caro, queda | não | 2 | 0 | 0/365 | reprova |
| [dfd4c640702](imagens/dfd4c64070/alvo-v27-1-dfd4c6407025/) | 1920×1080 / 2 | Tudo Caro, normal | não | 9 | 1 | 1/353 | passa |
| [64c88674d18](imagens/64c88674d1/alvo-v27-2-64c88674d18b/) | 1920×1080 / 2 | Tudo Caro, queda | não | 9 | 2 | 3/399 | passa |
| [771715366e1](imagens/771715366e/) | 1920×1080 / 1 | Tudo Caro, normal | sim | 2 | 64 | 0/365 | reprova |
| [784f91f4603](imagens/784f91f460/) | 1920×1080 / 1 | Tudo Caro, normal | sim | 2 | 65 | 0/365 | reprova |
| [b979c5176b8](imagens/b979c5176b/alvo-v27-0-b979c5176b8c/) | 585×464 / 1 | Tudo Caro, normal | sim | 9 | 0 | 1/327 | passa |
| [5482f003c05](imagens/5482f003c0/alvo-v27-1-5482f003c05e/) | 585×464 / 2 | Maratona, normal | sim | 9 | 1 | 1/327 | passa |
| [94ede260eca](imagens/94ede260ec/alvo-v27-2-94ede260eca5/) | 585×464 / 2 | Maratona, normal | sim | 9 | 2 | 1/327 | passa |
| [6bef28db33f](imagens/6bef28db33/alvo-v27-3-6bef28db33fa/) | 585×464 / 2 | Maratona, normal | sim | 9 | 3 | 1/327 | passa |

A câmera efetiva e o estado conferidos coincidem em todas as tomadas válidas. A abertura usa uma simulação vazia. A prova original conferia teste.cam e dimensões nesse ponto. A F98b confirma ainda o argumento de desenharSimples nas repetições. Para o 3D houve comparação com o argumento de desenharQuadro, assinatura, poses, eventos resumidos e cortes da referência. A F98 não preservou os PNGs originais. Os 15 retestes da candidata por caso repetiram o hash modal em todos os nove pontos. Os alvos recuperados têm exatamente o SHA-256 dos pixels da candidata original, mas a captura veio de 5299be8. Os pares de reteste e suas diferenças nulas estão separados. [Como ler as imagens](imagens/README.md).

### Onde os pixels mudaram

Coordenadas físicas inclusivas, origem no alto à esquerda. As contagens comparam o alvo com o hash modal. O canal alfa não mudou em nenhum dos alvos recuperados.

| Alvo | Pixels | Caixa x × y | Maior diferença RGB | Localização |
| --- | ---: | --- | ---: | --- |
| dfd4c640 | 652 | 922–2794 × 195–2106 | 1 | Pás e outros detalhes da pista. 520 pixels a até 45 px dos centros de roletas. |
| 64c88674 | 30 | 1222–1950 × 239–1679 | 1 | Pás de cinco roletas, blocos 10, 28, 46, 82 e 113. |
| b979c517 | 2.571 | 105–479 × 161–462 | 10 | Bordas claras do traçado em Simples, antes das bolinhas. Compatível com suavização de contorno. |
| 5482f003, 94ede260 e 6bef28db | 741 em cada | 634–744 × 303–529 | 8 | Mesmo delta RGBA nos três quadros ao redor dos funis 64, 92, 103, 131, 142 e 170. |
| 4412a666, 77171536 e 784f91f4 | desconhecido | desconhecida | desconhecida | Apenas o hash original e novas tomadas de referência. Não é possível localizar os pixels desses três desvios a partir do SHA-256. |

A [projeção da geometria](localizacao.txt) situa os deltas. Não isola a etapa de composição, sombra ou rasterização que produziu o arredondamento. Não há mudança de posição das bolinhas documentada. Para 64c88674, o controle modal f2a00225 dá os 30 pixels acima. Comparar com a primeira referência 6d519d19 da queda dá [760 pixels](imagens/cruzado/6d519d19/) de um nível, caixa 922–3105 × 239–2106. A própria F98 registrou 58 ocorrências de 64c88674 entre 300 extras no modo normal. O PNG recuperado nesse modo identifica os pixels pelo hash, sem transferir a aprovação entre modos.

### Série e interpretação

- Na base1, a tomada 26 de Tudo Caro reproduziu b979c517 com 0,1 ms antes de pintar. Os 75 quadros seguintes coincidiram. Na Maratona, a tomada 28 sob carga, sem espera nominal, reproduziu os três hashes em sequência. Os outros 72 quadros 3D e a abertura coincidiram.
- Na base2, a tomada 100 de Tudo Caro normal reproduziu dfd4c640 com 2 ms antes das opções. O quadro 2 voltou à referência e o 3 deu outra variante da base, 671afc77. Os demais coincidiram com a primeira referência. A decisão é por quadro.
- Na base2, as três ocorrências de 64c88674 em modo normal coincidiram com a mesma posição na fila de contextos, quando havia uma corrida longa com queda. A série dupla com o contexto longo normal não reproduziu o alvo com queda. Em encaixe, repeti a ordem da base2, agora também com queda no contexto curto. Nas tomadas 10, 18 e 22 a base reproduziu 64c88674 no modo exigido, com esperas medidas de 0,1 / 0,2 / 0,1 ms. O PNG é idêntico byte a byte ao do controle normal. Na 22, os demais 89 quadros 3D e a abertura foram idênticos à referência. Na 18, o primeiro quadro também variou para dfd4c640. Na 10, além disso o quadro 79 deu a variante 3d3181ca.

Nas duas situações sem reprodução, repeti também os casos vizinhos da F73 em 1920×1080, com a Maratona em DPR 2 e Tudo Caro em DPR 1 e 2. A abertura 4412a666 e os quadros 77171536 e 784f91f4 permaneceram ausentes. Somando a F98, são 0/967 na abertura e 0/697 em cada quadro de turbo. A falta de ocorrência reprova pela regra da bancada e não demonstra que a causa seja o Worker. Após incorporar os seis hashes, a F73 da RTX fica com 159/160 aberturas e 13.198/13.200 quadros no conjunto da base.

[Método e reprodução](metodo.md) · [Frequências completas](frequencias.tsv) · [Conferência](conferencia.txt) · [Dados](dados/)

### Recomendação

Manter a reprovação de 39f4f3b. Para uma nova proposta, preservar o caminho local da base e separar o aquecimento no Worker da devolução dos lugares de checkpoint. Devolver lugares só quando calculados pelo Worker e usar os já disponíveis na página nos demais casos. Isso evita clonar as 1.000 posições da fita sem necessidade. O desenho da nova proposta ainda precisará da matriz completa. As reprovações que antecedem a física não são explicadas por essa cópia. Tornar permanente na bancada a captura do RGBA já lido antes dos retestes, junto da câmera, da revisão e do histórico de contextos. Assim uma variante rara não perde a única imagem necessária ao diagnóstico.

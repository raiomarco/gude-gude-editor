# F108 · Editor GUDE GUDE v2.95

Quatro alterações independentes. O zoom, a seleção pelo ponteiro e o cálculo dos lados partem de b340a53. O codificador parte do PR 4 em 50ccefe. Os [commits e tamanhos](evidencias/commits.txt) e as [44 mesclas](evidencias/mesclas.tsv) identificam as revisões exatas. Todas as árvores de merge foram geradas sem conflito, inclusive a de lados-faixas com o PR 11 em e4d8a22.

## Alterações e equivalência

- **Zoom** · A caixa é calculada na primeira consulta e guardada em WeakMap pela pista montada. Os dois ajustes continuam lendo a barra e as dimensões da janela a cada chamada. O laço usa Math.min e Math.max inclusive para preservar zeros com sinal. As comparações exercitam a vista inteira, a rodinha e a pinça em três tamanhos de tela, além de pista vazia e zeros com sinal. As caixas e os 4.851 estados de câmera coincidiram.
- **Hover** · O registro montado já traz o tipo da peça. O índice por pista preserva a ordem relativa dos botões e portas e constrói a grade na primeira consulta que chega às paredes. O teste final é a mesma projeção no segmento e a mesma distância. A margem de busca tem um pixel de sobra. Empates vão para o menor índice, mantendo a exclusão da distância exatamente igual ao limite. A prova compara 276.204 pontos em 19 pistas, em quatro níveis de zoom, com amostras junto às paredes, aos botões e às portas. Há também um empate intencional com a primeira parede visitada por último.
- **Lados** · Cada montagem prepara sob demanda os polígonos de pelo menos 16 vértices. O índice distribui cada aresta não horizontal em todas as faixas entre as extremidades. A orientação dos operandos do teste de interseção permanece igual. A caixa das paredes rejeita apenas além de um pixel extra. Em 76 montagens (19 pistas, 200 e 1.000 bolinhas, com e sem encontros), os 536.052 lados coincidiram elemento por elemento. A montagem completa também coincidiu, excluindo apenas msDosEncontros. Veja o [registro das três comparações](evidencias/paridade.log).
- **Codificar** · O alvo do formato 9 é calculado uma vez por modo e alimenta a escrita e a conferência. Os pisos já aparecem nas zonas, conforme pronta da Tartaruga e a inversão da Junção. A poda de Akl–Toussaint retira somente pontos estritamente internos, com tolerância para quase colineares. O teste de separação prepara a normal e a projeção própria quando visita o eixo pela primeira vez. Se o intervalo parcial da outra casca já sobrepõe o primeiro com a margem, os pontos restantes só podem ampliá-lo. A checagem de campo continua com encontros e montagem separada porque a caixa contém os extremos das paredes depois de abrir os encontros.

O [comparador do código](roteiros/codigos.mjs) confrontou v2.95, PR 4 e a candidata. Houve 149 pistas com sucesso automático (82 sem Ligação, 67 com Ligação), 297 códigos e leituras byte a byte iguais (57.280 bytes de código), 4.165 cascas e 2.684 pares iguais. Mais 4.000 nuvens de pontos deram a mesma casca. As cinco recusas também coincidiram e ficam fora da contagem de sucessos. A Maratona excede o número de blocos e o caso funil-com-pinos não atende ao nome exigido, nos dois modos. Canhões 198 falha somente com formato 9 forçado. Veja os [hashes e erros](evidencias/codigos.log).

### Limite de argumentos

O limite de 200 peças não impede pistas com mais de 65 mil vértices. A [sonda](roteiros/limite.mjs) usa fileiras de Ligações de larguras alternadas entre 40 e 800, dentro do campo. Com 66.224 e 121.384 vértices as câmeras foram iguais no Node 26. Com 140.816 vértices em 198 peças, as duas versões lançaram RangeError. O limite real depende do motor e da pilha disponível. Acima de 64 mil vértices o código mantém as chamadas com spread e deixa de usar o cache. O ganho medido não se estende a esse caso. Veja os [resultados](evidencias/limite.log).

## Física e imagem

Todas as candidatas passaram em 44 corridas mais 6 sondas da v2.95 com conferir.mjs. Os logs de [zoom](evidencias/fisica-zoom.log), [hover](evidencias/fisica-hover.log), [lados](evidencias/fisica-lados.log) e [codificação](evidencias/fisica-codificar.log) contêm as assinaturas. O ajuste de posição do helper do zoom para evitar o conflito com o PR 16 ocorreu durante a prova de física. O conferidor não carrega externo.js e todos os módulos físicos permaneceram idênticos. As provas diretas e visuais usaram as revisões finais.

Os oito perfis cruzam RTX 4090 Laptop com ANGLE Vulkan NVIDIA e SwiftShader, DPR 1 e 2 e custos internos de 2 e 9 ms. Cada perfil identifica o renderer e o estado da aceleração. Os braços com Worker usam a árvore de merge com 97eb88f. A v2.95 síncrona é o controle comum. Houve 25.824 quadros candidatos iguais, sem diferença de RGBA ou estado, sem variantes no A/A e sem investigação adicional. As contagens incluem aberturas e excluem controles.

| Candidata | R5 | Entrada, zoom e reentrada | Seis cortes | Total |
|---|---:|---:|---:|---:|
| Zoom | 1.312 | 512 | 3.008 | 4.832 |
| Hover | 1.312 | 512 | 3.008 | 4.832 |
| Lados | 7.616 | 1.024 | 4.512 | 13.152 |
| Codificar | — | — | 3.008 | 3.008 |

Para zoom e hover, R5 cobre o editor, inclusive arrasto, câmera, seleção e zoom. O ciclo exerce o Testar. Para lados, R5 e ciclo incluem os dois motores, com montagem antes do Testar. Os cortes exercitam os dois motores nas quatro alterações, na Maratona e em Tudo Caro. Lados inclui ainda a pista com portal e bumper da v2.95. O [verificador](roteiros/validar.mjs) reconta os controles e compara a câmera de cada corte e do ciclo. Veja a [reprodução](REPRODUZIR.md) e o [histórico das etapas](evidencias/etapas.tsv).

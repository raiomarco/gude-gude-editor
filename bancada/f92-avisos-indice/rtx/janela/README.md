# F92 · Tempo do quadro de arrasto com recálculo dos avisos

O Chromium em janela X11 usa DPR 1 e CPU 4× durante o arrasto. O perfil A usa RTX/Vulkan, e o B usa SwiftShader com rasterização e Canvas por software. A montagem inicial da pista roda em CPU 1× antes da medida. A fita arrasta um canhão com Shift e mede só os quadros de movimento com exatamente um recálculo dos avisos.

A tabela registra três intervalos. Quadro mede da entrada até a saída do desenho. Quadro sincronizado inclui a leitura de um pixel para forçar a conclusão do Canvas. Recálculo de avisos mede só a função que encontra os cruzamentos e classifica o pouso. Os roteiros registram câmera, transformação, posição da peça e avisos desenhados em cada quadro.

Em 2 e 16 canhões, cada par mede dez quadros em cada tomada, com sete pares alternados. Em 198 canhões, cada tomada mede um quadro em cada um de três pares, dado o custo da busca direta na base. A candidata foi medida entre duas tomadas da base, alternando os controles que vieram antes e depois.

O delta de cada par é o tempo médio dos dois controles menos o tempo da candidata. O A/A é a diferença absoluta entre os controles. A tabela mostra as medianas dos pares. Aceitamos ganho quando a mediana do delta supera a mediana do A/A e o delta supera o próprio A/A na maioria dos pares.

- [Tempos e A/A por perfil, versão e número de canhões](tabela.md)
- [Resumo com todos os pares](evidencias/resumo.jsonl)
- [SHAs dos arquivos servidos ao navegador](evidencias/f92-janela-revisoes.tsv)

Os 68 trios compararam as mesmas câmeras efetivas, posições da peça, dimensões do Canvas, contagens de recálculos e avisos pintados em 572 quadros de movimento por lado. [Conferência do estado](evidencias/estado.json)

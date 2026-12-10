# F91 · Bandeira e Recomeçar em janela

A fita mede do `pointerup` na bandeira e do evento `click` em Recomeçar até o fim do primeiro quadro desenhado da nova simulação, com 30 bolinhas e a largada disponível. A marca vem do Testar depois do desenho e da atualização do placar. Cada medida usa Chromium em janela X11, visual Simples, DPR 1, sem Worker e com CPU 4×. A validação confirma o renderer RTX/Vulkan no perfil A e SwiftShader no perfil B.

A montagem inicial e o aquecimento da camada de desenho rodam em CPU 1×. A câmera usa o maior zoom que cabe na camada de até 2.048 px e aponta para a bandeira clicada. Cada versão e cada controle A/A têm seu próprio contexto. Entre tomadas, o roteiro suspende o desenho nas páginas de controle. Cima1 tem sete pares em ordem alternada entre os dois controles, com cinco eventos de cada ação por tomada. Maratona e Tudo Caro têm três pares com um evento de cada ação por tomada. Na retomada das pistas grandes, cada candidata fica entre dois controles adjacentes e o último controle de um par serve como primeiro do seguinte. O par v2.9 da Maratona no perfil A usa três tomadas independentes por trio.

O delta usa a média dos dois controles de cada par menos o tempo da candidata. O A/A usa a diferença absoluta entre os controles. A tabela mostra as medianas dos pares. Aceitamos ganho quando a mediana do delta supera a do A/A e o delta supera o próprio A/A na maioria dos pares. [Tabela](tabela.md) · [Resumo com todos os pares](evidencias/resumo.jsonl)

Os pilotos de tempo foram descartados após a conferência dos arquivos do preparo localizar as candidatas da F92 no lugar das candidatas da F91. Esta rodada serviu arquivos exportados dos quatro SHAs da F91, com conferência dos blobs de `externo.js`, `fisica.js` e `editor.js`. Os seis cortes usaram os SHAs corretos desde o início. [Revisões](evidencias/f91-janela-revisoes.tsv)

Este commit assenta o perfil A. O perfil B está em execução.

# F107 · ajustes sobre a v2.95

Base de produto `b340a53`. A auditoria parte de `f20e2f8` da bancada. Cada candidata parte do head indicado na revisão. Os ramos de PR e o upstream ficam intactos.

## Grade fina · PR 8

A F99a já entregou os pedidos da A12 em `782cf6a84e2d4d3a759a0cb30d856f2d4a2e7841`. O [diff de comentários](evidencias/grade-fina.diff) contra `b14b3d7` inclui as duas remissões entre montarCelulas e refazerCelula, as datas do porte, os números da A12 e da R6b-1, 7,6 MiB incluindo o Map e a correção do valor de borda. As medições históricas do upstream sobre o parcelamento da queda conservam as datas originais. Nenhum pedido de comentário remanescente foi localizado. Não foi criada uma branch redundante.

Nova conferência com [Acorn 8.15.0](evidencias/tokens.json) encontrou os mesmos 23.772 tokens, em tipo e texto, e a mesma árvore sem posições. A [física](evidencias/fisica-grade-fina.log) repetiu 44/44 casos e 6/6 sondas. Não há ganho novo a medir.

[Instruções de reprodução](REPRODUZIR.md) · [Execuções](evidencias/etapas.tsv)

## Codificação · PR 4

`v295/codificar-4` · `342e31427f7d3d320ea381c5fb3977fe7bd552c2`, filho de `f96512a`. [Diff --stat e pais](evidencias/estatisticas.txt).

Nos modos 1 a 3 da ordem do formato 9, cada peça ainda livre só precisa ser comparada com a vizinha recém-colocada até achar seu primeiro encaixe permitido. A prioridade segue o índice original da peça, a posição na lista e a ordem entrada antes de saída. A ponta da Ligação continua elegível como peça solta quando faltam encaixes, mesmo quando a regra evita recusa a conexão. O escritor e a conferência usam a mesma ordem. O leitor e as tabelas do formato permanecem intactos.

- [Códigos e leituras](evidencias/codigos.log) · 50 códigos da F99a (9.684 bytes) e três leituras legadas. Mais 50 com Ligação (6.497 bytes) em cinco pistas, versões 2.9 e 2.95, seleção automática e cada modo 0 a 3 do formato 9 forçado separadamente. Os bytes UTF-8 e as leituras coincidiram com a v2.95. As pistas incluem 200 peças, cadeia de Ligações, ordem invertida, ordem misturada e posições fracionárias. Coincidiram também 4.000 ordens em 1.000 listas adicionais.
- [Tempo em janela](evidencias/ganho.log) · Emulação de CPU 4× no Chromium 159, Xvfb, ANGLE NVIDIA Vulkan. 200 peças, 20 Ligações, codificar em modo automático. Um trio de aquecimento excluído e nove trios alternando a ordem de A, A2 e B. A e A2 carregam o mesmo head f96512a em módulos separados. B carrega 342e314. Mediana da média dos controles de 2.947,25 ms e mediana de B de 259,60 ms. A mediana das reduções pareadas foi 92,58%, superior à maior diferença relativa entre os controles (21,57%). Todos produziram o mesmo SHA-256 de código da v2.95.
- [Mesclagens](evidencias/mesclas.tsv) · Cada candidata foi comparada com os dez outros heads antes e depois da mudança. Nenhum conflito novo.

## Provas dirigidas de desenho e Worker

Na [prova de descarte](evidencias/lru.log), o atlas menos recente, os dois atlas invalidados pela troca de skin e a miniatura expulsa ficaram com largura e altura zero. O hit manteve a tela em uso.

Na [prova de identidade](evidencias/identidade.log), o mesmo objeto recebeu outra pista ao mudar a abertura. Houve reenvio da geometria e da grade, de 588 para 636 entradas, e reuso só no reinício da mesma abertura. Duas chamadas sem chave também reenviaram a pista. A [primeira sonda](evidencias/identidade-inicial.log) supunha que a primeira bolinha das duas pistas teria posições distintas no primeiro passo. As largadas coincidem. A correção da sonda usou o tamanho da grade, que distingue as duas geometrias, e manteve as verificações das mensagens, da identidade da grade e da repetição de posição na mesma pista. O produto permaneceu o mesmo.

## Motor síncrono

A [rodada do conferidor](evidencias/fisica-codificar.log) na candidata 342e314 atingiu 44/44 casos e 6/6 sondas. A [identidade dos blobs](evidencias/identidade-fisica.tsv) demonstra que os arquivos do motor síncrono e da montagem carregados por conferir.mjs são idênticos nas três candidatas e na v2.95. Como na R6b-3, essa execução cobre os três ramos. A grade fina tem bateria própria por alterar o arquivo de física. O motor no Worker também tem bateria própria.

## Worker e checkpoints

A [bateria no Worker](evidencias/fisica-worker.log) repetiu 44/44 casos e 6/6 sondas com os mesmos resumos da execução síncrona. O adaptador R6b-3 usa o código do Worker para criar, largar, avançar e liberar a simulação, enquanto o conferidor compara os estados internos. As seis bandeiras das pistas Maratona e Tudo Caro foram exercitadas com 30 bolinhas durante 300 passos. As posições de largada e os estados comparados por Object.is coincidiram nos dois motores. [Síncrono](evidencias/checkpoint-sync.log) · [Worker](evidencias/checkpoint-worker.log).

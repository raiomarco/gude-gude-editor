# Revisão do carregamento tardio do desenho na v2.97

**Recomendo corrigir antes de integrar.** Comparei d0b95ec com 157c918. As três ocorrências abaixo são reproduzíveis em dados/ui.jsonl. A sonda registra a ordem no início de cada módulo, intercepta a rede e conta as chamadas de quadro por instante de animação. Não altera os arquivos do produto. Os números de linha são da candidata sem instrumentação.

## Importante · Falha transitória bloqueia as duas entradas

1. Abra a página normalmente. Interrompa apenas o pedido de desenho.js ao clicar em Nova pista.
2. Restabeleça a rede. Cole um código válido de Cima1, clique em Abrir e tente Nova pista outra vez.
3. A tela inicial continua visível, sem mensagem. Houve uma requisição e três rejeições sem tratamento. O caso falha registra lista verdadeira e erro vazio.

Em desenho-carga.js, linhas 4–6, carregando conserva a rejeição. Em editor.js, linhas 37–39 e 292–293, a promessa do vínculo também fica rejeitada e a abertura descarta a promessa retornada. O try de Abrir em externo.js, linhas 94–102, só trata a chamada síncrona. A base já tinha o desenho em memória ao exibir o início. A ocorrência é específica da perda de conexão após a abertura do site. Uma recuperação precisa considerar também o cache de módulos do navegador. Recarregar a página após restabelecer a rede é uma saída para o usuário.

## Importante · Cada clique pendente cria um ciclo permanente de desenho

1. Segure a resposta de desenho.js e clique em Nova pista duas vezes. Outra sequência é colar o código de Cima1 e clicar em Nova pista e depois em Abrir antes de soltar a resposta.
2. Libere o pedido. Os casos duplo e alternado mostram uma requisição e dois callbacks quadro do editor por instante nos cinco últimos quadros medidos. A base sai da lista já no primeiro clique, com um callback por instante. Na sequência alternada a candidata abre Circuito Espacial, a última escolha.
3. A promessa compartilhada só evita repetir o download. Cada continuação em editor.js, linhas 293–321, inicializa de novo o rascunho global vigente e agenda seu próprio quadro. Em 3198–3204 até o caminho que dispensa a pintura reagenda o callback. Isso duplica o processamento por quadro enquanto a construção estiver ativa. O teste conta callbacks, sem inferir que todos repintaram pixels.

## Nit · Restauração do canvas oculto lança TypeError

Após abrir a página e antes de Testar, dispare document.getElementById("teste-tela").dispatchEvent(new Event("contextrestored")). Em externo.js, linhas 368–372, refazer chama esquecerDesenhosProntos antes do teste de visibilidade. O vínculo local do Testar ainda está indefinido, mesmo se o editor já carregou o módulo. A candidata lança “esquecerDesenhosProntos is not a function” e interrompe o handler antes da repetição após um segundo. A base termina sem exceção. O evento foi sintético. Não provoquei uma falha física da GPU nem observei perda de dados.

## Demais caminhos

- marca.js continua primeiro. A ordem até blocos.js é comum. Na base seguem temas, bolinhas, arte, desenho, código, editor e externo. Na candidata seguem desenho-carga, temas, código, editor, bolinhas e externo. Arte e desenho entram na primeira abertura. Bolinhas ainda cria os canvases de cores e luz na inicialização, agora depois do corpo do editor. Arte inicializa coleções locais. Desenho constrói constantes, caches e os traços da rampa por cálculo determinístico. Não encontrei sorteio nem escrita global nova nesses dois módulos.
- A sonda registrou zero chamadas de Math.random na inicialização e na abertura do editor. O sorteio está em montarSimulacaoDoTeste, externo.js:297 na candidata e :287 na base. A sonda acrescenta uma linha. A hipótese de que o import consome um sorteio não se confirmou.
- A página pública entra pelo ramo EXTERNO de mostrarLista e não cria cartões de seleção. No ramo interno, o callback da miniatura aguarda o vínculo antes de desenhar. Biblioteca, temas, bandeiras, portais e canhões são usados na construção após a espera. O Testar usa também desenharCanhaoSimples do editor, que depende do vínculo do editor. Por isso a prova inicializa a construção antes de chamar o gancho de Testar.
- Um código válido na query e no hash não abre uma pista automaticamente em nenhuma versão. O início usa o campo de código. O popstate trata a navegação de volta. Durante a espera a construção está oculta e o keydown de editor.js:2967 deixa Ctrl+S para o navegador. Com Cima1 aberta, Ctrl+S abre o diálogo de nomes, que o teste fecha antes de Testar.
- Na interface pública, Testar só fica acessível depois da construção e do carregamento do módulo. A espera em recomecar antecede o incremento de teste.vez, mas o vínculo externo nessa entrada termina em microtarefas antes do próximo evento de clique. Não atribuo uma corrida de Voltar a chamadas síncronas artificiais de controles ocultos. Em Cima1, Voltar e Escape devolveram o editor com rodando falso e sim nula nas duas versões.
- O roteiro ciclo.mjs abriu Nova pista, inseriu Começo, clicou Testar e voltou enquanto a resposta de Rapier estava retida. Depois liberou a rede, abriu Testar de novo e voltou pelo histórico. Em dados/ciclo.jsonl as duas versões passam pelas mesmas gerações 1–4, sem simulação ativa no editor, sem erro e com simulação ativa na segunda abertura.

## Física

| Caminho | Comparação | Iguais |
|---|---|---:|
| Node 26, conferidor original | Candidata × referências de 39535c1 | 57/57 |
| Node 26, desvio | Candidata × desvio-d0b95ec | 2/2 |
| Chrome 159, página | Base × candidata, resultados completos | 57/57 |
| Chrome 159, página | Cada versão × referências Node, resumos completos | 47/57 |
| Chrome 159, página | Cada versão × referências Node, assinatura final | 57/57 |

Os JSONL completos de ambas as páginas são idênticos byte a byte antes da compressão. Os dez desvios de resumos intermediários contra o Node estão nos dois logs, inclusive Tudo Caro e Cima4. A causa da diferença entre ambientes não foi isolada. Não há desvio exclusivo da candidata na física medida.

## Importante · Três imagens exclusivas no Testar

**Reprova pela regra de imagem.** Na bancada F109b, abra Tudo Caro com semente 123456789, mil bolinhas, RTX 4090 Laptop, DPR 2, sem Worker e custo de 2 ms. Capture a abertura em Simples, selecione 3D e avance a fita. O índice zero é a abertura. O índice 3 é o terceiro quadro da porteira e o 9 é o sexto após largar. O estado da física, as poses e a câmera efetiva coincidiram.

| Quadro | Réplica | SHA-256 abreviado | Base inicial | Base adicional | Pixels diferentes da primeira base | Máximo por canal |
|---:|---|---|---:|---:|---:|---:|
| 3 | b3 | 3667078c94 | 0/2 | 0/300 | 1 | 1 |
| 9 | b1 | ed6a883033 | 0/2 | 0/300 | 2.358 | 2 |
| 9 | b2 | 332cc232d4 | 0/2 | 0/300 | 3.804 | 3 |

O pixel do quadro 3 fica em (904, 406). A base produziu 11 hashes nesse índice, com 287 ocorrências do majoritário em 302 tomadas. No quadro 9, a base deu sempre o mesmo hash. As diferenças ficam entre x = 2.216–2.512 e y = 665–859. A tomada separada para recuperar os bytes do hash majoritário do quadro 3 está em dados/recuperacao.jsonl e não integra as frequências. A regra decide pelo conjunto observado. A coleta não isolou uma causa para a variação de rasterização.

Com Worker no mesmo perfil, o hash de71e468a2 no quadro 3 ficou fora das cinco primeiras bases e apareceu duas vezes nas 300 adicionais. Esse caso passa. Os hashes completos e as frequências por quadro estão em dados/variantes.tsv.

| Raster | Worker | 2D aceitos | 3D aceitos |
|---|---|---:|---:|
| SwiftShader | não | 384/384 | 384/384 |
| SwiftShader | sim | 384/384 | 384/384 |
| RTX | não | 384/384 | 381/384 |
| RTX | sim | 384/384 | 384/384 |

Cada coluna de modo inclui a abertura em Simples e a sequência no modo escolhido. Foram 256/256 aberturas e 2.813/2.816 quadros seguintes, com DPR 1 e 2 e custos de 2 e 9 ms. Cima4 passou em 1.536/1.536 e Tudo Caro em 1.533/1.536. A matriz detalhada está em dados/imagem.tsv. A prova cobre o trecho solicitado, sem certificar o restante da corrida ou a bateria completa de seis cortes.

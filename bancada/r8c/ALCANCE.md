# A34 · Riscos da arena e inclinação do desenho

Em 16/12/2026, conferi o pacote do editor d0b95ec e o porte cea94e1. Nenhum dos dois inclui o gerador `arena.js` da Batalha Total. Em ambos, as menções a `pista.riscos` em `desenho.js` são leitura e comentário. Não há atribuição nos produtos.

Na otimizada, `externo.js:220–222` usa a pista montada. Em `blocos.js:1020–1021`, a montagem cria outro objeto com os campos do editor. A [sonda de montagem](roteiros/alcance.mjs) acrescenta riscos, faixas e inclinações negativas às quatro definições oficiais de cada versão. Em 8/8 montagens os campos extras ficaram fora da pista. Para repetir, rode `node r/alcance.mjs` na raiz do ensaio.

A R5 injeta uma arena sintética. O arquivo `bancada/r8b-2/roteiros/arena.mjs` de ed15733 é idêntico ao usado no ensaio. Nas linhas 8–21, os dois riscos de raio 325 e 635 e as três faixas vêm com o mapa de contornos dos três blocos. Portanto, mesmo em SwiftShader, `desenho.js:1805` desliga a cobertura do ladrilho nesse cenário. A prova inclui o modo 3D antes da queda, o tremor e a remoção de cada anel e a restauração do contexto. As 57 capturas por perfil incluem nove miniaturas de controle. A arena sintética não permite afirmar como o jogo externo monta a Batalha Total.

Em `desenho.js:47–50`, os valores padrão são 0,5 para a lateral e 0,9 para a câmera. A única chamada do editor a `criarDesenho`, em `externo.js:720`, troca apenas o tema. A interface move e aproxima a câmera sem mudar esses dois coeficientes de projeção. O cenário de inclinação negativa em `pintarCenario` não é alcançável pela interface deste pacote.

# Mesclas do checkpoint

`git merge-tree --write-tree` entre `97b60b99` e `origin/aud/v300-integracao` (`70f84389`) fez a mescla limpa. O resultado em `fisica.js` difere de `771fc5c5`, o protótipo integrado, só nas duas linhas de comentário. Confira os SHAs em [mesclas.txt](dados/mesclas.txt).

Das 24 branches atualizadas, sete mudaram `fisica.js` em relação à base comum com a v3.0. Todas mesclaram direto. São `pr/batalha-vetor`, `pr/grade-adiada`, `pr/grade-fina`, `pr/grade-laco`, `pr/pas-casas`, `pr/preparar-pista` e `pr/setas-caixa`.

Oito branches antigas também tocam o arquivo. Todas já conflitam contra a v3.0 pura nos mesmos arquivos, conforme [conflitos.txt](dados/conflitos.txt). Sugestões para recuperar as ideias antigas, se ainda fizer sentido.

| Branch | Resolução sugerida |
|---|---|
| pr/checkpoint-lugares | Ficar com a onda e as grades da v3.0 mais este checkpoint. A proposta antiga acelerava a fila anterior. |
| pr/editor-setas | Em blocos.js, manter a marcação de Botão na parede depois dos encontros e aplicar caixaDaPista só ao cálculo da caixa. |
| pr/funis | Manter o Rapier da v3.0. A alteração do motor precisaria ser refeita na versão atual e conferida de novo. |
| pr/funis-js | Preservar o raio variável, grupos de colisão e campo da barreira na criação das bolinhas e o tratamento atual dos pinos no funil. Reaplicar só o que faltar no cano. |
| pr/leituras-rapier | Preservar as leituras da v3.0, incluindo o mínimo no freio e a passagem pela barreira. |
| pr/pas-rapidas | Manter a leitura compartilhada das posições e a atualização de quem foi empurrado. Usar a filtragem já atualizada em pr/pas-casas. |
| pr/passo-js | Manter pertoDoContorno e as grades da v3.0, inclusive criação e queda de Freio e Barreira. Reaplicar por partes os atalhos de consulta ainda úteis. |
| pr/portais | Manter portalDaBolinha da v3.0 e a velocidade corrigida no pouso. Evitar restaurar o laço antigo no passo. |

Os testes de mescla não alteram as branches nem executam uma corrida em cada combinação.

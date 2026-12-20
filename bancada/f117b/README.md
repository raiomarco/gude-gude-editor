# F117b · Cores das fatias do canhão

Prova de imagem em andamento. A coleta válida fica em `dados/imagem`, uma série por perfil completo. O piloto encontrou 357 lugares separados na pista de 198 canhões. Por isso a matriz usa 200 bolinhas nela e 1.000 nas demais. O piloto está fora do acervo.

A base é d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b e o porte é 5ac40eed7f1a52b821cb0caffe66e38663b00f9c. Como na F109b, o controle sempre roda na v2.97 sem Worker. Em w1 o porte recebe o Worker de 7bf25bc por git merge-tree (árvore 7373b20f76d017dc3af1e3e06f0637083fd782c5). A integração inclui a limpeza da superfície no passo zero. Em w0 a candidata roda diretamente no commit.

Dois controles e a candidata avançam juntos, com barreira a cada SHA-256 de RGBA. A comparação exige o mesmo estado, inclusive câmera efetiva, assinatura da física, poses, passos e fração. Se os controles divergem, entram três controles adicionais. Se o hash da candidata ainda falta, entram mais 300 tomadas da base no caso. Apenas para ausências restritas à abertura ou à porteira, essas tomadas terminam no terceiro quadro 3D.

Cada fita tem abertura, três quadros de porteira, dez de zoom no primeiro canhão e os seis cortes da F85 (três seguindo e três parados, 15 quadros cada). A sonda posiciona uma bolinha dois pixels antes do gatilho e define a velocidade de largada na direção da boca, nas três páginas. A física faz o disparo. A sonda registra a idade do tiro dentro de desenharClarao e o roteiro exige o clarão nessa câmera. Nenhum pixel é injetado. Os custos de 2 e 9 ms são valores fixos do roteiro. Sem medição de desempenho.

A primeira série (RTX, DPR 1, 2 ms, w0) usa o comparador do commit 9570c3b1. Para as seguintes, o lote extra também pode terminar no fim do zoom (índice 13), se todos os hashes procurados forem anteriores aos cortes. O resumo do estado até o índice 13 exclui a lista de cortes futuros nesse caso em todas as páginas. O roteiro compara os cortes completos em todas as fitas integrais.

## Registro da coleta

Na primeira série da RTX, Cima4 apresentou quatro hashes fora das duas primeiras tomadas da base. Na tomada 95, a v2.97 reproduziu juntos 0d5d868e, 0df01084, 13264133 e bf83e301 nos índices 1, 2, 3 e 13. O roteiro continua até 302 controles nesse caso.

A segunda reprodução dos quatro hashes de Cima4 ocorreu na tomada 181. Na RTX em DPR 2 a 2 ms sem Worker, em canhoes-198, a base reproduziu a221cdf4 (índice 33) na tomada 261. O índice 2 (26640079) ficou em 0/305, com cinco canais RGB diferentes em relação a b7c50628. A sonda da F109b foi adaptada para repetir a função inteira imediatamente após a captura do quadro, antes de qualquer avanço da física.

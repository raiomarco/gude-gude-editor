# F117b · Cores das fatias do canhão

**Aprovada na prova de imagem.** As 4.992 comparações do único porte passaram. A matriz cobre 48 casos com 104 quadros cada, incluindo 288 cortes e 384 quadros com clarão. A base forneceu 699 tomadas na matriz. Na sonda, outras três páginas da base fizeram 333 repinturas integrais ao todo. Nenhum hash ficou exclusivo da candidata.

| Pista | Canhões | Bolinhas | Comparações |
| --- | ---: | ---: | ---: |
| canhoes-198 | 198 | 200 | 1.664 |
| Tudo Caro | 18 | 1.000 | 1.664 |
| Cima4 (oficial) | 7 | 1.000 | 1.664 |

Cada pista passou em 16 perfis a 1280 × 720 CSS, combinando RTX 4090 Laptop (ANGLE/Vulkan) e SwiftShader, DPR 1 e 2, custos internos fixos de 2 e 9 ms, com e sem Worker no porte. O Chromium 159.0.8154.6 veio do pacote privado conferido por SHA-256 no roteiro da F109b. O protocolo valida a versão, o renderizador, o canvas, a rasterização e o limite de 4 GiB. Sem medição de desempenho.

## Casos que exigiram 300 controles extras

Todos ocorreram na RTX a 2 ms sem Worker. O índice zero é a abertura. Os dois lotes foram integrais.

| DPR | Pista | Índices | SHA-256 abreviado | Acertos na base | Repintura |
| ---: | --- | --- | --- | ---: | ---: |
| 1 | Cima4 | 1, 2, 3, 13 | `0d5d868e`, `0df01084`, `13264133`, `bf83e301` | 2/302 cada | — |
| 2 | canhoes-198 | 33 | `a221cdf4` | 1/305 | — |
| 2 | canhoes-198 | 2 | `26640079` | 0/305 | 1/333 |

A v2.97 reproduziu os quatro hashes de Cima4 juntos nas tomadas 95 e 181. Em canhoes-198, a tomada 261 reproduziu o tremor do segundo corte no índice 33. Na porteira, o índice 2 diferia da variante frequente `b7c50628` em cinco canais RGB. A segunda página da sonda reproduziu o hash procurado na repetição 111. A comparação direta dos bytes RGBA também deu igualdade.

A sonda da F109b chama novamente `desenharQuadro` da v2.97 por inteiro, imediatamente após a captura e antes do próximo passo. As três páginas conservaram a câmera efetiva, a simulação no passo 0, fração 0, o instante 1156,75 do relógio simulado e as dimensões de 2560 × 1440. A conferência exige o mesmo resumo de estado da fita inteira. A variante passa pelo critério de repintura da liderança de 18/12.

## Procedimento

O piloto encontrou 357 lugares separados na pista de 198 canhões. Por isso a matriz usa 200 bolinhas nela e 1.000 nas demais. O piloto está fora do acervo.

A base é d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b e o porte é 5ac40eed7f1a52b821cb0caffe66e38663b00f9c. Como na F109b, o controle sempre roda na v2.97 sem Worker. Em w1 o porte recebe o Worker de 7bf25bc por git merge-tree (árvore 7373b20f76d017dc3af1e3e06f0637083fd782c5). A integração inclui a limpeza da superfície no passo zero. Em w0 a candidata roda diretamente no commit.

Dois controles e a candidata avançam juntos, com barreira a cada SHA-256 de RGBA. A comparação exige o mesmo estado, inclusive câmera efetiva, assinatura da física, poses, passos e fração. Se os controles divergem, entram três controles adicionais. Se o hash da candidata ainda falta, entram mais 300 tomadas da base no caso. Para ausências restritas à abertura ou à porteira, essas tomadas terminam no terceiro quadro 3D.

Cada fita tem abertura, três quadros de porteira, dez de zoom no primeiro canhão e os seis cortes da F85 (três seguindo e três parados, 15 quadros cada). A sonda posiciona uma bolinha dois pixels antes do gatilho e define a velocidade de largada na direção da boca, nas três páginas. A física faz o disparo. A sonda registra a idade do tiro dentro de desenharClarao e o roteiro exige o clarão nessa câmera. Nenhum pixel é injetado. Os custos de 2 e 9 ms são valores fixos do roteiro.

A primeira série (RTX, DPR 1, 2 ms, w0) usa o comparador do commit 9570c3b1. Para as seguintes, o lote extra também pode terminar no fim do zoom (índice 13), se todos os hashes procurados forem anteriores aos cortes. O resumo do estado até o índice 13 exclui a lista de cortes futuros nesse caso em todas as páginas. O roteiro compara os cortes completos em todas as fitas integrais.

## Conferência e reprodução

Na raiz da auditoria, rode `node bancada/f117b/conferir.mjs`. Compare a saída com `dados/final.json`. Com `--tabela`, compare com `dados/frequencias.tsv`. O JSON contém os hashes completos dos seis alvos. A tabela inclui também as variações entre controles e conta apenas as tomadas da matriz. O leitor da F109b reconstrói as 42 imagens RGBA armazenadas sem perda e confere os SHA-256. A matriz salva os RGBA divergentes do trio inicial e, nos trios extras, as variantes diferentes da primeira tomada. As imagens iguais usam só o hash.

Para uma nova coleta no surge, use uma cópia descartável de aud/f117b com o histórico completo do fork. Mova a pasta de dados dessa cópia para fora dela antes de começar. Mantenha livres os caminhos temporários abaixo. O preparo usa a F109b em cc29dde0, o ambiente Codex com Playwright Core, Node 26, Python 3, Xvfb, Vulkan NVIDIA e o registro comum de carga. Execute cada etapa depois de confirmar o término da anterior em `/tmp/gude-f117b-run/unidade.log`. A unidade é gude-f117b-imagem.

```bash
git worktree add --detach /tmp/gude-f117b-base d0b95eca
git worktree add --detach /tmp/gude-f117b-cand 5ac40eed
bash bancada/f117b/unidade.sh preparar
bash bancada/f117b/unidade.sh imagem
```

A RTX pode apresentar outras variantes em nova coleta. Inspecione `node bancada/f117b/conferir.mjs --parcial`. Se houver alvos pendentes, ajuste `sondas.txt` na cópia para a série, pista, índice, máximo de repetições por página e número da rodada. Execute `bash bancada/f117b/unidade.sh sonda` se necessário e, ao terminar, `bash bancada/f117b/unidade.sh fechar`. O fechamento devolve código 1 se ainda houver exclusivas. Erro de asserção indica problema na coleta ou no acervo.

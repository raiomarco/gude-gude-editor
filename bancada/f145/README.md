# F145: as setas do «Sentido da Pista» no arrasto

Código em `v297/setas-reuso`. **Não testado**: só leitura, `node --check` e contagem. Comandos e critérios em [RODAR.md](RODAR.md).

## De onde vem o custo (contagem na v2.97, não é tempo)

| Por chamada | Tudo Caro | Cima4 | 198 canhões |
|---|---:|---:|---:|
| Zonas | 1.446 | 866 | 994 |
| Pontos testados | 19.778 | 28.855 | 6.066 |
| Setas de zona | 11.930 | 9.617 | 3.897 |
| Arestas percorridas na varredura | 1.140.528 | 1.123.243 | 54.472 |
| Números lidos nos mínimos e máximos da grade | 1.489.383 | 1.308.754 | 149.008 |

A última linha é o `montarGrade` da física, que refaz `Math.min(...xs)` a cada célula. A `setas-caixa` não chega nele.

## O que muda

**S (`32cb1bec`), sem cache.** Dentro de uma zona, `direcao(x, y)` só depende da última zona da lista que contém o ponto. A varredura já passa por ela: a primeira zona cria a seta (ordem e `iz`), a última dá a direção. Saem a grade, o segundo teste de polígono e a chave de texto. Sobra a varredura.

**R (`3a6d6563`), com reuso.** Guarda, por posição na lista, os pontos de cada zona, e só varre a zona cujo polígono mudou, comparando por valor. Dono do ponto, direção e ordem são refeitos sempre. Por isso não há vizinha para invalidar, e `iz` e direção não ficam velhos.

Com a chave desligada, as duas saem na primeira linha, como antes.

## Onde pode estar errado

1. **Um ulp na borda.** A v2.97 acha a última zona pela grade de 120 px; a candidata, pela caixa do polígono. Se `dentroDoPoligono` aceitar um ponto que está 1 ulp fora da caixa, por arredondamento, só a v2.97 vê aquela zona. Não achei caso real. `dirigidos.mjs` põe vértices a até 3 ulps dos pontos da grade para procurar.
2. **A regra «vale a última» agora está em dois lugares.** Se `direcaoNoPonto` mudar na física, as setas não acompanham sozinhas. Antes acompanhavam.
3. **A chave numérica junta pontos a partir de ±3,6 milhões de px em y.** O campo tem 32.000, mas passar dele é só um aviso de erro. A grade da física tem limite parecido.

E o reuso é por posição: apagar ou inserir uma peça no meio da lista refaz as zonas seguintes naquela chamada. No arrasto a lista não muda de ordem.

## Mescla (`git merge-tree`, só texto)

Limpa com `v297/arrasto-reuso`, `v297/lados-perto` e todas as outras `v297/*` do fork. Conflita com `pr/editor-setas` (tentativa antiga, sobre a v2.7), que já conflitava com a base.

## O que não foi provado

Tempo, igualdade das setas, controles, física e o editor em Node: nada rodou com a candidata. Imagem no navegador está fora desta tarefa.
O roteiro da prova só foi exercitado em modo `--seco` e com a v2.97 contra ela mesma (27 estados da cima1 e 300 dirigidos, iguais).

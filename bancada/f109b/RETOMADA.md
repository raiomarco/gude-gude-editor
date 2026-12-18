# F109b · v2.97

Em 18/12, quatro portes sobre d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b. Cada patch da F109 se aplica à função correspondente da v2.97. Os filtros ainda não têm leitores, os seis raios continuam varrendo as paredes, o pouso filtra pisos a cada quadro e a física acrescenta quedas em ordem de passo. O cursor volta se a fração recuar. O preparo renova o cache dos pousos. As caixas dos obstáculos usadas em outro ponto continuam presentes.

- v297/recorte-morto 5dabbe34e76b4209da6e2595feb714dd144e13fb
- v297/canhao-indice 81c7bb75f5107d00d41456fb4e560e4b4d7564c4
- v297/pouso-cache 6292bc28495c3f432b9f95b02d336b2b0704c3f6
- v297/quedas-cursor 9537084687d1cbaf6da57044036ba000f89a85c3

A liderança autorizou esses quatro SHAs. As 36 mesclas individuais passaram em git merge-tree. O arquivo dados/mesclas.tsv fixa os nove heads e as árvores resultantes.

Física iniciada em /tmp/gude-f109b com bash bancada/f109b/unidade.sh fisica. A unidade grava em fisica.log e fisica/ nessa pasta. Referências de 39535c1, quatro worktrees em recorte, canhao, pouso e quedas. Próximas etapas são a matriz visual com os roteiros R8c, o ganho somente com load1 abaixo de 10 e a limpeza.

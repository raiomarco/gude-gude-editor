# F111 · GUDE GUDE v2.97

**Publicação pendente.** As 48 séries passaram. Faltam os controles adicionais dos dez índices variáveis da RTX.

Ensaios do porte 17 em `7bf25bc`, do 14 em `389067e` e do trio com 13 em `1fe4434`. Referência do autor em `d0b95ec`. Só mudam os arquivos desta auditoria.

## Prova de imagem em 16/12/2026

Cada combinação de raster, DPR, custo e Worker cobre 644 comparações R5, 282 de cortes e 1.670 da F73. Cada linha da tabela agrega quatro combinações, com 2 e 9 ms, com e sem Worker. Em 15/12 às 21h46 a série 18 fechou com os 243 quadros anteriores ao reinício, conferidos byte a byte, e mais 1.427 após a retomada.

| Raster | DPR | Comparações | Previstas |
| --- | ---: | ---: | ---: |
| RTX | 1 | 10.384 | 10.384 |
| RTX | 2 | 10.384 | 10.384 |
| SwiftShader | 1 | 10.384 | 10.384 |
| SwiftShader | 2 | 10.384 | 10.384 |
| **Total** | | **41.536** | **41.536** |

Em 16/12 às 10h24 (Brasília), a [série 48](dados/f73-software-2-9-w1.jsonl.gz) fechou a F73 em SwiftShader, DPR 2, a 9 ms com Worker. A [retomada](RETOMADA.md) preservou as primeiras 19 linhas do [bruto da pausa](pausa/f73-software-2-9-w1.jsonl) byte a byte, com três casos e 243 comparações. O ambiente se manteve igual. A partir de `tudo-caro-queda-2-1280x720`, foram refeitas as duas tomadas da base e concluídos os 17 casos restantes. As 1.427 comparações novas coincidiram nas duas tomadas e no trio.

Nas [séries concluídas](dados/etapas.tsv), o estado e a câmera coincidiram e todos os hashes do trio apareceram na base. A tabela mostra quantas tomadas da base produziram a imagem do trio em cada índice variável. Os índices começam em zero. As [frequências](dados/frequencias.tsv) discriminam todos os SHA-256 e a primeira tomada. Os [PNG e RGBA](dados/rgba) permitem verificar as variantes.

| Raster e DPR | Caso | Quadro | Custo | Worker | Ocorrências da imagem do trio na base |
| --- | --- | ---: | ---: | --- | --- |
| RTX 1 | F52 cima1 3D | 12 | 2 e 9 ms | sem e com | 3/5 em cada um dos quatro perfis |
| RTX 1 | Ciclo longo | 11 | 9 ms | com | 4/5 |
| RTX 2 | F52 cima4 3D | 11 | 2 ms | sem | 6/7 |
| RTX 2 | F52 cima4 3D | 11 | 2 ms | com | 5/7, outras duas variantes com 1/7 cada |
| RTX 2 | HTML 760 px | 6 | 2 ms | com | 4/5 |
| RTX 2 | HTML 761 px | 0 | 9 ms | sem | 4/5 |
| RTX 2 | Tudo Caro com queda, 320 × 239 | 1 | 9 ms | com | 3/4 |
| SwiftShader 1 | HTML 759 px, Recomeçar | 6 | 2 ms | com | 13/302 |

O trio diferiu da primeira tomada da base na F52 cima4 em ambos os modos, na abertura HTML a 761 px e em Recomeçar a 759 px. O último caso já atingiu o mínimo de 300 tomadas, com 289 ocorrências da outra imagem. Os dez índices da RTX ainda precisam da etapa `controles`.

## Mesclas

O [registro](dados/mesclas.txt) traz os SHAs completos e as árvores de cada `git merge-tree --write-tree`. Sem conflitos nos três pares internos, nos 18 pares com os portes 4, 8, 9, 11, 22 e 23, no trio com cada um deles e na sequência dos nove. O trio é `c9a050466793d6ae8b7baf68c9cab038635286f9`. A árvore final dos nove é `c7f38f71158c6adf5a64c1834d610afd6775aeb0`. Os nove juntos passam só pela prova de mescla.

A preparação usa a R8b-2 de `ed15733`, o diferencial da R8b-1 de `ddead52` e as referências de `39535c1`. O [controle com Worker](dados/controle-worker.txt) é independente do porte 17 e coincide com o da F110 em `52349b8`.

## Reprodução no surge

Na raiz desta auditoria, com o histórico disponível, Node 26, Chromium do Playwright 1255, Xvfb, Vulkan NVIDIA, jq e Python 3. Cada etapa espera a anterior e registra a carga sob a trava comum. O navegador roda em escopo de 4 GiB, CPUs 8–15. O diretório de destino precisa estar vazio.

```bash
t=$(mktemp -d /tmp/gude-f111-ensaio.XXXXXXXX)
d="$PWD/bancada/f111"
bash "$d/preparar.sh" "$t"
bash "$d/fila.sh" "$t" inicial dirigida serie controles
python3 -I "$d/conferir.py" "$t/e" --frequencias 2>"$t/frequencias.tsv"
```

Use `--inicial` ou `--dirigida` no verificador para encerrar após a etapa correspondente. A série de imagem retoma pelos casos concluídos. O comparador conserva os RGBA ou PNG de cada variante antes do reteste. Quando um hash da candidata falta na base, a bancada repete 300 tomadas em trios de páginas no mesmo Chromium e, se o hash continuar ausente, mais 300 isoladas. A composição HTML exige foco e roda isolada. A contagem de cada quadro inclui apenas as tomadas que o atingiram.

## Física, transporte e montagem

O porte 17 e o trio passaram individualmente pelos 57 casos e 6.705 resumos da v2.97. Cada um reproduziu também os dois diagnósticos de batalha, 120 resumos separados. Eles confirmam a paridade com o desvio do vetor da versão publicada. Não se avaliou uma correção desse desvio.

Por árvore, foram seis bandeiras com 30 bolinhas durante 300 passos, 12 sequências do Worker incluindo Recomeçar e seis quedas com todas as bolinhas fora da pista no fim. O transporte compara o passo, a assinatura e oito campos de cada bolinha com o motor local. Recomeçar acrescenta três passos antes da largada. A cópia de bancada envia a assinatura e habilita o corte no piso ocupado. As assinaturas do 17 e do trio coincidiram em todas as sequências.

O [diferencial do 14](dados/montagem.jsonl) confere 92 análises completas com 200 e 1.000 bolinhas, com e sem encontros. Só a duração medida dos encontros fica fora da igualdade estrutural. Foram 537.220 lados de paredes, mais 1.820 botões e 192 comparações de vetores de lados.

## Troca de corrida e saída do editor

- [Recuperação](dados/recuperacao.jsonl) em Chromium 159 com RTX 4090 Laptop, ANGLE NVIDIA Vulkan. O 17 e o trio passaram em cinco cenários cada, inclusive falha na criação, exceção disparada dentro do Worker em execução, perda e restauração da tela, falha do desenho 3D, Recomeçar durante a carga e saída com quadro pendente. Os gatilhos existem apenas na bancada. A antecipação fica ligada nesta prova.
- Na mesma aba com `?worker=1`, o Circuito Espacial largou no passo 4. O controlador sintético entrou no passo 12, com um voo e uma entrada injetada em cada uma das quatro estruturas do desenho. Ao migrar, a simulação manteve a identidade e trocou as bolinhas. As quatro estruturas foram recriadas vazias, sem abandonar o 3D. O motor local de controle e a batalha coincidiram até o passo 43 com 930 impulsos e assinatura `a3fde017`. Recomeçar nessa abertura continuou local.
- Após sair e abrir Salões e Turbos, houve um novo pedido de criação ao Worker. Já após cada uma das duas falhas, o modo local permaneceu e não houve tentativa de criar outra simulação no Worker. Para cada transição, as 30 bolinhas coincidiram com a simulação de controle em todos os passos de 0 a 300, incluindo oito campos e a assinatura. O arquivo registra as 301 assinaturas de cada corrida.
- [Lista](dados/lista.jsonl) na base, no 14 e no trio. Abrir códigos de 200, 100 e 200 blocos, usar Testar com corrida de 12 passos e sair da construção entre as pistas. A análise, a pista e a assinatura coincidiram com a base. Em cada volta à lista, a referência guardada foi nula no 14 e no trio. Em cada abertura houve uma montagem nova e no Testar nenhuma montagem adicional. A base não tem esse cache, por isso o indicador de soltura só se aplica aos portes.

A etapa `controles` complementa também os casos em que só a base oscilou. Para cada caso variável ainda abaixo de 300, repete a base 300 vezes no mesmo perfil, em grupos de três páginas no mesmo Chromium, com uma página por vez quando a composição HTML exige foco. A tomada inicial completa de cada série extra valida o SHA-256 do estado e da câmera contra a prova original e fica fora das frequências. Na F52 o controle pode terminar no último quadro em questão. O verificador final exige ao menos 300 tomadas por índice variável.

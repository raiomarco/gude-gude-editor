# F111 · GUDE GUDE v2.97

**Veredito técnico de 16/12/2026 — publicar 13, 14 e 17.** As 48 séries passaram nas 41.536 comparações. Estado e câmera coincidiram em todos os quadros. A base reproduziu cada hash do trio no mesmo perfil e índice. Nenhuma variante ficou exclusiva do trio.

A matriz de imagem compara o trio formado por 13 em `1fe4434`, 14 em `389067e` e 17 em `7bf25bc` com a v2.97 do Felps em `d0b95ec`. As provas individuais de física e transporte do 17 e de montagem do 14 estão abaixo. Esta auditoria só atualiza a bancada do fork.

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

## Controles da base

Em 16/12, das 10h24 às 12h59 (Brasília), a bancada fez [3.000 tomadas adicionais da RTX](dados/controles), 300 por índice variável das [48 séries](dados/etapas.tsv). Oito casos usaram três páginas concorrentes no mesmo Chromium. As duas composições HTML usaram uma página por vez para preservar o foco. A tomada inicial completa de cada caso validou estado e câmera e ficou fora da contagem. Na F52 a repetição terminou no índice de interesse.

A tabela conta quantas vezes a base produziu a imagem do trio, primeiro nas tomadas extras e depois no conjunto da prova. Os quadros começam em zero. As repetições da base ficam fora das 41.536 comparações.

| DPR da RTX | Caso | Quadro | Custo | Worker | Extras | Total |
| ---: | --- | ---: | ---: | --- | ---: | ---: |
| 1 | F52 cima1 3D | 12 | 2 ms | sem | 102/300 | 105/305 |
| 1 | F52 cima1 3D | 12 | 2 ms | com | 102/300 | 105/305 |
| 1 | F52 cima1 3D | 12 | 9 ms | sem | 100/300 | 103/305 |
| 1 | F52 cima1 3D | 12 | 9 ms | com | 101/300 | 104/305 |
| 1 | Ciclo longo | 11 | 9 ms | com | 268/300 | 272/305 |
| 2 | F52 cima4 3D | 11 | 2 ms | sem | 268/300 | 274/307 |
| 2 | F52 cima4 3D | 11 | 2 ms | com | 25/300 | 30/307 |
| 2 | HTML 760 px | 6 | 2 ms | com | 298/300 | 302/305 |
| 2 | HTML 761 px | 0 | 9 ms | sem | 298/300 | 302/305 |
| 2 | Tudo Caro com queda, 320 × 239 | 1 | 9 ms | com | 273/300 | 276/304 |

As mesmas tomadas revelaram outros 15 índices variáveis na base. Em todos, o trio coincidiu com a primeira tomada. Cada fração abaixo vale por quadro.

| Caso e perfil da tabela acima | Quadros | Ocorrências no total |
| --- | --- | --- |
| Ciclo longo | 4, 5 e 6 | 304/305 cada |
| F52 cima4 3D sem Worker | 6 a 10 | 306/307 cada |
| F52 cima4 3D com Worker | 6 | 301/307 |
| HTML 760 px | 5 | 288/305 |
| HTML 761 px | 2, 5 e 6 | 301/305, 289/305 e 300/305, respectivamente |
| Tudo Caro com queda | 2 e 3 | 296/304 cada |

O trio diferiu da primeira tomada na F52 cima4 em ambos os modos, na abertura HTML a 761 px e em Recomeçar a 759 px. Este último caso, em SwiftShader DPR 1 a 2 ms com Worker, já tinha 13/302 ocorrências no quadro 6. Pelo [critério da bancada](../AGENTS.md), vale o conjunto de hashes que a base produziu em cada quadro, inclusive as variantes menos frequentes.

A conferência dos dados de execução e da cópia compactada produziu as mesmas [frequências por SHA-256](dados/frequencias.tsv) para os 26 índices variáveis e validou as [44 imagens PNG e RGBA](dados/rgba). Para conferir os dados arquivados, rode `python3 -I bancada/f111/conferir.py bancada/f111/dados` na raiz do repositório.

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

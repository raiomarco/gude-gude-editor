# F111 · GUDE GUDE v2.97

**Prova em andamento.** Em 15/12 às 21h46, a série 18 fechou com os 243 quadros anteriores ao reinício e mais 1.427 após a [retomada](RETOMADA.md). O prefixo foi conferido byte a byte. Veja as [séries concluídas](dados/etapas.tsv) e as [frequências parciais](dados/frequencias.tsv). Veredito pendente.
Ensaios do porte 17 em `7bf25bc`, do 14 em `389067e` e do trio com 13 em `1fe4434`. Referência do autor em `d0b95ec`. Só mudam os arquivos desta auditoria.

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

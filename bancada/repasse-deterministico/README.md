# F43 · O índice de seleção passou na rechecagem da v2.7

**Rascunho local `pr/indice-selecao-editor`.** Na v2.7 com 500 peças, a rechecagem do A deu **+10,2% contra A/A de 9,6%, em 5/5 rodadas**, com RGBA e física iguais nas provas. Os três protótipos da A8 e o descarte da F35 ficaram dentro do A/A na fita completa.

## Matriz de ganho

Cada célula mostra ganho mediano / maior A/A e o número de rodadas favoráveis. RGBA mostra os quadros diferentes do controle da própria base, somados nos dois backends e nos dois DPRs. O índice de seleção na tabela usa o desenho de 500 peças, incluindo a leitura síncrona do pixel. Os dados de 200 peças e o recorte dos cortes da queda ficam na evidência.

| Protótipo | Base | A | B | RTX 1× DPR 1 | RTX 1× DPR 2 | RGBA |
|---|---|---:|---:|---:|---:|---:|
| Canhões | `0741412` | +2,6% / 9,3% (5/5) | +1,8% / 5,1% (2/3) | +2,1% / 13,7% (4/5) | +1,5% / 8,5% (5/5) | 0/1176 |
| Canhões | `96ccda2` | +3,7% / 7,8% (5/5) | +1,6% / 5,9% (2/3) | +2,7% / 12,0% (3/5) | +0,4% / 6,3% (3/5) | 0/1176 |
| Topos | `0741412` | +1,2% / 9,3% (3/5) | +2,8% / 5,1% (2/3) | +0,2% / 13,7% (3/5) | +0,7% / 8,5% (3/5) | 0/1176 |
| Topos | `96ccda2` | +3,2% / 7,8% (5/5) | +0,7% / 5,9% (3/3) | +1,5% / 12,0% (3/5) | -0,7% / 6,3% (2/5) | 0/1176 |
| Índice da queda | `0741412` | +0,3% / 9,3% (3/5) | -0,8% / 5,1% (1/3) | +0,9% / 13,7% (4/5) | -1,0% / 8,5% (2/5) | 0/1176 |
| Índice da queda | `96ccda2` | +2,4% / 7,8% (5/5) | +0,9% / 5,9% (3/3) | +2,7% / 12,0% (5/5) | +0,2% / 6,3% (3/5) | 0/1176 |
| Ladrilhos | `0741412` | +0,5% / 7,2% (4/5) | +1,5% / 9,0% (2/3) | +0,3% / 9,9% (3/5) | -0,2% / 3,7% (1/5) | 0/1440 |
| Ladrilhos | `96ccda2` | +2,1% / 7,9% (4/5) | +0,0% / 7,0% (1/3) | +0,9% / 7,1% (3/5) | +1,4% / 4,2% (3/5) | 0/1440 |
| Seleção | `0741412` | +7,1% / 12,6% (5/5) | +3,1% / 7,2% (3/3) | +3,4% / 8,8% (5/5) | +5,5% / 6,6% (5/5) | 0/480 |
| Seleção | `96ccda2` | **+10,4% / 8,3% (5/5)** | +5,5% / 6,0% (3/3) | +6,1% / 10,7% (5/5) | +3,6% / 5,5% (5/5) | 0/480 |

A seleção na v2.7 ganhou as cinco rodadas do A na matriz principal, com +7,1% e A/A de 12,6%. A [rechecagem independente](evidencias.tar.gz), no mesmo perfil, deu +10,2% com A/A de 9,6%. Somando o handler ao desenho, a rechecagem deu +9,8% com A/A de 9,3%. A margem na métrica principal foi de 0,6 ponto percentual. Com 200 peças, o ganho ficou dentro do A/A nas duas séries.

Na RTX sem throttling, a emissão de comandos da seleção de 500 peças na v2.7 ganhou +16,7% em DPR 1 e +13,2% em DPR 2. O maior A/A da emissão foi 10,0% e 10,8%, respectivamente. Com a leitura síncrona, os dois ganhos ficaram dentro do A/A da métrica principal.

Em Tudo Caro, a mediana dos quatro cortes também ficou dentro do A/A para o índice da queda em todas as células. Os sinais positivos da A8 continuaram abaixo do limiar mesmo com 5/5 rodadas favoráveis em partes da matriz. O descarte da F35 ficou entre −0,2% e +2,1% no desenho da fita completa.

## Provas e rascunho

- **RGBA.** 10.896 comparações entre candidata e sua base, com zero quadros divergentes. A A8 incluiu pista inteira, zoom, arrasto, queda ligada e desligada e uma fita na Maratona. A F35 cobriu Maratona e Apocalipse com câmera inteira, zoom, arrasto e zoom com arrasto. A seleção cobriu 200 e 500 peças, de perto e de longe, mais cenas com peças mistas.
- **Editor.** A prova ampliada da v2.7 em software validou outros 1.850 quadros em DPR 1 e 2, com zero divergências de RGBA e de estado. Incluiu seleção em movimento e na soltura, arrasto de peça, arrasto de câmera, roda, gerar código, colar e desfazer.
- **Física.** O `conferir.mjs` comparou cada porte para v2.7 e o controle `96ccda2` contra `0741412`. Os checkpoints a cada 30 passos e as assinaturas finais coincidiram em Tudo Caro e Maratona com 1.000 bolinhas e em Cima1 e Portal e Encontro com 200.
- **Rascunho.** `pr/indice-selecao-editor` em `230f10bee1d7b14467a13b4dafdaba8de34efaf7`, filho direto de `0741412`, com autor e committer Marco Antonio Leal Lobão. O patch testado toca somente `editor.js`.
- **Integração.** `git merge-tree` conferiu as 27 refs locais `pr/*` antes da criação do rascunho. O teste com `pr/queda-sombra`, `pr/queda-rampa`, `pr/desenho-cache`, `pr/montagem-editor` e `pr/editor-conexoes-visiveis` passou. `pr/pas-rapidas` e `pr/queda-ladrilhos` já conflitam com a v2.7 sem o patch. Com `0741412` como base explícita, os 27 testes de integração do rascunho passaram.

## O que entrou na fita

A base da bancada é `ac7cfa8`, da [F40](../desenho-deterministico/README.md). As revisões candidatas partem de `0741412` e `96ccda2`. Cada protótipo foi medido isoladamente.

| Frente | Protótipo | Origem | Roteiro de tempo |
|---|---|---|---|
| A8 | Caminhos do corpo dos canhões | `42cdef8` | Tudo Caro inteira, 1.000 bolinhas, 3D, 12 quadros de aquecimento e 30 medidos |
| A8 | Projeção dos topos dos postes | `be5f182` | Mesmo roteiro, com cortes nos passos 5, 13, 21 e 29 |
| A8 | Índice de pisos e paredes da queda | `74ed33f` | Mesmo roteiro, com recorte de análise nos quatro cortes |
| F35 | Descarte de cópias inteiras | `7701b60` | Maratona inteira, 1.000 bolinhas, 3D, 41 passos, cortes nos passos 8, 18, 28 e 38 |
| F42 | Índice das peças selecionadas | `af9fdeb` | Seleção em retângulo de 200 e 500 peças, 16 posições por rodada |

Na otimizada, os três patches da A8 vêm dos commits isolados em `spike/restantes`. Na v2.7, os [portes](portes/) reaplicam o cache de caminhos dos canhões e o mapa de índices sobre a geometria da base. O porte dos postes guarda a projeção da lista recortada e conserva todas as cópias que a v2.7 emitia. Sua base de partida ainda faz essas cópias mesmo quando o trecho subpixel da otimizada já as descartaria. O patch da F35 reaplica nas duas bases. A F42 fornece um patch para cada base.

A física 3D roda uma vez por cenário e serve a mesma fita de estados e de câmera às variantes daquela base. O roteiro da A8 parte do passo 71, como na A8. O enquadramento da fita usa a caixa da pista e o viewport de 1.280 × 720, com o Canvas 3D direto e sem a barra do editor. O conjunto de blocos caídos conserva a identidade entre quadros, como durante uma corrida. A seleção usa os handlers do editor e o relógio sintético da F42.

## Como ler os números

Cada rodada intercala duas cópias da base e os candidatos no mesmo quadro. As três repetições produzem uma mediana por quadro e por instância. O cronômetro pega a chamada de desenho e a leitura síncrona de um pixel central. A tabela compara cada candidata com a média dos controles na mesma pose. Ganho positivo é redução de tempo. A coluna A/A usa o maior, entre as rodadas, das medianas do desvio absoluto entre as duas cópias da base. Também registramos a soma do tempo e os quatro cortes para investigar efeitos esparsos na queda.

O critério pede ganho mediano acima do pior A/A e melhora em pelo menos quatro de cinco rodadas, ou em todas nas séries de três rodadas. Para virar rascunho, o resultado precisa aparecer na v2.7 e passar a comparação RGBA e a de física. Os deltas de cortes ajudam a interpretar a fita completa. A leitura de um pixel mede sincronização do Canvas. A cadência do compositor e a latência de um gesto até o RAF ficam fora do cronômetro.

A e B usam CDP 4× em DPR 1. O A usa RTX e o B usa Canvas 2D e rasterização em software. As duas tomadas cruas usam RTX em DPR 1 e 2 e CDP 1×. Todos os perfis rodam em Xvfb com janela e validação da GPU por CDP. Chromium ocupa CPUs 4–11, com a thread principal do renderizador fixada em uma CPU desse conjunto. O processo Node fica na CPU 2. O escopo de cada navegador tem limite de 4 GiB.

## A otimizada já diverge da v2.7 nos controles 3D

| Cena | Canvas | DPR 1 | DPR 2 |
|---|---|---:|---:|
| A8 | RTX | 125/294 | 153/294 |
| A8 | Software | 0/294 | 0/294 |
| F35 | RTX | 225/360 | 225/360 |
| F35 | Software | 12/360 | 9/360 |
| F42 | RTX e software, cada um | 0/120 | 0/120 |

Cada célula conta hashes RGBA diferentes entre os dois controles sem patch. Na RTX em DPR 1, os 42 quadros de Tudo Caro inteira e sem queda já divergiam em `59fd0f2`, a integração inicial da I4. A divergência desse roteiro continuou em `5a789e8`, `59818f9` e `96ccda2`. A sondagem localiza a primeira revisão testada para esse caso. A mudança responsável dentro da integração ficou em aberto.

### O atlas parcial muda quadros da otimizada no zoom em software

O cruzamento dos controles encontrou 12/360 quadros diferentes em DPR 1 e 9/360 em DPR 2 no Canvas em software. Todos ocorreram no Apocalipse, durante zoom ou zoom com arrasto. A assinatura física foi `a340d5f2` nas duas bases nesses roteiros. A candidata da F35 repetiu o RGBA da própria base em todos esses quadros.

No roteiro de DPR 1, `59fd0f2`, `5a789e8`, `d5ea91e` e `59818f9` igualaram a v2.7 nos 90 quadros de zoom e zoom com arrasto. A divergência apareceu em `da90056`, que passou a montar o atlas parcial em movimento, e permaneceu nos mesmos 12 quadros em `d63b81d` e `8078318`. Forçar temporariamente o atlas completo em `da90056` restaurou a igualdade nos 90 quadros.

## Evidência e incidente do launcher

As 24 séries de tempo e as 24 de RGBA estão no [arquivo de evidências](evidencias.tar.gz), junto com os checkpoints de física, a rechecagem do editor, o cruzamento das revisões do atlas e a saída do `merge-tree`. As rodadas de tempo usaram Chromium 159.0.8154.6 e Node 26.13.1. O load de 1 minuto durante a matriz variou de 3,24 a 20,03. A rechecagem do editor registrou de 5,08 a 6,06.

A edição do launcher durante a coleta afetou a saída das unidades de tempo depois que elas gravaram as 24 séries. Validei a contagem de rodadas e repetições de cada arquivo, descartei o piloto e uma prova extra duplicada, resetei as unidades com falha e confirmei que o launcher final retomava as séries completas com saída zero.

## Reprodução

Use os objetos Git locais `0741412`, `96ccda2`, `4a8b7bd`, `42cdef8`, `be5f182`, `74ed33f`, `7701b60` e `af9fdeb`. O servidor da bancada usa loopback. `F34_CHROMIUM`, `F42_CHROMIUM` e `PLAYWRIGHT_CORE` permitem indicar instalações locais.

```bash
systemd-run --user --unit=gude-f43-matriz-a --collect --wait --working-directory="$PWD" \
  --setenv=F43_TEMP=/tmp/gude-f43-matriz \
  --setenv='F43_PERFIS=a-4-1 a-1-1 a-1-2' --setenv=F43_CPU_RENDERIZADOR=8 \
  "$PWD/bancada/repasse-deterministico/executar.sh" matriz

systemd-run --user --unit=gude-f43-matriz-b --collect --wait --working-directory="$PWD" \
  --setenv=F43_TEMP=/tmp/gude-f43-matriz --setenv=F43_PERFIS=b-4-1 --setenv=F43_PARES=3 \
  "$PWD/bancada/repasse-deterministico/executar.sh" matriz

systemd-run --user --unit=gude-f43-provas --collect --wait --working-directory="$PWD" \
  --setenv=F43_TEMP=/tmp/gude-f43-provas \
  "$PWD/bancada/repasse-deterministico/executar.sh" provas

python3 bancada/repasse-deterministico/resumir.py /tmp/gude-f43-{matriz,provas}/dados/*.jsonl
```

`F43_PERFIS` seleciona as séries, por exemplo `"a-4-1 a-1-1 b-4-1 a-1-2"`. `F43_PARES` define o número de rodadas e `F43_CPU_RENDERIZADOR` fixa a CPU da thread principal. `F43_PERFIS_PROVA` filtra os backends da prova. O arquivo `.parcial` guarda cada repetição ou comparação conforme termina.

O pacote pode ser lido diretamente com `python3 bancada/repasse-deterministico/resumir.py bancada/repasse-deterministico/evidencias.tar.gz`. Para recomputar a rechecagem, passe o JSONL em `editor-rechecagem/` separadamente.

# F131b · 21 de dezembro de 2026 no surge

## Quadro 10 da F131

A ocorrência histórica continua em aberto. O alvo é `aad3b9de4c9b8d2b41f3e056ca54898341e3540750b7385464ff66008eb44d40`. A F131 não preservou seus bytes. Nesta repetição saiu apenas `23422b107ea13dbd0efbb78e428832905931bfa6b0bd145fd62ee4d0fbe306ec`, guardado em RGBA gzip. Esse segundo hash também saiu em 304 dos 305 controles do caso na F131.

| Três páginas novas em paralelo por trio | v2.97 | 13 sem Worker | 13 com Worker |
|---|---:|---:|---:|
| Até 19h50min10s, dentro de 19h12–19h52 | 0/94 | 0/94 | 0/94 |
| Transição sem horário individual | 0/14 | 0/14 | 0/14 |
| Após 19h52 com hora e carga por trio | 0/492 | 0/492 | 0/492 |
| Total | 0/600 | 0/600 | 0/600 |

O processo começou às 19h29min39s. O monitor contou 94 trios às 19h50min10s. Ao iniciar o registro individual às 19h53min20s já havia 108. A janela contém de 94 a 108 trios, todos sem o alvo. O registro em horas.tsv é da conclusão do trio, com índice inicial zero. A carga de conclusão variou de 21,92 a 69,44. O lançador aguarda carga até 60 antes de iniciar e o laço verifica antes de cada trio. Oito trios terminaram acima de 60. Cinco novas tentativas de inicialização constam no JSONL, fora das 600 tomadas válidas.

O limite superior binomial exato unilateral a 95% para zero ocorrências é 1 − 0,05^(1/n). Por configuração dá 0,498% em 600 e 0,607% nas 492 posteriores. Pressupõe tomadas independentes e taxa constante no conjunto considerado. O agendamento pode afetar essa taxa. Não somei as três configurações. Sem ocorrência, não há diferença de pixels do alvo a localizar nem evidência para atribuir causa ao Worker, a um PR, a uma interação ou à máscara da F130. Uma bisseção sem sinal positivo não identifica responsável.

O roteiro usa Chrome 159.0.8154.6, RTX, DPR 1, custo 2, 1280×720, 198 canhões com queda e 200 bolinhas. Reaproveita a F131 até o índice 10 inclusive, contando a abertura como zero. Em alvo.jsonl, ids e hashes seguem a ordem base, local e treze. O campo externo worker herdado da F131 é calculado para o registro coletivo sem nome e não distingue as páginas. A função usaWorker habilita só treze e a prova verifica a contagem de Workers e a presença do motor. O SHA do estado cobre todo o prefixo e a câmera pintada. Todos coincidiram. No quadro 10 a simulação está no passo 8, assinatura e58bece1 e zoom 0,4720275479422377. Não há como reconferir o RGBA ausente a partir desses dados.

## Árvore dos 21

Mesclas em dados/mesclas.tsv, na ordem pedida. Colunas de nome, pai acumulado, head do PR, árvore e commit sintético. A árvore final é `27c3c390e90492fce9f034e3044e52d6ab7e559e`, commit local reconstruível `cf1a48de598369dd065f61c2edbf48d7d5906d68`. Só grade-adiada conflitou em externo.js. Conforme o PR 32, o Worker recebe opções sem adiarCelulas, a montagem local acrescenta noCheckpoint() e mostrarSimulacaoDoTeste contém o agendamento das fatias.

| Prova | Comparações | Diferenças |
|---|---:|---:|
| Física das oito referências | 57 | 0 |
| node --check | 15 | 0 |
| Codificação | 3.620 | 0 |
| Releitura dos textos | 2.961 | 0 |
| Janela Gerar código | 1.505 | 0 |
| Editor | 840 | 0 |
| Testar do início, 2D e 3D | 480 | 0 |
| Testar do checkpoint, 2D e 3D | 480 | 0 |
| Avisos | 120 | 0 |
| Choques brutos | 120 | 40 |
| Choques com contornos calculados e sem par | 120 | 0 |
| Ímã | 120 | 0 |

Os dois DIFERENTE de fisica-vinte.log são o controle de desvio proposital. Os dois IGUAL imediatamente seguintes são o controle próprio. Os demais 57 são as referências. A F140 inclui as 48 entradas da bancada, oito casos dirigidos e 500 sintéticos, cinco formatos, 2.961 textos e 659 erros iguais. A releitura inclui 2.450 recusas idênticas. A prova original exigia também acertos de um cache de geração ausente dos 21. A asserção de contagem fria falhou e foi retirada, preservando os testes de saída.

Cada pista (Tudo Caro, Cima4, 198 canhões) teve cinco tomadas por lado, perfil software e RTX, DPR 1 e 2. As cinco bases sem Worker de cada combinação servem aos dois modos da candidata. São 60 páginas de base e 120 da integração. Cada página cobre abertura, pan, zoom, Ctrl+A, arrasto, duas trocas de tema, e quatro quadros por largada (2D e 3D antes e depois de largar). O Testar é chamado diretamente com 200 bolinhas, ou 30 no checkpoint sintético no bloco central. O teste verifica o motor, a câmera, o passo e o SHA-256 do canvas. Não houve hash exclusivo que exigisse 300 controles adicionais.

Nas 40 edições por pista com semente 131297, a comparação bruta de analise.choques falha nos 198 canhões. A candidata acrescenta par e adia contorno até a pintura. Entre 629 e 683 choques por edição estavam sem contorno. A comparação adicional calcula o contorno com a função da própria candidata, remove par e mantém os demais campos em ordem. As duas medições estão preservadas. O ímã retornou encaixes em 34, 40 e 10 edições, respectivamente.

## Quadro-recorte isolado

Amostra da F138 no head `2f7e1a89` contra d0b95eca em software e RTX, DPR 1, cinco tomadas por combinação. Foram 480 comparações de abertura, seleção, zoom e bordas nas três pistas, sem falhas. Nos 198 canhões, o segundo bloco recebeu o ID do primeiro. A prova confirma que têm caixas distintas, centra a vista no primeiro e compara o canvas com e sem seleção. Passaram 20/20 comparações, dez com destaque e dez sem. O controle anterior `15edcdcf` diferiu da base nos dois perfis com seleção e coincidiu sem seleção. O único trecho diferente entre os dois heads é a escolha do primeiro ID no Map.

## Conferência e nova coleta

Execute `node bancada/f131b/conferir.mjs` para validar RGBA, trios, horários, imagens, edições e controle anterior. O relatório de física combina o controle de desvio, o controle próprio e as oito referências. O resumo de codificação está no fim de dados/codigo.txt.

Para repetir, use uma cópia descartável com o histórico das auditorias e o ambiente da F131. Preserve os dados existentes fora da cópia e deixe apenas mesclas.tsv em bancada/f131b/dados. Siga a preparação e a instalação do navegador da F131. Rode `bash bancada/f131b/preparar.sh` na raiz. A reconstrução usa os SHAs da terceira coluna, mesmo se os PRs avançarem. A comparação byte a byte do manifesto reconstruído passou. A árvore de produto fica separada da branch de provas.

Use uma unidade por vez, aguardando a saída antes da próxima. O registro de carga foi validado com ida e volta em cópia e cmp. Para uma execução nova, inicie o observador horas.py assim que alvo.jsonl existir. O conferidor do acervo valida a janela histórica específica desta coleta.

```bash
bash bancada/f131b/rodar.sh alvo bash bancada/f131b/alvo.sh
# Após o encerramento de alvo
bash bancada/f131b/rodar.sh estatica bash bancada/f131b/estatica.sh
# Após o encerramento de estatica
bash bancada/f131b/rodar.sh matriz bash bancada/f131b/matriz.sh
# Após o encerramento de matriz
bash bancada/f131b/rodar.sh controle bash bancada/f131b/controle.sh
```

As páginas da F138 recebem acesso às funções do editor e do Testar apenas no servidor de ensaio. A preparação usa pontos quando o contorno ainda não existe, para não forçar sua criação. Os testes retomam páginas incompletas após falhas de inicialização e não contam tentativas sem resultado. Nenhum arquivo do produto foi alterado na branch.

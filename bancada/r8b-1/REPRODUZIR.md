# Reprodução da R8b-1

Na raiz de aud/r8b-1, em máquina com Node 26, Chromium 159 do Playwright (1255), pngjs, Xvfb, Vulkan NVIDIA, jq e systemd do usuário. As revisões do fork usadas na preparação devem estar disponíveis no Git. O roteiro cria subpastas em um diretório vazio e não troca a branch do checkout.

```bash
set -eu
t=$(mktemp -d /tmp/gude-r8b1.XXXXXXXX)
bash bancada/r8b-1/roteiros/montar.sh "$t"
bash "$t/r/lancar.sh" "$t" inicial
```

Aguarde o fim de gude-r8b1-inicial. A fase inicial roda mundos, montagem, um piloto e o conferidor. O [conferidor retomável](roteiros/completar.sh) reutiliza apenas arquivos já encerrados com sucesso. Na rodada de origem, 8 e 9 rodaram primeiro com [fisica.sh](roteiros/fisica.sh). As demais árvores foram distribuídas entre os processos da mesma unidade. A primeira tentativa de 89 foi interrompida no início da troca de unidade, descartada e refeita por inteiro.

```bash
python3 -I "$t/r/organizar.py" "$t/e" --fisica
bash "$t/r/lancar.sh" "$t" serie
```

Aguarde o fim de gude-r8b1-serie. As etapas concluídas ficam em etapas.tsv. Cada etapa de imagem é um lote com a base e as candidatas no mesmo navegador. O acompanhamento pode usar o diário de cada unidade. As duas unidades registram a carga com o PID e retiram a própria linha ao encerrar.

```bash
python3 -I "$t/r/organizar.py" "$t/e"
python3 -I "$t/r/resumir.py" "$t/e"
node "$t/r/diferencas.mjs" "$t/e"
```

Quando houver 111 tomadas válidas por perfil, rode `python3 -I "$t/r/tempos.py" "$t/e"`. Os arquivos de tempo ainda não existem nesta rodada. Para retomar tempos em uma bancada já montada, relance serie com o mesmo diretório. As etapas de imagem com saída zero serão puladas. Os verificadores aceitam também o diretório de resultados publicado como argumento. Para descartar a rodada local, remova apenas o diretório temporário criado no início, depois de conferir os resultados e o fim das unidades.

## Controle do Worker

O PR 17 em 97eb88f conflita na v2.97. [worker.py](roteiros/worker.py) monta uma árvore temporária por versão em índice separado. Usa os dois módulos de Worker daquele head, a mescla de desenho.js com o ajuste de limpeza inicial e, em externo.js, integra o transporte ao ciclo da v2.97. Conserva a geração, o enquadramento pendente, a liberação ao sair, as camadas mutáveis e o recuo do 3D. Uma falha ao abrir o Worker interrompe a prova. O [manifesto](resultados/controle-worker.txt) identifica as árvores reproduzíveis. A prova é restrita ao transporte usado nas fitas. Não qualifica o PR 17 para publicação.

A instrumentação dos cortes acrescenta a ação de derrubar blocos. Desabilita a antecipação de passos, de forma que o Worker avance até o passo pedido. O [controle de transporte](roteiros/transporte.mjs) usa worker_threads com uma adaptação das mensagens do navegador. A fita de cortes confere a contagem de Workers e o motor ativo. A comparação de imagem usa o mesmo transporte, a mesma versão de pista e a mesma agenda em ambos os lados.

## Captura e comparação

A preparação recupera as fitas R5 e F85 e o ciclo de saída e reentrada da F90 a partir das revisões em [preparar.sh](roteiros/preparar.sh). O limite do campo sobe para 64 mil somente na abertura da Maratona pelo editor, como no roteiro original. A simulação usa relógio fixo e semente controlada. Os custos internos são 2 e 9 ms. A espera real adicional da F52 fica em zero. A captura de cada quadro registra o SHA-256 dos bytes RGBA. O [comparador](roteiros/comparar-imagem.mjs) verifica também estado e câmera efetiva. Nos seis cortes, a pista passa por três blocos seguindo uma bolinha e três com a câmera parada, com tremor e queda. A fita compara as assinaturas, poses, placar e argumentos da pintura.

A [composição HTML](roteiros/dom.mjs) usa Page.captureScreenshot e decodifica o PNG para RGBA em 759, 760 e 761 por 720 px. Abrange início, construção, hover de Feedback, código, Simples, 3D, Recomeçar na bandeira e retorno. Registra os retângulos dos links sem navegar. Espera as fontes, suspende transições CSS, animações e cursor de texto. Os gestos de arrasto são verificados nas fitas do editor.

A janela do Chromium no Xvfb devolveu o PNG em pixels CSS, apesar de devicePixelRatio igual a 2. Duas tentativas de iniciar o DPR 2 pararam na primeira foto da base por largura 759 em vez de 1518. Nenhuma chegou à comparação. A captura em DPR 2 passou a pedir o recorte com a escala 2 no próprio CDP. O roteiro verifica a dimensão da janela em CSS e o tamanho do PNG em pixels físicos em cada foto.

Duas tomadas da base antecedem as candidatas. Se houver variação, o conjunto inicial sobe para pelo menos cinco. Hash de candidata ausente do conjunto requer 300 tomadas da base naquele caso. Para uma divergência só na abertura dos cortes, basta repetir a abertura. A captura preserva os dois lados antes do reteste como PNG de janela ou RGBA gzip dos bytes lidos no próprio quadro. Páginas independentes dividem um Chromium limitado a 4 GiB e CPUs 8 a 15. O hover usa a janela sozinha.

## Tempo

Chromium em janela, CPU 4× por CDP. A usa ANGLE Vulkan NVIDIA e B usa SwiftShader. Três ordens alternadas, duas cópias do autor por rodada. O relógio é real. A série lê carga e frequência antes, durante e depois de cada tomada. Só valem tomadas com todas as leituras de load1 abaixo de 10. Na Maratona e Tudo Caro, a última bandeira recebe 30 bolinhas e mede-se do clique em Recomeçar até o quadro com o novo mundo. O primeiro reinício aquece. A montagem mede o caminho rápido sem lados nem encontros, o cálculo dos lados isolado e a montagem completa. Cada série descarta o aquecimento e usa a mediana de quatro lotes. Para cada rodada, a referência é a média dos dois controles. O ruído A/A é o módulo da diferença dos controles dividido por essa média. As tabelas usam medianas de diferenças percentuais pareadas, sem normalização de relógio.

Para medir o [passo em regime](roteiros/tempo-passo.mjs), o navegador monta cada pista e larga 1.000 bolinhas com semente 123456789. Descarta 300 passos de aquecimento. Cronometra 10 lotes contíguos de 60 chamadas ao passo completo, sem desenho, e calcula o tempo médio por passo nos 600 avanços. Há duas atualizações periódicas de peças por lote. As assinaturas e a quantidade de bolinhas vivas são coletadas fora do cronômetro e devem coincidir em base, 8, 9, 8+9 e segunda base, nos três pares de cada perfil. A tabela sinaliza separadamente ganho e piora acima do A/A.

## Contraprova da F52

Na primeira R5, a versão do roteiro em b40acd3 fez os 300 controles sequenciais completos e encerrou a etapa com código 1. Para obter os controles adicionais, com o arquivo do lote em resultados, rode `bash "$t/r/lancar.sh" "$t" controle` e aguarde. O roteiro [controle.sh](roteiros/controle.sh) seleciona o mesmo perfil e a mesma cena. Faz uma tomada completa da base para verificar o estado do lote original, depois 100 grupos de três tomadas até o quadro de índice 12. A tomada de verificação não entra nas frequências.

Na retomada de serie, cada lote lê as provas já emitidas e abre só as combinações restantes. O [verificador](roteiros/organizar.py) reconstrói, para cada quadro, o conjunto das tomadas da base, incluindo as [adicionais](roteiros/reunir.py) quando coincidem a árvore, o perfil e os resumos do estado. O campo rgba no arquivo bruto aponta um hash ausente até o instante da prova. A coluna fora em imagens.tsv conta os que seguem ausentes após incorporar todos os controles. Cada posição ainda precisa coincidir com um hash da base. Desde a retomada, a F52 3D em RTX inclui controles concorrentes antes de ler as candidatas. Se algum quadro ainda faltar, pode-se reproduzir apenas o prefixo até o último quadro em questão. Cada leitura conta exclusivamente para as posições que contém.

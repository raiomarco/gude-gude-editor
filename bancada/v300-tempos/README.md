# Tempos da v3.0

Regra definida antes da coleta. Para cada pista e operação, cinco blocos válidos
A/B/B/A ou mais. A é a v3.0 pura e B é uma única branch do fork. Nas comparações
adicionais a base aparece pelo nome. Um bloco por vez. Registrar load1 em cada
tomada e descartar o bloco inteiro se passar de 12, inclusive no fim.
Em cada bloco comparar as médias do par B e do par A. Usar a mediana das
variações percentuais dos blocos. O ruído A/A é a mediana de
100 × |A2 − A1| / média(A1,A2). Dentro dessa faixa, inclusive nas pontas,
escrever «sem diferença visível». Fora dela relatar também as pioras.
Para tempo zero usar diferenças em ms e o mesmo critério em ms.
As colunas antes e depois são medianas das médias por bloco. Não dividir
as colunas para reconstruir a mediana das variações. Contagens e bytes
determinísticos vão em separado. São medidas locais de dimensionamento.

## Reprodução

Na raiz desta pasta, em Linux com Git, tar, OpenSSL, Node 26 e Chromium
headless shell com playwright-core. Os dois caminhos do navegador podem
ser informados por CHROMIUM e PLAYWRIGHT_CORE. No surge usei, em sequência,

```sh
bash gude-rodar.sh gude-preparar.mjs
bash gude-rodar.sh gude-fisica.mjs
bash gude-rodar.sh gude-editor.mjs
bash gude-rodar.sh gude-chromium.mjs preload
bash gude-rodar.sh gude-chromium.mjs
bash gude-rodar.sh gude-chromium.mjs quadros
bash gude-rodar.sh gude-prova.mjs
bash gude-rodar.sh gude-chromium.mjs imagens
node gude-resumo.mjs
```

Os coletores retomam de onde pararam. Para repetir do zero, use uma cópia
sem a pasta dados. Pode passar os nomes dos PRs depois do roteiro.
Versões fixas em versoes.json. A preparação extrai cópias locais, as pistas
de estresse e o DOM simulado da P181 e o recorte da Maratona da I184.
O arquivo de cada PR em dados guarda um bloco por linha, inclusive os
descartes. A ordem das tomadas na linha é a da execução. Tempos em ms.
O resumo imprime PR, base, pista, campo, A, B, variação, ruído, sinal
(asterisco fora do ruído) e número de blocos válidos. Há também campos
de controle como tamanho do código, quantidades, bytes e encaixes.
Só interpretar como custo o campo que mede a operação de interesse.

## Node

Uma tomada de aquecimento por versão e cenário. Rapier carregado e semente
123456789. Grade fina mede criarSimulacao, os bytes dos vetores da grade
(incluindo índice denso) e 120 passos depois dos primeiros 60. Preparo mede
a segunda criação sobre a mesma pista. Grade adiada mede criação, os primeiros
60 passos e a primeira queda, sem folga para completar a grade. Inclui as
outras duas mudanças de preparo e grade em laço único mesmo na comparação
com grade-fina. Grade-laço soma montarGrade de zonas, pisos, turbos e freios.
Pás mede 120 passos após cinco segundos simulados. Batalha guarda os vetores
de duas bolinhas até o fim do passo. A criação ali é só preparação.

Editor sem pintura, relógio real. Os tempos de arrasto são da montagem rápida
com encontros habilitados, os de ímã só da busca e os da biblioteca de cinco
movimentos por peça. Uma peça distante foi deslocada 80 mil px para isolar
a busca sem alvo. A biblioteca usa no máximo 199 peças antes de puxar outra.
Nas ações dos canhões, apagar precede colar para caber a peça. O Testar
para antes de criar o mundo. Para codificar, chamamos a função diretamente,
sem a exigência do teste completo da interface. A Maratona inteira é recusada
pelo codificador e pelo Testar do editor. O tempo de código é o do recorte
de 146 peças. Em reuso-editor a recusa e o recorte têm linhas separadas.

## Chromium

Sem janela, sem aceleração do canvas, 1280 × 800, densidade 1, CPU normal.
Mesmo navegador por bloco, página nova por tomada, servidor restrito ao próprio computador,
sem reaproveitar arquivos da rede. Preload usa HTTP/2 com certificado local
descartável e atraso por resposta, incluindo o documento. Observa o botão
Nova pista no DOM. Os demais usam HTTP local, com sondas iguais nos dois lados.
A lista de temas mede abrirTemas. Para as ações de edição, o relógio vai do
comando até o próximo callback de quadro depois do desenho do editor.
O giro vem antes de desfazer e refazer. Há uma série extra contra reuso-editor.
No teclado são vinte eventos por tecla em dois segundos pelo CDP. Mede da
soltura enviada até o próximo quadro após a fila, validando a posição final.

Em 3D, pista inteira e simulação parada. Primeiro quadro inclui criarDesenho,
a partir de uma montagem nova e Rapier já carregado. Os quadros seguintes
são oito chamadas consecutivas, sem esperar a apresentação do monitor.
Desenho-cache mede ainda reabrir o Testar com Floresta, repintar a miniatura
e alternar zoom 1 e 1,5 perto da primeira bolinha. Os bytes são largura ×
altura × 4 das superfícies de textura distintas retidas após sair, sem contar
atlas, miniaturas, sobrecarga de objetos ou a memória total do navegador.
O Worker usa o Testar em 2D, com 1.000 bolinhas. Conta desenhos concluídos
e passos por segundo durante dois segundos a 1× e depois a 8×, descartando
300 ms após cada troca. Verifica que o motor correto ficou ativo.

A série extra `quadros` mede o movimento do ponteiro e a chamada do quadro
completo do editor, sem aguardar apresentação. Zoom 0,45, um aquecimento e
três movimentos por seleção. A série com o ímã começa a 6 px do ponto de
pega, a de reuso a 130 px. O número de encaixes fica registrado.

## Conferências

A prova em Node compara com Object.is o estado das bolinhas (inclusive
posição, velocidade, rotação, chegadas e eliminadas), ordem das listas,
mortes, rotores e blocos caídos. Usa a referência da v3.0 em memória, no
mesmo processo. Arquivos de montagem e física idênticos são agrupados por
conteúdo. Inclui Freio e Barreira, checkpoint e queda. Quatro alterações
deliberadas nas amostras têm de acusar diferença. Não exercita a arena
privada, nem a troca de mensagens do Worker.

Em imagens, repete primeiro a base. Compara as assinaturas dos pixels RGBA
do editor, miniatura em duas chamadas e dois quadros 3D de câmera fixa.
Mede em software, densidade 1, relógio fixo, sem Worker, com três alterações
de um byte para conferir o detector. Não é prova na placa de vídeo, no
Safari ou de equivalência durante todos os gestos e transições do editor.

A sessão do Chromium fechou durante a série de cores com 198 canhões.
A retomada usou um navegador novo, com os mesmos argumentos, a partir
do último bloco completo. Nenhuma tomada incompleta entrou nas medianas.

Como o resultado a 8× foi diferente da expectativa, há uma segunda série
separada, `bash gude-rodar.sh gude-chromium.mjs worker-longo`. Usa 8× desde
a largada, descarta 300 ms e conta oito segundos em vez de dois. A regra
de ruído e a ordem dos blocos são as mesmas. Os resultados não se misturam.

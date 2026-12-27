# Como reproduzir

No surge, na raiz de `aud/a201`, com Node 26.15, Playwright Core e Chromium Headless Shell 159.0.8154.6. Para uma execução nova, use uma cópia sem os dados anteriores. As séries acrescentam uma linha por tomada. O lançador usa a fatia app-carga, prioridade 15 e espera se o load1 passar de 60. Ajuste PLAYWRIGHT_CORE e CHROMIUM para outros caminhos.

```bash
rodar_a201() { bash bancada/a201/gude-rodar.sh "$@"; }
chrome_a201() { rodar_a201 node bancada/a201/gude-chrome.mjs "$@"; }
rodar_a201 bash bancada/a201/gude-preparar.sh checkpoint:771fc5c5 piche:4db35720 contornos:bd8f59d7
rodar_a201 node bancada/a201/gude-fisica.mjs perfil junta
rodar_a201 node bancada/a201/gude-fisica.mjs
chrome_a201 perfil cima1 fb20 fb100 arena tudo-caro
chrome_a201 acoes
chrome_a201 editor
chrome_a201 dupla cima1
chrome_a201 completo cima1 freio-e-barreira
chrome_a201 teto tudo-caro
chrome_a201 limite tudo-caro
chrome_a201 ritmo cima1 fb100
rodar_a201 bash bancada/a201/gude-provar.sh checkpoint piche contornos
bash bancada/a201/gude-referencias.sh checkpoint piche contornos
rodar_a201 node bancada/a201/gude-prototipos.mjs
rodar_a201 node bancada/a201/gude-consulta.mjs
rodar_a201 node bancada/a201/gude-passo.mjs
chrome_a201 contornos fb20 fb100 freio-e-barreira
chrome_a201 checkpoint cima1 tudo-caro fb20 fb100
chrome_a201 imagem freio-e-barreira freio-barreira-queda cima1 fb20 fb100
GUDE_GPU=1 VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/nvidia_icd.json chrome_a201 imagem freio-e-barreira freio-barreira-queda cima1 fb20 fb100
rodar_a201 node bancada/a201/gude-variantes.mjs
rodar_a201 node bancada/a201/gude-resumo.mjs > bancada/a201/dados/resumo.csv
rodar_a201 node bancada/a201/gude-verificar.mjs
```

## Perfil do código novo com os 24 PRs

- Checkpoint na Tudo Caro, 91% das amostras da busca em livre, 48% em distanciaAoSegmento. Na FB20/100, verificar vizinhos ocupados tomou 46%/41%. O protótipo limita os testes aos obstáculos próximos e reduz a célula dos lugares ocupados de 120 para 24 px.
- Na FB20/100, freioEmbaixo tomou 14,9%/15,4% do passo. Frear e passarBarreiras ficaram abaixo de 3% cada. As pisadas ficaram em 0,8% do quadro 3D. No 2D, redesenhar as poças pesou 46%/72% nos primeiros 12 quadros. Por isso o terceiro protótipo guarda as coordenadas das curvas.
- Zoom na cima1 e na Tudo Caro, respectivamente uma pintura de turbo na v2.97 contra cinco e seis na v3.0 em 18 quadros. Com os PRs, pintar levou 1,4 e 4,6 ms **no total**. A chamada completa incluindo a cópia levou 6,8% e 1,5%. Os ladrilhos já existentes pesaram 63% e 71%. Não se repetiram os recortes que alteraram pixels na bancada.
- Em 5120 × 2880, o teto passou de 96 para 320. Após 100 quadros, as 15 chamadas seguintes fizeram 70 pinturas na antiga e 30 em cada v3.0. Ambas retiveram 252 ladrilhos, e ajustar o teto custou menos de 1 ms por 100 quadros. Em outra tomada com os PRs, 200 quadros e uma translação de 3.000 px encheram os 320 lugares. Houve 30 pinturas nos 15 quadros seguintes, 181 ms por quadro. Na arena sintética, borda e riscos juntos ficaram abaixo de 1% do quadro.
- Gerar código na Tudo Caro pura, 128 ms até o aviso incluindo reanálise, 0,058 ms para conferir a assinatura já cadastrada. A 8×, conferir o término tomou menos de 0,2% do tempo dos 45 quadros nas quatro pistas. O teste completo de 300 liberou o código na cima1 e na Freio e Barreira, nas duas árvores v3.0. Mudar os blocos voltou a bloquear.

## Alcance da prova

Por software, as 120 imagens por protótipo foram exatas na comparação direta. Com canvas acelerado (ANGLE Vulkan, RTX 4090 Laptop), repetimos a base mais 30 vezes nas três cenas com variação em A/A. A v3.0 deu 9 e 14 imagens do checkpoint 3D na cima1 em DPR 1 e 2, e 12 em um quadro de aproximação da FB100 em DPR 2. Cada imagem candidata apareceu na base com a mesma câmera, modo e passo. No confronto só com a segunda tomada pura, checkpoint e contornos coincidiram em 118/120, piche em 119/120. Os desvios diretos foram na cima1, sem Freio. Em [variantes-rtx.jsonl](dados/variantes-rtx.jsonl) ficam as 32 tomadas puras por caso. Para a cima1 em DPR 1, [a primeira variante por ordem do hash](dados/cima1-rtx.rgba.z) está em RGBA 1280 × 800 comprimido com zlib. O [arquivo de diferenças](dados/cima1-rtx.jsonl) dá os demais canais como pares de índice e valor. Nas outras telas guardamos os hashes.

Não medimos queda de blocos em imagem, frequência de variantes raras em navegador novo, Safari, Worker, GPU com janela nem a batalha privada. Os dados não isolam toda a pintura adiada da GPU. Não extrapolar as pistas sintéticas para partidas comuns.

## Leitura dos dados

- Em `dados`, antiga = d0b95eca, pura = 4c7ba5b6, junta = 70f84389. Tempos em ms, salvo indicação. Mesmas definições da v3.0 nas duas versões. FB20 e FB100 têm 20 e 100 pares de Freio e Barreira em linha, corredor de 800 px e velocidade de 40%. A de 202 blocos é um estresse injetado acima dos 200 do editor. Ambas tinham 764 bolinhas no piche e 120 com barreira ativa no passo 300 em Node.
- Cada bloco usa A/B/B/A. O CSV mostra as medianas dos lados, variação relativa e em quantos blocos a média de B foi melhor (maior para ritmo e lugares, menor para tempos). Load1 no início e no fim. Com concorrência no surge, use para dimensionamento. Há uma tomada por versão nos perfis instrumentados, na prova funcional de corrida completa e na de tela grande. Tempos internos inclusivos se sobrepõem e podem cobrar pintura adiada pelo Chromium.
- Node, semente 123456789. Física com 1.000 bolinhas, 120 passos de aquecimento e 180 medidos. Criar e recriar sobre a mesma pista. Checkpoint a 100 px antes do Final, 500 lugares pedidos em ambas as versões. O perfil V8 (intervalo pedido de 100 µs) conta amostras com a função na pilha. O passo perfilado e a série longa de piche usam os 450 passos após o 300. A curta alterna 25 por tomada, do 301 ao 900 em cada lado, e registra CPU da thread. A consulta isolada usa as mesmas posições reais a cada três passos, mais vértices e vizinhos a ±10⁻⁹ px na conferência.
- Chromium sem janela, software, 1280 × 800, DPR 1, sem Worker, Math.random fixo em 0,125. Módulos locais via interceptação do Playwright. Botão mede até Nova pista no DOM, sem simular a internet. Abrir mede abrirDefinicao e quadro. Arrasto de uma peça a zoom 0,45 com ímã e oito movimentos após um de aquecimento. O perfil do editor também inclui o preparo e o aquecimento na linha movimentos. Testar inclui montar a pista até a chamada do primeiro desenho terminar, com Rapier carregado. Recomeçar em 2D. Doze quadros parados por modo. Zoom em 18 quadros aproximando do primeiro turbo ou freio. A arena é uma sonda sintética sobre a cima1, com 360 segmentos e nove riscos, pois o controlador privado não está no editor.
- Em perfil, `ms` é média por chamada externa. Divida cada tempo interno por `n × ms` para obter sua fração. Com `vezes8`, são 45 quadros a intervalos simulados de 1/60 s, respeitando o teto real da física. A série ritmo usa o relógio do navegador e dois segundos por velocidade após 350 ms. Descartamos uma série que misturou o instante fixo do desenho com o relógio real e repetimos tudo zerando o acumulador e acertando o instante inicial antes de cada largada. A comparação de contornos usa 36 quadros e outros 24 forçando raster por leitura de um pixel a cada quadro.
- Pedir mede reanálise e abertura dos nomes com assinatura já cadastrada. Código mede a função externa que codifica e abre o texto, em três repetições. Bloqueio mede a tentativa anterior ao teste. A série completo percorre de fato o teste a 8× com 300 bolinhas e confere o bloqueio depois de alterar os blocos.
- A prova direta compara estado por Object.is a cada 30 ou 60 passos e no fim, inclusive ordem de eliminados e de chegada, com quatro mutações independentes. A prova extra registra estado a cada dez passos nas pistas novas. As 64 referências são resumos da v3.0 pura. Na imagem, um A/A antes das candidatas, câmera, passo, modo e SHA-256 dos bytes RGBA, tempo interno fixo por quadro. Três mutações de byte conferem o detector. Os quadros da pista de queda não acionam a queda no navegador. As remoções foram provadas em Node.

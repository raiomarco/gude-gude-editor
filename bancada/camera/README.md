# A câmera do Testar responde na hora ao gesto

A bancada roda o Testar da v2.0 e das candidatas no Chromium. Ela exercita a câmera com eventos do Chromium e guarda a pose, o degrau de ladrilho e o tempo de cada quadro.

## O que o editor público faz

| Ação | Testar da v2.0 |
| --- | --- |
| Roda do mouse | Cada evento multiplica ou divide por 1,15. O ponto do mundo sob o cursor permanece sob o cursor. |
| Arrastar | O canvas captura o ponteiro. A posição é calculada a partir da diferença em pixels desde o início do arrasto, dividida pelo zoom. |
| Pinça | Usa a razão das distâncias entre dois dedos para ampliar e o deslocamento do ponto médio para mover a câmera. Ao soltar um dedo, a pinça termina. |
| Limites | O máximo é 4. O mínimo é metade do zoom que enquadra a pista toda, limitado a 0,5. |
| Pista toda | Os botões do Testar, `V` e `Home` enquadram os pisos com 200 unidades de folga e reservam espaço para a barra. |
| Outras teclas | Espaço larga ou pausa, `C` alterna câmera lenta da física, `Tab` alterna controles e `Esc` sai. Na tela de edição, WASD move a câmera, `+` e `-` dão zoom e as setas movem peças selecionadas. |

O Testar aplica as poses diretamente, sem inércia nem suavização. A espera de 120 ms fica no 3D, para escolher quando voltar a gerar ladrilhos nítidos depois que o zoom para. O código público do Testar usa a câmera livre. O modo seguindo a frente é a câmera de referência da bancada sobre a queda, com zoom 0,55.

O 3D tem ladrilhos de 512 px, borda de 4 px e cache de 96 entradas. O degrau é `ceil(log2(zoom × DPR) − 1e-6)`, limitado entre −7 e 4. Em zoom ativo, o desenho pode gerar o degrau de metade da resolução. Quando falta ladrilho, pode combinar os já guardados de metade ou um quarto da resolução, ou os filhos do degrau mais detalhado. Se a região continuaria descoberta, gera a cobertura de um quarto. Ao estabilizar, volta a gerar o degrau da tela e adianta vizinhos se houver cota.

A cota normal é de dois ladrilhos novos por quadro. A queda pode liberar três a mais com o zoom parado. Se já passaram 8 ms desde o início do desenho, a cota zera. O fallback de um quarto ainda pode ser criado para cobrir um buraco mesmo com a cota zerada.

## Roteiros

- **Pan.** Ida e volta lentas com 20 movimentos por trecho, depois ida e volta rápidas com 8. O zoom fica fixo perto de uma bolinha.
- **Zoom da líder.** Começa com a pista toda. A líder é escolhida pela posição projetada no caminho no início do roteiro. O ponteiro acompanha sua projeção na tela e a roda vai até zoom de pelo menos 1,1. Depois volta à vista ampla. Com zero bolinhas ou se a líder cair, o começo da pista é o alvo.
- **Pinça.** Dois toques CDP se afastam e o ponto médio desliza. Depois de manter a pose por nove quadros, os dedos se aproximam.
- **Vai e volta.** Passa entre as regiões de 20% e 75% da lista de blocos. A opção `--compacta` faz dois arrastos longos. Sem ela, alterna o enquadramento por teclado com três aproximações por roda.
- **Pista toda.** Enquadra com `Home` e mantém a câmera parada por 32 quadros.
- **Frente da queda.** Mantém a câmera no próximo bloco da agenda de referência por 32 quadros, com e sem a remoção real dos blocos.

Os gestos usam `page.mouse`, `page.keyboard` e `Input.dispatchTouchEvent`. O arrasto inicia com o botão pressionado e a roda aguarda a entrega do evento ao canvas. A captura de desempenho desenha em `requestAnimationFrame`, um passo de física de 1/60 s por quadro medido. O intervalo de RAF também inclui a entrega de comandos do Playwright.

## Medições e prova

A janela é de 1.280 × 720 em CSS, em DPR 1 ou 2. Cada caso tem a mesma semente, 90 passos antes do primeiro quadro e 10 quadros de aquecimento por roteiro. `--sequencia` mantém o estado físico e o cache entre os seis roteiros. O modo padrão inicia cada um com a mesma simulação e um cache vazio.

A queda é uma hipótese sobre a agenda do `corrida.js` fechado. O primeiro corte ocorre no passo 105 para acontecer durante o primeiro gesto. O intervalo é o de aproximadamente um minuto de queda, como na M2. A opção `--queda-acelerada` reduz o intervalo para 3 a 25 passos e foi usada na sondagem e na primeira prova da Maratona. O cenário sem queda percorre os mesmos passos e usa a agenda apenas como referência de foco. A cena sem bolinhas usa o simulador real configurado com zero.

O 3D recebe o retrato de tremor, corte e fade que a API pública espera. O modo simples usa o pintor do Testar, que mantém o piso estático e recebe a simulação com os cortes aplicados às peças e às bolinhas.

O JSONL guarda tempos do desenho, da física, do intervalo entre RAFs e dos manipuladores de entrada. O intervalo entre RAFs mede a cadência dessa bancada, que inclui a automação. A comparação principal usa o tempo síncrono do desenho, inclusive o trabalho de rasterização que o Chromium executa dentro das chamadas.

Em `--pixels`, a prova usa a mesma cadência lógica de 60 Hz em ambas as versões, compara a pose exata e calcula SHA-256 dos bytes RGBA de cada quadro, inclusive o aquecimento. `--cota-variavel` força passagens pelos limites existentes de 4 e 8 ms. A cadência lógica desacopla o teste de imagem do tempo do Chrome ao capturar o canvas.

Os dois controles de agendamento em [experimentos.mjs](experimentos.mjs) afetam somente versões apelidadas `exp` na bancada. `direcao` prioriza vizinhos na direção do movimento. `tempo` usa o tempo restante para gerar ladrilhos no lugar da cota por quantidade. O fallback obrigatório da v2.0 fica nos dois experimentos.

## Reprodução no surge

`PLAYWRIGHT_MODULE` pode apontar para uma instalação local de Playwright. O wrapper registra a carga, fixa Node na CPU 18 e abre um escopo por Chromium com limite de 4 GiB nas CPUs 16–17. A bancada confirma hardware Canvas 2D com ANGLE/Vulkan.

```sh
bancada/camera/carga.sh bancada/camera/medir.mjs \
  --sequencia --compacta \
  --versoes v2=6e572f1,queda=4c0ac7b,otimizado=509e9da,candidata=pr/camera-ladrilhos \
  > matriz.jsonl
python3 bancada/camera/resumir.py matriz.jsonl --fases

bancada/camera/carga.sh bancada/camera/medir.mjs \
  --sequencia --compacta --pixels --cota-variavel \
  --versoes v2=6e572f1,candidata=pr/camera-ladrilhos > prova.jsonl
python3 bancada/camera/resumir.py prova.jsonl
```

Para reproduzir os ensaios de agendamento, as duas versões apontam para a v2.0 e o alias `exp` recebe a intervenção. O código de saída 1 em `--pixels` indica que o RGBA divergiu.

```sh
bancada/camera/carga.sh bancada/camera/medir.mjs \
  --compacta --sequencia --versoes v2=6e572f1,exp=6e572f1 \
  --pistas cima4 --bolinhas 0 --modos 3d --dpr 1 --queda 0 --roteiros pan,zoom \
  --experimento tempo --pixels
```

Troque `tempo` por `direcao` para verificar a prioridade dos vizinhos. Sem `--pixels`, o comando mede o desempenho em RAF. A seleção das peças tem uma medição instrumentada própria.

```sh
bancada/camera/carga.sh bancada/camera/medir.mjs \
  --compacta --sequencia --versoes v2=6e572f1,candidata=pr/camera-ladrilhos \
  --pistas cima4 --bolinhas 0 --modos 3d --dpr 1 --queda 0 --roteiros pan,zoom --selecao
```

A [F26](resultados/zoom/README.md) reaproveita essas poses para medir a geração de ladrilhos no zoom e comparar os recortes da rampa.

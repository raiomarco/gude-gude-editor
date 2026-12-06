# F62 · Ganho em software com divergência de imagem

O prefixo opaco reduziu o tempo do movimento até o Canvas entre **12,0% e 22,0%** em software. O estado e a física coincidiram com a v2.7, e o RGBA divergiu nos dois backends. O código experimental ficou nos commits do spike. A frente encerra sem candidata para `fix/otimizado-arrasto-camada`.

A referência de estado, imagem e física é a v2.7 `0741412`. A base de desempenho é a `otimizado-2.7` `6e8594b`. Os ensaios rodam no surge em 06/12/2026.

## Ordem de pintura na v2.7

O `pointermove` aplica movimento, giro e ajuste do ímã e marca a montagem como pendente. O RAF atualiza WASD e zoom, monta a pista, valida o campo e refaz as setas antes de decidir se pinta. Ao soltar, `pointerup` monta a versão completa da pista, reabre os encontros e atualiza o histórico e o painel. A análise rápida abre encontros quando o último custo está abaixo de 8 ms e recompõe choques no ar no máximo a cada 120 ms. Esses intervalos influenciam a imagem. Os números de linha da tabela são os de `git show 0741412:editor.js`.

| Ordem | O que é pintado | O que pode mudar entre quadros |
| --- | --- | --- |
| 1 · 2926–2952 | Terreno opaco, grade, escurecimento fora do campo e borda tracejada | Estáticos com tema, campo, tamanho, DPR e câmera fixos. A grade também herda do Canvas as pontas e junções do traço. |
| 2 · 2953–2960 | Piso inteiro, com preenchimento e contorno de 24 unidades sobre o mesmo `Path2D` | Geometria da peça movida e das peças ajustadas pelo ímã ou com nova largura de entrada. O caminho reúne os pisos na ordem da montagem, com orientação normalizada. |
| 3 · 2961–2981 | Destaque roxo da seleção, vermelho dos cruzamentos, vermelho de fora do campo sem repetir cruzados e roxo fraco do hover fora da seleção | Forma, escolha, hover e análise. Peças paradas podem ganhar ou perder a tinta vermelha. |
| 4 · 2982–2992 | Turbos, com preenchimento e setas animadas | Geometria da peça e tempo, mesmo com o turbo parado. |
| 5 · 2993–2994 | Obstáculos preenchidos um a um, paredes num único traço arredondado e postes num único preenchimento | Geometria, largura de entrada e recorte de encontros. Paredes de uma peça parada podem ser cortadas ou restauradas. A espessura mínima muda com o zoom. |
| 6 · 2995–3004 | Bumpers, caixas com área tracejada, portais e pás/hub das roletas | Bumpers e caixas parados têm geometria estável. Portais usam as associações da análise, o alvo da junção e ondas temporais. Pás giram pelo tempo. |
| 7 · 3005–3020 | Faixas de voo de todos os canhões. Para cada canhão, eixo tracejado, alvo/cano e projétil animado. Em seguida, funis 3D | Faixa muda com seleção. Geometria e projeção do tiro vêm da peça. Cada projétil anda pelo tempo. Funis parados têm geometria estável. |
| 8 · 3021–3027 | Choque no ar selecionado, indicativo do encaixe duplo, faixas da chegada e porteira | Choque e rótulo dependem da análise e seleção. O encaixe vem do ímã, inclusive ajuste de outra reta. Os terminais seguem suas respectivas peças. |
| 9 · 3028–3045 | Conexões na ordem de blocos, entradas e saídas. Pontas soltas têm traço e triângulo. Juntas ganham ponto só na saída | Posição, direção e largura da ponta, ocupação das duas peças e zoom. Outra peça pode passar de solta a ligada. |
| 10 · 3046–3061 | Sentido da Pista, com dois traços do mesmo caminho, contorno preto seguido de amarelo | Análise da direção e prioridade das zonas, opção do editor e amostragem pelo zoom. |
| 11 · 3062–3129 | Caixa tracejada da seleção, alças, alvo da alça de ponta e etiqueta ativa | Formas e parâmetros, seleção, zoom, ponteiro e modo de arrasto. |
| 12 · 3131–3139 | Juntas clicáveis e botões, números dos portais, checkpoints/lixeira/bandeira móvel, retângulo de seleção | Botões e os X das juntas somem durante o arrasto de peça e voltam na soltura. Números e bandeiras são projetados em pixels da tela. Um checkpoint está preso à transformação da sua peça. O retângulo só pinta no modo de seleção por área. |

Ao desenhar diretamente, piso e paredes usam os caminhos completos. A v2.7 também tenta reutilizar os bitmaps já existentes de piso e paredes, cada um na sua posição na pilha. Eles entram depois de 150 ms com a mesma pista e quando ambos os eixos da camada cabem em 2.048 px na escala escolhida. Os movimentos reiniciam a espera. Uma pausa ainda com o ponteiro abaixado pode voltar a usar o cache existente quando a camada cabe. A ordem das miniaturas, do Testar e dos elementos DOM segue outros fluxos.

A peça movida, portanto, aparece em várias etapas. O piso de uma peça parada pode mudar com a largura herdada, e a sua parede pode mudar quando o vizinho abre um encontro. Mesmo com posição fixa, um canhão, portal, turbo ou roleta pode gerar pixels novos pelo tempo.

## Desenhos avaliados

1. **Fundo opaco com piso e recorte.** Testado primeiro. O segundo Canvas recebe fundo, campo, grade e piso na resolução física da janela. A montagem reaproveita as referências dos polígonos parados. Para os polígonos alterados, o cache refez a união das caixas antiga e nova, com margem para o traço e o antialiasing. O recorte usa pixels inteiros e conserva o `Path2D` completo. O Canvas principal recebe a cópia 1:1 e desenha as etapas seguintes na ordem original. Câmera, zoom, DPR, tamanho, tema ou campo criam outro prefixo. A soltura e o uso das camadas de origem voltam à pintura normal. O primeiro teste (`df324a0`) também encontrou a diferença entre traço com ponta padrão no Canvas novo e ponta redonda herdada na grade. A variante `13fcd61` copiou as pontas e junções. A variante `46d50a9` expandiu a caixa até conter por inteiro os contornos que a cruzavam.
2. **Recorte no Canvas principal.** O protótipo `c48b089` conserva o quadro anterior e repete a sequência inteira só dentro da região suja. Primeiro limita a elegibilidade ao movimento de uma reta sem efeitos animados ou outros elementos que o cálculo de invalidade não cobre. A caixa inclui pisos, paredes, conexões, destaques e alças antigas e novas. Há pintura completa na entrada, na soltura, ao mudar a projeção e quando a região passa de metade do quadro. A pista mista com efeitos exerce esse retorno ao desenho completo.
3. **Camadas acima e abaixo, ou ladrilhos.** O ensaio de composição testou a camada transparente acima. A variante por ladrilhos fica como desenho para teste futuro. Cada ladrilho que retenha pixels teria de guardar o resultado opaco da pilha inteira para aquela área, sob a mesma transformação e na ordem original, e ser invalidado por toda geometria e sobreposição que o afete. Um ladrilho transparente com o lado de cima achatado tem o mesmo problema de composição. Ladrilhos inteiros também exigem testar as bordas com o raster de cada perfil.

Em precisão ideal, a operação `source-over` em cores pré-multiplicadas combina `Cfonte + Cdestino × (1 − αfonte)`, com a mesma regra para alfa. Reagrupar os termos em precisão ideal dá o mesmo resultado. No Canvas, a textura intermediária já contém cor e alfa arredondados. O desenho direto também arredonda sobre o fundo depois de cada operação. A cópia da camada transparente arredonda outro conjunto de valores e o resultado pode mudar até longe de uma borda.

O ensaio produziu 256 pixels opacos, com duas tintas do editor em alfas de 1/17 a 16/17, desenhadas direto ou agrupadas sobre transparência. Em software, **173/256** pixels divergiram, por exemplo `[63, 49, 68, 255]` direto e `[62, 49, 68, 255]` agrupado. Na RTX foram **149/256**, com exemplo `[52, 49, 69, 255]` direto e `[51, 49, 69, 255]` agrupado. A cópia 1:1 do resultado já opaco coincidiu em 256/256 no ensaio nos dois perfis.

## Como as provas e a fita funcionam

O roteiro parte das revisões locais da F61, F56, F50 e F49. O Chromium 159.0.8154.6 usa viewport de 1.280 × 720 em X11 no Xvfb. O CDP confirma Canvas 2D e rasterização em software, ou ambos acelerados na RTX 4090 Laptop com ANGLE Vulkan e driver 620.70.6. Em software, o navegador fica nas CPUs 20–27. Na RTX, fica nas CPUs 4–11. Node 26.13.1 e Xvfb usam a CPU 28, e cada escopo do navegador tem teto de 4 GiB. As unidades registram a carga com PID e retiram a linha ao sair.

A matriz usa o limite público de 200 peças. Captura cada quadro antes do gesto, no início, durante os movimentos e ao soltar. Sete pistas cobrem retas de longe, mista de perto com setas, recorte de paredes, choque de canhão, limite do campo, largura herdada e sobreposição. O caso `mista-camera` acrescenta roda de zoom e WASD durante o mesmo arrasto. O caso `retas-camera` faz a mesma extensão na pista sem as peças animadas. O relógio de quadro é determinístico e o custo interno dos encontros é fixado em 2 ms e 9 ms, nos DPRs 1 e 2.

O comparador usa `assert.deepEqual` em modo estrito no estado, incluindo análise, avisos, erros, rascunho, código, câmera, seleção e texto de interface. O RGBA bruto vem de uma cópia 1:1 para um Canvas de leitura, evitando forçar o Canvas original a trocar de backend por leituras repetidas. O controle A/A abre duas cópias isoladas da v2.7. Para a física o ensaio solta a peça, clica em **Testar** e em **Largar**, e confere as 200 bolinhas do passo 0 ao 360, incluindo posição, velocidade, rotação e assinatura.

A fita de desempenho compara três iframes, duas cópias de `6e8594b` e a candidata. Alterna a ordem a cada movimento e usa cinco rodadas de três replays, com mediana de cada posição por rodada. As retas são vistas de longe, e a mista de perto, com Sentido da Pista na configuração padrão, desligado. O perfil B emula CPU 4×, C emula 6× e a RTX usa CPU 1×. O renderizador da fita fica fixado na CPU 20 ou 4, respectivamente. O relógio interno está fixo e a métrica usa o cronômetro real do despacho até a leitura de um pixel, que sincroniza o Canvas. O controle é a média de A1/A2 por posição. A coluna de ganho usa a mediana dos cinco ganhos pareados, e A/A traz o maior desvio mediano observado nas cinco rodadas.

## O que quebrou a paridade

O primeiro prefixo (`df324a0`) divergiu em 16/20 quadros nas retas de longe, em software, DPR 1 e custo de 2 ms. No primeiro movimento, a cópia apresentou 1.048 pixels diferentes, distribuídos até as bordas do quadro. Herdar as pontas e junções da grade (`13fcd61`) reduziu a diferença a 1/20 nesse cenário. Na mista, as duas versões divergiram nos mesmos 15/20. Um dos quadros com recorte da mista diferiu em 38 pixels, com erro máximo de uma unidade por canal, mesmo com a mesma análise e o caminho de piso completo.

O prefixo com expansão de contornos (`46d50a9`) coincidiu em 20/20 nas retas longe, com recorte efetivo em quatro quadros da sonda. Na mista divergiu em 15/20, com recorte efetivo nos mesmos 15. Nas retas com câmera e zoom durante o gesto, divergiu em 3/23. O ensaio do recorte no Canvas principal (`c48b089`) divergiu em 4/23 nas retas com câmera e zoom, todos quadros em que a região foi realmente aplicada. Nas retas de longe e na mista com setas deu 20/20, com pintura completa em todos os quadros. [Sondas e exemplos de RGBA](sondas-software.jsonl.gz)

Na RTX, o prefixo `13fcd61` divergiu já no primeiro movimento, quando o segundo Canvas ainda recebia a pintura de todo o prefixo. Isso isola uma diferença da rota com Canvas intermediário antes de qualquer recorte nessa tomada. Os controles A/A e `6e8594b` coincidiram com a v2.7 em todos os quadros de cada configuração. [Matriz RTX](paridade-rtx.jsonl.gz)

| Backend, DPR e custo interno | Prefixo `13fcd61` | Canvas principal `cf63061` | A/A e `6e8594b`, cada |
| --- | ---: | ---: | ---: |
| Software · 1 · 2 ms | 60/186 | 25/186 | 0/186 |
| Software · 1 · 9 ms | 60/186 | 27/186 | 0/186 |
| Software · 2 · 2 ms | 82/186 | 21/186 | 0/186 |
| Software · 2 · 9 ms | 82/186 | 21/186 | 0/186 |
| RTX · 1 · 2 ms | 130/163 | — | 0/163 |
| RTX · 1 · 9 ms | 130/163 | — | 0/163 |
| RTX · 2 · 2 ms | 130/163 | — | 0/163 |
| RTX · 2 · 9 ms | 130/163 | — | 0/163 |

A tabela conta quadros com RGBA diferente. O prefixo divergiu em **284/744** quadros em software e **520/652** na RTX. A variante no Canvas principal divergiu em **94/744** em software, todos com recorte ativo. A versão no Canvas principal e a expansão de contornos foram avaliadas em software. O estado passou em todos os quadros comparados. [Matriz software](paridade-software.jsonl.gz)

A física passou em todas as comparações que rodaram o Testar. Foram 361 estados de 200 bolinhas por ensaio, com assinatura final `9a30f086` e SHA-256 `458291094942800393f869843413a4d686c959b7f113de4c7db983f0279b096e` nos dois backends.

## Ganho do prefixo opaco `13fcd61`

| Perfil e pista | Evento → Canvas | Ganho pareado · A/A · pares melhores | Callback síncrono · A/A |
| --- | ---: | ---: | ---: |
| B · retas | 53,18 → 40,90 ms | **22,0%** · 10,0% · 5/5 | −0,9% · 14,3% |
| B · mista | 82,28 → 69,45 ms | **13,3%** · 7,8% · 5/5 | −14,9% · 9,9% |
| C · retas | 68,65 → 55,70 ms | **19,3%** · 7,0% · 5/5 | −5,0% · 14,5% |
| C · mista | 122,40 → 106,05 ms | **12,0%** · 7,3% · 5/5 | −11,7% · 9,5% |
| RTX · retas | 4,75 → 4,30 ms | −1,2% · 13,8% · 1/5 | −1,0% · 15,2% |
| RTX · mista | 10,90 → 11,05 ms | −1,3% · 9,5% · 2/5 | +1,2% · 12,1% |

O ganho pareado passou do A/A nas quatro séries em software. Na RTX, as diferenças ficaram dentro do A/A. As medianas absolutas e os ganhos pareados resumem os mesmos replays de formas diferentes. Na RTX com retas, a razão das medianas dá um sinal diferente do ganho pareado. O load1 registrado nas tomadas variou de 12,3 a 24,6. [Dados dos cinco pares e A/A](pares.jsonl.gz)

Na mista B, a mediana da leitura que sincroniza o Canvas caiu de 37,88 para 21,45 ms. O callback síncrono subiu de 42,02 para 46,20 ms. Isso localiza o ganho medido entre o fim do callback e a leitura, na fita. O recorte no Canvas principal e a expansão de contornos ficaram como sondas de imagem.

## Reprodução

Os scripts usam apenas objetos Git locais. Cada chamada de matriz inicia a comparação com a v2.7. O código de saída 2 indica que a matriz terminou com divergências registradas. Rode uma unidade de cada vez. As variáveis `F62_DPRS`, `F62_CUSTOS` e `F42_CASOS` permitem repetir um subconjunto. `F62_PIXELS=1` inclui a extensão e exemplos das diferenças de RGBA em quadros selecionados.

```bash
export F42_TEMP=$(mktemp -d /tmp/gude-f62.XXXXXX)
roteiro="$PWD/bancada/arrasto-camada"
"$roteiro/preparar.sh"

systemd-run --user --wait --unit=gude-f62-matriz-software --collect --working-directory="$PWD" \
  --setenv="F42_TEMP=$F42_TEMP" "$roteiro/executar.sh" matriz "$F42_TEMP/matriz-software.jsonl" \
  0741412 6e8594b 13fcd61 cf63061

systemd-run --user --wait --unit=gude-f62-matriz-rtx --collect --working-directory="$PWD" \
  --setenv="F42_TEMP=$F42_TEMP" --setenv=F62_BACKEND=rtx \
  --setenv=F42_CASOS=longe,mista,recorte,choque,campo,largura,sobreposicao,mista-camera \
  "$roteiro/executar.sh" matriz "$F42_TEMP/matriz-rtx.jsonl" 0741412 6e8594b 13fcd61

systemd-run --user --wait --unit=gude-f62-fita-software --collect --working-directory="$PWD" \
  --setenv="F42_TEMP=$F42_TEMP" "$roteiro/executar.sh" fita "$F42_TEMP/fita-software.jsonl" 13fcd61

systemd-run --user --wait --unit=gude-f62-fita-rtx --collect --working-directory="$PWD" \
  --setenv="F42_TEMP=$F42_TEMP" --setenv=F62_BACKEND=rtx \
  "$roteiro/executar.sh" fita "$F42_TEMP/fita-rtx.jsonl" 13fcd61

python3 -I "$F42_TEMP/resumir.py" "$F42_TEMP/"fita-{software,rtx}.jsonl
```

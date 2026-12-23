# F150: soltar as imagens prontas e as telas escondidas

**Estado: escrito e não testado.** Só rodaram a conta (`conta.mjs`, 1 s), o `node --check`, a montagem das árvores e dos mutantes, a carga dos módulos no DOM de mentira e o `merge-tree`. Nenhuma prova e nenhuma medida.

**O que a conta diz:** só as imagens prontas (o que a A36 apontou) **não chegam a 20 MB** em cima1 e cima3 a 1280 × 800: o maior valor é 13,9 MB. O resultado só passa de 20 MB somando as duas telas escondidas, que a A36 não contou. No caso comum em DPR 1 passa raspando e só no início (20,7 e 22,1 MB); durante o Testar e na volta fica entre 6,6 e 14,1 MB. **A chance de arquivar é real.**

- Código: `v297/solta-imagens`, sobre a v2.97 (`d0b95eca`), +15/−1 em `editor.js` e `externo.js`.
- MB = 1.000.000 bytes. Linhas citadas: v2.97.

## 1. O que fica guardado

### Fica, e não volta a ser usado

| Canvas | Quem cria e quem segura | Tamanho | Quando a v2.97 solta |
|---|---|---|---|
| 2 imagens prontas do editor (chão e paredes) | `editor.js:3153-3176`; seguras por `feita`, em `camadasDoEditor` (`3177`) | (caixa + 120 px) × escala, cada lado até 2048; escala = potência de 2 logo acima de zoom × DPR; × 4 bytes × 2 | só quando outra imagem é feita (`3172`). Se a pista seguinte não couber, ficam |
| 2 imagens prontas do Testar 2D | a mesma fábrica, em `camadasDoTeste` (`externo.js:584`) | igual, com o zoom do Testar | igual; `sairDoTeste` (`299-313`) não mexe nelas |
| Tela do editor, `#ed-tela` | `index.html:948`; tamanho em `editor.js:1463-1467` | janela × DPR² × 4 | nunca. Se a janela mudar com ela escondida, vira 1 × 1 |
| Tela do Testar, `#teste-tela` | `index.html:1047`; tamanho em `externo.js:368-372` | janela × DPR² × 4 | nunca |

Por que não voltam:
- **Editor durante o Testar:** `testar()` chama `reanalisar()`, que troca `analise` (`editor.js:480`, `642`). A imagem antiga é comparada por identidade (`3163`) e nunca mais serve. Vale também com o `pr/reuso-editor`, que cria um objeto `analise` novo a cada vez.
- **Testar depois da volta:** `teste.pista` é outra a cada abertura (`externo.js:203-207`); no `pr/reuso-editor` a identidade é `teste.def`, também nova.
- **Telas:** quem volta chama `ajustarTela()` antes de desenhar (`editor.js:298`, `490`; `externo.js:218`), e mudar a largura limpa o canvas.

### Fica, mas é reaproveitado ou pequeno (não mexi)

| Canvas | Onde | Tamanho |
|---|---|---|
| Miniaturas da biblioteca | `editor.js:2621`, `2636` | 90 × 66 × DPR² × 4: até 21 peças, 0,5 MB em DPR 1 e 2 MB em DPR 2 |
| Miniaturas dos 8 temas | `editor.js:557`, `577` | altura 92 px; largura não calculada |
| Listras do choque; adesivos e brilho das bolinhas | `editor.js:840`; `bolinhas.js:21-94` | 16 × 16; 128 × 128 e parecidos |
| Camadas da sombra da rampa (3D) | `desenho.js:95`, `185` | do tamanho do ladrilho, 520 × 520: 3 × 1,1 MB |
| Arte externa | `arte.js:44`, `135`, `180` | só se houver imagem na pasta de arte |

### O que a v2.97 já solta

- **Desenho 3D:** `sairDoTeste` larga `teste.desenho` (`externo.js:310`), e o coletor do navegador recolhe **quando quiser**. O `liberarDesenho` (`desenho.js:789`), que zera na hora, existe, mas o editor público não o chama. Conta: só as duas sombras são 61 MB na cima1 e 72 MB na cima3; os ladrilhos somam até 104 MB (96 × 520² × 4). **Pode ser a maior fatia, e só a medida diz por quanto tempo fica** (passo 4). Não entrou na candidata porque o pedido é o 2D e porque a F130 mostrou que mexer na memória da placa muda o raster do 3D na RTX.
- **Imagem pronta anterior** da mesma fábrica, ao fazer outra (`editor.js:3172`).
- **Placa caiu:** as fábricas são trocadas (`editor.js:3182`, `externo.js:360`), sem zerar.

### Outra sobra, fora da candidata

Editar de perto deixa viva a imagem da pista anterior até o zoom afastar. O teto é o de uma fábrica. Soltar ali mexeria no caminho de cada quadro.

## 2. A conta

`node bancada/f150/conta.mjs <árvore da v2.97>`. Em MB, **imagens prontas + telas**:

| Tela | Pista | DPR | Editor | Testar | Uma tela | Testando | Voltou | Início |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 1280 × 800 | cima1 | 1 | 454×691 = 2,5 | 908×1381 = 10,0 | 4,1 | 2,5+4,1 = **6,6** | 10,0+4,1 = **14,1** | 12,5+8,2 = **20,7** |
| | cima1 | 2 | 908×1381 = 10,0 | não cabe | 16,4 | 10,0+16,4 = **26,4** | 0+16,4 = **16,4** | 10,0+32,8 = **42,8** |
| | cima3 | 1 | 1190×729 = 6,9 | 1190×729 = 6,9 | 4,1 | 6,9+4,1 = **11,0** | 6,9+4,1 = **11,0** | 13,9+8,2 = **22,1** |
| | cima3 | 2 | não cabe | não cabe | 16,4 | **16,4** | **16,4** | **32,8** |
| | Tudo Caro | 1 | 998×808 = 6,5 | 998×808 = 6,5 | 4,1 | **10,5** | **10,5** | 12,9+8,2 = **21,1** |
| | Tudo Caro | 2 | 1996×1615 = 25,8 | 1996×1615 = 25,8 | 16,4 | 25,8+16,4 = **42,2** | **42,2** | 51,6+32,8 = **84,3** |
| 390 × 844 | cima1 | 2 | 10,0 | 10,0 | 5,3 | **15,3** | **15,3** | **30,6** |
| | cima3 | 2 | 6,9 | 6,9 | 5,3 | **12,2** | **12,2** | **24,4** |
| | Tudo Caro | 2 | 25,8 | 6,5 | 5,3 | **31,1** | **11,7** | **42,8** |

Passo a passo, cima1 em DPR 1: caixa 3510 × 5400; com a margem de 60 px de cada lado, 3630 × 5520. No Testar o zoom é (800 − 66) ÷ (altura do chão + 200) = 0,131; a potência de 2 acima é 0,25; 3630 × 0,25 = 908 e 5520 × 0,25 = 1380 (1381, porque a caixa não é inteira). 908 × 1381 × 4 × 2 = 10,0 MB.

Pior caso da conta com zoom livre, nas duas fábricas: 20,1 MB na cima1, 13,9 na cima3 e 51,6 na Tudo Caro. Os 67 MB da A36 pedem uma pista quase quadrada que encoste em 2048 × 2048.

**É conta:** caixas (saem do `montarPista` real), escalas, tamanhos e o limite de 2048.
**É hipótese:** a altura das barras (70 e 564 no editor, 56 no Testar; o celular é chute), que decide o zoom. A cima1 no Testar está perto do degrau: zoom 0,131 contra 0,125, e abaixo dele os 10,0 MB viram 2,5. Também é hipótese que o Chrome gaste 4 bytes por pixel, sem segunda cópia, e que a tela escondida continue com a memória.

## 3. Preparar (em sequência, uns 10 s)

Na raiz da `aud/f150`, depois de `git fetch origin`:

```bash
A=/tmp/f150-arvores; S=bancada/f150/dados
bash bancada/f150/arvores.sh $A        # sai com erro se a mescla com os dois PRs conflitar
node bancada/f150/mutantes.mjs $A      # 7 erros plantados
mkdir -p $S
```

## 4. Medida que decide (PRIMEIRO; navegador, a liderança marca)

Precisa de `PLAYWRIGHT_CORE` e do Chrome, como na F142. Uma por vez: disputa a placa. Cada comando faz 4 tomadas, na ordem A B B A, com 8 leituras cada.

```bash
node bancada/f150/memoria.mjs $A/v297 $A/candidata cima1 1 gpu | tee $S/mem-gpu-cima1-1.jsonl
node bancada/f150/memoria.mjs $A/v297 $A/candidata cima3 1 gpu | tee $S/mem-gpu-cima3-1.jsonl
node bancada/f150/memoria.mjs $A/v297 $A/candidata cima1 1 software | tee $S/mem-sw-cima1-1.jsonl
node bancada/f150/memoria.mjs $A/v297 $A/candidata cima3 1 software | tee $S/mem-sw-cima3-1.jsonl
node bancada/f150/resumo.mjs $S/mem-*.jsonl
```

**Regra, escrita antes da medida:** caso comum = cima1 e cima3, 1280 × 800, DPR 1. Vale o melhor momento de cada pista, no número do Chrome (não na conta), e as duas têm de chegar a 20 MB. Menos que isso: **ARQUIVAR** e parar aqui. O `resumo.mjs` imprime a decisão.

- A escolha do «melhor momento» é minha, e é a leitura mais favorável. Se a liderança contar só «testando» e «voltou», **a conta já arquiva** em DPR 1.
- Esperado, se a conta estiver certa: 20,7 e 22,1 MB em «4 início». É margem de 1 a 2 MB: diferença menor que a variação entre as tomadas iguais não decide.
- Confira `canvas` em cada linha contra a tabela da seção 2. Tamanho diferente quer dizer barra de outra altura: corrija a conta.
- «processos, residente» é só apoio: varia mais que o efeito.
- Erro «despejo vazio» ou coluna do Chrome zerada: os nomes do memory-infra mudaram. Veja `maiores` e ajuste o filtro do `resumo.mjs`; não decida pela conta.

Só se passar, o resto (uns 2 min cada):

```bash
for p in cima1 cima3 tudo-caro; do node bancada/f150/memoria.mjs $A/v297 $A/candidata $p 2 gpu | tee $S/mem-gpu-$p-2.jsonl; done
node bancada/f150/memoria.mjs $A/v297 $A/candidata tudo-caro 1 gpu | tee $S/mem-gpu-tudo-caro-1.jsonl
node bancada/f150/memoria.mjs $A/v297 $A/candidata tudo-caro 2 software | tee $S/mem-sw-tudo-caro-2.jsonl
node bancada/f150/memoria.mjs $A/v297 $A/candidata cima1 2 gpu celular | tee $S/mem-gpu-celular-cima1-2.jsonl
node bancada/f150/memoria.mjs $A/v297 $A/candidata cima1 1 gpu pc 3d | tee $S/mem-gpu-cima1-3d.jsonl
```

Na última, o que interessa é `canvasAntesDaColetaMB` em «3 voltou»: é o 3D à espera do coletor. A candidata não mexe nisso. Se passar muito dos 20 MB, vale uma tarefa própria com o `liberarDesenho`.

## 5. Prova em Node (até 4 em paralelo; estimativa de 1 min cada)

Saída 0 passa e 1 acusa. Saída 2 é o roteiro que quebrou: conserte o roteiro, não conte como prova.

```bash
node bancada/f150/soltar.mjs $A/v297 $A/candidata
node bancada/f150/soltar.mjs $A/pr-desenho-cache $A/mais-desenho-cache
node bancada/f150/soltar.mjs $A/pr-reuso-editor $A/mais-reuso-editor
```

Esperado: `diferentes:0, falhas:0`. Compara cada quadro da tela visível, a imagem pronta pelo conteúdo e o número de canvas criados (é o que mostra que nada foi redesenhado a mais). São 4 casos, com zoom de ida e volta, dois Testares, edição, recusa, início e placa caída.

### Erros plantados (cada um tem de sair 1)

```bash
node bancada/f150/soltar.mjs $A/v297 $A/M-zera-em-uso          # InvalidStateError ao voltar o zoom
node bancada/f150/soltar.mjs $A/v297 $A/M-redesenha-no-zoom    # `criadas` diferente
node bancada/f150/soltar.mjs $A/v297 $A/M-solta-na-recusa      # editor na tela com 300x150
node bancada/f150/soltar.mjs $A/v297 $A/M-so-esquece           # imagens prontas vivas
node bancada/f150/soltar.mjs $A/v297 $A/M-nao-solta-ao-testar  # ed-tela escondida e grande
node bancada/f150/soltar.mjs $A/v297 $A/M-nao-solta-ao-voltar  # teste-tela escondida e grande
node bancada/f150/soltar.mjs $A/v297 $A/M-nao-solta-no-inicio  # idem, no início
```

Um que saia 0 é defeito da prova. Um que acuse por outro motivo também: confira os `exemplos`.

## 6. Imagem no Chrome (a liderança marca; estimativa de 1 a 2 min cada)

```bash
node bancada/f150/imagem.mjs $A/v297 $A/candidata software 1
node bancada/f150/imagem.mjs $A/v297 $A/candidata gpu 1
node bancada/f150/imagem.mjs $A/v297 $A/candidata gpu 2
node bancada/f150/imagem.mjs $A/v297 $A/v297 gpu 1                 # controle: a base contra ela mesma, tem de dar 0
node bancada/f150/imagem.mjs $A/v297 $A/M-zera-em-uso software 1   # tem de sair diferente de 0
```

Esperado: 272 imagens por lado, `diferentes:0`. Se o controle da base der diferença na placa, vale a regra da F114/F115 (conjunto de hashes da base), não «zero diferenças».
À mão: derrubar a placa (`chrome://gpucrash`) com o Testar aberto e, noutra vez, no início; a pista, os canhões e as miniaturas têm de voltar.

## 7. Física

`fisica.js` e `blocos.js` não mudam. `node bancada/conferir.mjs`, 57/57, por último.

## Mescla (medido com `merge-tree`)

Limpa com `pr/desenho-cache`, `pr/reuso-editor` e os outros PRs que mesclam com a v2.97: 31 branches ao todo. Só `pr/turbos-simples` (reprovada na F70) passa a conflitar, na linha de import do `externo.js`. As outras 19 que conflitam já conflitavam com a v2.97.

## Os três pontos mais frágeis

1. **O ganho.** Depende das telas escondidas, que a A36 não contou, e passa por 1 a 2 MB no caso comum. O Chrome pode já devolver a memória de um canvas com `display: none`, e aí sobram só as imagens prontas, abaixo de 20 MB.
2. **Encolher a tela para 300 × 150.** É o tamanho de antes da primeira abertura, escolhido para o canvas continuar na placa e ainda receber `contextrestored`: é o do Testar que refaz os desenhos guardados. Num canvas minúsculo isso podia falhar. Não conferi no Chrome.
3. **A prova em Node é de mentira onde importa:** compara comandos, não pixels, e nunca rodou. O custo de realocar a tela inteira na volta também não foi medido; se aparecer engasgo ao voltar do Testar, é daí.

## Duração da fase 2

- Só a decisão (seções 3 e 4, primeiros comandos): **uns 8 min**.
- Tudo, se passar: **uns 40 min** com 4 vagas, sendo uns 30 no navegador, em série.

É conta, não medida: por leitura, 1,2 s de espera mais o despejo; 8 leituras × 4 tomadas dá de 1 a 2 min por comando de memória. O tempo da prova em Node é palpite a partir da F148.

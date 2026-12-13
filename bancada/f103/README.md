# F103 e F102 · Câmera e reentrada do Testar na v2.95

**Produto** [71a4b5fb18718de7677e218cec557b4a0b899b7e](https://github.com/raiomarco/gude-gude-editor/commit/71a4b5fb18718de7677e218cec557b4a0b899b7e), filho direto de `c12d046` no fork. A correção da A18 altera só `externo.js` (+10/−2). [Diff acumulado](evidencias/diff-stat.txt) contra a v2.95 `b340a53` de +61/−13 em três arquivos. A auditoria parte de `18f93ac` e reutiliza os [roteiros da F101](https://github.com/raiomarco/gude-gude-editor/tree/2f9bef6/bancada/f101).

O pedido de enquadramento agora dura até a montagem ou a falha da tentativa vigente. Recomeçar durante o download herda o pedido. Se a abertura falha, Recomeçar pelo aviso preserva a câmera da pista toda. Uma tentativa antiga que falha depois de outra abertura não limpa o pedido atual.

As 41 etapas terminaram com código zero na última execução. Os 10.304 quadros da matriz e os 45 quadros dirigidos coincidiram com a base. Não houve variantes no A/A da matriz. A reentrada superou o A/A nas duas pistas. Veja os tempos e a memória na seção F102 e a [leitura das duas pontas no fork antes deste relatório](evidencias/readback.tsv).

## Provas dirigidas

| Prova | Resultado contra a v2.95 |
|---|---|
| [Física](evidencias/fisica.log) | `conferir.mjs` com 44/44 casos e 6/6 sondas da v2.95 |
| [Checkpoints](evidencias/checkpoint.log) | 6/6, três em Cima4 (Maratona) e três em Tudo Caro. Posições, ordem e 300 passos de 30 bolinhas iguais por `Object.is` |
| [A17](evidencias/a17.log) | 21/21 quadros em sete posições na RTX. Mesmo enquadramento, zoom e RGBA, inclusive após a roda e no 3D. Duas montagens na base e uma na candidata ao recomeçar durante o download |
| A18 em [RTX](evidencias/a18-rtx.log) e [SwiftShader](evidencias/a18-software.log) | 24/24 quadros após falha na carga ou na criação do mundo. Dois DPRs, oito tentativas recuperadas com um mundo cada. A versão anterior divergiu no primeiro quadro dos oito casos |
| [Carga fria](evidencias/fria.log) | 12 tomadas. Sair durante o download evita iniciar o Rapier. Reentrar durante o download cria um mundo. Sair durante a instanciação evita montagem tardia |
| Superfícies | [RTX 1](evidencias/superficies-rtx-1.log), [RTX 2](evidencias/superficies-rtx-2.log), [software 1](evidencias/superficies-software-1.log) e [software 2](evidencias/superficies-software-2.log) passaram |
| Reentrada rápida | 12 tomadas, dois callbacks por quadro na base e um na candidata |

A [injeção de falha](roteiros/falhas.py) roda só no código servido pela bancada. Na reta com checkpoint em (2900, 0), lança uma vez ao chamar o init do Rapier ou imediatamente antes de criar a simulação. Verifica o aviso visível e a ausência de mundo, clica no botão Recomeçar do aviso, captura a primeira pintura, aplica zoom e recomeça, depois troca para 3D. Compara duas tomadas da base, a F101 e a correção. A câmera efetiva na primeira pintura foi X 1.359 e zoom 0,256301 na base e em `71a4b5f`. A F101 saltou para X 2.849,6 e zoom 0,547661. A17 exige este último enquadramento durante a carga.

## Matriz de imagem

[Chromium 159.0.8154.6 em Xvfb](evidencias/gpu.log), janela com ANGLE NVIDIA Vulkan e RTX 4090 Laptop, Canvas e raster acelerados. O braço SwiftShader usa Canvas e raster em software. Cada linha cobre os dois rasters, DPR 1 e 2, custos fixos de 2 e 9 ms, síncrono e Worker. A base é a v2.95 sem Worker. O braço síncrono testa o produto. Como na F101, o braço Worker é uma prova de compatibilidade com a [adaptação](roteiros/fixture.py) do motor `6ff4580` na bancada. O produto entregue não incorpora o Worker.

| Prova | RTX | SwiftShader | Total |
|---|---:|---:|---:|
| Fluxo real | 512 | 512 | 1.024 |
| R5 | 3.136 | 3.136 | 6.272 |
| Seis cortes | 1.504 | 1.504 | 3.008 |
| **Total** | **5.152** | **5.152** | **10.304** |

O fluxo passa pelos botões reais, carga suspensa, zoom, saídas, reentradas e vencimento do aviso. A R5 preserva o intervalo de 200 ms nas cenas F52 da RTX. Os seis cortes em Maratona e Tudo Caro alternam três acompanhando a bolinha e três com a câmera junto ao piso. O verificador exige a câmera efetiva e o estado iguais, e o SHA-256 do RGBA presente nos controles da base no mesmo quadro. A17 e A18 são adicionais ao total da matriz.

[Verificação](evidencias/verificacao.json) e [etapas](evidencias/etapas.tsv). A primeira execução da física terminou as 50 comparações, mas uma edição do script de carga em execução causou código 127 ao sair ([saída](evidencias/primeira-fisica.log), [erro](evidencias/primeira-fisica.err)). A repetição completa terminou com código zero e é a usada no resultado.

## F102 · Reentrada

A reentrada ficou mais lenta nas duas pistas pelo critério da F101. A diferença das medianas superou a maior diferença entre tomadas da própria base. Na Maratona a ordem e a carga limitam a interpretação. O par BA favoreceu a candidata em 89 ms, e a carga subiu antes de B nos dois pares AB mais lentos. Na Longa os três pares pioraram. A bancada mostra onde o tempo foi gasto. Ela não isola uma relação causal com a liberação de recursos. Nenhuma alteração adicional foi feita no produto.

A é a v2.95 e B é a correção sobre a F101. Cada par começou após verificar `load1 < 10` e obter a vaga da bancada. [Janelas](evidencias/janelas.tsv) registra horário de Brasília, par, carga e ocupação antes da reserva (1 indica outra unidade pesada do GUDE). A leitura no início de cada lado é posterior à abertura do navegador. A carga variou dentro de cada par. Todos os pares são da mesma máquina, no Chromium com janela, RTX, 1280 × 720 e DPR 1. Cada lado abre um Chromium novo e faz 30 ciclos, totalizando 360. A mediana do clique ao fim do primeiro quadro 3D usa os ciclos 2 a 30. O ciclo frio fica fora.

| Pista e par | Ordem | Carga ao reservar | Carga A | Carga B | A (s) | B (s) | B − A (s) |
|---|---|---:|---:|---:|---:|---:|---:|
| [Maratona 1](evidencias/memoria-maratona-1.log) | AB | 9,53 | 9,25 | 19,28 | 4,3529 | 5,7787 | +1,4258 |
| [Maratona 2](evidencias/memoria-maratona-2.log) | BA | 6,82 | 5,44 | 6,43 | 3,3384 | 3,2498 | −0,0886 |
| [Maratona 3](evidencias/memoria-maratona-3.log) | AB | 8,31 | 8,31 | 16,20 | 3,5467 | 5,1115 | +1,5648 |
| [Longa 1](evidencias/memoria-longa-1.log) | AB | 9,90 | 9,75 | 12,64 | 3,2669 | 3,3041 | +0,0372 |
| [Longa 2](evidencias/memoria-longa-2.log) | BA | 6,52 | 16,07 | 9,92 | 3,1045 | 3,4840 | +0,3795 |
| [Longa 3](evidencias/memoria-longa-3.log) | AB | 9,55 | 9,11 | 12,03 | 3,2759 | 3,5256 | +0,2497 |

### Onde a reentrada gasta tempo

Os tempos abaixo são medianas das três tomadas por lado, em ms. O A/A é a amplitude das três medianas da base. As marcas de tempo cercam as chamadas em `aoTestar` e `montarSimulacaoDoTeste`. O quadro vai do início ao retorno do callback, sem medir a apresentação no monitor. A bancada confere a soma das seis partes em cada reentrada. As medianas independentes não são aditivas.

| Trecho | Maratona A | B | A/A | Longa A | B | A/A |
|---|---:|---:|---:|---:|---:|---:|
| Clique até a montagem | 63,8 | 102,1 | 21,5 | 68,3 | 86,7 | 12,7 |
| `montarPista` | 56,6 | 78,1 | 12,4 | 57,6 | 58,7 | 4,8 |
| Entre as chamadas | 1,7 | 2,4 | 0,4 | 3,0 | 3,1 | 0,4 |
| `criarSimulacao` | 3.186,7 | 4.681,1 | 859,5 | 2.841,1 | 3.026,6 | 150,1 |
| Até o callback | 0,4 | 0,4 | 0,0 | 0,4 | 0,3 | 0,1 |
| Primeiro quadro 3D | 175,6 | 254,4 | 33,8 | 272,1 | 300,9 | 21,0 |
| **Total** | **3.546,7** | **5.111,5** | **1.014,5** | **3.266,9** | **3.484,0** | **171,4** |

A regressão medida é de 1.564,8 ms na Maratona e 217,1 ms na Longa. A mediana dos deltas pareados também supera o A/A, com 1.425,8 e 249,7 ms. A amplitude B/B do total é 2.528,9 e 221,5 ms. A hipótese da revisão sobre o custo dominante se confirmou. A fração de cada ciclo em `criarSimulacao` tem mediana de 91,63% → 91,67% na Maratona e 87,17% → 87,11% na Longa. As funções de montagem e simulação estão intactas. Os dois trechos com maior aumento absoluto foram a simulação (+1.494,4 e +185,5 ms) e o primeiro quadro (+78,8 e +28,8 ms).

### Memória após Voltar

Medição do ciclo 30 após coleta de lixo via CDP. O PSS soma os processos do Chromium. O PSS devolvido é a diferença dentro de cada tomada entre Testar aberto e editor após Voltar. Os pixels de canvas abrangem a página inteira, incluindo o editor. [Dados agregados e valores por tomada](evidencias/memoria.jsonl).

| Medida | Maratona A | B | A/A | Longa A | B | A/A |
|---|---:|---:|---:|---:|---:|---:|
| Heap JS (MiB) | 50,92 | 17,11 | 0,48 | 44,63 | 20,19 | 0,24 |
| PSS fora (MiB) | 644,07 | 422,84 | 12,95 | 455,04 | 375,18 | 204,83 |
| PSS devolvido (MiB) | 9,88 | 84,01 | 4,44 | 6,32 | 50,14 | 0,51 |
| Canvas (pixels) | 28.667.563 | 5.085.616 | 112 | 24.535.861 | 2.561.044 | 0 |
| Sombras (pixels) | 18.002.142 | 0 | 0 | 18.003.032 | 0 | 0 |

A redução do heap e o aumento do PSS devolvido excedem o A/A nas duas pistas. A queda do PSS total após sair excede o A/A na Maratona. Na Longa a diferença fica dentro do A/A e muda de sinal no terceiro par.

## Como reproduzir

No surge, em um checkout do fork com o histórico da bancada e as revisões citadas, execute a partir de `bancada/f103`. Use uma pasta nova. A publicação automática fica desligada por padrão. A etapa de memória aguarda uma janela antes de cada par, por até três horas no conjunto. A trava de carga serializa a execução das duas séries. Na rodada original as duas unidades disputaram a mesma vaga, com intervalo adicional entre cenas para aproveitar as janelas.

```bash
t=$(mktemp -d /tmp/gude-f103-repetir.XXXXXXXX)
cp -R roteiros "$t/"
cd "$(git rev-parse --show-toplevel)"
bash "$t/roteiros/preparar.sh" "$t"
systemd-run --user --unit=gude-f103-repetir --collect --working-directory="$PWD" \
  /usr/bin/bash "$t/roteiros/rodar.sh" "$t" gpu a18 a17 checkpoint superficies fria fisica fluxo r5 seis-cortes
systemd-run --user --unit=gude-f103-reentrada --collect --working-directory="$PWD" \
  /usr/bin/bash "$t/roteiros/rodar.sh" "$t" memoria
```

Para conferir as evidências publicadas, execute os comandos abaixo nesta pasta. Para uma rodada nova, substitua `evidencias` pelo diretório de saída.

```bash
node roteiros/verificar.mjs evidencias
python3 -I roteiros/memoria.py evidencias fria
python3 -I roteiros/memoria.py evidencias resumo
```

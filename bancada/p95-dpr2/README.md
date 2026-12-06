# F53 · A piora do p95 em DPR 2 sem queda não se repetiu

Na Maratona 3D com 1.000 bolinhas sem queda, o p95 em janela RTX foi de **50,0 ms na v2.7** e **33,4 ms na otimizada com imagem idêntica**. A diferença pareada foi de **−19,8%**, dentro do **A/A de 66,4%**. A otimizada teve p95 maior em uma rodada e menor em três, com um empate. O sinal de piora da [F51](../oficial-imagem/README.md) ficou inconclusivo nesta rechecagem.

A série de 06/12/2026 começou às **00h03min48s** e terminou às **00h37min05s**, horário de Brasília. A linha da F52 já tinha saído da fila quando a F53 reservou a RTX. Nos cinco minutos anteriores, o load1 ficou entre **7,40 e 14,77**, com mediana de **10,05**. Durante a coleta, as 398 amostras a cada cinco segundos ficaram entre **5,55 e 18,61**, com mediana de **9,60**. Em 51 amostras, o load1 atingiu ou passou de 15. A unidade terminou com sucesso, com **80 tomadas válidas**, de **20,002 a 20,135 s** e **234 a 1.165 quadros** cada. [Amostras, cargas e resumo](evidencias.tar.gz)

## Maratona 3D em janela RTX

Cada célula traz **p95 do intervalo em ms / média do intervalo em ms / FPS**. As versões são v2.7 `0741412`, otimizado-2.7 `c346370` e otimizado-2.7-antes-imagem `96ccda2`.

| Cenário | v2.7 | Otimizado | Antes da correção de imagem |
|---|---:|---:|---:|
| DPR 1 · sem queda | 33,4 / 23,0 / 44,8 | 33,4 / 25,5 / 39,2 | 33,4 / 22,3 / 44,8 |
| DPR 2 · sem queda | 50,0 / 29,2 / 36,8 | 33,4 / 22,5 / 44,5 | 33,4 / 23,1 / 43,2 |
| DPR 1 · com queda | 141,7 / 57,8 / 18,7 | 133,3 / 43,8 / 22,8 | 66,7 / 30,5 / 32,7 |
| DPR 2 · com queda | 100,0 / 38,3 / 26,1 | 116,6 / 44,1 / 22,7 | 66,6 / 26,6 / 37,5 |

Diferenças percentuais pareadas da otimizada `c346370` contra a v2.7. Valores positivos indicam aumento da métrica.

| Cenário | Δ p95 | A/A p95 | Δ média | A/A média | Δ FPS | A/A FPS |
|---|---:|---:|---:|---:|---:|---:|
| DPR 1 · sem queda | 0,0% | 39,8% | +17,8% | 43,0% | −15,5% | 43,0% |
| DPR 2 · sem queda | −19,8% | 66,4% | −14,1% | 53,5% | +11,7% | 53,6% |
| DPR 1 · com queda | +5,8% | 35,4% | −15,7% | 55,2% | +18,1% | 55,0% |
| DPR 2 · com queda | −9,1% | 25,1% | −16,4% | 31,4% | +19,4% | 31,3% |

Com queda em DPR 2, as medianas absolutas do p95 foram de 100,0 para 116,6 ms. A mediana dos deltas das rodadas foi de −9,1%, pois cada delta compara tomadas vizinhas da mesma rodada. As diferenças da otimizada ficaram dentro do A/A nas três métricas dos quatro cenários. A versão anterior à correção teve p95 menor nas cinco rodadas com queda em cada DPR, de **−53,9% em DPR 1** e **−37,5% em DPR 2** contra a v2.7. As divergências de imagem dessa revisão já foram documentadas. [F45 · Diferenças de imagem e desempenho](../prs-corrigidos/README.md)

## O recorte curto também ficou dentro do A/A

Em DPR 2 sem queda, o p95 de cada tomada completa variou assim:

| Rodada | v2.7 A | v2.7 A repetida | Otimizado | Antes da correção de imagem |
|---|---:|---:|---:|---:|
| 1 | 33,3 | 50,0 | 33,4 | 33,4 |
| 2 | 50,0 | 66,7 | 66,6 | 33,4 |
| 3 | 33,4 | 33,4 | 33,4 | 33,4 |
| 4 | 66,6 | 33,4 | 16,8 | 33,3 |
| 5 | 50,1 | 50,0 | 33,4 | 33,4 |

Recortando só os intervalos terminados até **2,2 s após o primeiro quadro** de cada tomada, os p95 medianos foram **66,6 → 66,7 ms**. A piora pareada foi de **25,1%**, dentro do A/A de **99,9%** nesse recorte. As tomadas equivalentes da F51 duraram de 2,2 a 2,3 s, com load1 de 29,76 a 64,99 no início delas. A duração e as condições de carga mudaram juntas entre as séries, então a causa do alerta original segue indeterminada.

A piora acima do A/A era o gatilho para trace, bisseção e correção. A matriz ficou dentro desse limite. A prova de RGBA de `c346370` é a já registrada na F51, nos dois DPRs em RTX e em software. [F51 · Provas de paridade](../oficial-imagem/README.md#imagem-e-física-idênticas-nas-provas)

## O que foi medido

- **Cena.** Maratona (`cima4`), 1.000 bolinhas, modo 3D e câmera mostrando a pista inteira. A montagem e a distribuição inicial são as da F51. Os casos com queda usam a agenda sintética da bancada. Os casos sem queda mantêm a mesma distribuição de bolinhas, com a agenda de cortes desligada. O Testar usa o caminho síncrono com a opção «Continuar devagar».
- **Janela.** O Chromium usa o Xvfb `2800×1800×24` e viewport `1280×720` em pixels CSS, com CDP 1×. Canvas 2D e rasterização acelerados na RTX, verificados por CDP. Chromium nas CPUs 4–11, Node na CPU 2 e navegador em escopo systemd de 4 GiB.
- **Rodadas.** Cinco por cenário. Cada rodada tem quatro contextos novos, com duas cópias de `0741412`, uma de `c346370` e uma de `96ccda2`. A ordem dos cenários e das versões muda entre rodadas. Cada tomada registra pelo menos 20 s depois de soltar a simulação. O arquivo inclui o horário, o load1, os quadros, os passos e os cortes de cada tomada.
- **Métricas.** Os intervalos vêm dos timestamps dos callbacks de `requestAnimationFrame` que efetivamente desenham o Testar. A média usa os intervalos entre o primeiro e o último quadro, o p95 usa a posição de ordem e FPS é o total de quadros dividido pela duração da tomada. A chamada síncrona de desenho também é registrada. Os intervalos de RAF medem a cadência do aplicativo em janela. A apresentação de cada quadro no compositor exigiria outra medida.
- **Comparação.** Para cada métrica, a v2.7 é a mediana das médias de A e A por rodada. As duas versões otimizadas usam a mediana das suas cinco tomadas. A diferença pareada é a mediana dos deltas percentuais contra a média do A/A de cada rodada. O A/A publicado é o maior desvio relativo observado entre as duas v2.7, usando essa mesma média como denominador. Um efeito dentro dessa faixa é inconclusivo nesta bancada.

## Reprodução local

Com os objetos Git locais, Chromium e Playwright Core disponíveis, prepare a bancada:

```bash
pasta_f53=$(mktemp -d /tmp/gude-f53.XXXXXXXX)
roteiro_f53="$PWD/bancada/p95-dpr2"
"$roteiro_f53/executar.sh" preparar "$pasta_f53"
python3 -I "$roteiro_f53/carga.py" acompanhar "$pasta_f53/carga-espera.tsv"
```

Em outro terminal, com os mesmos caminhos, aguarde a F52 sair de `~/liderancas/carga.tsv` e cinco minutos de load1 abaixo de 15. O monitor amostra a cada cinco segundos e imprime um ponto de controle a cada cinco minutos. Depois de três horas, o launcher admite load1 abaixo de 60, com a fila do GUDE livre. O teste de início e o registro de carga são feitos sob o mesmo `flock`.

```bash
systemd-run --user --unit=gude-f53-matriz --collect --wait \
  --working-directory="$PWD" --property="StandardOutput=append:$pasta_f53/janela.jsonl" \
  --setenv=F34_MS=20000 --setenv=F34_PARES=5 \
  "$roteiro_f53/executar.sh" medir "$pasta_f53" matriz

python3 -I "$roteiro_f53/resumir.py" "$pasta_f53/janela.jsonl"
```

Pare o monitor depois da série. `F34_CHROMIUM` e `PLAYWRIGHT_CORE` permitem usar instalações locais diferentes. O navegador fica restrito ao servidor de loopback da bancada.

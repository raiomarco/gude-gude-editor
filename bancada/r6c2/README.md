# R6c-2 · Primeiro quadro com porteira na Maratona

A R6c registrou a variante `6d60dedf…` em `5299be8` e `0f05a1db…` em 302 tomadas de `b340a53`. O caso é o primeiro quadro com porteira na Maratona, 911 × 697, DPR 1, motor principal, sem cortes e com o custo interno fixado em 2 ms. [Referência original](../r6c/README.md) · [Estado de referência dos 75 quadros](evidencias/historico.json)

A sonda em janela Xvfb confirmou o Chromium 159.0.8154.6 na RTX 4090 Laptop via ANGLE/Vulkan 1.4.357, com canvas 2D e rasterização acelerados. A leitura do canvas retornou RGBA `[255, 0, 0, 255]`. [Resultado da sonda](evidencias/gpu.json) · [Saída da unidade](evidencias/gpu.err)

## Roteiros

Execute na raiz do clone com os commits da R6c disponíveis. O preparador monta os mesmos roteiros da auditoria e cria as variantes da bisseção com um índice Git descartável. Cada tomada abre um contexto novo. O comparador exige a câmera efetiva, assinatura física, poses, placar e agenda do cenário histórico.

```bash
t=/tmp/gude-r6c2-local
r=bancada/r6c2/roteiros
bash "$r/preparar.sh" "$t" 5299be8
bash "$r/lancar.sh" "$t" repro
bash "$r/lancar.sh" "$t" bissecao
bash "$r/lancar.sh" "$t" contexto
for tratamento in rede40 rede80 carga preload; do
  bash "$r/lancar.sh" "$t" perturbacao "$tratamento"
done
python3 "$r/resumir.py" "$t/dados"
```

A reprodução usa os 75 quadros de cada tomada. As triagens da bisseção e de tempo preservam a abertura e o primeiro quadro 3D. Se aparece o SHA procurado, a própria tomada segue até o fim da fita.

## Reprodução isolada

| Primeiro quadro com porteira | Base `b340a53` | Candidata `5299be8` |
| --- | ---: | ---: |
| `0f05a1db…` | 30/30 | 30/30 |
| `6d60dedf…` | 0/30 | 0/30 |

As 60 aberturas e os 4.500 quadros da fita coincidiram, com a mesma câmera efetiva, poses, placar e assinatura física da R6c. O cenário isolado repetiu um único resultado. A divergência histórica de `5299be8` ainda exige explicação. [Frequências](evidencias/repro.tsv) · [Tomadas](evidencias/repro.jsonl.gz) · [Unidade systemd](evidencias/repro-unidade.log)

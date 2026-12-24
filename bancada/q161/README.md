# Q161: a causa das duas pioras da madrugada

Medido em 24/12/2026 no buck (M5 Max, Chrome sem janela, placa por Metal, até 2 Chromes ao mesmo tempo). As duas pioras aparecem aqui. Nenhuma pede conserto no editor; nenhum código do editor foi mudado.

## Piora 1, puxar da biblioteca: é do roteiro de medida

O `mexer` do n146 manda o mouse por `Input.dispatchMouseEvent` sem esperar resposta. Nesta forma de envio, o Chrome entrega vários movimentos seguidos e deixa de desenhar até a fila acabar: 5 ou 6 quadros normais e depois um buraco até o fim do gesto. O pior vão é esse buraco. Nele só rodam `pointermove` um atrás do outro, sem quadro.

No arc, na Reta, o pior vão é o último em 20 de 20 tomadas da candidata e em 15 de 20 da base. Na candidata ele começa mais cedo (1078 contra 1617 ms, porque os 6 quadros anteriores são mais rápidos), então dura mais; na base o gesto quase acaba antes. O gesto inteiro não ficou mais longo (`arc.mjs`).

| Envio | Peça, CPU | movimentos seguidos sem quadro, V / C | pior vão, V → C |
|---|---|---|---|
| cego (o do n146) | Reta 8× | 16 / 38 | 2262 → 2836 |
| um por vez, esperando a resposta | Reta 8× | 1 / 1 | 259 → 196 |
| de dentro do Chrome (gpuBenchmarking), 60/s sem esperar | Reta 8× | 1 / 1 | 270 → 178 |
| idem | Turbo 8× | 1 / 1 | 250 → 172 |
| idem | Canhão 8× | 1 / 1 | 281 → 280 |
| idem | Reta 4× | 1 / 1 | 120 → 87 |
| idem | Turbo 4× | 1 / 1 | 120 → 88 |
| idem | Canhão 4× | 1 / 1 | 126 → 129 |

- `alinhado.mjs` e `sem-inspetor.mjs` mostram o mesmo numa página mínima, sem o editor: até 39 movimentos seguidos pelo CDP, 1 por dentro do Chrome. Vale no headless shell e no Chrome instalado. Ter uma sessão do DevTools aberta não basta para causar.
- Descartados: encontros (`nunca` nos dois lados, em todas as tomadas do arc) e coleta de lixo (7% da thread principal dentro e fora do buraco, num trace da candidata).
- **Canhão:** com o mouse alinhado e a máquina lenta, o intervalo entre movimentos passa de 120 ms e a guarda do choque no ar faz a candidata montar duas vezes de novo. A 8× o evento fica igual (154 → 148); a 4×, 71 → 46. O ganho do arc no Canhão (139 → 74) está inflado pela fila sem quadros.
- Não achei qual opção do Chrome separa os dois caminhos. Não testei com um mouse físico.

## Piora 2, girar depois de guardar a montagem: é da mudança, por aquecimento

Desfazer, refazer e tema deixaram de montar. No 1º giro medido a base já montou 7 vezes e a candidata, 2; no 6º, 37 contra 7. `montarPista` chega menos aquecido.

Só a análise do giro, cima1, em ms (mediana das tomadas; n = tomadas por lado):

| Modo (`girar.mjs`) | CPU | V | C | n |
|---|---|---|---|---|
| n146 | 4× | 3,67 | 5,44 | 4 |
| n146 | 1× | 0,96 | 1,49 | 2 |
| `esquece`: C monta nas mesmas ações que V | 4× | 3,99 | 3,67 | 2 |
| `esquece` | 1× | 1,05 | 0,86 | 2 |
| `esquece-preso`: idem, com as duas montagens presas na memória | 4× | 3,87 | 3,59 | 2 |
| `so-giros`: nenhum lado faz outra coisa | 4× | 4,69 | 4,72 | 4 |
| n146 sem JIT | 1× | 5,26 | 5,51 | 5 |
| `igualado`: C monta à toa depois da ação | 4× | 3,47 | 4,88 | 2 |
| `igualado` | 1× | 1,04 | 1,08 | 2 |
| `aquecido`: 60 montagens à toa antes | 4× | 3,50 | 4,42 | 2 |
| `aquecido` | 1× | 0,83 | 1,14 | 2 |

- **Liga e desliga:** com a mesma candidata, montar nas mesmas ações apaga a piora. Isso descarta a memória, a chave, a cópia do nome e tema e a forma dos objetos como causa principal.
- **JIT:** sem ele a diferença cai de cerca de 50% para 5%, com as faixas sobrepostas.
- **O que não fecha:** montagens à toa, fora da ação, só tiram parte da piora a 4×. O aquecimento depende também de montar pelo caminho da ação. Não separei o resto.
- **Para quem usa:** o custo é da análise, até ~2,4 ms por giro a 4× e 0,7 ms a 1× no arc; aqui o «até o quadro» ficou no ruído. Só com giros, os dois lados caem juntos de ~10 para ~4 ms em 5 ou 6 giros. Na mesma sessão, cada desfazer, refazer ou tema economiza 5 a 6 ms a 4× na cima1 e cerca de 250 a 360 na tudo-caro (análise, arc).
- Numa sessão de 12 voltas com a mesma mistura a diferença continua (3,48 contra 5,29; 1 tomada da candidata): não some sozinha se a pessoa quase só desfaz.

## Rodar

```sh
export PLAYWRIGHT_CORE=…/playwright-core/index.mjs CHROMIUM=…/chrome-headless-shell
export ARGS_DO_CHROME="--use-gl=angle --use-angle=metal --enable-gpu-benchmarking"
node bancada/q161/arc.mjs
node bancada/q161/puxar.mjs saida.jsonl --envio navegador --cpu 4 --vezes 2 --pecas reta,turbo_solto,canhao
node bancada/q161/girar.mjs saida.jsonl --modos n146,esquece --cpu 4 --vezes 2
node bancada/q161/resumo.mjs
```

Sem JIT: acrescente `--js-flags=--no-opt,--no-maglev,--no-sparkplug` a `ARGS_DO_CHROME` e use `--rotulo=-sem-jit`.
A sonda de `bancada/n146/arvores.mjs` ganhou `montarAToa`, `esquecer` e o tempo de `montarPista`; as contas do n146 não mudam.
Amostra pequena, com 2 Chromes em paralelo: use as contagens e o sentido, não os milissegundos exatos.

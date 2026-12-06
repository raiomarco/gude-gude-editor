# F67 · Adiantar os números dos ladrilhos não acelerou a abertura do Testar

O protótipo ficou na bancada. Os pares com relógio real ficaram abaixo do A/A para ganhos na abertura, e a prova controlada igualou a física e os quadros da v2.7.

Em 06/12/2026, foram medidos os cinco primeiros quadros 3D de cada pista no perfil B, com três tomadas em `b953bc6`. A bancada usa a mesma Maratona e a mesma pista de 200 peças da F64. A Maratona entra direto em `aoTestar` como no roteiro anterior e serve de controle sem preparo no editor. A pista de 200 peças é aberta no editor e passa pelo botão **Testar**.

## Perfil B

Os percentuais são medianas por tomada e têm como denominador a duração de cada quadro. A coluna de rampa está contida na de ladrilhos. O tempo mede o trecho da thread principal que submete o quadro, inclusive as esperas síncronas do Canvas.

| Pista | Quadro 3D | Duração | Ladrilhos novos | Ladrilhos | Rampa |
|---|---:|---:|---:|---:|---:|
| Maratona | 1 | 12.848 ms | 4 | 85,9% | 10,8% |
| Maratona | 2 | 516 ms | 2 | 92,2% | 78,7% |
| Maratona | 3 | 522 ms | 2 | 92,7% | 78,2% |
| Maratona | 4 | 573 ms | 2 | 93,9% | 81,6% |
| Maratona | 5 | 37 ms | 0 | 26,8% | 0,0% |
| 200 peças | 1 | 3.589 ms | 4 | 66,0% | 60,7% |
| 200 peças | 2 | 492 ms | 2 | 98,7% | 91,1% |
| 200 peças | 3 | 347 ms | 2 | 98,2% | 88,8% |
| 200 peças | 4 | 815 ms | 2 | 99,1% | 94,9% |
| 200 peças | 5 | 536 ms | 2 | 98,9% | 92,6% |

A etapa de material e sombras do piso, dentro dos ladrilhos, respondeu por **73,1%** do primeiro quadro da Maratona e **3,8%** no da pista de 200 peças. A seleção de peças, incluindo a criação do caminho do piso, respondeu por **0,36%** e **0,19%**, respectivamente. As texturas começaram a ser preparadas dentro da criação do desenho 3D, que ocupou **2,06%** e **3,32%**. Cada intervalo inclui o trabalho de Canvas que a operação síncrona pode ter descarregado.

Três tomadas adicionais da pista de 200 peças seguiram até o 12º quadro. Ainda houve dois ladrilhos novos no 6º e no 7º quadro, ocupando 98,4% de 271 ms e 98,9% de 387 ms. Do 8º ao 12º a criação zerou e o quadro ficou entre 20,1 e 21,2 ms nas medianas. [Perfil inicial](evidencias/perfil-resumo.jsonl), [registros iniciais](evidencias/perfil-b.jsonl.gz), [perfil até o 12º quadro](evidencias/perfil-cauda-resumo.jsonl) e [registros adicionais](evidencias/perfil-cauda.jsonl.gz).

## O que o protótipo adianta

`b0d8738` usa o mesmo objeto da montagem que o botão **Testar** reaproveita. Em um intervalo ocioso depois do preparo físico, calcula o sentido dos pisos, as caixas, a árvore espacial da plataforma e as pontas soltas das paredes. Quando o editor fecha, a foto muda ou começa um arrasto, o agendamento volta à verificação que já protege o preparo físico. O caminho síncrono monta os mesmos dados caso o preparo ocioso ainda não tenha ocorrido.

O índice devolve as peças na ordem da pista. A abertura ainda escolhe os ladrilhos pelo zoom, DPR, câmera e orçamento de 4/8 ms. Cada ladrilho continua a selecionar peças, criar seu caminho de piso e chamar a mesma rampa com o caminho corrente do Canvas. A alocação, os traços, recortes, composto das camadas, a cópia e a publicação ocorrem nas etapas da base. As máscaras de rampa dependem da seleção do ladrilho, e a F65c mediu divergência quando elas passaram a outro caminho de rasterização.

O trabalho pesado de material, sombras e rampa começa nas operações de Canvas. Os dados por ladrilho podem ser antecipados quando sua janela for conhecida e a chave incluir nível, coordenadas e versão da montagem. Esse preparo ainda deixaria o material, os traços e as máscaras para o quadro que usa o ladrilho. Pela medição da seleção de peças, essa segunda etapa numérica abrange uma fatia pequena do custo.

## Relógio real

Cada caso usa cinco rodadas intercaladas com uma candidata e duas cópias de `b953bc6` em contextos novos. O editor recebe 700 ms antes do clique. Perfis B e C usam software com CPU 4× e 6× mais lenta, respectivamente. O perfil RTX roda a 1×. Todas as tomadas cronometradas abrem em 3D e DPR 1.

O tempo até Largar vai do clique em **Testar** ao primeiro clique aceito em **Largar**. O tempo até o primeiro quadro 3D termina quando a thread principal conclui o desenho desse quadro. A duração do quadro desconta o intervalo anterior. O ganho é a mediana das cinco diferenças percentuais contra a média das duas bases da rodada. O A/A é a maior diferença percentual entre as bases em uma rodada.

As células mostram a mediana da base, a da candidata e, entre parênteses, **ganho / A/A**. Ganho negativo indica aumento de tempo.

| Perfil | Pista | Até Largar | Até o fim do primeiro 3D | Duração do primeiro 3D |
|---|---|---:|---:|---:|
| B | Maratona | 10.817,6 → 10.510,7 ms (0,97% / 19,53%) | 10.765,2 → 10.457,9 ms (0,97% / 19,57%) | 9.228,0 → 8.915,6 ms (0,97% / 20,05%) |
| B | 200 peças | 1.706,5 → 3.292,5 ms (−95,31% / 182,67%) | 3.157,8 → 3.265,8 ms (−3,29% / 2,20%) | 3.009,1 → 3.105,9 ms (−2,96% / 2,33%) |
| C | Maratona | 15.896,4 → 15.733,6 ms (0,75% / 1,47%) | 15.813,5 → 15.653,5 ms (0,75% / 1,49%) | 13.530,9 → 13.357,0 ms (0,91% / 2,28%) |
| C | 200 peças | 4.829,4 → 4.784,0 ms (0,47% / 182,49%) | 4.803,2 → 4.778,8 ms (0,49% / 2,55%) | 4.578,7 → 4.549,4 ms (0,31% / 2,68%) |
| RTX | Maratona | 339,0 → 329,7 ms (−1,37% / 10,29%) | 335,3 → 326,0 ms (−1,45% / 10,26%) | 130,2 → 127,8 ms (1,38% / 15,30%) |
| RTX | 200 peças | 81,9 → 40,9 ms (48,54% / 100,17%) | 74,7 → 74,6 ms (−1,09% / 7,19%) | 36,5 → 33,7 ms (7,30% / 7,57%) |

O cache ocioso estava pronto em 5/5 tomadas da candidata no B, 3/5 no C e 5/5 na RTX. No B, o primeiro quadro da pista de 200 peças terminou mais tarde nas cinco rodadas.

Com **2,5 s** de espera no C, o cache ficou pronto nas cinco rodadas extras de 200 peças. As medianas foram 2.497,0 → 4.695,3 ms até Largar (−89,84% / 183,10%), 4.727,6 → 4.695,0 ms até o fim do primeiro 3D (**0,63% / 2,71%**) e 4.504,5 → 4.476,2 ms de duração do quadro (0,60% / 2,80%). [Resumo da rodada com cache pronto](evidencias/pares-c-ocioso-resumo.jsonl) e [registros](evidencias/pares-c-ocioso.jsonl.gz).

O primeiro clique aceito em **Largar** pode antecipar ou aguardar o primeiro quadro 3D, inclusive entre as duas cópias da base. Por isso, o A/A desse indicador passa de 100% na pista de 200 peças. Na RTX, em uma tomada dessa pista a candidata teve um quadro de carregamento, ante dois em todas as tomadas das duas bases. O protótipo fica em `spike/abrir-ladrilhos`.

[Resumo dos pares](evidencias/pares-resumo.jsonl), [B](evidencias/pares-b.jsonl.gz), [C](evidencias/pares-c.jsonl.gz) e [RTX](evidencias/pares-rtx.jsonl.gz).

## Física

O conferidor da F64 igualou `0741412` em 3/3 cenários a 3.600 passos com 200 bolinhas. As assinaturas são `8560450a` em Cima1, `f2a77bc2` na Maratona e `bf54f5b3` na Diagonal de 200 peças. A matriz de captura confere também o estado da interface e o hash dos estados das 200 bolinhas a cada 30 passos, até 360, na Maratona e na pista de 200 peças gerada pelo roteiro. [Saída do conferidor](evidencias/fisica.log).

## RGBA da abertura

A matriz passou nos **32/32 casos**, combinando as duas pistas, modos simples e 3D, DPR 1 e 2, custos internos de 2 e 9 ms e RTX e software. Nas 36 tomadas aceitas da candidata, **324/324 quadros** repetiram o RGBA da janela inteira e do canvas. As 36 capturas de `carregando-1` pertencem à família observada na v2.7. Estado e física coincidiram em todas as tomadas aceitas.

Cada tomada captura a tela recém-aberta, três quadros carregando a física, três com o botão **Largar** habilitado e três depois do clique. O roteiro usa um RAF lógico a 60 Hz, interpõe a carga do WASM e fixa as duas leituras de orçamento dos ladrilhos. A captura espera o compositor em dois RAFs nativos. O código da aplicação continua usando o próprio relógio na série de desempenho.

| Repetição do A/A | Divergência original da v2.7 | Ajuste de captura |
|---|---|---|
| Maratona, RTX, 3D, DPR 2, 2 ms | Uma tomada em cinco divergiu em `pronto-1` a `largou-1` | Leitura de 1 px do ladrilho após criá-lo e antes da primeira cópia, como na F65c |
| 200 peças, software, simples, DPR 1, 9 ms | Uma tomada em cinco divergiu nos três `largou`, só na faixa superior da janela | Dois RAFs nativos extras depois do clique em Largar, antes de avançar o relógio lógico |

Em cada repetição, as sete referências e as três candidatas coincidiram após `carregando-1`. A série sincronizada repetiu a sequência de RGBA mais frequente da v2.7 na captura original e a assinatura de física. As duas sincronizações ficam no roteiro.

[Resumo validado](evidencias/rgba-resumo.jsonl), [matriz RTX](evidencias/rgba-rtx.jsonl.gz), [matriz software](evidencias/rgba-software.jsonl.gz), [repetição RTX](evidencias/rgba-sync-rtx.jsonl.gz) e [repetição software](evidencias/rgba-sync-software.jsonl.gz).

## Reprodução

Chromium 159.0.8154.6 em janela X11 no Xvfb, viewport de 1.280 × 720, Node 26.13.1, 200 bolinhas e semente `123456789` na captura. Software nas CPUs 20–27, RTX nas CPUs 4–11 e Node na CPU 28. O CDP verificou Canvas e rasterização em software ou ativados na RTX 4090 Laptop com Vulkan. Cada Chromium usa um escopo systemd de 4 GiB. O lançador verifica load1 e usa a fila de carga do surge.

Extraia as três revisões em subdiretórios de um temporário próprio exportado como `temp_f67`. Os filtros `F67_PISTAS`, `F67_MODOS`, `F67_DPRS` e `F67_CUSTOS` permitem repetir um caso. Rode uma unidade por vez com `--wait`.

```bash
git archive 0741412 | tar -x -C "$temp_f67" --one-top-level=v27
git archive b953bc6 | tar -x -C "$temp_f67" --one-top-level=base
git archive b0d8738 | tar -x -C "$temp_f67" --one-top-level=candidata
roteiro="$PWD/bancada/abrir-ladrilhos"
systemd-run --user --wait --collect --unit=gude-f67-perfil-b \
  --setenv=F67_MODOS=3d --property="StandardOutput=append:$temp_f67/perfil-b.jsonl" \
  "$roteiro/executar.sh" perfil b "$temp_f67" base
for perfil in b c rtx; do
  systemd-run --user --wait --collect --unit="gude-f67-pares-$perfil" \
    --setenv=F67_MODOS=3d --property="StandardOutput=append:$temp_f67/pares-$perfil.jsonl" \
    "$roteiro/executar.sh" pares "$perfil" "$temp_f67" base aa candidata
done
for perfil in rtx software; do
  systemd-run --user --wait --collect --unit="gude-f67-rgba-$perfil" \
    --setenv=F67_MODOS=3d,simples --property="StandardOutput=append:$temp_f67/rgba-$perfil.jsonl" \
    "$roteiro/executar.sh" rgba "$perfil" "$temp_f67" v27 v27 candidata v27 v27 v27
done
systemd-run --user --wait --collect --unit=gude-f67-fisica \
  --property="StandardOutput=append:$temp_f67/fisica.log" "$roteiro/fisica.sh" "$temp_f67"
python3 "$roteiro/resumir.py" perfil "$temp_f67/perfil-b.jsonl"
python3 "$roteiro/resumir.py" pares "$temp_f67"/pares-{b,c,rtx}.jsonl
```

Para repetir o perfil até o 12º quadro, acrescente `--setenv=F67_PISTAS=editor200 --setenv=F67_QUADROS_PERFIL=12` à unidade de perfil e grave em outro arquivo.

Para repetir o C com o cache pronto, acrescente `--setenv=F67_PISTAS=editor200 --setenv=F67_ESPERA_MS=2500` à unidade de pares do perfil C. Grave em outro arquivo e passe `--parcial` ao resumidor de pares.

```bash
systemd-run --user --wait --collect --unit=gude-f67-sync-rtx \
  --setenv=F67_PISTAS=cima4 --setenv=F67_MODOS=3d --setenv=F67_DPRS=2 \
  --setenv=F67_CUSTOS=2 --setenv=F67_SYNC_LADRILHO=1 \
  --property="StandardOutput=append:$temp_f67/rgba-sync-rtx.jsonl" \
  "$roteiro/executar.sh" rgba rtx "$temp_f67" v27 v27 candidata v27 v27 candidata v27 v27 candidata v27
systemd-run --user --wait --collect --unit=gude-f67-sync-software \
  --setenv=F67_PISTAS=editor200 --setenv=F67_MODOS=simples --setenv=F67_DPRS=1 \
  --setenv=F67_CUSTOS=9 --setenv=F67_SYNC_BARRA=1 \
  --property="StandardOutput=append:$temp_f67/rgba-sync-software.jsonl" \
  "$roteiro/executar.sh" rgba software "$temp_f67" v27 v27 candidata v27 v27 candidata v27 v27 candidata v27
python3 "$roteiro/resumir.py" rgba "$temp_f67"/rgba-{software,rtx}.jsonl \
  --sincronizado "$temp_f67/rgba-sync-rtx.jsonl" --sincronizado "$temp_f67/rgba-sync-software.jsonl"
```

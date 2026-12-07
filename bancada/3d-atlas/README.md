# F73 · Pintar menos células reduz em 39% a 41% o tempo por quadro na fita

O protótipo venceu os cinco pares da fita e da janela em B e C nas duas pistas. Ficou em `spike/3d-atlas` porque três quadros da Tudo Caro na RTX ainda divergem da v2.7. As três diferenças já ocorrem no controle `2e26feb`.

O atlas cria 640 células por tamanho. Na fita sem queda, a câmera que segue a frente da corrida usou uma célula por quadro na Maratona e cinco na Tudo Caro. O protótipo pinta as células pedidas e suas vizinhas no raster de software.

## Sondas no perfil B

Bancada de 07/12/2026 no surge. Base `2e26feb`, com `?worker=1`, 1.000 bolinhas espalhadas pela pista, sem queda, DPR 1 e 1.280 × 720 pixels CSS. A câmera acompanha a bolinha mais adiantada, com zoom de 0,28 a 0,70. A fita reaplica a mesma física e usa passos de 100 ms no relógio de desenho.

As sondas cronometraram 24 quadros por tomada e leram um pixel para sincronizar o Canvas. Cada comparação usa a média dos dois controles do par. Retirar um grupo de comandos também retira parte da sincronização que ele provoca. Os percentuais de sondas diferentes podem se sobrepor.

Medianas de três pares. Percentual positivo indica redução no tempo por quadro da fita.

| Sonda | Maratona | Tudo Caro |
| --- | ---: | ---: |
| Retirar skin e luz da montagem | **42,2%** | **37,0%** |
| Retirar só a skin girada | 25,5% | 21,3% |
| Retirar só a luz | 18,4% | 15,5% |
| Usar suavização `low` na montagem | 18,5% | 16,4% |
| Manter uma cópia por quadro | 1,3% | −0,8% |
| Desligar a suavização na cópia para a tela | 2,3% | −0,6% |
| Suprimir cópias fora da vista | 0,8% | −0,1% |
| A/A máximo | 6,0% | 3,4% |

Em ambas as pistas, o atlas ativo mudou em 17 dos 24 quadros. A Tudo Caro fez dez cópias por quadro para cinco células do atlas. A Maratona fez uma. Nenhuma dessas cópias ficou inteiramente fora da vista com a folga de quatro pixels.

Em três pares adicionais, uma cópia de 1 × 1 pixel fora da tela pediu o snapshot do atlas e substituiu as cópias de bolinhas para a tela. A redução mediana foi de −0,3% na Maratona e 0,7% na Tudo Caro. Os A/A máximos foram 5,7% e 3,2%.

[Sondas por tomada](evidencias/sondas.jsonl.gz) · [Resumo](evidencias/sondas-resumo.jsonl) · [Cópia de 1 pixel](evidencias/sonda-copia.jsonl.gz) · [Resumo da cópia](evidencias/sonda-copia-resumo.jsonl)

## Ideias testadas

1. **Pintar as células pedidas e suas vizinhas.** A F72 pintava as células sob um recorte de Canvas e divergiu no RGBA. A F73 mantém as dimensões e o espaço de coordenadas do atlas inteiro. A seleção inclui a caixa do quadrado girado, com folga para a rasterização e a amostragem na cópia. As células selecionadas mantêm os mesmos comandos, a mesma suavização e a ordem da v2.7.
2. **Eliminar cópias inteiramente fora da tela.** A sonda conserva as bordas da imagem, com folga de quatro pixels. O teste já descarta bolinhas distantes antes dessa etapa. Nas duas fitas, todas as cópias restantes atingiram a área de interesse.
3. **Reaproveitar o atlas quando o zoom volta.** A base já faz isso nos dois últimos zooms exatos. Ampliar o cache pouparia a montagem em retornos ao mesmo zoom, preservando a resolução original. O custo observado na fita se concentra no primeiro percurso pelos tamanhos, por isso a seleção de células veio primeiro.

A sonda de suavização troca `high` por `low` só no canvas do atlas. Isso alterou os 24 quadros medidos de cada pista, com A/A RGBA estável. O custo da amostragem faz parte da montagem da skin e da luz. A candidata usa `high` nos dois desenhos. [Prova da troca de filtro](evidencias/testa-filtro.jsonl.gz)

O cache da base já reaproveita o atlas enquanto o tamanho arredondado se mantém e guarda dois zooms exatos. A candidata registra as células usadas em cada atlas parcial. Quando precisa acrescentar uma célula, reconstrói a seleção numa superfície vazia. O total dessas pinturas parciais fica limitado a um quarto das 640 células. Acima do limite, monta o atlas inteiro. Na RTX, a candidata usa o atlas inteiro desde a primeira montagem.

## Prova das bordas das células

O teste isolado comparou **16.560 cópias sem diferença RGBA** em software contra o atlas integral de `2e26feb`. Cobre os 46 lados possíveis de célula, dois zooms por lado, giros nas divisas da malha, quatro escalas de cópia e skins sintéticas com linhas claras e escuras até a borda do círculo. Exercitou 274 usos de atlas parcial, com 182 repinturas. [Evidência](evidencias/malha-b.jsonl)

## Prova de imagem e física no Testar 3D

A matriz cruza as duas pistas, cinco tamanhos CSS, DPR 1 e 2 e cenas com e sem cortes. Compara a candidata `1434640` com a v2.7 (`0741412`). A v2.7 faz a física na página. A candidata e o controle `2e26feb` usam `?worker=1`.

O relógio fixa a cadência em cada fase e alterna custos de 2 e 9 ms na decisão sobre novos ladrilhos. Depois de três quadros na porteira, são 48 quadros seguindo a 29,125 ms, 12 com a câmera parada e 12 com os turbos enquadrados em quatro níveis de zoom. A cena com cortes acrescenta 15 quadros depois do corte de um piso ocupado.

Cada quadro compara SHA-256 do RGBA inteiro, assinatura da física, hash das poses, eventos de queda, placar e câmera. A abertura passa por uma comparação própria. Duas execuções completas da v2.7 formam o A/A. Na RTX, a abertura da Maratona tem cinco repetições da v2.7 por configuração, conforme a regra da bancada para variação nessa etapa.

Em software, os **3.300 quadros em 40 casos** e as 40 aberturas coincidiram com a v2.7. O A/A e o controle também coincidiram. A matriz exercitou 80 cortes. Ao longo de uma corrida, a simulação registrou até 126 eventos de queda. [Prova](evidencias/prova-b.jsonl.gz) · [Resumo](evidencias/prova-b-resumo.jsonl)

Na RTX 4090 Laptop, o Chromium confirmou `2d_canvas` e `rasterization` acelerados. A candidata repetiu os 3.300 hashes de RGBA e de física do controle `2e26feb`. Contra a v2.7, a física coincidiu nos **3.300 quadros** e o RGBA em **3.297 quadros**. [Prova](evidencias/prova-rtx.jsonl.gz) · [Resumo](evidencias/prova-rtx-resumo.jsonl)

| Tudo Caro, zoom 0,04 | Tamanho CSS | DPR | Quadro, índice a partir de zero |
| --- | ---: | ---: | ---: |
| Sem corte | 1.280 × 720 | 1 | 67 |
| Com cortes | 1.280 × 720 | 2 | 78 |
| Com cortes | 1.920 × 1.080 | 2 | 78 |

As 40 aberturas da candidata coincidiram com a v2.7. Na abertura da Maratona a 585 × 464 e DPR 2, o controle `2e26feb` apresentou um hash diferente das cinco aberturas da v2.7. Esse quadro ainda está no Simples e antecede a criação do atlas. A ocorrência ficou na evidência da matriz.

No quadro 67, a repetição confirmou três pixels com diferença máxima de um nível por canal. Eles cobrem o canhão do bloco 121 e a parede junto a ele. Restaurar o atlas, os turbos, os postes e a montagem do piso da v2.7 em sondas separadas manteve a mesma divergência. [Pixels](evidencias/quadro-67.json) · [Atlas e turbos](evidencias/isola-quadro.jsonl.gz) · [Postes](evidencias/isola-postes.jsonl.gz) · [Piso](evidencias/isola-piso.jsonl.gz)

Omitir o canhão do bloco 121 nos dois lados zerou esse quadro. Repor o laço do canhão da v2.7 deixou um pixel diferente. Repor também as chamadas do pouso zerou os três pixels. O teste continuou divergindo no quadro 78 com cortes, então a correção de canhões ficou como experimento local. [Canhão](evidencias/isola-canhao.jsonl.gz) · [Omissão](evidencias/isola-omissao.jsonl.gz) · [Pouso](evidencias/isola-pincel-partes.jsonl.gz)

No quadro 78 a 1.280 × 720 e DPR 2, a diferença ocupou 288 pixels, com variação de até um nível por canal. Ela persistiu usando `desenho.js` inteiro da v2.7 com `?worker=1`. Com física na página, o quadro coincidiu nos dois desenhadores. Os hashes da geometria montada também coincidiram. A origem exata no caminho do Worker ficou em aberto. [Pixels](evidencias/quadro-78.json) · [Desenho da v2.7](evidencias/isola-queda-repeticao.jsonl.gz) · [Física na página](evidencias/isola-worker.jsonl.gz) · [Geometria](evidencias/geometria.jsonl)

## Desempenho contra `2e26feb`

Os perfis B a 4× e C a 6× usam `?worker=1`, 1.000 bolinhas, câmera seguindo, sem cortes, DPR 1 e 1.280 × 720. Cada par compara a candidata com a média de dois controles. O A/A máximo é a maior diferença relativa entre os controles de um par.

A fita repete 18 quadros medidos, com cadência de desenho de 100 ms e sincronização por leitura de um pixel. A janela roda o Testar por ao menos 6,2 s após o aquecimento. Na janela B, dois controles cercam cada candidata. Na C, cinco candidatas alternam com seis controles e cada controle interno participa de dois pares adjacentes.

### Fita, tempo por quadro

| Perfil | Pista | Base → candidata (ms) | Redução mediana | A/A máx. | Pares melhores |
| --- | --- | ---: | ---: | ---: | ---: |
| B | Maratona | 130,19 → 81,14 | **40,8%** | 3,1% | 5/5 |
| B | Tudo Caro | 166,91 → 100,08 | **39,9%** | 2,1% | 5/5 |
| C | Maratona | 210,94 → 128,51 | **39,2%** | 3,5% | 5/5 |
| C | Tudo Caro | 255,03 → 159,83 | **38,6%** | 3,6% | 5/5 |

### Janela, quadros por segundo

| Perfil | Pista | Base → candidata (FPS) | Ganho mediano | A/A máx. | Pares melhores |
| --- | --- | ---: | ---: | ---: | ---: |
| B | Maratona | 6,35 → 12,25 | **99,7%** | 10,6% | 5/5 |
| B | Tudo Caro | 5,70 → 10,90 | **75,7%** | 20,1% | 5/5 |
| C | Maratona | 4,36 → 7,34 | **66,2%** | 14,2% | 5/5 |
| C | Tudo Caro | 3,91 → 7,17 | **77,0%** | 25,1% | 5/5 |

### Janela, p95 do intervalo entre quadros

| Perfil | Pista | Base → candidata (ms) | Redução mediana | A/A máx. | Pares melhores |
| --- | --- | ---: | ---: | ---: | ---: |
| B | Maratona | 219,25 → 99,40 | **59,2%** | 38,5% | 5/5 |
| B | Tudo Caro | 234,10 → 114,20 | 45,3% | 49,5% | 5/5 |
| C | Maratona | 296,70 → 221,80 | **28,6%** | 24,4% | 5/5 |
| C | Tudo Caro | 323,15 → 162,80 | **50,7%** | 29,3% | 5/5 |

O negrito marca medianas acima do A/A máximo. Na Tudo Caro em B, o p95 caiu nos cinco pares e a mediana ficou dentro do A/A. Os valores da base e da candidata mostram as medianas em seus próprios conjuntos. O ganho é calculado dentro de cada par antes de tirar a mediana.

[Fita B](evidencias/fita-b.jsonl.gz) · [Fita C](evidencias/fita-c.jsonl.gz) · [Janela B](evidencias/janela-b.jsonl.gz) · [Janela C](evidencias/janela-c.jsonl.gz) · [Resumo B](evidencias/tempo-b-resumo.jsonl) · [Resumo C](evidencias/tempo-c-resumo.jsonl)

## Como reproduzir

O `executar.sh` verifica a fila comum do GUDE e `load1 ≤ 60`. O Node usa a CPU 28. O Chromium roda num escopo de 4 GiB, em janela X11 no Xvfb, com CPUs 20–27 em software e 4–11 na RTX. O servidor local lê o código pelo SHA. O navegador bloqueia as requisições externas.

A prova da RTX reporta as divergências listadas acima com status 1. A prova separada de suavização também sai com status 1, porque detecta a mudança de RGBA.

```bash
tmp_f73=$(mktemp -d /tmp/gude-f73-repetir.XXXXXXXX)
ref_f73=1434640
rodar_f73() {
  local etapa=$1 modo=$2 perfil=$3 ref=$4
  shift 4
  systemd-run --user --wait --collect --unit="gude-f73-repetir-$etapa" \
    --working-directory="$PWD" "$@" \
    --property="StandardOutput=append:$tmp_f73/$etapa.jsonl" \
    /usr/bin/bash bancada/3d-atlas/executar.sh "$modo" "$perfil" "$tmp_f73" "$ref"
}
rodar_f73 sondas fita b 2e26feb --setenv=F73_FILTRO=normal --setenv=F73_PARES=3 \
  --setenv=F73_SONDAS=atlas,atlas-skin,atlas-luz,uma-copia,copia-sem-filtro,fora-da-vista,montagem-filtro-baixo,contagem
rodar_f73 sonda-copia fita b 2e26feb --setenv=F73_FILTRO=normal --setenv=F73_PARES=3 \
  --setenv=F73_SONDAS=snapshot-atlas
rodar_f73 testa-filtro pixel b 2e26feb --setenv='F73_FILTRO=normal-1$' \
  --setenv=F73_SONDA=montagem-filtro-baixo
rodar_f73 malha-b malha b "$ref_f73" --setenv=F73_SKINS=1
for perfil_f73 in b rtx; do
  rodar_f73 "prova-$perfil_f73" prova "$perfil_f73" "$ref_f73" \
    --setenv=F73_TAMANHOS=320x239,585x464,911x697,1280x720,1920x1080 \
    --setenv=F73_PROVA_PISO_OCUPADO=1 --setenv=F73_PROVA_DT=29.125
done
for perfil_f73 in b c; do
  for modo_f73 in fita janela; do
    rodar_f73 "$modo_f73-$perfil_f73" "$modo_f73" "$perfil_f73" "$ref_f73" \
      --setenv=F73_FILTRO=normal --setenv=F73_PARES=5 --setenv=F73_QUADROS=18 --setenv=F73_MS=6200
  done
done
python3 -I bancada/3d-atlas/resumir.py sondas "$tmp_f73/sondas.jsonl"
python3 -I bancada/3d-atlas/resumir.py prova "$tmp_f73"/prova-{b,rtx}.jsonl
python3 -I bancada/3d-atlas/resumir.py tempo "$tmp_f73"/{fita,janela}-{b,c}.jsonl
```

# F73 · A montagem concentra o custo do atlas das bolinhas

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

[Sondas por tomada](evidencias/sondas.jsonl.gz) · [Resumo](evidencias/sondas-resumo.jsonl)

## Ideias testadas

1. **Pintar as células pedidas e suas vizinhas.** A F72 pintava as células sob um recorte de Canvas e divergiu no RGBA. A F73 mantém as dimensões e o espaço de coordenadas do atlas inteiro. A seleção inclui a caixa do quadrado girado, com folga para a rasterização e a amostragem na cópia. As células selecionadas mantêm os mesmos comandos, a mesma suavização e a ordem da v2.7.
2. **Eliminar cópias inteiramente fora da tela.** A sonda conserva as bordas da imagem, com folga de quatro pixels. O teste já descarta bolinhas distantes antes dessa etapa. Nas duas fitas, todas as cópias restantes atingiram a área de interesse.
3. **Reaproveitar o atlas quando o zoom volta.** A base já faz isso nos dois últimos zooms exatos. Ampliar o cache pouparia a montagem em retornos ao mesmo zoom, preservando a resolução original. O custo observado na fita se concentra no primeiro percurso pelos tamanhos, por isso a seleção de células veio primeiro.

A sonda de suavização troca `high` por `low` só no canvas do atlas. O custo dessa amostragem faz parte da montagem da skin e da luz. A candidata usa `high` nos dois desenhos.

O cache da base já reaproveita o atlas enquanto o tamanho arredondado se mantém e guarda dois zooms exatos. A candidata registra as células usadas em cada atlas parcial. Quando precisa acrescentar uma célula, reconstrói a seleção numa superfície vazia. O total dessas pinturas parciais fica limitado a um quarto das 640 células. Acima do limite, monta o atlas inteiro. Na RTX, a candidata usa o atlas inteiro desde a primeira montagem.

## Prova das bordas das células

O teste isolado comparou **16.560 cópias sem diferença RGBA** em software contra o atlas integral de `2e26feb`. Cobre os 46 lados possíveis de célula, dois zooms por lado, giros nas divisas da malha, quatro escalas de cópia e skins sintéticas com linhas claras e escuras até a borda do círculo. Exercitou 274 usos de atlas parcial, com 182 repinturas. [Evidência](evidencias/malha-b.jsonl)

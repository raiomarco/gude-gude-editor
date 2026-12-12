# R6b-2 · Portes para a v2.95

Base `b340a533a79563364de8735aaa85bf66395daf67`. As quatro branches são independentes. [Refs e SHAs](evidencias/refs.tsv) · [Diff stat](evidencias/diff-stat.txt) · [Merge-tree](evidencias/merge-tree.txt)

- PR 7 · Leituras do Rapier. O porte preserva o CCD acima de 16 m/s e a busca de portais da v2.95. Cada leitura reutiliza o vetor do passo até copiar seus números. O turbo invalida a leitura anterior.
- PR 11 · Montagem do editor. Cherry-pick limpo.
- PR 14 · Reuso do editor. A abertura e o Testar preservam `jogo`, que também entra na chave de montagem. Salvar e gerar código mantêm o fluxo v2.95. O Testar remonta se a análise guardada tiver um erro de campo, pois sua montagem usa as próprias opções.
- F92b · Índice de avisos. Dois cherry-picks limpos preservam o limiar de 4 canhões e 48 pisos, a ordem da busca e o retorno à busca direta se o piso exceder o limite da grade.

A janela Xvfb confirmou o Canvas e raster acelerados na RTX 4090, com ANGLE e Vulkan. [Sonda](evidencias/rtx.jsonl)

## Provas

| Porte | Física | Sondas v2.95 | Checkpoints de 300 passos | Quadros R5 | Quadros dos seis cortes |
| --- | ---: | ---: | ---: | ---: | ---: |
| PR 7 · Leituras do Rapier | 44/44 | 6/6 | 6/6 | 2.400 | 3.008 |
| PR 11 · Montagem do editor | 44/44 | 6/6 | 6/6 | 2.848 | 3.008 |
| PR 14 · Reuso do editor | 44/44 | 6/6 | 6/6 | 2.848 | 3.008 |
| F92b · Índice de avisos | 44/44 | 6/6 | 6/6 | 2.848 | 3.008 |

Os 22.976 quadros dos perfis concluídos tiveram RGBA, câmera e estado idênticos. A primeira fita R5 reutilizava o objeto da definição na reabertura. Isso expôs seis diferenças no PR 14 em software, DPR 1, a 2 ms. A fita corrigida passa uma cópia nova a cada abertura, como o botão Testar. O reteste repetiu os 66 quadros do caso, e os três perfis iniciais foram refeitos. [Reteste da reabertura](evidencias/r5-reabertura-reteste.jsonl) · [Etapas](evidencias/etapas.tsv)

O PR 14 repetiu os bytes de 50 códigos e a leitura de três legados. No fluxo do editor, `jogo` foi preservado ao abrir, testar, gerar código e salvar nas versões 2.9 e 2.95. O mesmo portal montou com comprimento de 136,5 px em uma versão e de 710 px na outra. O teste alternou as versões na mesma página para verificar a chave da montagem. [Código](evidencias/codigo.jsonl) · [Fluxos](evidencias/jogo.jsonl)

O F92b repetiu a ordem, a geometria e o texto dos avisos em 76 casos. A bateria inclui piso gigante em busca direta, vizinhança dos limiares, bumper-espelho e portal em S, inclusive com o índice ativo nas pistas v2.95. [Avisos](evidencias/avisos.jsonl)

O merge-tree passou nos 28 pares das oito refs `v295/*` do fork. [Árvores](evidencias/merge-tree.txt)

A auditoria encerrou as unidades e as janelas Xvfb, liberou a linha de carga e removeu os temporários da R6b-2. [Conferência da limpeza](evidencias/limpeza.txt)

## Ganho em janela

Os valores nas colunas Base e Porte são medianas. As porcentagens vêm das diferenças pareadas. A/A é a diferença absoluta entre os dois braços da base. [Pares e resumo](evidencias/resumo.json)

| Porte e operação | Base | Porte | Ganho | A/A | Pares acima do A/A |
| --- | ---: | ---: | ---: | ---: | ---: |
| PR 7 · Passo, perfil A | 24,75 ms | 22,85 ms | −3,6% | 6,5% | 2/5 |
| PR 7 · FPS, perfil A | 23,60 | 26,91 | +11,0% | 6,4% | 4/5 |
| PR 7 · Passo, perfil B | 18,80 ms | 17,95 ms | −6,0% | 1,3% | 3/5 |
| PR 7 · FPS, perfil B | 17,43 | 18,02 | +3,4% | 7,3% | 2/5 |
| PR 11 · Montar 200 peças | 10,60 ms | 3,80 ms | −61,7% | 15,6% | 4/5 |
| PR 11 · Abrir 200 peças | 24,50 ms | 9,70 ms | −61,6% | 20,9% | 5/5 |
| PR 14 · Montar 200 peças | 10,90 ms | 11,00 ms | −6,8% | 11,9% | 1/5 |
| PR 14 · Abrir 200 peças | 34,30 ms | 21,80 ms | −54,3% | 31,2% | 4/5 |
| PR 14 · Montagem ao clicar Testar | 32,30 ms | 1,50 ms | −94,3% | 13,2% | 5/5 |
| F92b · Quadro de arrasto, 16 canhões | 41,45 ms | 28,45 ms | −31,4% | 7,5% | 4/5 |
| F92b · Quadro de arrasto, 198 canhões | 2.161,95 ms | 226,45 ms | −91,0% | 14,7% | 5/5 |

Para o PR 7, o passo no perfil A e o FPS no perfil B ficaram dentro do A/A. No PR 14, a montagem isolada ficou dentro do A/A, abrir passou de duas montagens a uma, e o Testar passou de duas a zero. No F92b, o cálculo de choques foi de 29,25 para 13,60 ms com 16 canhões e de 2.051,90 para 145,65 ms com 198. [RTX](evidencias/ganho-rtx.jsonl) · [Software](evidencias/ganho-software.jsonl) · [Arrasto](evidencias/ganho-avisos.jsonl)

## Reprodução

A referência de física é a da R6a. Os checkpoints reaproveitam as seis bandeiras da R6b-1 e carregam o Rapier específico de cada braço. A comparação usa `Object.is` nas posições iniciais e no estado de cada um dos 300 passos por bandeira.

A prova de janela combina raster RTX e software, DPR 1 e 2, custo interno de 2 e 9 ms e Worker ligado e desligado. Os braços com Worker usam o fluxo A4, o transporte de cortes de `130fb73` e a carga de botões e portas da A4 na R5. O Worker avança por solicitação nas fitas para fixar a fronteira de cada corte. As provas registram a câmera efetivamente passada para o desenho e as frequências dos hashes da base.

Na medição da Maratona, o perfil A usa RTX e o B usa raster em software. Os dois reduzem a velocidade da CPU do renderizador em 4× e usam mil bolinhas com a mesma semente. O custo por passo e a cadência de quadros são registrados separadamente. Na medição do editor, a fita de 200 peças registra as chamadas de montagem. Nos avisos, a fita F92 roda em janela RTX e mede os movimentos que recalculam os choques.

```bash
t=/tmp/gude-r6b2-repro
r="$PWD/bancada/r6b2/roteiros"
bash "$r/preparar.sh" "$t"
bash "$r/preparar-navegador.sh" "$t"
systemd-run --user --unit=gude-r6b2-repro-fisica --collect bash "$r/executar.sh" "$t" "$PWD" fisica checkpoint
# Depois da saída da unidade de física, os roteiros seguintes publicam em aud/r6b2.
systemd-run --user --unit=gude-r6b2-repro-janela --collect bash "$r/executar-navegador.sh" "$t" "$PWD" dirigidas r5 seis-cortes ganho
```

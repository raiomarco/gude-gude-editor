# F140 — geração de códigos

Rode na raiz de aud/f140, com as refs locais da prova. Node 26.15, Chromium 159.0.8154.58 do sistema e Playwright Core 1.66.1. A preparação extrai arquivos com git archive, sem criar worktrees. Use uma pasta nova.

```bash
set -eu
raiz=$(mktemp -d)
bash bancada/f140/preparar.sh "$raiz"
systemd-run --user --wait --collect --working-directory="$PWD" -p StandardOutput=file:"$raiz/fisica" -p StandardError=inherit bash bancada/f140/fisica.sh "$raiz/a" "$raiz/b"
systemd-run --user --wait --collect --working-directory="$PWD" -p MemoryMax=4G -p StandardOutput=file:"$raiz/serie" -p StandardError=inherit bash bancada/f140/rodar.sh "$raiz"
node bancada/f140/resumo.mjs "$raiz/tomadas.jsonl"
```

Cada chamada pesada passa por carga.sh, que espera load1 ≤ 60, registra o PID e libera a linha ao sair. A série é sequencial.

## Equivalência

A referência é d0b95eca. Cada execução compara tanto o texto quanto a classe e a mensagem em caso de erro. Nos sucessos compara a pista de lerPista ou a mesma recusa da leitura original. Abrange a escolha automática e as quatro opções explícitas. Usa as pistas em JSON e os códigos em TXT das duas pastas da bancada, as oficiais, as sondas, oito casos dirigidos e 500 pistas da semente 140297. O gerador inclui listas só de peças de pista, posições fracionárias, ids repetidos e pistas em sequência.

Para B, prova.mjs extrai a função e o estado da janela de externo.js, substitui o DOM por um campo e conta chamadas reais de codificar. Compara cada resultado com uma chamada sem cache da v2.97. A chave de pr/reuso-editor contém nome, tema, jogo e os blocos completos em ordem, inclusive ids, posições e params.giro. A versão lida por reboteDaPista e pelo portal é jogo. Ausência e null em jogo têm o mesmo efeito. A chave recusa -0, números não finitos e valores não representáveis. O autor é conferido à parte. O editor passa objetos de dados comuns e usa sempre o formato automático. A janela guarda só a última geração bem-sucedida e descarta a entrada quando um sucesso não tem chave exata.

## Mescla

mescla.sh verifica cada par com git merge-tree e monta uma árvore cumulativa com commits temporários sem branch. O conflito em externo.js entre grade-adiada e worker-testar já ocorre antes das candidatas. A resolução local acrescenta adiarCelulas às opções do Testar. A e B entram depois dos 18 PRs. A prova de código roda também nessa árvore. A não depende de pr/codificar, que otimiza as ordens alternativas, evita repetir o alvo do formato 9 e reduz o trabalho geométrico. A reutiliza a ordem curta entre escritores e evita toda a geometria das cascas quando uma corrente já determina a ordem.

## Medição

Cada tomada abre um Chromium headless novo, carrega a página original com as respostas locais interceptadas pelo Playwright e expõe gerarCodigo. O cronômetro cobre a chamada síncrona, inclusive a atualização da janela. A1, A2 e A3 comparam cada commit com o pai. A compara a ponta com d0b95eca. B compara com 389067ee e mede a segunda chamada idêntica e em seguida a geração com um pixel a mais no x do primeiro bloco. O script exige que o texto mude na edição e que os hashes coincidam entre braços da mesma operação.

Nos sete trios por pista, a ordem é A/B/A′ nos ímpares e A′/B/A nos pares. Ap representa A′ no arquivo. Para cada trio calculamos M = (A + A′)/2, ganho = 100 × (M − B)/M e ruído = 100 × |A − A′|/M. O resumo dá as medianas de M, B, ganho e ruído, seguidas pelos extremos de load1. Os percentuais vêm dos trios individuais.

Controle adicional de B com edição logo após a primeira chamada, sem a repetição intermediária, para igualar a quantidade de codificações anteriores nos dois braços.

```bash
systemd-run --user --wait --collect --working-directory="$PWD" -p MemoryMax=4G -p StandardOutput=file:"$raiz/direta.jsonl" bash bancada/f140/medir.sh "$raiz" direta
node bancada/f140/resumo.mjs "$raiz/direta.jsonl"
```

## Resultados de 21/12/2026

| Prova | A | B | Mescla com os 18 |
|---|---:|---:|---:|
| Texto idêntico | 2961 | 2961 | 2961 |
| Erro idêntico | 659 | 659 | 659 |
| Leitura idêntica | 511 | 511 | 511 |
| Recusa idêntica | 2450 | 2450 | 2450 |
| Janela igual à geração fria | — | 1505 | 1505 |
| Reaproveitamentos na janela | — | 578 | 578 |
| Física | 57/57 | 57/57 | — |
| Mesclas individuais limpas | 18/18 | 18/18 | — |

As 210 tomadas principais estão em tomadas.jsonl e as 42 do controle em direta.jsonl. As tabelas usam medianas por coluna. Os ganhos por commit são incrementais e não se somam.

| Etapa | Pista | Geração | M (ms) | Candidata (ms) | Ganho (%) | Ruído (%) | load1 |
|---|---|---|---:|---:|---:|---:|---:|
| A1 | tudo-caro | primeira | 348.95 | 337.70 | 16.41 | 5.16 | 15.74–16.59 |
| A1 | canhoes-198 | primeira | 566.00 | 264.10 | 53.60 | 26.78 | 16.59–23.68 |
| A2 | tudo-caro | primeira | 422.00 | 381.40 | 4.47 | 16.86 | 23.63–28.6 |
| A2 | canhoes-198 | primeira | 205.90 | 170.50 | 11.16 | 20.15 | 24.01–27.65 |
| A3 | tudo-caro | primeira | 256.75 | 255.90 | 0.13 | 16.16 | 21.71–24.01 |
| A3 | canhoes-198 | primeira | 158.70 | 112.50 | 38.35 | 3.91 | 20.33–21.71 |
| A | tudo-caro | primeira | 383.80 | 329.90 | 19.39 | 8.52 | 20.65–21.94 |
| A | canhoes-198 | primeira | 391.10 | 121.60 | 66.95 | 8.19 | 20.54–22.1 |
| B | tudo-caro | identica | 147.40 | 0.40 | 99.74 | 7.39 | 17.93–20.54 |
| B | tudo-caro | edicao | 142.25 | 142.90 | -1.37 | 27.77 | 17.93–20.54 |
| B | canhoes-198 | identica | 228.20 | 0.50 | 99.78 | 24.07 | 18.22–20.61 |
| B | canhoes-198 | edicao | 228.20 | 260.00 | -13.94 | 8.11 | 18.22–20.61 |
| direta | tudo-caro | edicao | 164.45 | 163.30 | -4.10 | 15.83 | 16.7–19.31 |
| direta | canhoes-198 | edicao | 186.80 | 181.20 | -5.75 | 9.53 | 16–19.29 |

A1 (a57f88e7) encerra as montagens, A2 (b350a826) compartilha a ordem curta e A3 (efe4e3ae) evita as cascas. A2 ficou abaixo do ruído nas duas pistas. A3 só se aplica aos 198 canhões entre as duas pistas medidas, pois Tudo Caro tem caixas e bumpers soltos. No conjunto, o ganho de A superou o ruído em ambas.

B (ba233e96) praticamente elimina o custo da repetição. A edição após uma repetição apresentou perda maior que o ruído nos 198 canhões. Nesse cenário o controle já executou o codificador duas vezes e a candidata uma vez. No controle de edição direta, com uma codificação anterior dos dois lados, as perdas ficaram abaixo do ruído. Não há evidência de ganho na edição.

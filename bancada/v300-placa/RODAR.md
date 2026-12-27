# v3.0 na RTX 5090 do arc

Disparo da liderança em 27/12/2026 às 08h03 de Brasília, na reserva do GUDE.
A pasta no arc é `C:\Users\mbenl\gude-v300`, na branch `aud/v300-placa`.
O roteiro não agenda nem dispara a medição ao preparar a pasta.

**Ensaio aprovado no arc em 26/12, das 23h33 às 23h34.** A cópia isolada
de `janela.sh` recebeu `PID=` e leu `OK` em `ensaio/dados/ensaio.FIM`.
Foram seis blocos A/B/B/A completos, 24 tomadas e zero descartes. O
`decidir.mjs ensaio` conferiu as nove medidas. Chrome 159.0.8154.113,
ANGLE, NVIDIA GeForce RTX 5090, Direct3D 11 e canvas 2D `enabled` em todos
os blocos. Maior CPU alheia de 20,76%. Os dados do ensaio foram apagados.

## Disparo

```bash
GUDE_ATE=08:23 bash /tmp/gude-janela/janela.sh gude-v300:bancada/v300-placa:placa
```

O comando pede a vaga na fila do arc. O processo oculto devolve `PID=`.
Acompanhe `bancada/v300-placa/dados/placa.log`. Confira a primeira linha
de `placa.FIM` mesmo se a janela disser «TUDO». Procure erros no
arquivo de log. Se o comando for repetido dentro da reserva, os blocos
válidos já gravados serão pulados.

Para ler depois, na raiz do clone no arc, em PowerShell 7:

```powershell
Get-Content bancada/v300-placa/dados/placa.FIM
node bancada/v300-placa/decidir.mjs
```

Os dados ficam no disco do arc. O roteiro não faz push. O relatório mostra
as medianas dos tempos em ms, a variação pareada em % e o ruído A/A em %.
A regra está no início de `decidir.mjs`, commit `dcb1b0df`, anterior ao ensaio.
A variação negativa indica menos tempo. Dentro do ruído não prova igualdade.
O relatório identifica séries incompletas, inclusive quando a janela acaba
durante um bloco. Para conferir o decisor, use
`node bancada/v300-placa/decidir.mjs --teste` com dados inventados.

## Duração e ordem

| Ordem | Branch | Pista | Segundos por bloco no ensaio | Blocos oficiais | Total previsto |
| --- | --- | --- | ---: | ---: | ---: |
| 1 | cores-canhao | 198 canhões | 11,43 | 17 | 194,31 s |
| 1 | cores-canhao | Tudo Caro | 21,47 | 17 | 364,99 s |
| 2 | arrasto-reuso | 198 canhões | 3,07 | 17 | 52,19 s |
| 2 | arrasto-reuso | Tudo Caro | 2,03 | 17 | 34,51 s |
| 3 | desenho-cache | Circuito Espacial | 7,02 | 17 | 119,34 s |
| 4 | canhao-indice | 198 canhões | 6,63 | 17 | 112,71 s |

A soma dos seis blocos foi 51,65 s. O lote levou 53,81 s do início ao FIM.
A conta reserva 20 s para SSH, fila, preparação e gravação, mais 35 s para
a consulta do FIM e a pausa do `janela.sh`. Para manter 3 min livres dentro
dos 19 min, cabem 17 repetições completas de cada cenário. A estimativa é
17 × 51,65 + 55 = 933,05 s, **15 min 33 s**, com **3 min 27 s** de margem.
São 102 blocos e 408 tomadas. A janela oficial ainda não rodou. Esta projeção
vem de um bloco válido por cenário na configuração final.

Os dois primeiros itens alternam as pistas dentro de cada item. Todos os
cenários cabem. Se houver atraso ou descarte, cai primeiro o fim da fila.
O limite é o menor entre 18 min 50 s de lote e 5 s antes de `-Ate`.

## Diagnóstico da abertura

A N173 (`66371955`) e a F195 (`d66fade0`) usam o Chrome instalado em modo
headless, com `--enable-gpu`, perfil temporário novo por tomada, Playwright
por pipe, página diretamente no editor e espera pelas fontes. O disparo
pelo SSH usa WMI oculto. O Job Object dessas versões limita a afinidade e
a prioridade e encerra a árvore ao sair. Ele não limita os filhos do Chrome
a três. Na v3.0 o controlador é o próprio PowerShell na sessão 0, com CDP
por porta local efêmera, perfil novo por bloco e um iframe por tomada.
A medição começa após o carregamento das fontes e, no Testar, do Rapier.

A trava ocorria antes de baixar `versoes.json`, ainda sem iniciar a espera
pelo primeiro quadro. A porta de conclusão do Job Object registrou o evento
`JOB_OBJECT_MSG_ACTIVE_PROCESS_LIMIT` antes e depois de criar o alvo.
Mantendo a sessão, a porta, o perfil temporário e os argumentos, retirar
somente a restrição de processos liberou o primeiro A/B/B/A em 11,76 s.
O diagnóstico encontrou quatro processos do Chrome além do PowerShell,
incluindo armazenamento e dois renderizadores.

A versão final usa `--single-process` para que o navegador hospede o
armazenamento. Os renderizadores do Chrome oficial continuam separados.
Com o limite de três processos restaurado no Job Object, todos os seis
blocos atingiram o pico de três do Chrome e um PowerShell. O ensaio usou
o código de `00a864ee`. Depois dele só mudou a quantidade de blocos oficiais
e esta documentação.

O ensaio usa a entrada `bancada/v300-placa/ensaio/lote.ps1` e a pasta
`ensaio/dados`. A cópia temporária do disparador mudou apenas o diretório
dos registros. À noite, o shell da cópia usou UTC para conferir a janela
sem atravessar a meia-noite local. O arc manteve a hora de Brasília.
O serviço `gude-m193c` e a pasta do disparador original ficaram intactos.

## Método

Um Chrome por bloco, iframe novo a cada tomada. A/B/B/A compara a v3.0
pura `4c7ba5b6` e só a alteração indicada. Os arquivos vêm dos objetos Git
fixados em `lotes.mjs`. Um servidor em 127.0.0.1 acrescenta as mesmas sondas
aos dois lados. Chrome sem janela, 1280 × 800, DPR 1, CPU sem desaceleração,
`Math.random` fixado em 0,125. O CDP precisa informar RTX 5090 e canvas 2D
acelerado antes e depois das quatro páginas. Cada arquivo guarda a versão
do Chrome, o renderizador, o estado conferido e os tempos individuais.

Os gestos seguem `aud/v300-tempos` em `a5bf4d54`. Medimos o tempo síncrono
das chamadas de desenho do editor. Não medimos apresentação no monitor,
FPS, tempo de execução isolado da GPU ou igualdade de pixels e física.

- **cores-canhao** e **canhao-indice** usam 200 bolinhas, Rapier já carregado,
  pista inteira e simulação parada. O primeiro quadro inclui criar o desenho.
  Cores mede também a média das oito chamadas seguintes.
- **arrasto-reuso** move uma peça com ímã ligado, zoom 0,45. Primeiro movimento
  a 130 px para aquecer, depois média de três movimentos com o quadro inteiro
  do editor. Confere a pintura e a posição final.
- **desenho-cache** usa Circuito Espacial, Floresta e 1.000 bolinhas. Mede
  da reabertura de Testar até terminar o primeiro quadro 3D. Perto da primeira
  bolinha, aquece zoom 1 e 1,5 e mede seis alternâncias. Omitimos a miniatura
  intermediária da série por software.

O executor adaptado da n173 usa um Job Object com prioridade BelowNormal, limitado
a três processos além do PowerShell. O Node sai antes de o Chrome iniciar.
O executor encerra o auxiliar Crashpad do Chrome do lote pelo PID, depois
de conferir a filiação e o Job Object. Amostra a CPU aproximadamente a cada
200 ms e subtrai o consumo da árvore do Chrome. Pega as amostras que
cercam cada tomada. Acima de 25% de CPU alheia em qualquer uma, guarda o bloco
inteiro com sufixo `.carga-<instante>.json` fora da análise e tenta uma vez
mais na série oficial. Nenhum tempo lento por si só provoca repetição.

O executor para ao detectar jogo pelos critérios da frota (Steam, Minecraft
ou Roblox a partir de 500 MB). Também para no limite de tempo. O Job Object
encerra somente os processos criados para aquele bloco. A fila é liberada
antes de gravar o FIM. A pausa ou uma falha preserva os blocos concluídos.

## Preparação já feita no arc

O clone usa só o fork de raiomarco. As referências da base, das quatro
variantes e do acervo ficam no próprio clone. Nenhuma instalação é necessária.
O roteiro usa o Chrome instalado e o PowerShell 7, com o CDP integrado aos
scripts do lote. O perfil temporário e os arquivos intermediários
ficam dentro de `bancada/v300-placa/.local`. Na raiz do clone, confira com:

```powershell
git status -sb
git rev-parse HEAD
foreach($sha in '4c7ba5b6','419183d6','169ea63a','65ba5baa','6e0bb106','c882651e'){git rev-parse --verify $sha}
node bancada/v300-placa/decidir.mjs --teste
```

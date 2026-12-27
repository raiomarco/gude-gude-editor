# v3.0 na RTX 5090 do arc

Disparo da liderança em 27/12/2026 às 08h03 de Brasília, na reserva do GUDE.
A pasta no arc é `C:\Users\mbenl\gude-v300`, na branch `aud/v300-placa`.
O roteiro não agenda nem dispara a medição ao preparar a pasta.

**Ensaio parcial em 26/12.** O disparo por SSH devolveu PID, o Chrome
informou ANGLE, NVIDIA GeForce RTX 5090, Direct3D 11 e canvas 2D `enabled`.
O navegador pediu `gude.html` e parou antes de pedir `versoes.json`.
Havia um renderizador e um serviço de armazenamento além do Chrome.
O limite interrompeu o lote, a vaga foi devolvida e saiu o FIM com **zero
blocos completos**. Não há medida da placa. Os dados de ensaio foram apagados.
O decisor leu o lote vazio no arc. No surge passaram os 14 testes com dados
inventados e a leitura de 60 blocos sintéticos para as nove medidas.

A versão posterior ao ensaio tenta outra abertura se em 8 s a página ainda
não pediu as versões. O Chrome recebe `--single-process` para manter o
armazenamento dentro do navegador. O Chrome oficial no Windows ainda usa
um renderizador separado. Essa segunda abertura pelo CDP direto ficou **sem
ensaio**. Se as duas falharem, o lote sai com `INTERROMPIDO`. Confira o log.
O primeiro bloco completo fixa o modo em `placa.modo` para os demais, inclusive
na retomada. O decisor recusa mistura de modos, versões do Chrome e renderizadores.

## Orçamento provisório

Não houve tempo por bloco no arc. O planejamento usa o maior tempo por bloco
válido da série por software `a5bf4d54`, arredondado para cima, mais 4 s
por abertura e fechamento do Chrome. No arc, do início do bloco até confirmar
a placa, foram 1,8 s na última tentativa. A duração restante é uma hipótese.

| Ordem | Branch | Pista | Blocos | Segundos por bloco | Total |
| --- | --- | --- | ---: | ---: | ---: |
| 1 | cores-canhao | 198 canhões | 10 | 14 + 4 | 180 s |
| 1 | cores-canhao | Tudo Caro | 10 | 29 + 4 | 330 s |
| 2 | arrasto-reuso | 198 canhões | 10 | 8 + 4 | 120 s |
| 2 | arrasto-reuso | Tudo Caro | 10 | 5 + 4 | 90 s |
| 3 | desenho-cache | Circuito Espacial | 10 | 6 + 4 | 100 s |
| 4 | canhao-indice | 198 canhões | 10 | 8 + 4 | 120 s |

São 940 s mais 20 s para preparação, eventual segunda abertura inicial e
saída da fila. Previsão de 16 min, com 3 min de margem sobre os 19 min.
As duas pistas do mesmo item se alternam. Se houver atraso ou descarte, cai
primeiro o fim da fila. O limite é o menor entre 18 min 50 s de lote e
5 s antes de `-Ate`. Só a liderança dispara a série oficial.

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

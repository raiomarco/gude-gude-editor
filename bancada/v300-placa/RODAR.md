# v3.0 na RTX 5090 do arc

## Janela da liderança — placa2

Reserve **7 minutos**. Previsão de **4 minutos** com preparação e consulta
do FIM. Só a liderança dispara a série oficial, sem IA na janela.

Prepare no arc um clone separado chamado `gude-v300-placa2` na pasta do
usuário, com a branch `aud/v300-placa2` do fork `raiomarco/gude-gude-editor`.
Não use clone raso nem limite o fetch a uma branch. A última seção lista
os objetos Git necessários. A pasta da manhã fica intacta.

No surge, **no início da reserva**, sem atravessar a meia-noite de Brasília:

```bash
GUDE_ATE=$(TZ=America/Bahia date -d '+7 minutes' +%H:%M) bash /tmp/gude-janela/janela.sh gude-v300-placa2:bancada/v300-placa:placa2
```

O horário é truncado para o minuto. O lote pede 6 minutos na fila e para
no primeiro limite atingido, 5 min 50 s de execução ou 5 s antes de
`GUDE_ATE`. O lançamento oculto devolve `PID=`. No arc, em PowerShell 7,
confira a partir da raiz do clone, mesmo se o disparador disser «TUDO»:

```powershell
Get-Content -LiteralPath bancada/v300-placa/dados/placa2.FIM
Get-Content -LiteralPath bancada/v300-placa/dados/placa2.log -Tail 20
node bancada/v300-placa/decidir.mjs placa2
```

Procure `OK`, 34 blocos válidos e duas linhas com 17/17. A primeira
execução começa em 0/17 nas duas séries. A retomada pula apenas arquivos
com o nome exato `placa2-<variante>-canhoes-198-<NN>.json`. Os
nomes `placa-*` da manhã e `ensaio2-*` ficam fora da leitura. Sem o argumento
`placa2`, o decisor lê a série antiga. O roteiro não faz push.

| Ordem | Variante | Pista | Blocos A/B/B/A | Tempo por bloco no ensaio |
| --- | --- | --- | ---: | ---: |
| 1 | canhao-indice | 198 canhões | 17 | 7,76 s |
| 2 | arrasto-reuso | 198 canhões | 17 | 3,31 s |

São 136 tomadas. A projeção sem descartes é 17 × (7,76 + 3,31) = 188,19 s,
mais 20 s para SSH, fila, preparação e gravação e 35 s para consulta e
pausa do disparador. Total de 243,19 s. Repetições consomem a margem.

## Falha da manhã e ensaio de recuperação

Em 27/12, a série `placa` terminou com 93/102 válidos. No log de
`8c3e8e6d`, o bloco 10 de canhao-indice saiu por CPU alheia de 26,25%.
Na repetição, o servidor recebeu `/gude.html`. Às 08:17:07 ainda não
tinha recebido `/versoes.json`, primeiro fetch do módulo que inicia as
tomadas. O limite de 8 s conta desde o início do bloco. O executor
esperava o resultado quando lançou `SEM PAGINA`. Só havia captura ao
redor do lote inteiro. O registro de um renderer no encerramento não
prova que o limite de processos bloqueou outro. A causa da falta do
primeiro fetch permanece aberta.

Agora cada falha de página descarta a tentativa inteira antes da gravação.
O log registra bloco, tentativa e motivo. Cada nova tentativa cria outro
Chrome e perfil e refaz A/B/B/A. Ao terceiro descarte por página ou ao
segundo por carga no mesmo bloco, o executor registra `INCOMPLETO` e
segue a fila. São no máximo quatro tentativas por bloco. O FIM diz
`PARCIAL` se faltar algum bloco ao fim da fila. Jogo, fim da janela e
renderizador inválido continuam interrompendo o lote.

O `ensaio2` usa `ensaio/dados` e um bloco de cada cenário. Na primeira
tentativa de canhao-indice serve um HTML sem o módulo para provocar a
ausência do primeiro fetch. Essa injeção só existe no ensaio. No arc em
27/12 às 14h38, a sequência foi `/gude.html`, `SEM PAGINA`, novo perfil,
dois blocos válidos e FIM `OK` em 22,21 s. Nenhum descarte por carga.
O Chrome 159.0.8154.113 confirmou ANGLE, NVIDIA GeForce
RTX 5090, Direct3D 11 e canvas 2D `enabled`. O pico observado foi de três
processos do Chrome além do PowerShell. A falha foi induzida. A janela
oficial de `placa2` não foi executada neste ensaio.

Para reproduzir em uma pasta de ensaio vazia, no arc em PowerShell 7:

```powershell
& ./bancada/v300-placa/ensaio/lote.ps1 -Iniciar -Lote ensaio2 -Thread gude-placa2-ensaio -Ate (Get-Date).AddMinutes(4).ToString('HH:mm')
```

Após o FIM, `node bancada/v300-placa/decidir.mjs ensaio2` confere as quatro
tomadas por bloco. O ensaio não dá veredito.

A regra de decisão permanece a de `dcb1b0df`. O relatório mostra medianas
em ms, variação pareada e ruído A/A em %. Variação negativa indica menos
tempo. Estar dentro do ruído não prova igualdade. Uma série com menos de
17 blocos válidos recebe `INCOMPLETO`.

## Histórico da abertura no primeiro ensaio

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

O executor usa `--single-process` para que o navegador hospede o
armazenamento. Os renderizadores do Chrome oficial continuam separados.
Com o limite de três processos restaurado no Job Object, todos os seis
blocos atingiram o pico de três do Chrome e um PowerShell. Esse primeiro
ensaio usou o código de `00a864ee` em 26/12.

O primeiro ensaio usou a entrada `bancada/v300-placa/ensaio/lote.ps1` e a pasta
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

## Conferência do clone no arc

Use só o fork de raiomarco. As referências da base, das quatro
variantes e do acervo ficam no próprio clone. Nenhuma instalação é necessária.
O roteiro usa o Chrome instalado e o PowerShell 7, com o CDP integrado aos
scripts do lote. O perfil temporário e os arquivos intermediários
ficam dentro de `bancada/v300-placa/.local`. Na raiz do clone, confira com:

```powershell
git status -sb
git rev-parse HEAD
foreach($sha in '4c7ba5b6','419183d6','169ea63a','65ba5baa','6e0bb106','c882651e'){git rev-parse --verify $sha}
node bancada/v300-placa/decidir.mjs --teste
node bancada/v300-placa/decidir.mjs placa2
```

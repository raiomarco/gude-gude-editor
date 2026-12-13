# Como repetir a F106

Trabalhe a partir da raiz da auditoria no surge, com o histórico local do fork. Os comandos abaixo usam o Chromium 159 do Playwright, Xvfb e NVIDIA Vulkan. Os processos do Chromium rodam em escopos de 4 GiB nas CPUs 4 a 11. A unidade de controle e a matriz podem aguardar juntas na fila. Cada etapa só usa a máquina depois de registrar a reserva exclusiva em carga.tsv. Não execute durante outra F106.

```bash
set -euo pipefail
t=$(mktemp -d /tmp/gude-f106.XXXXXXXX)
cp -R bancada/f106/roteiros "$t/"
bash "$t/roteiros/preparar.sh" "$t"
serie_f106() {
  local unidade=$1 roteiro=$2
  shift 2
  awk '$1>60 {exit 1}' /proc/loadavg &&
  systemd-run --user --unit="gude-f106-$unidade" --collect --working-directory="$PWD" \
    /usr/bin/bash "$t/roteiros/$roteiro.sh" "$t" "$@"
}
serie_f106 provas rodar gpu diagnostico a18 a17 fria checkpoint fisica fluxo r5 seis-cortes
serie_f106 controle controle
```

Quando as unidades terminarem, use os verificadores. O primeiro compara os estados e os hashes de imagem. O segundo recalcula as médias de MHz, os cortes de carga, a ordem dos braços e as estatísticas. Para conferir as evidências do repositório sem rodar o navegador, troque o valor de `e` por `bancada/f106/evidencias`. Caso haja apenas parte das seis rodadas, passe `parcial` como último argumento de controle.py.

```bash
e="$t/evidencias"
node bancada/f106/roteiros/verificar.mjs "$e"
python3 -I bancada/f106/roteiros/controle.py "$e/controle"
```

## Origens e adaptações

Os roteiros partem da F105 (`b8b9f03`) e da F103 (`407a9d0`). A F100 (`66f5c17`) fornece os 14 diagnósticos, a cena de Recomeçar, o preparo de imagem e a união com o Worker. As referências de física e o comparador vêm de `6b8e269`. Os cortes usam `66a2cea`. Os arquivos distribuídos ao navegador são extraídos dos commits. O braço síncrono usa `26be235`. O Worker de bancada usa `6ff4580`, editor da candidata e externo.js combinado por merge-tree e unir-diagnostico.py apenas para o ensaio. Esse código não vai no produto.

No fluxo, R5 e cortes, o estado inclui a câmera efetiva. Cada quadro exige um SHA-256 de RGBA produzido pela própria base no mesmo perfil. Há pelo menos duas tomadas de controle e pelo menos cinco aberturas nas cenas de abertura e ciclo da RTX. Para investigar hash novo na RTX, comparar-imagem.mjs acrescenta 30 controles e prossegue até 300 se continuar exclusivo.

## Controle de memória

A = A2 = `b340a53`, B = `a630813`. A ordem gira de A/B/A2 para B/A2/A e A2/A/B. Há um Chromium novo por braço. A sonda faz 30 ciclos pelo botão real do editor em 1280 × 720, DPR 1. Após o ciclo 30 há uma reentrada rápida de controle, fora dos tempos. O campo de edição da Maratona é ampliado na bancada para acomodar a pista. O código servido mede os seis trechos da F103 e valida a soma em cada reentrada.

Cada reserva exige load1 < 10. frequencia.py começa antes do Xvfb, acompanha até a saída do processo e descarta o trio inteiro se alguma amostra ultrapassar 15 (código 76). A coleta lê /proc/loadavg e cpuinfo_avg_freq a cada aproximadamente 100 ms. Uma marca do perfil da F105 identifica pid e tid da thread principal do renderer por CDP. O tracing termina antes do primeiro ciclo. O núcleo é lido de /proc a cada amostra. A granularidade da amostragem e migrações entre núcleos limitam a precisão da normalização.

- Em controle, etapas.tsv identifica cada tentativa, janelas.tsv registra a fila e o instante da reserva, e os arquivos .log trazem os eventos completos em JSONL.
- Cada .tsv de tentativa traz instante Unix em ms, load1, lado (0=A, 1=B, 2=A2, −1 fora da coleta do renderer), CPU, MHz do núcleo e mediana dos MHz das CPUs 4 a 11.
- Cada .ciclos traz lado, ciclo, carga inicial e máxima no intervalo do clique ao primeiro 3D, contagem de amostras, média de MHz do núcleo e média da mediana do grupo. O resumo também calcula a normalização alternativa do grupo, para comparação com o observador da F105.
- A normalização multiplica o tempo de **cada ciclo** por MHz do núcleo / 3000. Cada braço usa a mediana dos ciclos 2 a 30. O ciclo frio fica nos dados. A diferença de cada rodada é B − (A + A2)/2. Compare a mediana dessas diferenças e cada diferença individual ao maior |A − A2| da mesma pista e medida. A média das diferenças também fica no resumo.
- Heap, PSS e área de canvas são do ciclo 30 após Voltar e coleta forçada por CDP. O PSS soma os processos do Chromium. O devolvido subtrai esse valor do PSS com o teste aberto após coleta. Canvas conta pixels de superfícies vivas, sem conversão em bytes de GPU.

A confirmação da Longa usa a mesma janela de três horas. Após terminar a primeira série, execute `serie_f106 controle confirmar` no mesmo shell. Quando ela terminar, use `python3 -I bancada/f106/roteiros/controle.py "$e/confirmacao"`. A comparação da confirmação fica separada. Para regenerar as tabelas use `python3 -I bancada/f106/roteiros/tabelas.py "$e/resumo.jsonl" "$e/confirmacao.jsonl"`.

## Conferência integral dos resultados publicados

Use `python3 -I bancada/f106/roteiros/conferir.py` na raiz de aud/f106. A conferência exige os resultados desta coleta, incluindo a tentativa descartada. Para uma série nova use os verificadores individuais acima.

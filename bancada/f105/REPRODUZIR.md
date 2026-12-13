# Reprodução da F105

## Conferir as evidências já gravadas

Em um checkout de `aud/f105` com o histórico de `407a9d0` disponível, execute o comando na raiz. Ele não abre navegador. Recalcula os resumos dos pares, controle adicional e perfil, depois confere os logs das provas das duas candidatas. Usa Python 3.11 ou superior, Git e Node recente. A comparação dos arquivos JSONL é byte a byte, inclusive na representação dos floats de statistics.

```bash
python3 -I bancada/f105/roteiros/conferir.py
```

## Repetir as séries

Na máquina da bancada, com as revisões dos roteiros anteriores disponíveis localmente. O ambiente usa Xvfb, Chromium 159 do Playwright, RTX 4090 Laptop e driver Vulkan da NVIDIA, systemd de usuário, CPUs 4 a 11 para o navegador e limite de 4 GiB por escopo. Use duas pastas novas. Os comandos não fazem checkout nem push.

```bash
set -euo pipefail
a=$(mktemp -d /tmp/gude-f105-corridas.XXXXXXXX)
b=$(mktemp -d /tmp/gude-f105-memoria.XXXXXXXX)
cp -R bancada/f105/roteiros "$a/"
cp -R bancada/f105/roteiros "$b/"
python3 -I "$a/roteiros/variante.py" "$b/roteiros"
bash "$a/roteiros/preparar.sh" "$a"
bash "$b/roteiros/preparar.sh" "$b"
python3 -I "$a/roteiros/dupla.py" "$a" "$b"
printf '%s\n' "$a" "$b"
```

Use uma unidade por vez, aguardando a anterior terminar. A função abaixo apenas lança a unidade. Cada etapa pesada obtém a reserva com flock antes de começar e a devolve no trap de saída. Os pares e trios aguardam carga menor que 10. Em caso de pausa da máquina ou fila longa que esgote o prazo do laço, repita a unidade na mesma pasta. O comando rodar.sh pula etapas que terminaram com código zero.

```bash
executar_serie_f105() {
  local nome=$1
  shift
  awk '$1>60 {exit 1}' /proc/loadavg &&
    systemd-run --user --unit="gude-f105-$nome" --collect --working-directory="$PWD" /usr/bin/bash "$@"
}
executar_serie_f105 corridas "$a/roteiros/rodar.sh" "$a" gpu memoria
executar_serie_f105 perfil "$a/roteiros/perfilar.sh" "$a" maratona longa
executar_serie_f105 memoria "$b/roteiros/rodar.sh" "$b" gpu memoria
executar_serie_f105 controle "$a/roteiros/controle.sh" "$a"
executar_serie_f105 matriz "$a/roteiros/fila.sh" "$a" "$b"
```

Na rodada original, as unidades puderam aguardar simultaneamente a vaga exclusiva. A ordem entre as séries está nas duas listas de etapas. Os observadores auxiliares de frequência leram os registros já emitidos, sem abrir outro navegador. A atribuição de tempo usa o próprio perfil e independe desses observadores. Para repeti-los, lance a unidade correspondente logo após a de pares da mesma candidata.

```bash
observar_f105() {
  local pasta=$1 serie=$2
  awk '$1>60 {exit 1}' /proc/loadavg &&
    systemd-run --user --unit="gude-f105-observar-$serie" --collect --working-directory="$pasta" \
      -p StandardOutput="file:$pasta/evidencias/frequencia.tsv" \
      /usr/bin/python3 -I roteiros/frequencia.py evidencias "$serie"
}
observar_f105 "$a" corridas
observar_f105 "$b" memoria
```

No fim, confira a saída dos comandos abaixo. A pasta da primeira candidata guarda a matriz comum. A de memória guarda as provas dirigidas e o verificador configurado para selecionar os braços de memória da matriz.

```bash
python3 -I "$a/roteiros/analisar.py" "$a/evidencias"
python3 -I "$a/roteiros/controle.py" "$a/evidencias"
for t in "$a" "$b"; do
  python3 -I "$t/roteiros/memoria.py" "$t/evidencias" fria
  python3 -I "$t/roteiros/memoria.py" "$t/evidencias" resumo
done
node "$a/roteiros/verificar.mjs" "$a/evidencias"
node "$b/roteiros/verificar.mjs" "$b/evidencias" final "$a/evidencias"
```

## Como ler a matriz

Cada perfil testa os mesmos controles de `b340a53` e quatro alvos distintos. Os nomes sincrono e worker representam corridas. Os nomes memoria-sincrono e memoria-worker representam memória. A marca `-memoria` no identificador do Worker é interna ao servidor. O arquivo externo.js desse braço vem da segunda adaptação. Os demais módulos do Worker vêm de `6ff4580` e o editor é o da respectiva candidata. A função de comparação exige a mesma câmera e o mesmo estado antes de aceitar o SHA-256 de cada RGBA. Nas cenas de abertura e ciclo na RTX, a base faz no mínimo cinco tomadas do quadro de abertura. A rotina prevê 30 controles adicionais e investigação até 300 se houver um hash exclusivo da candidata.

A A17 usa a RTX em sete posições, DPR 1 na reta e 2 nas duas pistas grandes. A A18 usa os dois rasters e ambos os DPRs. São provas dirigidas do código síncrono. O cruzamento de raster, DPR, custo de 2 ou 9 ms e motor se aplica ao fluxo, à R5 e aos seis cortes, como na F103.

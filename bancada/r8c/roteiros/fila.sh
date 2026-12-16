set -euo pipefail
t=$1
shift
cd "$t"
for etapa in "$@";do
  case "$etapa" in
    fisica) cmd=(python3 -I "$t/r/fisica-paralela.py" "$t/ensaio");;
    reinicios) cmd=(bash "$t/r/reinicios.sh" "$t/ensaio");;
    dirigida2) cmd=(bash "$t/r/dirigida2.sh" "$t/visual");;
    pages) cmd=(bash "$t/r/pages.sh" "$t");;
    extras) cmd=(bash "$t/r/executar-extras.sh" "$t");;
    sondar) cmd=(bash "$t/r/sondar.sh" "$t");;
    janela) cmd=(python3 -I "$t/r/controles.py" "$t/visual" r5-software-1-2-w1 dom/759/2 6 300 0 1);;
    cadencia) cmd=(python3 -I "$t/r/controles.py" "$t/visual" r5-rtx-1-2-w1 f52/2/cima4/3d 42 300 0 1);;
    matriz) cmd=(bash "$t/visual/r/serie.sh" "$t/visual");;
    *) echo "Etapa desconhecida $etapa" >&2; exit 2;;
  esac
  while ! awk '{exit ($1>60)}' /proc/loadavg || grep -q '^gude[[:space:]]' ~/liderancas/carga.tsv; do timeout 30 sleep 30 || true; done
  systemd-run --user --wait --unit="gude-r8c-$etapa" --collect --working-directory="$t" -p StandardOutput="append:$t/$etapa.log" -p StandardError=inherit /usr/bin/bash "$t/r/carga.sh" "$etapa" "${cmd[@]}" || echo "$etapa falhou"
done

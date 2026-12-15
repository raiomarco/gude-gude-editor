set -eu
t=$1
cd "$t"
export ALVOS=trio
for w in 0 1; do
  for grupo in r5 cortes f73;do
    if [[ $grupo == f73 ]]; then filtro=cima4-normal; export TAMANHOS=320x239; elif [[ $grupo == cortes ]]; then filtro=portal-bumper-v295-queda;else filtro='dom/760|portas/.*/3d|editor/peca|ciclo/.*/longa|cartoes';fi
    echo "$(date -Is)" "$grupo $w"
    bash r/perfil.sh "$t" "$grupo" rtx 1 2 "$w" "$filtro" >"piloto-$grupo-$w.jsonl"
  done
done

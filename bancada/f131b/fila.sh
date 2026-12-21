set -eu
while systemctl --user is-active --quiet gude-f131b-alvo; do sleep 10; done
for nome in estatica matriz; do
 systemd-run --user --wait --collect --unit="gude-f131b-$nome" --working-directory="$PWD" -E PATH="$PATH" -p StandardOutput=append:/tmp/gude-f131/b/$nome.log -p StandardError=inherit bash bancada/f131b/unidade.sh "$nome" bash bancada/f131b/$nome.sh || echo "$nome falhou"
done

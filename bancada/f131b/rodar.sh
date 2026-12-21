set -eu
nome=$1
shift
systemd-run --user --collect --unit="gude-f131b-$nome" --working-directory="$PWD" -E PATH="$PATH" -p StandardOutput=append:/tmp/gude-f131/b/$nome.log -p StandardError=inherit bash bancada/f131b/unidade.sh "$nome" "$@"

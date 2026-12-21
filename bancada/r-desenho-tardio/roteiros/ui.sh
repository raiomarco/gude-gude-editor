set -eu
cd /tmp/gude-rdt
export TMPDIR=$PWD/visual/tmp
xvfb-run -a -s '-screen 0 1800x1200x24 -nolisten tcp' node ui.mjs > ui.jsonl

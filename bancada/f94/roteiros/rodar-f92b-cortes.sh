#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f94-provas
/usr/bin/bash "$p/rodar-browser.sh" cortes avisos
/usr/bin/bash "$p/rodar-browser.sh" cortes avisos-otimizada

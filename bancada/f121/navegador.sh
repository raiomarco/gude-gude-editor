#!/usr/bin/bash
# Cópia privada da versão usada na coleta, fora do cache do Playwright.
set -euo pipefail
t=$1
cd "$t"
versao=159.0.8154.6
if [[ ! -e chrome-linux64/chrome ]]; then
  if [[ ! -s chrome-linux64.zip ]]; then
    curl --fail --silent --show-error --location --retry 3 -o chrome-linux64.zip.part \
      "https://storage.googleapis.com/chrome-for-testing-public/$versao/linux64/chrome-linux64.zip"
    mv chrome-linux64.zip.part chrome-linux64.zip
  fi
  echo '370601106c1b5619aae5f06f7a3fdc60836486135934779461e2a208d777f596  chrome-linux64.zip' | sha256sum --check
  unzip -qn chrome-linux64.zip
fi
"$t/chrome-linux64/chrome" --version | grep -F "$versao"
for perfil in visual/r/{perfil,repintar,entradas}.sh; do
  sed -i 's@^export R5_CHROMIUM=.*@export R5_CHROMIUM="${t%/visual}/chrome-linux64/chrome"@' "$perfil"
  bash -n "$perfil"
done
echo "Navegador pronto"

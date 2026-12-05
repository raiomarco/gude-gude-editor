#!/usr/bin/bash
# O Chromium tenta criar outro escopo pelo D-Bus. Mantê-lo no limite deste.
unidade="gude-spike11-chromium-$$.scope"
systemd-run --user --scope --unit="$unidade" --quiet -p MemoryMax=4G taskset -c 28-31 \
  env DBUS_SESSION_BUS_ADDRESS=unix:path=/tmp/gude-chromium-sem-barramento \
  /usr/bin/chromium "$@"
resultado=$?
if ((resultado)); then systemctl --user reset-failed "$unidade" 2>/dev/null || true; fi
exit "$resultado"

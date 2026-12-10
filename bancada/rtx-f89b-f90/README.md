# Provas em janela para F89b e F90

A v2.9 `a174470d51e4f44d5e3caeb6bd2ff93d963ee6b9` é a referência. A F89b usa `6b9c0c9c20068d0d2e88ef1b19021d774e7af05d` com e sem Worker. A F90 usa `7097c4f2e8326e740e1c99ba5ccf28b5b45966bc` e o motor síncrono dessa revisão. Os servidores de teste leem os arquivos de produto desses SHAs no Git.

A janela X11 roda sob Xvfb com Chromium 159.0.8154.6. O único ICD Vulkan nas provas de imagem é o da NVIDIA. O CDP confirma renderer, Canvas 2D e rasterização em cada tomada. O controle A/A toma a base novamente no mesmo cenário. Quadros com câmera ou estado diferente são guardados como divergências. O corte é acionado pelo servidor da prova.

A prova inicial de janela, raster e `fill()` está em [sonda.txt](evidencias/sonda.txt). Cada etapa tem log, tomadas em JSONL compactado e conferência em JSON. As provas acrescentam arquivos apenas nesta pasta.

O lançador do primeiro R5 retornou código diferente de zero depois das duas séries porque o arquivo do lançador foi editado com a unidade em execução. Os arquivos registraram as 60 tomadas esperadas, 856 quadros, os controles A/A e as câmeras. A validação dos dois arquivos está em [a-fluxo.json](evidencias/a-fluxo.json). As rodadas seguintes usam o lançador estável.

## Reprodução no surge

A partir da raiz do repositório, com as refs de bancada usadas no preparo disponíveis:

~~~bash
roteiros="$PWD/bancada/rtx-f89b-f90/roteiros"
evidencias="$PWD/bancada/rtx-f89b-f90/evidencias"

bash "$roteiros/preparar.sh" a
bash "$roteiros/preparar.sh" b
# Execute uma etapa de cada vez. Confira o log e a saída da unidade.
etapa=a-fluxo # a-cortes, a-fps, b-fluxo ou b-cortes
cat /proc/loadavg
awk -F '\t' '$1 == "gude" {print; encontrou=1} END {exit encontrou}' ~/liderancas/carga.tsv
systemd-run --user --unit="gude-rtx-$etapa" --collect --working-directory="$PWD" \
  --property="StandardOutput=append:$evidencias/$etapa.log" --property=StandardError=inherit \
  bash "$roteiros/unidade.sh" "$etapa" bash "$roteiros/rodar.sh" "$etapa"
python3 -I "$roteiros/resumir.py" "$etapa" "$evidencias"
~~~

Ao reproduzir a partir da branch de evidências, copie os resultados da nova execução para outra pasta antes de compactar; o lançador usa o nome fixo da etapa no JSONL. Para recontar os resultados já gravados, rode só o sumarizador.

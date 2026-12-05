# F50b · Página com cache de arrasto

Em 05/12/2026, no surge, a página `30df89f` passou na prova controlada: nenhuma divergência de estado ou RGBA nos cenários abaixo. A branch final `pages-2.7-arrasto` está em `eb9ad8e`, que acrescenta somente a atualização do README à revisão testada. A liderança definiu o relógio interno fixo como critério; a instabilidade com relógio real, descrita no [relatório F50](README.md), continua sendo uma limitação desta conclusão.

| Perfil | DPR | Custo interno 2 ms | Custo interno 9 ms |
|---|---:|---:|---:|
| RTX 4090 Laptop, ANGLE Vulkan | 1 | 0/223 | 0/223 |
| RTX 4090 Laptop, ANGLE Vulkan | 2 | 0/223 | 0/223 |
| Software, SwiftShader | 1 | 0/223 | 0/223 |
| Software, SwiftShader | 2 | 0/223 | 0/223 |

Cada célula soma cinco casos: arrasto e zoom na pista longe e na pista de recorte (2 ms) ou choque (9 ms), mais gerar código na pista longe. Compara estado, dimensões e SHA-256 do RGBA de cada quadro; o numerador é a quantidade de quadros divergentes. O Testar foi capturado uma vez em cada perfil/DPR, com custo 2 ms: o RGBA coincidiu entre as pontas. A simulação de 200 bolinhas por 360 passos teve assinatura final `9a30f086` e SHA-256 dos estados `458291094942800393f869843413a4d686c959b7f113de4c7db983f0279b096e` em todas as quatro configurações. Isso cobre o roteiro, não todas as pistas ou quadros possíveis.

A página lado a lado abriu seus dois iframes e apresentou assinaturas iguais no passo 60 em cada perfil/DPR. Para essa checagem, a bancada neutralizou apenas os dois pontos de medição da demo ao servir `externo.js`; o código da página não foi alterado. No editor, a bancada injeta o custo de montagem e controla o relógio e os quadros nas duas cópias. Nenhuma medição de desempenho foi coletada. Chromium 159.0.8154.6 usou CPUs 4–11 e escopo de 4 GiB; Node usou CPU 2. Canvas e rasterização estavam habilitados na RTX e em software no outro perfil.

O lado original corresponde a `0741412`, exceto o gancho da demo em `externo.js`; o lado otimizado corresponde a `c346370` nos arquivos da aplicação, exceto o mesmo gancho. A página parte de `a24de28`, alterando `otimizado/blocos.js` e `otimizado/editor.js` para os blobs de `c346370`. A branch `otimizado-2.7-arrasto` aponta para `c346370`, descendente de `8203efb`.

As evidências por quadro estão em [pagina-evidencias.tar.gz](pagina-evidencias.tar.gz). Para reproduzir, em um diretório temporário vazio, execute `systemd-run --user --unit=gude-f50b-pagina --collect --wait --working-directory="$PWD" /usr/bin/bash bancada/arrasto-rtx/rodar-pagina.sh`. O roteiro registra e remove sua linha de carga sob lock. Não houve push.

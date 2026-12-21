# Reproduzir a F123

Na raiz de uma cópia do Git de aud/f123, use Node 26, Playwright Core do ambiente Codex, Python 3, jq, Xvfb, Vulkan NVIDIA, systemd de usuário e as CPUs 8 a 15. A pasta /tmp/gude-f123 precisa estar livre. A reconstrução usa o histórico do fork, inclusive bancada-2.9 em 240b7872, os roteiros da F111 e da R8c e a porteira da F109b em cc29dde0. A candidata e a árvore com Worker são fixadas no preparador.

Confira a carga antes de iniciar. Prepare uma vez e execute cada unidade após a anterior terminar, conferindo o respectivo log em /tmp/gude-f123. Não há publicação automática.

```bash
uptime
bash bancada/f123/preparar.sh
a=/tmp/gude-f123/a
bash "$a/rodar.sh" navegador
bash "$a/rodar.sh" camada
bash "$a/rodar.sh" diagnostico
bash "$a/rodar.sh" fatias
bash "$a/rodar.sh" fisica
bash "$a/rodar.sh" ciclo
bash "$a/rodar.sh" imagem
# Se a série parar após uma reprovação, complete os casos que faltam.
bash "$a/rodar.sh" completar
bash "$a/rodar.sh" natural
bash "$a/rodar.sh" tempo
node "$a/conferir.mjs" /tmp/gude-f123/dados
```

Para conferir só os dados arquivados, use `node bancada/f123/conferir.mjs`. Código 1 com o total de exclusivas indica reprovação. Uma exceção indica erro de conferência. Use também `node bancada/f123/pixels.mjs` para validar e comparar os bytes guardados. O verificador lê a comparação direta das camadas, os controles, os estados, as câmeras, os hashes e os tempos. A pasta worker contém a alternativa descartada de OffscreenCanvas. O roteiro camada usa esse Worker e o roteiro fatias usa o módulo de desenho da candidata.

O ensaio de imagem reaproveita a fita e a comparação de trios da R8c com a interrupção na porteira da F109b. O adaptador escolhe 3D antes do Testar, seleciona as três pistas e registra quantas tarefas rodaram antes de consumir o desenho. A série imagem prolonga o bloqueio do Rapier já existente na bancada até a última fatia. A série natural remove essa espera extra. Ambas mantêm a abertura controlada e o relógio da fita. O ensaio tempo usa relógio real e o clique no editor, sem a barreira de abertura. Os dois testes de navegador conferem a GPU e o modo de Canvas 2D. A prova da porteira também exige o modo de rasterização e o limite de memória do escopo.

Os dados de imagem têm um arquivo por raster, DPR, presença do Worker de física e custo interno, nessa ordem. Cada prova começa com dois controles da v2.97 e uma página da candidata. Se os controles divergirem, a bateria completa pelo menos cinco bases. Para um hash ausente, a comparação aciona mais 300 tomadas no caso. A captura grava RGBA distintos em visual/e/rgba. O lançador pode retomar perfis completos. Para repetir uma coleta integral, use um destino temporário novo.

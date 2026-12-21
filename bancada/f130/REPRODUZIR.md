# Reprodução da F130

Na raiz do fork, use Node 26, Python 3, jq, Xvfb, o runtime Playwright Core do Codex e Vulkan NVIDIA no Surge. A preparação requer a pasta /tmp/gude-f130 livre e os objetos Git das bancadas citadas na F128. O servidor da F109b usa o próprio Git do fork. Nenhuma etapa publica dados.

Para conferir os resultados arquivados, basta rodar `node bancada/f130/conferir.mjs`.

## Repetir o ensaio

O preparador extrai a F128 fixada e reutiliza o preparo da F109b, a porteira, a árvore da F123 e o download verificado do Chrome 159.0.8154.6. A primeira unidade instala o navegador. Cada chamada seguinte lança outra unidade assíncrona. Espere o término de cada uma antes da próxima. Acompanhe o nome impresso com systemctl de usuário. As unidades registram a carga, consultam uptime e usam as CPUs 8 a 15. O Chrome fica em um escopo de 4 GiB. Os resultados ficam em /tmp/gude-f130/dados.

```bash
uptime
bash bancada/f130/preparar.sh
# Após chrome
bash bancada/f130/unidade.sh minimo env N=30 bash minimo.sh minimo
bash bancada/f130/unidade.sh fontes bash diagnostico.sh fontes
bash bancada/f130/unidade.sh varrer bash diagnostico.sh varrer
bash bancada/f130/unidade.sh foto bash diagnostico.sh foto
bash bancada/f130/unidade.sh captura bash repetir.sh
bash bancada/f130/unidade.sh mascara bash validar.sh mascara
bash bancada/f130/unidade.sh geometria bash validar.sh geometria
bash bancada/f130/unidade.sh base bash base.sh base
bash bancada/f130/unidade.sh complemento bash complemento.sh
```

O caso mínimo usa só o Chrome, o lançador, Playwright Core, Xvfb e os polígonos em pisos.json.gz. Não carrega código do editor. Para extrair de novo esses 492 polígonos, validar.sh guarda a geometria do ladrilho em visual/e/rgba/pisos.gz. Os arquivos com nome SHA-256 e extensão .gz nessa pasta são RGBA brutos de 520 × 520 comprimidos.

## Como ler os registros

- As intervenções rodam na página servida em memória. O instalador gera uma cópia de teste da porteira. Na fase de diagnóstico desliga a extensão automática para 300 da F109b. O comparador ainda marca a divergência e pode devolver código 1. O roteiro base.sh executa separadamente as 300 tomadas, sem os ganchos de máscara, de repintura ou de retenção de superfícies.
- Nos diagnósticos com duas árvores, antes é a F123. Em mascara e geometria as duas árvores são d0b95ec. A ordem de criação dos contextos é assíncrona. Use dados.meio para identificar a intervenção e arvores no registro ambiente para identificar o código.
- foto e varrer repintam depois da captura. Cada linha de serie contém índice da operação, SHA-256 do ladrilho, pixels diferentes, máximo por canal e caixa inclusiva em relação ao ladrilho da própria tomada. Zero indica a repintura de controle. Em fontes a linha contém tratamento, hash, pixels, máximo e os hashes das três superfícies. O grupo textura vem depois da substituição da sombra. Não é um teste independente da textura.
- Em captura, mascara e geometria, fontes e novas seguem a ordem rampa, máscara e pontas. A sonda preserva os três canvases depois da cópia da rampa e usa outros no próximo ladrilho. real é a primeira leitura integral do alvo após a porteira. O campo outras inclui uma segunda leitura do alvo, que pode mudar os bytes por conversão do contexto. Para comparar use sempre real. As repinturas e os testes de fonte são posteriores aos três quadros.
- A captura espontânea é aleatória. repetir.sh para no primeiro hash buscado ou no limite de 24 trios. A posição e até a ocorrência da variante podem mudar. O conferidor usa os nomes e posições dos registros arquivados. As duas intervenções determinísticas podem ser conferidas independentemente da ocorrência espontânea.

Para repetir a sonda adicional de seis páginas da F121 use `bash bancada/f130/unidade.sh f121 bash f121.sh` após as demais. O roteiro usa d0b95ec com intervenções locais e o caso histórico da F121. O campo diagnostico.op identifica a intervenção. Na série complementar, diagnostico contém as contagens de alfas inesperados antes e depois da recuperação.

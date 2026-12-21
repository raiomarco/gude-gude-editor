# Reprodução da F128

Use o Git do fork com os objetos locais da candidata e da auditoria, Node 26, Playwright Core do runtime Codex, jq, Python 3, Vulkan NVIDIA, Xvfb e systemd de usuário. A pasta /tmp/gude-f128 deve estar livre. Execute na raiz da auditoria. Cada chamada de rodar.sh lança uma unidade assíncrona. Espere o término de cada uma antes de iniciar a próxima e confira o log de mesmo nome em /tmp/gude-f128. O lançador recusa carga acima de 60. Use as CPUs 8 a 15.

```bash
uptime
bash bancada/f128/preparar.sh
t=/tmp/gude-f128
bash "$t/a/rodar.sh" navegador
bash "$t/a/rodar.sh" piloto
bash "$t/a/rodar.sh" isolar
bash "$t/a/rodar.sh" variar
bash "$t/a/configurar.sh"
bash "$t/a/rodar.sh" bateria
bash "$t/a/rodar.sh" repetir
node bancada/f128/conferir.mjs "$t/dados"
(cd "$t" && node a/mapa.mjs && node a/contraste.mjs)
```

O preparador reúne os roteiros da F111, R8c e F109b e os RGBA históricos da F123. O piloto usa a F123 com espera pelas 13 tarefas. As sondas isolar e variar alteram só o código servido à página da F123. Os hashes de contraste.mjs correspondem às intervenções observadas nesta máquina. Para conferir os dados salvos, rode na raiz `node bancada/f128/conferir.mjs`. Para refazer a análise dos pixels já guardados, após preparar.sh copie a pasta bancada/f128/dados/rgba para /tmp/gude-f128/visual/e/ e rode os dois leitores dentro de /tmp/gude-f128.

A sonda repetir relê as superfícies depois do terceiro quadro. Ela reutiliza a cópia do roteiro criada por isolar e modificada por variar. As sondas são diagnósticas e não acionam a investigação de 300 controles. A bateria da candidata mantém o comparador original com os 300 controles automáticos. configurar.sh substitui as duas árvores de teste pelo mesmo commit da candidata. A referência visual continua sendo a v2.97 publicada. Na série com espera, a página do Worker só libera o Rapier após registrar o desenho pronto. Na série natural, libera após a captura da abertura. Sem Worker o preparo continua no quadro nas duas séries.

Os arquivos de tempo usam o Worker nas duas versões. A física usa as referências de 39535c19b2e2a7419da390d8d965c381053ea816. O controle negativo deve reproduzir os dois desvios esperados. O script da bateria conserva as tomadas completas em disco.

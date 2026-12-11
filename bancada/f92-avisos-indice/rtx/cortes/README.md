# F92 · Seis cortes na Maratona e em Tudo Caro

A fita F85 registra três cortes com a câmera acompanhando uma bolinha próxima ao bloco e três com a câmera parada junto ao piso. Cada tomada tem 93 quadros e uma abertura. Em cada quadro, a candidata repete uma variante do RGBA da base, com a mesma câmera efetiva, as mesmas poses e a mesma assinatura de física.

A v2.9 sem Worker compara `706a8ba` com `a174470`. Com Worker, o par compara a árvore de `git merge-tree --write-tree 5595e94 706a8ba` com `5595e94`, que inclui o Worker anterior à remoção da operação de corte. A otimizada compara `bcaaab6` com `fbe8957` com e sem Worker.

Os arquivos brutos registram as variantes do A/A e suas frequências. O quadro 0 nos registros identifica a abertura. A tabela inclui as correspondências exatas no A/A e o aceite da candidata pelo conjunto da base.

- [Tabela por pista, raster, DPR, Worker e custo](tabela.md)
- [Conjuntos e frequências na RTX](evidencias/resumo-rtx.jsonl) · [Conjuntos e frequências em software](evidencias/resumo-software.jsonl)

A RTX usa Chromium em janela X11 no Xvfb, com ANGLE/Vulkan da NVIDIA verificado a cada tomada. O raster em software usa o Chromium Headless Shell com Canvas, composição e rasterização em software verificados a cada tomada. Os dois rodam com escopo de 4 GiB. O preparo reutiliza os roteiros da F85 e da F92. O adaptador da F91 configura a janela RTX. O roteiro `conjunto.py` aplica o aceite quadro a quadro. Se uma candidata gerar um hash ausente, ele coleta pelo menos 30 tomadas adicionais da base e chega a 300 se o hash continuar ausente.

Na otimizada, a 2 ms, em DPR 2 e com Worker, os três primeiros quadros da porteira em Maratona tiveram um hash da candidata que as duas primeiras tomadas da base ainda não tinham produzido. As 33 tomadas adicionais da mesma `fbe8957` produziram o hash de cada quadro uma vez, na mesma tomada. O quadro 34 também apresentou A/A variável. O JSONL tem as frequências e os valores completos quadro a quadro.

No raster em software, o Chromium usou CPUs 20–27 nas combinações iniciais da v2.9 a 2 ms e CPUs 4–11 a partir da combinação seguinte. O Node ativo no CPU 28 só coordena a fita. Cada comparação usa a mesma afinidade para os dois controles e a candidata.

A prova fechou com 2.976/2.976 quadros, 192 cortes e 32 aberturas em cada raster.

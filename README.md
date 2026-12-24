# GUDE GUDE · Comparação do editor

Demonstração não oficial do fork do editor de pistas, com as duas versões na v2.97. O seletor usa as quatro pistas oficiais do editor, com opções de 200 ou 1.000 bolinhas. A semente é sempre `123456789`.

- **Um de cada vez** é o modo padrão. O original roda sozinho por 8 segundos. Seu iframe é removido antes da abertura do otimizado, que mede no mesmo espaço por mais 8 segundos. A tabela e as barras de FPS usam a largada e o último passo assinado que as duas versões completaram dentro do prazo.
- **Ao vivo** mostra os dois testes lado a lado com largada simultânea. Os dois iframes dividem a thread principal da aba. Use este modo para acompanhar as corridas.
Por padrão, as duas cópias executam o Testar na thread principal. A opção **Worker no otimizado** muda o motor de física desse lado.

A tabela informa FPS, tempo de trabalho no callback de cada quadro (média e p95), percentual de tempo real, duração do trecho e assinatura. 100% de tempo real equivale a 60 passos por segundo. O Worker calcula a assinatura no passo exato. Uma divergência nas assinaturas descarta a medição. Com **Worker no otimizado**, a assinatura desse lado é calculada dentro do Worker, enquanto o original a calcula na thread principal, dentro do tempo de cada quadro. Essa diferença favorece um pouco o otimizado na comparação de tempo, sem mudar o desenho nem a física. Para comparar só o tempo, use as duas cópias na thread principal. Trocar de aba ou redimensionar a janela durante a medição pede uma nova rodada.

## Rodar localmente

No checkout de `pages-2.97-c`, rode o servidor local.

```sh
python3 -m http.server 48726 --bind 127.0.0.1
```

Abra `http://127.0.0.1:48726/`. Para a bancada automatizada, aponte `PLAYWRIGHT_MODULE` para a instalação local de Playwright e passe o endereço acima para `node bancada/pages.mjs`. O teste roda a Maratona com 1.000 bolinhas em simples e 3D e confere a largada e as assinaturas de **Ao vivo**.

## Versões e prova de equivalência

A estrutura e os ganchos vêm de `pages-2.95` em `1086e21a885a7173e617aee5289fc479e23aef57`.

- `original/` usa a v2.97 em `d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b` com o [gancho do Testar](bancada/gancho-original-v2.97.diff).
- `otimizado/` usa `36c9993cbae0613ca2e72bab7fc85b1cf2d0547b` (`aud/integracao-28`: todos os PRs abertos e quatro melhorias que ainda vão virar PR) com os [ganchos do Testar e do Worker](bancada/gancho-otimizado-v2.97.diff).

Duas provas comparam `36c9993c` com a v2.97:

- [Física e sequências de edição](https://github.com/raiomarco/gude-gude-editor/tree/aud/p158/bancada/p158), em Node: 57 de 57 casos de física e 1.002 sequências iguais.
- [Imagem e uso no Chrome](https://github.com/raiomarco/gude-gude-editor/tree/aud/i160/bancada/i160): 451 de 451 cenas do editor e do Testar iguais, com o canvas desenhado por software.

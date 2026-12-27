# GUDE GUDE · Comparação do editor

Demonstração não oficial do fork do editor de pistas, com as duas versões na v3.0. O seletor usa as quatro pistas oficiais do editor, com opções de 200 ou 1.000 bolinhas, sempre em velocidade 1x. A semente é sempre `123456789`.

- **Um de cada vez** é o modo padrão. O original roda sozinho por 8 segundos. Seu iframe é removido antes da abertura do otimizado, que mede no mesmo espaço por mais 8 segundos. A tabela e as barras de FPS usam a largada e o último passo assinado que as duas versões completaram dentro do prazo.
- **Ao vivo** mostra os dois testes lado a lado com largada simultânea. Os dois iframes dividem a thread principal da aba. Use este modo para acompanhar as corridas.
Por padrão, as duas cópias executam o Testar na thread principal. A opção **Worker no otimizado** muda o motor de física desse lado.

A tabela informa FPS, tempo de trabalho no callback de cada quadro (média e p95), percentual de tempo real, duração do trecho e assinatura. 100% de tempo real equivale a 60 passos por segundo. O Worker calcula a assinatura no passo exato. Uma divergência nas assinaturas descarta a medição. Com **Worker no otimizado**, a assinatura desse lado é calculada dentro do Worker, enquanto o original a calcula na thread principal, dentro do tempo de cada quadro. Essa diferença favorece um pouco o otimizado na comparação de tempo, sem mudar o desenho nem a física. Para comparar só o tempo, use as duas cópias na thread principal. Trocar de aba ou redimensionar a janela durante a medição pede uma nova rodada.

## Rodar localmente

No checkout de `pages-3.0`, rode o servidor local.

```sh
python3 -m http.server 48726 --bind 127.0.0.1
```

Abra `http://127.0.0.1:48726/`. Para a bancada automatizada, aponte `PLAYWRIGHT_MODULE` para a instalação local de Playwright e passe o endereço acima para `node bancada/pages.mjs`. O teste roda a Maratona com 1.000 bolinhas em simples e 3D e confere a largada e as assinaturas de **Ao vivo**.

## Versões e prova de equivalência

A estrutura e os ganchos vêm de `pages-2.97-d` em `4add68389568402891312022569b47714b4e25c5`.

- `original/` usa a v3.0 em `4c7ba5b6d39065fd809c0df58795f2675fa250b7` com o [gancho do Testar](bancada/gancho-original-v3.0.diff) e `versao-do-pacote.txt` atualizado para `3.0`.
- `otimizado/` usa `70f84389d8508cc4ca39d7103f6864f7bf145e52` (`aud/v300-integracao`: os 24 PRs integrados sobre a v3.0) com os [ganchos do Testar e do Worker](bancada/gancho-otimizado-v3.0.diff) e `versao-do-pacote.txt` atualizado para `3.0`.

A prova compara `70f84389` com a v3.0 pura (`4c7ba5b6`):

- [Imagem, grade adiada, Worker, uso e abertura no Chrome](https://github.com/raiomarco/gude-gude-editor/tree/aud/v300-navegador/bancada/v300-navegador) (`9b5805a50526c8943f5b9b09127e0d2602ad8e7b`): 500 de 500 cenas iguais em RGBA e estado, com o canvas desenhado por software — 97 cenas do editor, 205 do Testar na thread principal, 148 do Testar com Worker, 12 de queda com grade adiada e 38 de uso real com mouse e teclado — além de 12 de 12 módulos em `modulepreload` sem 404 ou avisos no console e 7 controles plantados acusados.
- [Base de física da v3.0](https://github.com/raiomarco/gude-gude-editor/tree/aud/v300-navegador/bancada/v300) (`e992805e6f01a59923ff87e51fc2dfeb536ecd6e`): 64 casos de referência sobre a v3.0 pura, incluindo pistas novas com FREIO e BARREIRA.

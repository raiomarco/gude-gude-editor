# GUDE GUDE · Comparação do editor

Demonstração não oficial do fork do editor de pistas, com as duas versões na v2.97. O seletor usa as quatro pistas oficiais do editor, com opções de 200 ou 1.000 bolinhas. A semente é sempre `123456789`.

- **Um de cada vez** é o modo padrão. O original roda sozinho por 8 segundos. Seu iframe é removido antes da abertura do otimizado, que mede no mesmo espaço por mais 8 segundos. A tabela e as barras de FPS usam a largada e o último passo assinado que as duas versões completaram dentro do prazo.
- **Ao vivo** mostra os dois testes lado a lado com largada simultânea. Os dois iframes dividem a thread principal da aba. Use este modo para acompanhar as corridas.
Por padrão, as duas cópias executam o Testar na thread principal. A opção **Worker no otimizado** muda o motor de física desse lado.

A tabela informa FPS, tempo de trabalho no callback de cada quadro (média e p95), percentual de tempo real, duração do trecho e assinatura. 100% de tempo real equivale a 60 passos por segundo. O Worker calcula a assinatura no passo exato. Uma divergência nas assinaturas descarta a medição. Com **Worker no otimizado**, a assinatura desse lado é calculada dentro do Worker, enquanto o original a calcula na thread principal, dentro do tempo de cada quadro. Essa diferença favorece um pouco o otimizado na comparação de tempo, sem mudar o desenho nem a física. Para comparar só o tempo, use as duas cópias na thread principal. Trocar de aba ou redimensionar a janela durante a medição pede uma nova rodada.

## Rodar localmente

No checkout de `pages-2.97-d`, rode o servidor local.

```sh
python3 -m http.server 48726 --bind 127.0.0.1
```

Abra `http://127.0.0.1:48726/`. Para a bancada automatizada, aponte `PLAYWRIGHT_MODULE` para a instalação local de Playwright e passe o endereço acima para `node bancada/pages.mjs`. O teste roda a Maratona com 1.000 bolinhas em simples e 3D e confere a largada e as assinaturas de **Ao vivo**.

## Versões e prova de equivalência

A estrutura e os ganchos vêm de `pages-2.95` em `1086e21a885a7173e617aee5289fc479e23aef57`.

- `original/` usa a v2.97 em `d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b` com o [gancho do Testar](bancada/gancho-original-v2.97.diff).
- `otimizado/` usa `c810c65ec5a0162a5cd652953e9fffeb14058b9d` (`aud/integracao-33`: lista final com 24 PRs sobre a v2.97, sem os antigos PRs 28, 29, 35 e 37 e com os PRs 13 e 32 atualizados) com os [ganchos do Testar e do Worker](bancada/gancho-otimizado-v2.97.diff).

Duas provas comparam `d9377623`, a mesma árvore antes dos últimos consertos no desenho e no Worker, com a v2.97:

- [Física, grade e sequências de edição](https://github.com/raiomarco/gude-gude-editor/tree/aud/p181/bancada/p181), em Node: 57 de 57 casos de física, 60 de 60 casos de Worker com grade nova, 22 pistas em ciclos e célula a célula, 4.000 cenas de roleta, 1.002 sequências de edição, 240 corridas e 248 sequências de tecla segurada iguais.
- [Imagem, grade adiada, Worker e uso no Chrome](https://github.com/raiomarco/gude-gude-editor/tree/aud/i184/bancada/i184): 451 de 451 cenas do editor e do Testar, 52 de 52 extras, 73 de 73 cenas de corrida com Worker real (mais 5 de 5 casos de falha e convivência com a grade nova) e 12 de 12 casos de grade incompleta (98 quadros em `N`, `S` e `T`, mais 7 de 7 comportamentos) iguais, com o canvas desenhado por software.

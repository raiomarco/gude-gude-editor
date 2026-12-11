# GUDE GUDE · Comparação do editor

Demonstração não oficial do fork do editor de pistas, com as duas versões na v2.9. O seletor usa as quatro pistas oficiais do editor, com opções de 200 ou 1.000 bolinhas. A semente é sempre `123456789`.

- **Um de cada vez** é o modo padrão. O original roda sozinho por 8 segundos. Seu iframe é removido antes da abertura do otimizado, que mede no mesmo espaço por mais 8 segundos. A tabela e as barras de FPS usam a largada e o último passo assinado que as duas versões completaram dentro do prazo.
- **Ao vivo** mostra os dois testes lado a lado com largada simultânea. Os dois iframes dividem a thread principal da aba. Use este modo para acompanhar as corridas.
Por padrão, as duas cópias executam o Testar na thread principal. A opção **Worker no otimizado** muda o motor de física desse lado.

A tabela informa FPS, tempo de trabalho no callback de cada quadro (média e p95), percentual de tempo real, duração do trecho e assinatura. 100% de tempo real equivale a 60 passos por segundo. O Worker calcula a assinatura no passo exato. Uma divergência nas assinaturas descarta a medição. Com **Worker no otimizado**, a assinatura desse lado é calculada dentro do Worker, enquanto o original a calcula na thread principal, dentro do tempo de cada quadro. Essa diferença favorece um pouco o otimizado na comparação de tempo, sem mudar o desenho nem a física. Para comparar só o tempo, use as duas cópias na thread principal. Trocar de aba ou redimensionar a janela durante a medição pede uma nova rodada.

## Rodar localmente

No checkout de `pages-2.9`, rode o servidor local.

```sh
python3 -m http.server 48726 --bind 127.0.0.1
```

Abra `http://127.0.0.1:48726/`. Para a bancada automatizada, aponte `PLAYWRIGHT_MODULE` para a instalação local de Playwright e passe o endereço acima para `node bancada/pages.mjs`. O teste roda a Maratona com 1.000 bolinhas em simples e 3D e confere a largada e as assinaturas de **Ao vivo**.

`original/` usa a v2.9 em `a174470` com o [gancho da demo](bancada/gancho-original-v2.9.diff).
`otimizado/` usa `ad3970f` (branch `otimizado-2.9`) com os ganchos da demo no Testar e no Worker. Desde `0fb1ad8`, entraram a máscara da sombra da plataforma, o recuo curto do Worker na placa de vídeo, o pincel cego sem `Proxy` e a cópia do cenário, a abertura do Testar 3D, o cache de trechos no arrasto e a sonda de raster adiada para depois do carregamento.
A F91 reutiliza as grades na largada de checkpoint. A F92b indexa o chão nos avisos de choque entre canhões e valida os pisos antes de montar a grade.
A F93 restaura o mundo vazio em pistas grandes no Recomeçar e prepara a revisão da pista no Worker quando o editor está ocioso.
Os caminhos relativos permitem servir a página sob um subdiretório.

## Histórico

### Integração otimizado — I3

A cópia em `otimizado/` usa o jogo de `2204710`, com a F16 do editor, a F15 dos choques entre canhões e a F17 da criação da simulação. Os ganchos de largada e assinatura da demo continuam nos módulos do Testar e do Worker.

### Integração otimizado — F19

A cópia em `otimizado/` usa o desenho de `c8af61a`. A F19 reaproveita texturas, atlas por zoom e miniaturas, e reduz as cópias transparentes dos topos no Chromium. Os ganchos de demonstração continuam ativos.

Física: Rapier 2D 0.14 (Apache-2.0). Ícones: Tabler Icons (MIT, ver `original/icones/LICENCA-TABLER.txt`).

### Rodada 2 — v2.0

Os arquivos de `original/` vêm de `6e572f1` byte a byte. O gancho em `externo.js` é a única diferença. Ele usa o Testar da v2.0, fixa a semente escolhida e registra assinaturas nos mesmos passos que o lado otimizado. [Diff do gancho](bancada/gancho-original-v2.0.diff).

No lado otimizado, o Worker devolve as assinaturas junto com os retratos. O comparador valida o mesmo número de passos em ambas as versões. A medição usa um quadro de cada vez. No modo ao vivo, a página manda a mesma largada aos dois quadros.

A bancada `bancada/pages.mjs` exercita os dois visuais em medição, com e sem Worker, e os dois motores ao vivo.

### I4 — queda no otimizado

A cópia em `otimizado/` usa o jogo da `otimizado-2.0` em `509e9da`. A integração recorta o apagamento da sombra, acelera a atualização dos ladrilhos, reaproveita a rampa e limita a deduplicação da grade às células recalculadas em cada queda.

O gancho da demo registra as assinaturas nos mesmos passos nos dois motores. O `bancada/README.md` da branch `otimizado-2.0` traz os resultados da queda na Maratona.

### Rodada 3 — v2.5

`original/` usa o commit `d2f2987`. O único arquivo diferente é
`externo.js`, com o [gancho da demo](bancada/gancho-original-v2.5.diff).
`otimizado/` usa a integração I4 da branch `otimizado-2.5`, com a coleta de
assinaturas na principal e no Worker. A base das duas versões inclui o
formato 8, o corredor de 1 bolinha, o novo nariz da Divisão, o pino liso e
as quatro faixas de chegada.

### Rodada 4 — v2.7

`original/` usa o editor do Felps em `0741412`. O único arquivo com
alterações é `externo.js`, com o [gancho da demo](bancada/gancho-original-v2.7.diff).
`otimizado/` usa a integração I4 da branch `otimizado-2.7`. Nos dois
lados, o Testar 2D usa as camadas do chão e das paredes da v2.7 e os
editores usam o zoom suave da rodinha. O lado otimizado também oferece o
Worker de física.

A cópia de `otimizado/` inclui a correção da queda de
`otimizado-2.7` em `5a789e8`. A bancada `bancada/pages.mjs` passou em janela
X11 no subcaminho local `/gude-gude-editor/`, nos quatro ensaios de medição e
nas duas largadas ao vivo.

### F31 — desenho em janela

A cópia em `otimizado/` usa o desenho de `8078318`, com os caminhos
incrementais do simples, o reaproveitamento de piso e rampa nos ladrilhos,
a geometria compartilhada entre fases dos turbos e o atlas sob demanda no
zoom. O gancho da demonstração continua coletando assinaturas nos dois motores.

A bancada `bancada/pages.mjs` passou em janela X11 no subcaminho local
`/gude-gude-editor/`, nos quatro ensaios de medição e nas duas largadas ao vivo.

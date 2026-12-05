# Parte 2 · Poupa pares sem contato com o Rapier recompilado (opcional)

Quando a boca enche, centenas de bolinhas ficam no mesmo lugar embaixo dela. Seus colisores continuam no Rapier com grupo zero. O motor guarda os pares e já recusa o contato pelo grupo.

O Rapier pode reaproveitar essa decisão até um dos grupos mudar. O patch também usa os elos anteriores do grafo para remover pares diretamente, com as mesmas arestas e ordem de resolução.

## Rascunho local

`pr/funis-rapier` (`1de6b571b3bcbdcd62802ffe710889ff9e270a18`) tem um commit sobre a v2.7 (`0741412`), independente da [parte JS](funis-js.md). O commit inclui o patch Rust, a licença e o WASM recompilado no pacote `rapier2d-compat-0.14.0.es.js`.

Os 22 imports e 434 exports do WASM coincidem com os do original. A receita fixa a versão do Rapier e a toolchain. Cada atualização do pacote exige reaplicar o patch, recompilar e conferir a ABI e a física. [Receita e comandos](../spike-funis/README.md#reprodução)

Com 1.000 bolinhas, o Rapier sozinho ficou praticamente empatado em Funis e reduziu a média por passo em 6,8% no Funil com pinos, na mediana por par contra a v2.7. Com o JS aplicado, acrescentou 6,1% no Funil com pinos. [Matriz completa](../spike-funis/partes.md)

## Provas na v2.7

O Rapier sozinho e junto com o JS reproduziram as 43 referências e os 14 snapshots do Rapier, incluindo a boca cheia. A comparação de pixels desta revisão ficou pendente por causa da reserva da GPU. [Provas e tomadas](../spike-funis/partes.md)

## Encaixe com os PRs

`pr/leituras-rapier` altera o mesmo arquivo do Rapier. O empacotador pode trocar o WASM na cola daquela branch, conferindo a ABI. O merge textual com `pr/pas-rapidas` e `pr/queda-ladrilhos` mantém os conflitos que já existiam com a v2.7. [Recibo por head](../spike-funis/encaixes-partes.json)

O [rascunho original](../spike-funis/README.md) (`pr/funis`, `938af14`) preserva a primeira medição das duas mudanças juntas.

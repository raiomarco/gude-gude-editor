# F91 · Seis cortes na RTX passaram nos 24 cenários

A rodada fecha **2.232/2.232 quadros RGBA**, 24 aberturas e 144 cortes. Todos os quadros comparados tiveram a mesma câmera efetiva, as mesmas poses e a mesma assinatura de física. A v2.9 cobre 744 quadros sem Worker. A otimizada cobre 1.488 quadros com e sem Worker. O Chromium 159.0.8154.58 abriu em X11 no Xvfb com a RTX 4090 via ANGLE/Vulkan e Canvas, rasterização e composição acelerados.

A tabela usa a regra de 10/12. Em Maratona, DPR 2, sem Worker, a 9 ms na v2.9, os quadros 1 a 3 da porteira têm dois hashes da base, uma ocorrência de cada hash por quadro. A candidata repetiu a segunda tomada da base nos três. A rodada nova acrescenta 9 quadros com variantes observadas na base da otimizada. Nenhuma candidata ficou fora do conjunto. Os JSONL registram o número do quadro, os hashes e suas frequências. Quadro 0 nesses registros identifica a abertura.

A v2.9 tem Testar síncrono, e a tentativa de juntar o PR ao Worker legado de `5595e94` acusa conflito em `externo.js`. A prova de física da v2.9 com Worker, na auditoria original, encaminha as posições para o Worker de teste e tem cobertura própria.

- [Tabela por pista, DPR, Worker e custo](tabela.md)
- [Hashes e frequência da rodada anterior](evidencias/f91-cortes-historico.jsonl)
- [Hashes e frequência da rodada nova](evidencias/resumo-novo.jsonl)
- [Sonda do Chromium](evidencias/validacao.log)

Para reproduzir, prepare a F85 como no roteiro de retomada do diretório pai em `/tmp/gude-rtx4-test`. Depois de aplicar `adaptar-cortes-rtx.py`, aplique `roteiros/conjunto.py` a `medir-f85.mjs`. Instale o lançador Chromium em janela e use `lancar.sh` com `carga.sh` na pasta `bin` para iniciar `cortes.sh f91`. Os casos já medidos estão no diretório pai.

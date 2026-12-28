# Pista IA (MCP)

Servidor local para montar e testar pistas no GUDE GUDE v3.0, modo cima.
Na raiz do repositório, rode com Node.js recente (testado no 26).

```bash
node bancada/pista-ia/servidor.mjs
```

O cliente usa MCP por stdio, com uma mensagem JSON por linha. O servidor
processa uma chamada por vez. Fechar a entrada encerra a sessão e cancela o
navegador em uso. As quatro ferramentas de motor funcionam sem Chrome e sem
pacotes npm.

## Ferramentas

| Nome | Uso |
|------|-----|
| `listar_blocos` | Catálogo com nomes, parâmetros, faixas e passos. |
| `montar` | Recebe `pecas` em sequência ou `blocos` com posições. Devolve `ok`, erros, avisos, contagem e tamanho. Encaixes soltos impedem gerar o código. |
| `codigo` | Gera e relê o código da pista. Com `codigo`, devolve nome, autor, tema, jogo e blocos com posição. |
| `simular` | Recebe `pista` ou `codigo`, de 1 a 1.000 bolinhas (padrão 200) e de 1 a 5 sementes (padrão `[1]`). |
| `imagem` | Recebe `pista` ou `codigo`. Devolve um item MCP `image` com `mimeType: image/png` e `data` em base64. |
| `testar_no_editor` | Abre a pista pelo código e usa **Gerar código**. Testa desde a largada com 300 bolinhas em 8×, preenche nome e autor e compara o texto gerado. |

Envie uma forma de pista por chamada. O limite de 200 blocos inclui os dois
caminhos de cada `ramo`. Depois de uma divisão, use
`{"ramo":[[{"tipo":"reta"}],[{"tipo":"reta"}]]}` para especificar as duas listas.
A montagem verifica geometria e encaixes. Para conferir a ida e volta pelo
formato do jogo, use `codigo`.

```json
{
  "name": "montar",
  "arguments": {
    "nome": "Teste",
    "jogo": "3.0",
    "pecas": [
      { "tipo": "comeco", "comprimento": 500 },
      { "tipo": "reta", "comprimento": 300 },
      { "tipo": "final" }
    ]
  }
}
```

Para simular, fotografar ou testar, coloque o objeto de `arguments` em `pista`
ou envie o código final. As três ferramentas releem esse código para usar a
versão gravada, que afeta o rebote dos bumpers. A simulação separa as
`presas` pela regra da física e as `pendentes` ainda sem desfecho aos 120 s.
Some os comprimentos dessas listas a `chegaram` e `quedas` para conferir o total.

## Chrome headless

Só `imagem` e `testar_no_editor` abrem Chrome e um servidor HTTP temporário em
127.0.0.1. Ambos fecham ao terminar a chamada. O módulo compartilhado com
os roteiros da rodada 2 procura Chrome em Aplicativos no macOS e em
`/usr/bin` no Linux. Procura `playwright-core` local, no busbar-mcp do usuário
e no cache Bun da rodada 2. Para escolher os arquivos, passe no ambiente do servidor
`GUDE_CHROME` (executável) e `GUDE_PLAYWRIGHT` (arquivo `index.mjs`).

A imagem padrão mostra a pista inteira vista de cima. A largura padrão é
1.280 px, com faixa de 480 a 1.920, proporção 16:10 e PNG de até 3 MiB.
Com `segundo` de 0 a 120, o desenho 3D do jogo enquadra o grupo mais denso
de bolinhas vivas. A foto usa 200 bolinhas, semente 1 e passos fixos.
Se todas já chegaram ou saíram, escolha um segundo anterior.

```json
{"name":"imagem","arguments":{"codigo":"IDARvvqnnNf01XAKw2BtbTTVGqw5aoJHqykmF4rUcRqTlaosEos..Qj6.emUqXZ9OAAcV9","segundo":5}}
```

O teste do editor usa a semente escolhida pelo próprio editor. Reserve até
300 s no cliente. Confira `passou`, a mensagem `fim`, os `erros` da página,
`gerado` e `codigoIgual` (ignora espaços no código de entrada). O editor pode
aprovar uma pista com quedas ou presas se pelo menos uma bolinha chegar.
Falhas de entrada ou execução voltam com `isError` e uma mensagem em `erro`.

## Prova reproduzível

```bash
node bancada/pista-ia/exemplo.mjs
node bancada/pista-ia/aceite.mjs bancada/pista-ia/prova
```

O primeiro exemplo usa apenas Node. O segundo usa o cliente oficial
`@modelcontextprotocol/client` (testado em 2.3.1). Aponte `GUDE_MCP_DIST` para
o diretório `dist` desse pacote se ele estiver fora de
`~/.local/share/busbar-mcp/node_modules/@modelcontextprotocol/client`.
O roteiro grava os PNGs e o código no diretório informado, substituindo arquivos
de mesmo nome. Ele corrige um segundo Começo para Final na pista Zigue de
Alagoas, confere as 20 peças, simula duas sementes e exige 200 chegadas em cada.
Depois verifica as duas imagens e a igualdade do código no editor para as quatro
pistas. Os códigos de referência estão em `../pistas-live/rodada2/codigos/`.

[Zigue de Alagoas](prova/zigue.txt) · [Vista de cima](prova/zigue.png) · [Pelotão aos 5 s](prova/zigue-3d.png)

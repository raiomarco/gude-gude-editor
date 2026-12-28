# Pista IA (MCP)

Servidor MCP por stdio para uma IA montar, simular e codificar pistas do GUDE GUDE (modo cima, física v3.0), sem dependências npm.

## Rodar o servidor

Na raiz do repositório (onde ficam `blocos.js` e `rapier`):

```bash
node bancada/pista-ia/servidor.mjs
```

O protocolo é MCP (JSON-RPC com cabeçalho `Content-Length`), entrada e saída no stdin/stdout.

## Exemplo completo

```bash
node bancada/pista-ia/exemplo.mjs
```

Sobe o servidor, monta uma pista de ~15 peças com erro proposital, corrige, simula duas sementes e imprime o código.

## Ferramentas

| Nome | Uso |
|------|-----|
| `listar_blocos` | Catálogo de tipos, descrição e parâmetros (min, max, passo). |
| `montar` | `pecas` (sequência) ou `blocos` (livre) → erros, avisos, contagem e tamanho. |
| `simular` | `pista` ou `codigo`, `bolinhas` (≤1000), `sementes` (≤5). |
| `codigo` | Gera texto a partir da pista ou decodifica texto em peças. |

## Exemplo de chamada (montar)

```json
{
  "name": "montar",
  "arguments": {
    "nome": "Teste",
    "pecas": [
      { "tipo": "comeco", "comprimento": 500 },
      { "tipo": "reta", "comprimento": 300 },
      { "tipo": "final" }
    ]
  }
}
```

Resposta (texto JSON na ferramenta): `ok`, `erros`, `avisos`, `pecas`, `tamanho` `{ largura, altura }`.

Motor compartilhado com `bancada/pistas-live/gude-pista.mjs`. Códigos de referência em `bancada/pistas-live/rodada2/codigos/`.
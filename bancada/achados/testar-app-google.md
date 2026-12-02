# Testar agora explica a falha e volta ao editor

F13 · 02/12/2026 · O WebKit sem WebAssembly reproduziu o teste vazio. A correção foi validada em bancada. Falta identificar o aparelho da live e confirmar a falha dentro do app do Google.

## O que aconteceu em bancada

O relato da live às 01h49 (Brasília) foi de falha dentro do app do Google e sucesso no Chrome. Usei a base `bancada` (`395c6fc`), a pista oficial **Grande Prêmio** (`cima3`) carregada por código, 200 bolinhas e o botão **Testar** do editor. Os navegadores Playwright rodaram no surge, nas CPUs 30–31, com servidor estático em `127.0.0.1`.

| Cenário na base | Simples (2D) | 3D | Console / erro de página |
| --- | --- | --- | --- |
| WebKit 27.2, revisão 2388, perfil iPhone 13 | Abriu e desenhou | Abriu e desenhou sem filtro de canvas | Sem erros |
| Mesmo WebKit, `delete window.WebAssembly` antes da página | Tela vazia, sem simulação | Tela vazia, sem simulação | `Unhandled Promise Rejection: ReferenceError: Can't find variable: WebAssembly` |
| Chromium 159.0.8154.6, viewport móvel 393 × 852, DPR 3 | Abriu e desenhou | Abriu e desenhou | Sem erros |
| Mesmo Chromium móvel, UA Android 15 com `; wv` | Abriu e desenhou | Abriu e desenhou | Sem erros |
| Mesmo Chromium móvel, limites de 384 MiB e 128 MiB | Abriu e desenhou | Abriu e desenhou | Sem erros |
| Chromium móvel sem `ctx.filter` ou, em outra rodada, sem `structuredClone` | Abriu e desenhou | Abriu e desenhou | Sem erros |
| Chromium móvel com HTTP 503 só no módulo Rapier | Tela vazia, sem simulação | Tela vazia, sem simulação | `TypeError: Failed to fetch dynamically imported module` e HTTP 503 |
| Chromium móvel com `Content-Security-Policy: script-src 'self'` só no HTML | Tela vazia, sem simulação | Tela vazia, sem simulação | `CompileError: WebAssembly.instantiate()` com violação de CSP |

No Chromium móvel, DPR 3 resultou em canvas de 786 × 1704 pelo teto de DPR 2. O limite de memória foi `MemoryMax` do cgroup com swap zero e incluiu o navegador, o Playwright e o servidor. Na base o pico foi 126,5 MiB com teto de 384 MiB e 114,9 MiB com teto de 128 MiB, ambos com zero eventos de OOM. A 112 MiB a rodada foi encerrada pelo cgroup antes de medir os modos, com um `oom_kill` e código 137.

## Causa provável e o que falta confirmar

- **Fato no código.** [`externo.js`](../../externo.js) só baixa o módulo do Rapier (~1,55 MB, com Wasm embutido em base64) ao entrar no teste. Na base, a tela abria antes de `import()` e `RAPIER.init()` terminarem. Rejeições escapavam de `recomecar()` e o loop de desenho não começava. Os dois modos usam a mesma física.
- **Hipótese para o aparelho.** Uma falha antes do primeiro quadro, em especial na carga do Rapier ou na inicialização do Wasm, é compatível com o relato. Ausência da API, CSP e erro de rede reproduziram esse sintoma sob condições controladas. O 3D sem filtro continuou funcionando. Uma falha de canvas ou de alocação sob outra carga segue possível. `structuredClone` não é usado pelo código do editor nesse caminho.
- **Android.** Em 2024, a CMA registrou em consulta ao Google que os resultados do app Search abriam em Chrome Custom Tabs quando o Chrome estava habilitado. A documentação do Google consultada em 02/12/2026 confirma a opção de abrir dentro do app ou fora. Ela não lista restrições de Wasm ou de módulos para esse fluxo. Trocar o UA no Playwright aproxima a identificação do cliente, enquanto o motor continua sendo o Chromium de desktop. [CMA, §§ 2.56 e 5.4](https://assets.publishing.service.gov.uk/media/668807ac7541f54efe51ba6c/WP4_-_In-app_browsing_within_the_iOS_and_Android_mobile_ecosystems.pdf#page=52) · [Ajuda do Google para Android](https://support.google.com/websearch/answer/7013866?co=GENIE.Platform%3DAndroid)
- **iOS.** A ajuda do Google confirma a navegação interna. A Apple documenta WebKit como padrão para apps que navegam na web, com exceções por entitlement. As fontes consultadas em 02/12/2026 não identificam qual componente WebKit o app Search usa nessa versão. [Ajuda do Google para iOS](https://support.google.com/websearch/answer/7013866?co=GENIE.Platform%3DiOS) · [Apple, diretriz 2.5.6](https://developer.apple.com/app-store/review/guidelines/#software-requirements)
- **Modo de Bloqueio.** A Apple documenta restrições à navegação em apps. Há um relato de iOS 27 no rastreador do WebKit que registra a remoção de `WebAssembly` com o modo ativo. Desde o Safari 18.4, o WebKit também pode rodar Wasm com JIT desligado. A simulação local reproduz a ausência da API. [Apple, Modo de Bloqueio](https://support.apple.com/en-sg/105120) · [WebKit, bug 324968](https://bugs.webkit.org/show_bug.cgi?id=324968) · [Notas do WebKit para Safari 18.4](https://webkit.org/blog/16574/webkit-features-in-safari-18-4/#webassembly)
- **Filtro de canvas.** O WebKit implementou `CanvasRenderingContext2D.filter` em 25/04/2024. Em consulta de 02/12/2026, a tabela de compatibilidade o indicava desativado por padrão no Safari e no Safari iOS até 27.2, que a Apple lançou em 26/10/2026. O WebKit local também não apresentou a propriedade. [Implementação do WebKit](https://bugs.webkit.org/show_bug.cgi?id=198416#c16) · [Dados de compatibilidade do MDN](https://github.com/mdn/browser-compat-data/blob/main/api/CanvasRenderingContext2D.json) · [Notas do Safari](https://developer.apple.com/documentation/safari-release-notes?changes=_6)

O surge tem Android Studio e `/dev/kvm`, mas a busca local não encontrou `adb`, o executável do emulador nem uma imagem AVD. Para testar o app real em emulador seria preciso baixar Emulator, Platform-Tools e uma imagem x86_64 com Google Play, além de instalar o app Google se faltar na imagem. [Android Developers — imagens AVD](https://developer.android.com/studio/run/managing-avds#system-image)

## O que a correção faz

- Sem a API de WebAssembly, mostra o recado antes de abrir a tela de teste ou pedir o Rapier. O recado orienta a abrir no Chrome ou Safari.
- Se a pista, a física ou o canvas do teste falhar, fecha o teste, devolve a edição e mostra a etapa com o erro resumido. O console guarda o erro completo. Se voltar ao editor durante a carga, a abertura antiga para ali.
- Sem `ctx.filter`, desenha as sombras sem desfoque. Se a criação ou um quadro do 3D lançar erro, retoma o desenho em 2D com aviso e mantém a simulação. Se o canvas principal estiver indisponível, volta ao editor.

## Como testar

1. Sirva o checkout localmente com `taskset -c 30-31 python3 -m http.server 49173 --bind 127.0.0.1`. Encerre com Ctrl+C ao terminar.
2. Gere o código abaixo, cole em **Abra um Código**, clique **Abrir**, depois **Testar**. No teste clique **3D**, **Largar**, **Recomeçar** e **Editor**. Confirme que os quadros avançam nos dois modos e que o editor volta à mesma pista.

   ```bash
   node --input-type=module -e 'import { PISTAS_OFICIAIS } from "./blocos.js"; import { codificar } from "./codigo.js"; console.log(codificar(PISTAS_OFICIAIS.cima3, "Bancada F13"));'
   ```

3. No Playwright, use `context.addInitScript(() => { delete window.WebAssembly })` **antes** de navegar. Na base, o erro de página acima acompanha a tela vazia. Na correção, o editor mostra o recado e a aba de rede fica sem requisição do Rapier. Para simular falha só de 3D, devolva `null` em `HTMLCanvasElement.getContext` para canvases temporários após abrir o teste em 2D. Ao clicar em **3D**, deve aparecer **Continuando em 2D**, com a simulação ainda disponível para **Largar**.
4. No aparelho do relato, abra a mesma URL e o mesmo código pelo app do Google e pelo Chrome. Registre SO e versão, versão do app, modo de navegação, recado do editor e erro completo do console, se disponível. No iPhone, registre também se o Modo de Bloqueio está ativo. O VOD pode ajudar a identificar o aparelho.

## Verificação de regressão

Na correção, a matriz de navegadores saudáveis passou nos dois modos, inclusive sob 128 MiB. A compilação rejeitada, a criação de simulação que lança erro, o canvas principal que retorna `null` e a perda de contexto devolvem a edição com recado. Um contexto temporário `null` e uma falha induzida durante o quadro 3D acionam a volta ao 2D e permitem largar. Os testes de retry do Rapier e de voltar ao editor durante a importação também passaram.

Capturas da tela inteira de teste em Chromium 159.0.8154.6, 1200 × 800, com `Math.random` e o tempo de desenho fixados e a simulação pausada para a foto. A métrica AE do ImageMagick deu **zero pixels diferentes** em cada par e os PNGs tinham SHA-256 idêntico.

| Modo | SHA-256 antes e depois |
| --- | --- |
| Simples (2D) | `48d2d6b3e644a49bff16dd0d96fec465ffae9a0b9b519bf0821788e6a0b7a1f5` |
| 3D | `0ab1daedbc7e926356d2f4ed10540a36062b69bebc8c27f1d24d27dba5b972c5` |

O conferidor da física marcou **IGUAL nos 8 de 8 casos** (quatro pistas, 200 e 1.000 bolinhas, 60 segundos). Comando `node bancada/conferir.mjs comparar . bancada/referencia-c0bf620.json`.

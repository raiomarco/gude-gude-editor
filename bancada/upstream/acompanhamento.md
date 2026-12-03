# Acompanhamento do upstream (repo do Felps)

Só leitura: nada de comentar, reagir ou abrir issue sem o Marco (regra de 03/12/2026).
A vigia agendada no T3 («GUDE · vigia do upstream do Felps», de hora em hora) compara o
`main`, os PRs, as issues e a lista de repos da conta FelpsFelpsFelps com o último estado visto (`.git/gude-upstream-visto`,
`.git/gude-prs-visto`, `.git/gude-itens-visto`, `.git/gude-repos-visto`) e avisa a Liderança do GUDE GUDE quando muda.
Horários em Brasília.

| Data | Item | O que é | O que muda pra nós |
|---|---|---|---|
| 01/12 20h44 | `c0bf620` (1.95) | Versão base da 1ª rodada | Base da `otimizado` (91b4bbe) e da medição oficial M1 |
| 01/12 02h21 | PR #1 (CostaJoseff), aberto | Ligação automática entre saídas e entradas no editor (`ligacao.js` novo, `index.html`) | Mexe no editor; conferir conflito com a F16 nos PRs nossos |
| 02/12 20h45 | `6e572f1` (v2.0) | 14 arquivos, +1818/−238 (física, desenho, editor, código, tartaruga, externo, `marca.js`) | Rodada 2: `main` do fork sincronizada; frentes R2 (otimizado e página), A4 (reauditoria e catálogo), R3 (parede, mapa, Rapier novo) |
| 02/12 23h20 | PR #2 (Rafael Belegante), FECHADO sem merge pelo próprio autor, sem comentários | «Desempenho com milhares de bolinhas (física + desenho do teste)»: dois commits sobre a 1.95, incluindo CCD só para bolinhas acima de 20 m/s | Não foi recusa do Felps (fechado pelo autor, sem comentário): não é sinal do que ele aceita. A medição (frente P2) segue, para saber se muda a assinatura e se soma com a F1/F3 |
| 03/12 00h50 | Discussions | Desligado no repo (`has_discussions: false`) | Nada a acompanhar |
| 03/12 00h55 | Repos da conta FelpsFelpsFelps | 2 públicos: `gude-gude-editor` (último push 02/12 20h45) e `avisos-e-sorteios` (último push 29/11 21h07) | Repo novo do GUDE GUDE (jogo, corrida, servidor) ou algo do jogo no `avisos-e-sorteios` → avisar na hora; se for do projeto, fork e acompanhamento como o editor (pedido do Marco, 03/12 00h47) |
| 03/12 00h58 | v2.0: tratamento de erro do Testar | `externo.js` ~214–221 com `try/catch` e `mostrarErroDoTeste(e, "carregar a física")`; desenho também (~368) (lido pelo Claude do chat) | A nossa F13 / PR (a) fica obsoleta em boa parte: a R2 reaplica só o que a v2.0 não cobre, com o `mostrarErroDoTeste` dele, ou a tira da lista |
| 03/12 00h58 | Canais novos do Felps | Domínio `gude.felps.live` (redireciona para o Pages dele) e formulário de bugs `forms.gle/YmZgTCmWvDsCn9QW9` («texto curto e simples») | Só informação. Quem manda qualquer coisa por lá é o Marco |
| 03/12 01h05 | v2.0: QUEDA DE BLOCOS (pública) | `fisica.js` ~1302 «no lugar da parede da morte»: `derrubarBlocos(sim, ids)`, `sim.blocosCaidos`; `desenho.js` ~1459 `d.queda` (o agendador de quais blocos caem e quando fica no `corrida.js`, fechado); ladrilhos vizinhos refeitos `NOVOS_POR_QUADRO` por quadro. Marco, vendo a live 375 (03/12 00h56): blocos tremem vermelhos, ficam transparentes, e não lagou (pista curta, 1000 bolinhas) | A parede da morte saiu do jogo: `exp/parede-sem-soluco` vira referência histórica (sem apagar); o nosso `exp/mapa-caindo` também. A frente R3 mede a queda do Felps em pista longa (Maratona, Longa, Diagonal) e propõe otimização sobre o código dele se houver gargalo |
| 03/12 01h05 | v2.0: PORTAL e choque no ar | Bloco novo PORTAL (azul → rosa do mesmo canal; `blocos.js` ~391–410, ~733–780; `fisica.js` ~943) e mudanças no choque no ar | Entram na reauditoria A4 e no catálogo |

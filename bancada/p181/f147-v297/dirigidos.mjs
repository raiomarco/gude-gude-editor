// F147, casos escolhidos: quantas montagens cada ação faz, quando a segunda montagem é solta, e quem fica com o nome, o tema e o tempo dos encontros.
// uso: node bancada/f147/dirigidos.mjs <C1|C2|J|R|E...> [pista]     Sai com 1 se um caso reprova. (R reprova as contagens: é a base)
import { definicaoDaPista } from "../../pista.mjs";
import { congelar, diferenca } from "./comum.mjs";
import { carregar, digitarNome, ids, modulo, relogio } from "./dom.mjs";
const [arvore = "C2", id = "cima1"] = process.argv.slice(2), { E, T, B, temas } = await carregar(arvore), F = await modulo("R", "blocos.js");
const def = structuredClone(definicaoDaPista(F, id)), campo = F.TAMANHO_DO_CAMPO, comTema = arvore !== "C1" && arvore !== "R" && arvore !== "L", R = [];
let montagens = 0, anteriores = [];
globalThis.sonda = { montou(_, o) { if (o.lados !== false) { montagens++; anteriores.push(o.anterior); } } };
const contar = (f) => { const antes = montagens; f(); return montagens - antes; };
const curto = (v) => v !== null && typeof v === "object" ? "(objeto)" : v;
const caso = (nome, obtido, esperado) => R.push({ nome, ok: Object.is(obtido, esperado), obtido: curto(obtido), esperado: curto(esperado) });
const girar = (i = 0, g = 45) => { const b = E.rascunho.blocos[i]; E.marcados = new Set([b.id]); E.girarSelecao(g); };
const certo = () => { const { chaoDosBlocos, ...g } = E.guardada.analise; return diferenca(F.montarPista(structuredClone(E.rascunho), { quantas: 1000, campo }), g) === null; };
const outroTema = () => temas.find((t) => t !== E.rascunho.tema);
// ---------- contagens ----------
E.abrirDefinicao(def);
caso("girar monta 1 vez", contar(() => girar()), 1);
caso("desfazer logo depois: 0 montagens", contar(() => E.desfazer()), 0); caso("e a pista é a certa", certo(), true);
caso("refazer logo depois: 0", contar(() => E.refazer()), 0); caso("e a pista é a certa (refazer)", certo(), true);
caso("desfazer outra vez: 0", contar(() => E.desfazer()), 0);
caso("editar depois de desfazer: 1", contar(() => girar(1)), 1); caso("e desfazer de novo: 0", contar(() => E.desfazer()), 0);
E.abrirDefinicao(def); girar(0); girar(1); girar(2);
caso("três edições, 1º desfazer: 0", contar(() => E.desfazer()), 0); caso("2º desfazer seguido: 1 (só duas guardadas)", contar(() => E.desfazer()), 1); caso("refazer depois dele: 0", contar(() => E.refazer()), 0); caso("a pista é a certa no fim", certo(), true);
// ---------- a junção: a base da próxima montagem é a que está na tela ----------
if (arvore === "J" || arvore === "E8") {
  E.abrirDefinicao(def); girar(0); const editada = E.guardada.analise; E.desfazer(); const naTela = E.guardada.analise; anteriores = []; girar(1);
  caso("junção: depois de desfazer, `anterior` é a montagem que voltou", anteriores[0] === naTela, true); caso("junção: e não a da edição desfeita", anteriores[0] === editada, false); caso("junção: a pista é a certa", certo(), true);
  E.rascunho.tema = outroTema(); E.reanalisar(); anteriores = []; girar(2);
  caso("junção: a cópia com outro tema serve de `anterior`", !!anteriores[0]?.chaoDosBlocos && !!anteriores[0].pista.ladoDasParedes, true); caso("junção: a pista é a certa depois do tema", certo(), true);
}
// ---------- nome e tema ----------
E.abrirDefinicao(def); congelar(E.guardada.analise);
const antes = E.guardada.analise.pista, temaDeAntes = antes.tema, novo = outroTema();
caso("trocar de tema", contar(() => { E.rascunho.tema = novo; E.reanalisar(); }), comTema ? 0 : 1);
caso("a pista do editor tem o tema novo", E.analise.pista.tema, novo); caso("a pista de antes continua com o tema dela", antes.tema, temaDeAntes);
caso("a cópia divide as paredes com a de antes", E.analise.pista.paredes === antes.paredes, comTema);
caso("trocar o nome", contar(() => { digitarNome("Outro nome"); E.reanalisar(); }), comTema ? 0 : 1); caso("a pista do editor tem o nome novo", E.analise.pista.nome, "Outro nome");
{ let k = 0; for (const t of temas) { if (t === E.rascunho.tema) continue; k += contar(() => { E.rascunho.tema = t; E.reanalisar(); }); } caso("experimentar todos os temas não monta", k === 0, comTema); }
girar(0); E.rascunho.tema = outroTema(); E.reanalisar(); E.desfazer(); caso("desfazer o tema devolve o tema de antes", E.analise.pista.tema, E.rascunho.tema); E.desfazer(); caso("e desfazer o giro também dá a pista certa", certo(), true);
// ---------- nova → Testar → Gerar código → Testar ----------
E.abrirDefinicao({ ...def, nome: "" });
const testar = () => { E.testar(); const p = T.teste.pista && { nome: T.teste.pista.nome, tema: T.teste.pista.tema }; if (T.teste.pista) T.sairDoTeste(); return p; };
{ let p, q; const k = contar(() => { p = testar(); E.gerarCodigo(); digitarNome("Final"); q = testar(); });
  caso("pista sem nome: Testar, Gerar código, dar nome, Testar", k, comTema ? 0 : arvore === "C1" ? 2 : 3); caso("1º Testar abriu com o nome certo", p?.nome, "Pista sem nome"); caso("2º Testar abriu com o nome certo", q?.nome, "Final"); caso("2º Testar com o tema certo", q?.tema, E.rascunho.tema); }
E.rascunho.tema = outroTema(); { const p = testar(); caso("Testar logo depois de mudar o tema", p?.tema, E.rascunho.tema); }
// ---------- a versão do jogo continua na chave ----------
{ const a = B.chaveDaMontagem({ ...def, jogo: "2.90" }), b = B.chaveDaMontagem({ ...def, jogo: "2.97" }); caso("versão diferente, chave diferente", a !== b, true); }
// ---------- o tempo dos encontros é o da montagem que está na tela ----------
relogio.passo = 1; E.abrirDefinicao(def); const lento = E.msDosEncontros; relogio.passo = 12; girar(0); const pesado = E.msDosEncontros; relogio.passo = 0; E.desfazer();
caso("os dois tempos são diferentes (o roteiro serve)", lento < 8 && pesado >= 8, true);
caso("desfazer: montagem que voltou mede os encontros de novo (16e03bc9)", E.msDosEncontros, 0);
E.refazer(); caso("refazer: idem", E.msDosEncontros, 0);
// ---------- quando solta ----------
const cheia = () => { E.abrirDefinicao(def); girar(0); return !!E.guardada.outra; };
caso("depois de uma edição há duas guardadas", cheia(), true);
E.abrirDefinicao({ ...def, blocos: structuredClone(def.blocos).slice(1) }); caso("abrir outra pista solta a segunda", !!E.guardada.outra, false);
cheia(); E.novaPista(); caso("pista nova solta as duas", !!E.guardada?.outra || E.guardada?.analise.pista.blocos.length > 0, false);
{ cheia(); const lida = { chave: B.chaveDaMontagem(def), analise: B.montarPista(def, { quantas: 1000, campo }) }; E.abrirDefinicao(def, lida); caso("abrir por código não segura a de antes", !E.guardada.outra || E.guardada.outra === lida, true); }
cheia(); ids["ed-sair"].classList.remove("confirmar"); E.sairDaConstrucao(); E.sairDaConstrucao(); caso("voltar à lista solta as duas", E.guardada, null); caso("e saiu mesmo", E.rascunho, null);
cheia(); E.testar(); caso("abrir o Testar solta a segunda montagem (6381b853)", E.guardada.outra, null); if (T.teste.pista) T.sairDoTeste();
cheia(); E.fecharEditor(); caso("fechar o editor solta as duas", E.guardada, null);
const ruins = R.filter((c) => !c.ok);
console.log(JSON.stringify({ arvore, pista: id, casos: R.length, reprovados: ruins.length, ruins }, null, 1)); process.exit(ruins.length ? 1 : 0);

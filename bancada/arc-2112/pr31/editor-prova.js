// Anexado ao módulo do editor apenas pelo roteiro de prova.
window.f137 = async (def, imagem) => {
  window.requestAnimationFrame = () => 0;
  if (!aberto || !podeMexer()) throw Error("Editor indisponível");
  const tempos = {}, estados = [];
  let s = 137;
  const sorteio = n => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32 * n) | 0;
  const escolher = l => l[sorteio(l.length)];
  const canhoes = () => rascunho.blocos.filter(b => b.tipo === "canhao");
  const selecionar = b => { marcados = new Set([b.id]); return b; };
  const medir = (op, fn) => {
    const t = performance.now();
    fn();
    tempos[op] = performance.now() - t;
  };
  const hash = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    x => x.toString(16).padStart(2, "0")).join("");
  async function registrar(op) {
    if (!imagem) return;
    if (estados.at(-1)?.foto === fotoAtual) throw Error("Edição sem efeito: " + op);
    if (estados.length) delete estados.at(-1).foto;
    if (!marcados.size) selecionar(canhoes()[0]);
    quadro(1000 + estados.length * 500);
    if (tela.width < 200 || tela.height < 200 || dpr !== 1) throw Error("Tela inválida");
    const rgba = ctx.getImageData(0, 0, tela.width, tela.height).data;
    const json = x => hash(new TextEncoder().encode(JSON.stringify(x)));
    estados.push({op, foto:fotoAtual, n:analise.choques.length, avisos:await json(analise.avisos),
      choques:await json(analise.choques), tela:await hash(rgba)});
  }
  medir("abrir", () => abrirDefinicao(def));
  await registrar("abrir");
  selecionar(escolher(canhoes()));
  medir("girar", () => girarSelecao(45));
  await registrar("girar");
  copiar(false);
  // A Cima4 oficial já excede o limite de 200. Preserve os canhões ao liberar espaço.
  if (rascunho.blocos.length > 200) {
    apagar(rascunho.blocos.filter(b => !["canhao","comeco","final"].includes(b.tipo)).slice(- (rascunho.blocos.length - 200)).map(b => b.id));
    await registrar("liberar");
  }
  const alvo = escolher(canhoes());
  medir("apagar", () => apagar([alvo.id]));
  await registrar("apagar");
  const n = rascunho.blocos.length;
  medir("colar", () => colar([200, 160]));
  if (rascunho.blocos.length !== n+1) throw Error("Não colou");
  await registrar("colar");
  if (!imagem) {
    medir("desfazer+refazer", () => { desfazer(); refazer(); });
    return tempos;
  }
  // Produza um cruzamento mesmo se a pista original não tiver nenhum.
  const [a,b] = canhoes();
  const x = Math.round(cam.x)+211, y = Math.round(cam.y)+173;
  for (const [bloco,dx,dy,giro] of [[a,1575,0,-180],[b,0,1575,-90]]) {
    selecionar(bloco);
    Object.assign(bloco,{x:x+dx,y:y+dy,espelhado:false});
    Object.assign(bloco.params,{distancia:1600,velocidade:8,corredor:160,giro});
    reanalisar(); await registrar("cruzar");
  }
  const par = () => analise.choques.find(q=>q.a.bloco===a.id && q.b.bloco===b.id);
  if (!par()) throw Error("Faltou o cruzamento");
  const inicio = rascunho.blocos.find(p => p.tipo === "comeco");
  for (const deslocamento of [0,3500]) {
    const [cx,cy] = centroDe([inicio.id]);
    inicio.x += par().centro[0]-cx+deslocamento;
    inicio.y += par().centro[1]-cy;
    reanalisar(); await registrar("chao");
    estados.at(-1).depois = par().depois;
  }
  for (let ciclo=0; ciclo<5; ciclo++) {
    const ops = ["girar","mover","parametro","tema","piso","substituir"];
    while (ops.length) {
      const op = ops.splice(sorteio(ops.length),1)[0];
      const b = selecionar(escolher(canhoes()));
      switch (op) {
        case "girar": girarSelecao(escolher([-90,45,90])); break;
        case "mover": b.x += 50+sorteio(250); b.y -= 25+sorteio(200); reanalisar(); break;
        case "parametro": b.params.distancia = b.params.distancia === 1600 ? 500 : 1600; reanalisar(); break;
        case "tema":
          rascunho.tema = escolher(Object.keys(TEMAS).filter(k => !TEMAS[k].indisponivel && k !== rascunho.tema));
          reanalisar(); mostrarTema(); break;
        case "piso": {
          const choque = escolher(analise.choques);
          const c = analise.pista.canhoes.find(c => c.bloco === b.id);
          const [x,y] = choque?.centro ?? c.de.map((v,i) => v + c.dir[i] * 350);
          const piso = rascunho.blocos.find(p => p.tipo === "comeco");
          const [cx,cy] = centroDe([piso.id]);
          piso.x += x-cx+1+sorteio(10); piso.y += y-cy;
          if (choque) marcados = new Set([choque.a.bloco]);
          reanalisar(); break;
        }
        case "substituir":
          copiar(false); apagar(); await registrar("apagar");
          colar([100+sorteio(500),100]); break;
      }
      await registrar(op === "substituir" ? "colar" : op);
    }
    desfazer(); await registrar("desfazer");
    refazer(); await registrar("refazer");
  }
  delete estados.at(-1).foto;
  return estados;
};

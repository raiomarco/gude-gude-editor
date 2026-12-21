import {readFileSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
const linhas=readFileSync("brutos.jsonl","utf8").trim().split("\n").map(JSON.parse);
const validas=linhas.filter(r=>r.valida);
const med=a=>{
  const s=a.toSorted((x,y)=>x-y),n=s.length;
  assert(n&&s.every(Number.isFinite));
  return (s[Math.floor(n/2)]+s[Math.floor((n-1)/2)])/2;
};
const f=x=>x.toFixed(2).replace(".",",");
const cpu=validas.flatMap(r=>r.tomadas.flatMap(t=>t.amostras));
const gpu=linhas.find(x=>x.renderer);
const texto=[`# F122 · Desempenho no arc

${linhas[0].cpu.trim()}, Windows x64, Node ${linhas[0].node}, Edge ${gpu.versao} headless via Playwright Core 1.66.1.
${gpu.renderer}. Canvas 2D e rasterização acelerados confirmados por CDP.
Prioridade BelowNormal e afinidade nos 24 primeiros processadores lógicos de 32.

CPU total nas rodadas válidas, incluindo a bancada, com mediana de ${f(med(cpu))}% e máximo de ${f(Math.max(...cpu))}%.
Pelos deltas de os.cpus(), amostrados após o primeiro quadro e o lote de 14 quadros ou após cada mundo, com mínimo de 1.000 ms de CPU agregados.
Descartamos o trio inteiro se alguma amostra passou de 30%. Os ${linhas.filter(x=>x.valida===false).length} trios descartados permanecem no JSONL.

Tempos em ms. Em cada rodada A/B/A′, M = (A + A′)/2. As colunas trazem medianas independentes dos tempos, do ganho 100 × (M − B)/M e do ruído 100 × |A − A′|/M. Favoráveis contam B < M. Só há ganho acima do ruído quando a mediana do ganho supera a do A/A.`];
const nomes={"canhoes-198":"198 canhões","tudo-caro":"Tudo Caro",maratona:"Maratona",longa:"Longa"};
for(const [modo,titulo,pistas,metricas] of [
  ["F117","Cores do canhão · d0b95ec → 5ac40ee",["canhoes-198","tudo-caro"],{primeiro:"1º quadro 3D",regime:"Por quadro"}],
  ["F118","Grade fina por linha · 77b641c → 06640f4",["maratona","tudo-caro","longa"],{mundo:"Criar mundo",grade:"Grade fina"}]
]){
  const tabela=["| Pista | Medida | A | A′ | B | Ganho | A/A | Favoráveis | Passa? |","|---|---|---:|---:|---:|---:|---:|---:|---|"];
  for(const pista of pistas){
    const rs=validas.filter(r=>r.pista===pista&&r.modo===modo);
    assert.equal(rs.length,12);
    assert.equal(new Set(rs.map(r=>r.i)).size,12);
    for(const [k,nome] of Object.entries(metricas)){
      const trios=rs.map(r=>{
        assert.deepEqual(r.tomadas.map(t=>t.rot),["A","B","A2"]);
        assert.equal(r.pico,Math.max(...r.tomadas.flatMap(t=>t.amostras)));
        assert(r.pico<=30);
        const [a,b,c]=r.tomadas.map(t=>t.tempos?med(t.tempos.map(s=>s[k])):k==="primeiro"?t.primeiro:med(t.regime.slice(6)));
        const m=(a+c)/2;
        return [a,c,b,100*(m-b)/m,100*Math.abs(a-c)/m];
      });
      const valores=trios[0].map((_,i)=>med(trios.map(t=>t[i])));
      const [a,c,b,g,aa]=valores.map(f);
      tabela.push(`| ${nomes[pista]} | ${nome} | ${a} | ${c} | ${b} | ${g}% | ${aa}% | ${trios.filter(t=>t[3]>0).length}/${rs.length} | ${valores[3]>valores[4]?"Sim":"Não"} |`);
    }
  }
  texto.push("## "+modo+" · "+titulo,tabela.join("\n"));
}
texto.push(`## Leitura desta coleta

F117 passa do ruído no desenho em regime nas duas pistas, com 12 de 12 rodadas favoráveis em cada uma. No primeiro quadro, a candidata ficou mais lenta nas duas pistas. A piora supera o A/A em Tudo Caro (6,56% contra 2,58%). Em 198 canhões, fica dentro do ruído.

F118 não supera o A/A em nenhuma das seis medidas. Na Maratona, mesmo com nove rodadas favoráveis em 12, a diferença entre as bases é maior que o ganho mediano nas duas medidas.`);

texto.push(`## Como medir de novo

Em uma pasta vazia, use worktrees irmãs chamadas out (esta branch), d0b95ec, 5ac40ee, 77b641c e 06640f4 (revisões homônimas). Na pasta mãe execute npm.cmd install --ignore-scripts playwright-core@1.66.1. Em out/bancada/f122, guarde o JSONL anterior fora da pasta para iniciar outra coleta. Execute em processos separados do PowerShell 7 x64:

~~~powershell
pwsh -NoProfile -File ./rodar.ps1 F117
pwsh -NoProfile -File ./rodar.ps1 F118
node resumir.mjs
~~~

O roteiro retoma rodadas faltantes. Usa o Edge instalado e lê as pistas de bancada/pistas-estresse em 035ccbe6, ancestral de origin/aud/f117b. Maratona é a oficial cima4. Todas com 1.000 bolinhas.

F117 segue a F109b. Após quatro quadros de aquecimento por módulo, CPU 4× mais lenta via CDP, desenho novo em cada tomada e coleta de lixo antes do primeiro quadro. Câmera no primeiro canhão, 1280 × 720, DPR 1, zoom 0,65 no primeiro e alternado com 0,42 em regime. O tempo é o da chamada síncrona desenharQuadro, sem esperar apresentação. Em regime vale a mediana dos últimos oito de 14 quadros. O primeiro quadro tem módulos já carregados.

F118 usa Node em velocidade nativa. Após três mundos de aquecimento por versão e pista, cada tomada usa a mediana de três criações com a pista já montada. O tempo de criarMundo inclui montarCelulas, cronometrada por uma função envoltória em cópia temporária de fisica.js. A liberação do mundo fica fora do tempo.`);
writeFileSync("RESUMO.md",texto.join("\n\n")+"\n");

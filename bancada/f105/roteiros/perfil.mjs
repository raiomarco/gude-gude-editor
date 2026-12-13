
import {readFileSync} from "node:fs";
const iniciar = async cdp => {
  const eventos = [];
  const colher = ({value}) => {
    for (const {name,pid,tid,ts,dur,ph} of value)
      if (name.startsWith("F105.") || /GC|CollectGarbage|Scavenge/.test(name))
        eventos.push({name,pid,tid,ts,dur,ph});
  };
  cdp.on("Tracing.dataCollected", colher);
  await cdp.send("Tracing.start",{categories:"-*,blink.user_timing,devtools.timeline,v8,v8.gc",transferMode:"ReportEvents"});
  return async () => {
    const fim = once(cdp,"Tracing.tracingComplete");
    await cdp.send("Tracing.end");
    const [res]=await fim;
    assert(!res.dataLossOccurred);
    cdp.off("Tracing.dataCollected", colher);
    return eventos;
  };
};
const ler = caminho => readFileSync(caminho,"utf8").trim().split(/\s+/).map(Number);
function amostra(pid,tid) {
  const stat=ler("/proc/"+pid+"/stat"), nucleo=ler("/proc/"+pid+"/task/"+tid+"/stat")[38];
  const [cpu,espera]=ler("/proc/"+pid+"/task/"+tid+"/schedstat");
  const [khz]=ler("/sys/devices/system/cpu/cpu"+nucleo+"/cpufreq/cpuinfo_avg_freq");
  return {ts:Number(process.hrtime.bigint()/1000n),menores:stat[9],maiores:stat[11],sistema:stat[14],cpu,espera,nucleo,khz};
}
const metricas = async cdp => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m=>[m.name,m.value]));
const media = v => v.reduce((a,b)=>a+b,0)/v.length;
function resumir(eventos,amostras,pid,tid) {
  const main=eventos.filter(e=>e.pid===pid && e.tid===tid);
  const marcas=Object.fromEntries(main.filter(e=>e.name.startsWith("F105.")).map(e=>[e.name.slice(5),e.ts]));
  const {pista,montou,sim,grade,aloca,preenche,pronta,fim}=marcas;
  assert(pista<montou && montou<=sim && sim<grade && grade<=aloca && aloca<=preenche && preenche<pronta && pronta<=fim,JSON.stringify(marcas));
  const antes=amostras.filter(a=>a.ts<=sim).at(-1), depois=amostras.find(a=>a.ts>=fim);
  assert(antes && depois);
  const fatia=amostras.filter(a=>a.ts>=sim && a.ts<fim);
  const gc=main.filter(e=>e.dur && e.ts<fim && e.ts+e.dur>sim && /^(MajorGC|MinorGC|V8\.GC_|V8\.GCScavenger|V8\.GCCompactor|CollectGarbage)/.test(e.name)).sort((a,b)=>a.ts-b.ts);
  let uniao=0, ultimo=sim;
  for (const e of gc) {
    const ate=Math.min(fim,e.ts+e.dur);
    uniao+=Math.max(0,ate-Math.max(e.ts,ultimo));
    ultimo=Math.max(ultimo,ate);
  }
  const frequencias=fatia.map(a=>a.khz/1000);
  return {montar:(montou-pista)/1000,sim:(fim-sim)/1000,grade:(pronta-grade)/1000,
    alocar:(preenche-aloca)/1000,preencher:(pronta-preenche)/1000,
    menores:depois.menores-antes.menores,maiores:depois.maiores-antes.maiores,
    sistemaMs:10*(depois.sistema-antes.sistema),cpuMs:(depois.cpu-antes.cpu)/1e6,esperaMs:(depois.espera-antes.espera)/1e6,
    folgaMs:(sim-antes.ts+depois.ts-fim)/1000,mhz:media(frequencias),amostras:fatia.length,
    nucleos:[...new Set(fatia.map(a=>a.nucleo))],gcMs:uniao/1000,
    maior:gc.filter(e=>e.name==="MajorGC").length,menor:gc.filter(e=>e.name==="MinorGC").length,
    eventosGC:gc.map(e=>[e.name,e.ts-sim,e.dur])};
}
async function perfilar(pista) {
  const browser=await navegador();
  try {
    const page=await abrir(browser,0,pista);
    const cdp=await page.context().newCDPSession(page), b=await browser.newBrowserCDPSession();
    await cdp.send("Performance.enable");
    const encerrar=await iniciar(cdp);
    await page.evaluate(()=>performance.mark("F105.pid"));
    const {pid,tid}=(await encerrar()).find(e=>e.name==="F105.pid");
    const {processInfo}=await b.send("SystemInfo.getProcessInfo");
    assert(processInfo.some(p=>p.id===pid && p.type==="renderer"));
    const {gpu}=await b.send("SystemInfo.getInfo");
    emitir({pista,pid,tid,chromium:browser.version(),renderer:gpu.auxAttributes.glRenderer});
    const entrar = async () => {
      const inicio=await page.evaluate(()=>{
        sonda.instante=0;
        const a=performance.now();
        document.querySelector("#ed-testar").click();
        document.querySelector('[data-modo="3d"]').click();
        return a;
      });
      await page.waitForFunction(()=>sonda.instante && testeDoEditor.sim && !testeDoEditor.erro);
      return page.evaluate(a=>({total:sonda.instante-a,quadro:sonda.tempo}),inicio);
    };
    const sair=async parte=>{
      await proximo(page); await proximo(page);
      const saida=await page.evaluate(parte=>{
        window.parte=parte;
        const antes=sonda.estado();
        const ini=performance.now();
        document.querySelector("#teste-voltar").click();
        return {saida:performance.now()-ini,antes,fora:sonda.estado()};
      },parte);
      await proximo(page); await proximo(page);
      assert(!saida.fora.sim && !saida.fora.erro && !saida.fora.testeRAF);
      assert.equal(saida.fora.pixelsSombras===0,["total","canvases","sombras","desenho","refs"].includes(parte));
      return saida;
    };
    await entrar();
    await sair("controle");
    await entrar();
    const partes=["controle","total","sombras","ladrilhos","rampa","outros","canvases","tela","camadas","pista","desenho","refs"];
    for(let bloco=0;bloco<Number(op.repetir);bloco++){
      const offset=Math.floor(bloco/2)*5 % partes.length;
      const ordem=partes.slice(offset).concat(partes.slice(0,offset));
      if(bloco%2) ordem.reverse();
      for(const parte of ordem){
        const saida=await sair(parte);
        const coleta=bloco===Number(op.repetir)-1;
        const memoria=coleta ? await medida(page,cdp,b) : null;
        const fim=await iniciar(cdp), amostras=[];
        const carga=loadavg()[0], m0=await metricas(cdp);
        const colher=()=>amostras.push(amostra(pid,tid));
        colher();
        const intervalo=setInterval(colher,8);
        let tempos;
        try {tempos=await entrar();} finally {clearInterval(intervalo);}
        colher();
        const m1=await metricas(cdp);
        const resumo=resumir(await fim(),amostras,pid,tid);
        emitir({pista,bloco,parte,coleta,carga,cargaFim:loadavg()[0],...tempos,...resumo,
          tarefaMs:(m1.TaskDuration-m0.TaskDuration)*1000,heapAntes:m0.JSHeapUsedSize,heapDepois:m1.JSHeapUsedSize,
          ...saida,memoria});
      }
    }
  } finally {await browser.close();}
}
try {for(const pista of pistas) await perfilar(pista);} finally {servidor.close();}

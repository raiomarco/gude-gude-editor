# Reduz a entrada A23 à primeira chamada e separa o tempo das cópias da camada.
from pathlib import Path
import sys,subprocess
t=Path(sys.argv[1])
s=subprocess.check_output(['git','show','89ab3c63:bancada/a23/entrada.mjs'],text=True)
s=s.replace('"/usr/bin/chromium"', 'process.env.F73_LAUNCHER')
s=s.replace('const saida = [];','''const {gpu}=await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo");
if(!/SwiftShader/i.test(gpu.auxAttributes.glRenderer)||gpu.featureStatus["2d_canvas"]!=="disabled_software")throw Error("perfil");
console.log(JSON.stringify({versao:browser.version(),renderer:gpu.auxAttributes.glRenderer,canvas:gpu.featureStatus["2d_canvas"]}));
const saida = [];''')
s=s.replace('  const carga0 = loadavg()[0];','')
s=s.replace('  await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(cpuTaxa) });','')
s=s.replace('  const r = await page.evaluate(async () => {','  await page.evaluate(async () => {')
i=s.index('    let p = performance.now(); D.desenharQuadro')
s=s[:i]+'''    window.primeiro=()=>{
      const copias=[],orig=CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage=function(c,...args){
        if(c!==d.sombrasDoPiso.canvas)return orig.call(this,c,...args);
        const inicio=performance.now();
        orig.call(this,c,...args);
        copias.push({ms:performance.now()-inicio,args});
      };
      const inicio=performance.now();
      D.desenharQuadro(d, ctx, camToda, 1280, 720, 1, sim, 0.5, 1000);
      return {ms:performance.now()-inicio,camToda,copias};
    };
  });
  await cdp.send("Emulation.setCPUThrottlingRate", {rate:Number(cpuTaxa)});
  const maquina=()=>{
    const cpus=readFileSync("/proc/cpuinfo","utf8").match(/^cpu MHz.*$/gm).slice(16,24).map(s=>Number(s.split(":")[1]));
    return {hora:new Date().toISOString(),load1:loadavg()[0],MHz:cpus};
  };
  const inicio=maquina();
  const resultado=await page.evaluate(()=>window.primeiro());
  console.log(JSON.stringify({repo,cpuTaxa,inicio,...resultado,fim:maquina()}));
  await page.close();
}
await browser.close(); server.close();
'''
(t/'tempo.mjs').write_text(s)
import os
if os.getenv('F119_JUNTO'):
    a=s.index('    const d = D.criarDesenho')
    b=s.index('    window.primeiro=()=>{')
    c=s.index('      const copias=',b)
    s=s[:a]+s[b:c]+s[a:b]+s[c:]
    (t/'tempo.mjs').write_text(s)

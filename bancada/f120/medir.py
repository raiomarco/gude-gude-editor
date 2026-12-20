from pathlib import Path
import subprocess,sys
t,a=map(Path,sys.argv[1:])
s=subprocess.check_output(['git','show','89ab3c63:bancada/a23/entrada.mjs'],text=True)
original=s
s=s[:s.index('const saida = [];')].replace('"/usr/bin/chromium"','process.env.F73_LAUNCHER')+'''
const {gpu}=await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo");
if(!/SwiftShader/i.test(gpu.auxAttributes.glRenderer)||gpu.featureStatus["2d_canvas"]!=="disabled_software")throw Error("perfil");
console.log(JSON.stringify({versao:browser.version(),renderer:gpu.auxAttributes.glRenderer,canvas:gpu.featureStatus["2d_canvas"]}));
for(const modo of nTom.split(",")){
  while(loadavg()[0]>60) await new Promise(ok=>setTimeout(ok,20000));
'''+s[s.index('  const page ='):s.index('  const carga0 =')]
s+='''
  const maquina=()=>({hora:new Date().toISOString(),load1:loadavg()[0],MHz:readFileSync("/proc/cpuinfo","utf8").match(/^cpu MHz.*$/gm).slice(16,24).map(s=>Number(s.split(":")[1]))});
  await cdp.send("Emulation.setCPUThrottlingRate", {rate:Number(cpuTaxa)});
  const inicio=maquina();
  await page.evaluate(async (modo) => {
'''+original[original.index('    const { B, F, D }'):original.index('    // 30 passos')]
s+=(a/'medir.js').read_text()+'''
  },modo);
  const dados=await page.evaluate(()=>window.terminar());
  console.log(JSON.stringify({repo,id,modo,cpuTaxa,inicio,...dados,fim:maquina()}));
  await page.close();
}
await browser.close();server.close();
'''
(t/'medir.mjs').write_text(s)

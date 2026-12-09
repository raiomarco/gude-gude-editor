import { Worker, isMainThread, workerData } from "node:worker_threads";
import { pathToFileURL } from "node:url";
if (isMainThread) {
  const rodada = new Worker(new URL(import.meta.url), { workerData: process.argv.slice(2) });
  rodada.on("exit", codigo => { process.exitCode = codigo; });
} else {
  const [conferidor, ...args] = workerData;
  process.argv = [process.execPath, conferidor, ...args];
  await import(pathToFileURL(conferidor));
}

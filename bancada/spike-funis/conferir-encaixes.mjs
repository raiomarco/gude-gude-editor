// Simula merges com os heads que o fork já tem localmente.
import { spawnSync } from "node:child_process";

const base = "0741412b3718c35160bdf19aa8605f431ff12896";
const [js = "pr/funis-js", rapier = "pr/funis-rapier"] = process.argv.slice(2);

function git(args, aceitaConflito = false) {
  const r = spawnSync("git", args, { encoding: "utf8" });
  if (r.error) throw r.error;
  if (r.status !== 0 && !(aceitaConflito && r.status === 1)) {
    throw new Error(`git ${args.join(" ")}: ${r.stderr.trim() || r.signal || r.status}`);
  }
  return r.stdout.trimEnd().split("\n");
}

const sha = (ref) => git(["rev-parse", "--verify", `${ref}^{commit}`])[0];
const [shaJs, shaRapier] = [sha(js), sha(rapier)];
const [arvore] = git(["merge-tree", "--write-tree", shaJs, shaRapier]);
const [shaAmbos] = git(["commit-tree", arvore, "-p", base, "-m", "Simulação local de JS e Rapier"]);
const candidatos = { base, js: shaJs, rapier: shaRapier, ambos: shaAmbos };
const ignorar = new Set([shaJs, shaRapier, sha("pr/funis")]);
const porSha = new Map();

const refs = git(["for-each-ref", "--format=%(refname) %(objectname)", "refs/heads/pr", "refs/remotes/origin/pr"]);
for (const linha of refs) {
  const [ref, head] = linha.split(" ");
  if (!head || ignorar.has(head)) continue;
  if (!porSha.has(head)) porSha.set(head, []);
  porSha.get(head).push(ref);
}

const encaixes = [];
for (const [head, nomes] of porSha) {
  const conflitos = Object.fromEntries(Object.entries(candidatos).map(([nome, alvo]) => {
    const [, ...arquivos] = git(["merge-tree", "--write-tree", "--name-only", "--no-messages", alvo, head], true);
    return [nome, arquivos];
  }));
  encaixes.push({ refs: nomes, head, conflitos });
}

console.log(JSON.stringify({ candidatos, arvoreAmbos: arvore, encaixes }, null, 2));

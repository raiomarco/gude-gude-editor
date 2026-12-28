import { existsSync } from "node:fs";

export const CHROME = "/usr/bin/google-chrome-stable";
export const PLAYWRIGHT = "/home/raiomarco/.bun/install/cache/playwright-core/1.66.1@@@1/index.mjs";

if (!existsSync(CHROME)) throw new Error("Chrome do surge não encontrado");
if (!existsSync(PLAYWRIGHT)) throw new Error("playwright-core do surge não encontrado");

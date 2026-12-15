// PostToolUse (Edit|Write|MultiEdit): formats edited frontend files with the project's own Prettier.
// Does nothing until Prettier is installed in Udemy-frontend (after T0.4). Always silent: no tokens used.
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

let input = "";
for await (const chunk of process.stdin) input += chunk;

let filePath = "";
try { filePath = JSON.parse(input).tool_input?.file_path ?? ""; } catch { process.exit(0); }

const p = filePath.replace(/\\/g, "/");
const marker = "/Udemy-frontend/";
const i = p.indexOf(marker);
if (i === -1 || !/\.(ts|tsx|js|jsx|mjs|css|json|md)$/.test(p) || p.includes("/node_modules/")) process.exit(0);

const frontendDir = p.slice(0, i + marker.length - 1);
const bin = path.join(frontendDir, "node_modules", ".bin", process.platform === "win32" ? "prettier.cmd" : "prettier");
if (!existsSync(bin)) process.exit(0);

try {
  execFileSync(bin, ["--write", "--log-level", "silent", filePath], { stdio: "ignore", cwd: frontendDir, shell: process.platform === "win32" });
} catch { /* formatting problems must never block the agent */ }
process.exit(0);

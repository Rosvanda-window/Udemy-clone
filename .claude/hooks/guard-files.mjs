// PreToolUse (Read|Edit|Write|MultiEdit): protects secrets, committed migrations and generated files.
// Exit 2 = block the tool call; the stderr message is shown to the agent. Silent on success (no tokens used).
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

let input = "";
for await (const chunk of process.stdin) input += chunk;

let data;
try { data = JSON.parse(input); } catch { process.exit(0); }

const tool = data.tool_name ?? "";
const filePath = data.tool_input?.file_path ?? "";
if (!filePath) process.exit(0);

const p = filePath.replace(/\\/g, "/");
const name = path.basename(p);
const block = (msg) => { process.stderr.write(`BLOCKED: ${msg}\n`); process.exit(2); };

// 1. Secrets: never read or write real .env files (.env.example is fine).
if (/^\.env(\..+)?$/.test(name) && name !== ".env.example") {
  block(`${name} holds secrets. Use .env.example to document variables; ask the user for any value you need.`);
}

if (tool === "Read") process.exit(0);

// 2. Committed Flyway migrations are immutable. New (uncommitted) migrations may still be edited.
if (/\/db\/migration\/V\d+.*\.sql$/.test(p) && existsSync(filePath)) {
  let committed = false;
  try {
    execFileSync("git", ["ls-files", "--error-unmatch", filePath], { stdio: "ignore", cwd: path.dirname(filePath) });
    committed = true;
  } catch { /* not a git repo yet, or file not committed */ }
  if (committed) block(`${name} is already committed. Never edit an applied migration — create a new V<next>__<description>.sql instead.`);
}

// 3. Generated files: change them through their tools, not by hand.
if (name === "package-lock.json") block("package-lock.json is generated. Change dependencies with npm instead.");
if (name === "gradle-wrapper.jar") block("gradle-wrapper.jar is generated. Use `gradle wrapper` to update it.");
process.exit(0);

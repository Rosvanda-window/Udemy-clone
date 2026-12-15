// PreToolUse (Bash): blocks commands that lose work or data, or expose secrets.
// Exit 2 = block; stderr goes to the agent. Silent on success.
let input = "";
for await (const chunk of process.stdin) input += chunk;

let cmd = "";
try { cmd = JSON.parse(input).tool_input?.command ?? ""; } catch { process.exit(0); }

const rules = [
  [/\bgit\s+push\b/, "Pushing is done by the user, not by agents."],
  [/\bgit\s+reset\s+--hard\b/, "git reset --hard discards work. Ask the user first."],
  [/\bgit\s+clean\s+-[a-z]*f/, "git clean -f deletes untracked files. Ask the user first."],
  [/\bgit\s+(checkout|restore)\s+(--\s+)?\.(\s|$)/, "This discards all local changes. Ask the user first."],
  [/\bdocker\s+compose\b.*\bdown\b.*(-v|--volumes)\b/, "Removing volumes deletes the local databases. Ask the user first."],
  [/\bdocker\s+(volume\s+(rm|prune)|system\s+prune)\b/, "This deletes Docker data. Ask the user first."],
  [/\brm\s+-[a-z]*r[a-z]*f?\s+(\/|~|\.\s*$|\.\.)/, "Recursive delete of a top-level path is not allowed."],
  [/(^|[\s;&|])(cat|type|more|less|head|tail|grep|sed|awk)\b[^|;&]*\.env(\s|$|["'])/, ".env holds secrets and must not be read. Use .env.example."],
  [/\bflyway\b.*\b(clean|repair)\b/, "Flyway clean/repair changes migration history. Ask the user first."],
];

for (const [pattern, reason] of rules) {
  if (pattern.test(cmd)) {
    process.stderr.write(`BLOCKED: ${reason}\n`);
    process.exit(2);
  }
}
process.exit(0);

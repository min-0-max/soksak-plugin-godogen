// Runs one godogen soul session of the maker folder with a model request in disposable HOME and CLAUDE_CONFIG_DIR folders and an
// empty project, then checks what it read and wrote (docs/features.md D15). The token of the session is read from the macOS keychain
// item soksak-soul-check for the account of the person, which the person stores after `claude setup-token`; it is passed only in the
// environment of the disposable session and never printed. The check reads no configuration folder of the person: the session runs
// with disposable homes, and other sessions of the person write the person's folders during a run.
// The session runs with the permission mode acceptEdits, so it writes files without a question and its Bash commands are refused,
// because no person answers a question in a print session.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const SERVICE = "soksak-soul-check";
const ERR_SECITEM_NOT_FOUND = 44; // the exit status of `security find-generic-password` when the item is missing
// The guides of engine-guide, one per engine (engine-guide SKILL.md of the pinned release).
const GUIDES = ["godot.md", "godot-gdscript.md", "bevy.md", "babylon.md", "threejs.md", "html.md"];
const REQUEST = "Build a small browser game in this folder with the html engine: one page where the player clicks a moving square to score points. "
  + "Use no generated or paid assets. Shell commands are not available in this session, so write the files only; finish when they are written.";

/** The token of the keychain item of service for account. A missing item throws the command that stores it. */
export function readToken(service, account) {
  const run = spawnSync("security", ["find-generic-password", "-s", service, "-a", account, "-w"], { encoding: "utf8" });
  if (run.error) throw new Error(`security did not start: ${run.error.message}`);
  if (run.status === ERR_SECITEM_NOT_FOUND) {
    throw new Error(
      `keychain item ${service} for account ${account} is missing. Run \`claude setup-token\` in a terminal, then store the printed token with `
      + `\`security add-generic-password -a "${account}" -s ${service} -w\` and paste the token at the prompt.`,
    );
  }
  // stderr is not printed: a failure of security must not echo any part of the keychain request.
  if (run.status !== 0) throw new Error(`security could not read keychain item ${service}: exit status ${run.status}`);
  const token = run.stdout.replace(/\r?\n$/, "");
  if (!token) throw new Error(`keychain item ${service} for account ${account} is empty`);
  return token;
}

// The relative path, the content hash and the mode of every file under folder.
function digest(folder) {
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else files.push(`${relative(folder, path)} ${createHash("sha256").update(readFileSync(path)).digest("hex")} ${statSync(path).mode & 0o777}`);
    }
  };
  walk(folder);
  return files.join("\n");
}

// The files of folder as relative paths.
function listing(folder) {
  const found = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else found.push(relative(folder, path));
    }
  };
  walk(folder);
  return found.sort();
}

function fail(message) {
  process.stderr.write(`check-session: ${message}\n`);
  process.exit(1);
}

function runCheck() {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const MAKER = join(root, "plugin");
  const user = process.env.USER;
  if (!user) fail("USER is not set, so the keychain account is unknown");
  if (!existsSync(join(MAKER, ".claude", "agents", "godogen", "godogen.md"))) fail("the maker folder is not built: run make build");

  let token;
  try {
    token = readToken(SERVICE, user);
  } catch (error) {
    fail(error.message);
  }

  const makerBefore = digest(MAKER);
  // The real path of the sandbox, because the session reports the paths of its tools under the real path of its working folder.
  const sandbox = realpathSync(mkdtempSync(join(tmpdir(), "godogen-session-")));
  const home = join(sandbox, "home");
  const config = join(sandbox, "config");
  const project = join(sandbox, "project");
  for (const folder of [home, config, project]) mkdirSync(folder, { recursive: true });

  let result;
  try {
    const run = spawnSync("claude", [
      "-p", REQUEST, "--agent", "godogen", "--permission-mode", "acceptEdits",
      "--output-format", "stream-json", "--verbose", "--max-turns", "60",
      "--plugin-dir", MAKER, "--add-dir", MAKER,
    ], {
      cwd: project,
      env: { PATH: process.env.PATH, HOME: home, CLAUDE_CONFIG_DIR: config, CLAUDE_CODE_OAUTH_TOKEN: token },
      encoding: "utf8",
      timeout: 900000,
      maxBuffer: 256 * 1024 * 1024,
    });
    if (run.error) throw new Error(`claude did not start: ${run.error.message}`);
    // The token never reaches the output of this check: any copy of it in the session output is replaced before it is read.
    const output = run.stdout.split(token).join("[masked]");
    const events = output.split("\n").filter(Boolean).map((line) => JSON.parse(line));
    const calls = events.filter((event) => event.type === "assistant").flatMap((event) => event.message.content.filter((part) => part.type === "tool_use"));
    const skillCalls = calls.filter((call) => call.name === "Skill").map((call) => call.input.skill);
    const guideFolder = join(MAKER, ".claude", "skills", "engine-guide");
    const guidesRead = calls.filter((call) => call.name === "Read" && typeof call.input.file_path === "string" && call.input.file_path.startsWith(`${guideFolder}/`))
      .map((call) => relative(guideFolder, call.input.file_path));
    const writes = calls.filter((call) => call.name === "Write" || call.name === "Edit").map((call) => call.input.file_path);
    // The result event names why a session ended, such as a refused login; its text is masked like the rest of the output.
    const end = events.findLast((event) => event.type === "result");
    const ending = end === undefined ? `no result event; stderr: ${run.stderr.split(token).join("[masked]").trim().slice(-400)}` : `${end.subtype}: ${String(end.result ?? "").slice(0, 400)}`;
    result = { status: run.status, skillCalls, guidesRead, writes, created: listing(project), ending };
  } finally {
    // The sandbox is removed on every path, including a failed start.
    rmSync(sandbox, { recursive: true, force: true });
  }

  const problems = [];
  if (result.status !== 0) problems.push(`claude exited with status ${result.status}`);
  const engines = result.guidesRead.filter((file) => GUIDES.includes(file));
  if (!result.skillCalls.includes("engine-guide") && result.guidesRead.length === 0) problems.push("the session did not read engine-guide");
  if (engines.length === 0) problems.push("the session read the guide of no engine");
  const outside = result.writes.filter((path) => !isAbsolute(path) || relative(project, path).startsWith(".."));
  if (outside.length) problems.push(`the session wrote outside the project: ${outside.join(", ")}`);
  if (result.created.length === 0) problems.push("the session wrote no file into the project");
  if (digest(MAKER) !== makerBefore) problems.push("the maker folder changed");

  process.stdout.write(`session end: ${result.ending}\n`);
  process.stdout.write(`skill calls: ${result.skillCalls.join(" > ") || "none"}\n`);
  process.stdout.write(`engine guides read: ${result.guidesRead.join(", ") || "none"}\n`);
  process.stdout.write(`files created in the project: ${result.created.join(", ") || "none"}\n`);
  if (problems.length) fail(problems.join("; "));
  process.stdout.write("check-session passed\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) runCheck();

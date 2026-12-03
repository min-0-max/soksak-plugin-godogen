// Starts each soul CLI the way the agents plugin starts a maker group (agents docs/spec/makers.md#listing): claude with --plugin-dir
// and --add-dir of the maker folder plugin/, and codex with HOME set to the maker folder. Each session runs with a disposable HOME,
// CLAUDE_CONFIG_DIR or CODEX_HOME and a disposable project folder in a temporary folder, so it reads and writes no configuration of the
// person. claude lists its skills, plugins and agents in its init message before any model request, and codex renders its prompt with
// `codex debug prompt-input` without a model request, so the test needs no credentials (docs/features.md D5).
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = dirname(fileURLToPath(import.meta.url));
const MAKER = join(root, "..", "plugin");
const SKILLS = ["engine-guide", "asset-gen"];

// Lists every file under folder with its sha256 and mode, so a change of any byte, mode or file shows in the comparison.
function digestTree(folder) {
  const entries = [];
  const walk = (path) => {
    for (const entry of readdirSync(join(folder, path), { withFileTypes: true })) {
      const next = path === "" ? entry.name : `${path}/${entry.name}`;
      if (entry.isDirectory()) walk(next);
      else entries.push(`${next} ${createHash("sha256").update(readFileSync(join(folder, next))).digest("hex")} ${statSync(join(folder, next)).mode & 0o777}`);
    }
  };
  walk("");
  return entries.sort();
}

// Runs one CLI in a sandbox with the folders that make(sandbox) returns, and returns its output, the maker digests and the sandbox listing.
function inSandbox(name, make) {
  const sandbox = mkdtempSync(join(tmpdir(), `godogen-isolation-${name}-`));
  const project = join(sandbox, "project");
  mkdirSync(project);
  const before = digestTree(MAKER);
  try {
    const { program, args, env, folders } = make(sandbox);
    for (const folder of folders) mkdirSync(folder, { recursive: true });
    const run = spawnSync(program, args, { cwd: project, env: { PATH: process.env.PATH, ...env }, encoding: "utf8", timeout: 120000, maxBuffer: 64 * 1024 * 1024 });
    assert.equal(run.error, undefined, `${program} did not start: ${run.error?.message}`);
    return { run, before, after: digestTree(MAKER), project: readdirSync(project), written: folders.map((folder) => readdirSync(folder).length) };
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
}

// Starts claude with the launch arguments of a claude soul and returns its init message.
function startClaude({ addDir = MAKER } = {}) {
  const result = inSandbox("claude", (sandbox) => ({
    program: "claude",
    args: ["-p", "Reply with the single word ok.", "--output-format", "stream-json", "--verbose", "--max-turns", "1", "--plugin-dir", MAKER, "--add-dir", addDir],
    env: { HOME: join(sandbox, "home"), CLAUDE_CONFIG_DIR: join(sandbox, "config") },
    folders: [join(sandbox, "home"), join(sandbox, "config")],
  }));
  const init = result.run.stdout.split("\n").filter(Boolean).map((line) => JSON.parse(line)).find((event) => event.type === "system" && event.subtype === "init");
  return { ...result, init };
}

// Renders the prompt of codex with the launch of a codex soul: HOME is the maker folder, and the commands that codex runs get the home
// of the person through shell_environment_policy.set, here a disposable folder.
function renderCodex() {
  const result = inSandbox("codex", (sandbox) => ({
    program: "codex",
    args: ["debug", "prompt-input", "-c", `shell_environment_policy.set={HOME="${join(sandbox, "person")}"}`, "Reply with the single word ok."],
    env: { HOME: MAKER, CODEX_HOME: join(sandbox, "codex") },
    folders: [join(sandbox, "codex"), join(sandbox, "person")],
  }));
  assert.equal(result.run.status, 0, `codex debug prompt-input failed: ${result.run.stderr}`);
  const texts = [];
  const collect = (value) => {
    if (typeof value === "string") texts.push(value);
    else if (value !== null && typeof value === "object") Object.values(value).forEach(collect);
  };
  collect(JSON.parse(result.run.stdout));
  const skills = texts.filter((text) => text.includes("<skills_instructions>"));
  assert.equal(skills.length, 1, "the codex prompt holds no single skill list");
  return { ...result, skills: skills[0] };
}

test("a claude soul session lists engine-guide and asset-gen by their bare names and the souls of the group", () => {
  const { init } = startClaude();
  assert.ok(init, "the session wrote no init message");
  for (const name of SKILLS) assert.ok(init.skills.includes(name), `the session does not list ${name}`);
  assert.deepEqual(init.skills.filter((name) => name.includes(":") && SKILLS.some((skill) => name.endsWith(`:${skill}`))), [], "a skill is listed with a namespace");
  for (const soul of ["godogen", "godogen-codex"]) assert.ok(init.agents.includes(soul), `the session lists no ${soul} agent`);
});

test("without --add-dir of the maker folder the claude session lists neither skill, which shows the skills load from it", () => {
  const { init } = startClaude({ addDir: join(root, "..", "release") });
  assert.ok(init, "the session wrote no init message");
  assert.deepEqual(SKILLS.filter((name) => init.skills.includes(name)), []);
});

test("a claude soul session writes nothing into the maker folder or the project, and keeps its state in the disposable homes", () => {
  const { before, after, project, written } = startClaude();
  assert.deepEqual(after, before, "the maker folder changed during the session");
  assert.deepEqual(project, [], "the session created a file in the project folder");
  assert.ok(written[1] > 0, "the session wrote nothing into its disposable CLAUDE_CONFIG_DIR, so it used another configuration folder");
});

test("a codex soul session lists engine-guide and asset-gen by their bare names from .agents/skills of the maker folder", () => {
  const { skills } = renderCodex();
  assert.ok(skills.includes(`= \`${join(MAKER, ".agents", "skills")}\``), "the skill roots do not name .agents/skills of the maker folder");
  for (const name of SKILLS) assert.match(skills, new RegExp(`\\n- ${name}: .*\\(file: r\\d+/${name}/SKILL\\.md\\)`), `codex does not list ${name} by its bare name`);
  assert.doesNotMatch(skills, /\n- [a-z0-9-]+:(engine-guide|asset-gen):/, "codex lists a skill with a plugin namespace");
});

test("a codex soul session writes nothing into the maker folder or the project, and keeps its state in the disposable CODEX_HOME", () => {
  const { before, after, project, written } = renderCodex();
  assert.deepEqual(after, before, "the maker folder changed during the session");
  assert.deepEqual(project, [], "the session created a file in the project folder");
  assert.ok(written[0] > 0, "codex wrote nothing into its disposable CODEX_HOME, so it used another home");
});

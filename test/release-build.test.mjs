// Checks the release build of the godogen plugin on a fixture of the upstream layout (htdt/godogen). The build checks the sha256 of
// the release file, copies engine-guide and asset-gen unchanged into .claude/skills/ and .agents/skills/ of the maker folder, and
// carries LICENSE.md (scripts/build-release.mjs, docs/group.md#maker-folder).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import { buildRelease } from "../scripts/build-release.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const FIXTURE = join(here, "fixtures", "upstream-release", "godogen-fixture");
const SKILLS = ["asset-gen", "engine-guide"];
const SKILL_ROOTS = [".claude/skills", ".agents/skills"];

// Packs a copy of the fixture under one top folder, as the codeload release file holds it, and returns the file with its sha256.
function releaseFileOf(work, mutate = () => {}) {
  const parent = join(work, "src");
  mkdirSync(parent, { recursive: true });
  cpSync(FIXTURE, join(parent, "godogen-fixture"), { recursive: true, verbatimSymlinks: true });
  mutate(join(parent, "godogen-fixture"));
  const releaseFile = join(work, "godogen-fixture.tar.gz");
  execFileSync("tar", ["-czf", releaseFile, "-C", parent, "godogen-fixture"]);
  return { releaseFile, sha256: createHash("sha256").update(readFileSync(releaseFile)).digest("hex") };
}

// Runs one case in its own work folder; the build output is written under out.
async function withBuild(run, mutate) {
  const work = mkdtempSync(join(tmpdir(), "godogen-release-test-"));
  try {
    const { releaseFile, sha256 } = releaseFileOf(work, mutate);
    await run({ work, releaseFile, sha256, out: join(work, "out") });
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

// Lists every file under folder, relative to it, with a slash between the parts.
function listFiles(folder, prefix = "") {
  return readdirSync(join(folder, prefix), { withFileTypes: true }).flatMap((entry) => {
    const path = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
    return entry.isDirectory() ? listFiles(folder, path) : [path];
  });
}

test("the build copies engine-guide and asset-gen into .claude/skills and .agents/skills of the maker folder, with every file", () => withBuild(({ releaseFile, sha256, out }) => {
  buildRelease({ releaseFile, sha256, out });
  for (const root of SKILL_ROOTS) {
    const skills = join(out, "plugin", root);
    assert.deepEqual(readdirSync(skills).sort(), SKILLS, root);
    assert.deepEqual(listFiles(join(skills, "engine-guide")).sort(), ["SKILL.md", "godot.md"], root);
    assert.deepEqual(listFiles(join(skills, "asset-gen")).sort(), ["SKILL.md", "scripts/asset_gen.py", "scripts/run.sh"], root);
  }
}));

test("each carried file is byte-identical to its source file and keeps its mode", () => withBuild(({ releaseFile, sha256, out }) => {
  buildRelease({ releaseFile, sha256, out });
  for (const root of SKILL_ROOTS) {
    for (const skill of SKILLS) {
      const source = join(FIXTURE, "skills", skill);
      const copied = join(out, "plugin", root, skill);
      for (const file of listFiles(source)) {
        assert.deepEqual(readFileSync(join(copied, file)), readFileSync(join(source, file)), `${root}/${skill}/${file}`);
        assert.equal(statSync(join(copied, file)).mode & 0o777, statSync(join(source, file)).mode & 0o777, `${root}/${skill}/${file} mode`);
      }
    }
  }
  assert.equal(statSync(join(out, "plugin", ".claude/skills/asset-gen/scripts/run.sh")).mode & 0o777, 0o755);
  assert.equal(statSync(join(out, "plugin", ".agents/skills/asset-gen/scripts/asset_gen.py")).mode & 0o777, 0o644);
}));

test("the build carries LICENSE.md and the manifest of --plugin-dir, and copies no other upstream file", () => withBuild(({ releaseFile, sha256, out }) => {
  buildRelease({ releaseFile, sha256, out });
  assert.equal(readFileSync(join(out, "plugin", "LICENSE.md"), "utf8"), "fixture MIT license of the upstream\n");
  assert.deepEqual(JSON.parse(readFileSync(join(out, "plugin", ".claude-plugin", "plugin.json"), "utf8")), {
    name: "godogen",
    description: "The Godogen skills engine-guide and asset-gen, loaded by the godogen maker group.",
    license: "MIT",
  });
  const files = listFiles(join(out, "plugin")).filter((file) => !SKILL_ROOTS.some((root) => file.startsWith(`${root}/`)));
  assert.deepEqual(files.sort(), [".claude-plugin/plugin.json", ".claude/agents/godogen/godogen-codex.md", ".claude/agents/godogen/godogen.md", "LICENSE.md"]);
}));

test("a release file whose sha256 differs from the pin is refused before anything is extracted or written", () => withBuild(({ releaseFile, out }) => {
  assert.throws(() => buildRelease({ releaseFile, sha256: "0".repeat(64), out }), /sha256 [0-9a-f]{64} does not match the pinned 0{64}/);
  assert.equal(existsSync(out), false, "a refused build wrote the output folder");
}));

test("a release file without one of the two skills is refused, names the skill and writes no file", () => withBuild(({ releaseFile, sha256, out }) => {
  const work = mkdtempSync(join(tmpdir(), "godogen-release-missing-"));
  try {
    const { releaseFile: file, sha256: digest } = releaseFileOf(work, (src) => rmSync(join(src, "skills", "asset-gen"), { recursive: true }));
    assert.throws(() => buildRelease({ releaseFile: file, sha256: digest, out }), /holds no skill asset-gen/);
    assert.equal(existsSync(out), false, "a refused build wrote the output folder");
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}));

test("a release file with a skill other than the two is refused and names it, so a new upstream skill is a change of the pin", () => withBuild(async () => {
  const work = mkdtempSync(join(tmpdir(), "godogen-release-extra-"));
  try {
    const { releaseFile, sha256 } = releaseFileOf(work, (src) => {
      mkdirSync(join(src, "skills", "level-gen"));
      writeFileSync(join(src, "skills", "level-gen", "SKILL.md"), "---\nname: level-gen\ndescription: Extra.\n---\n");
    });
    const out = join(work, "out");
    assert.throws(() => buildRelease({ releaseFile, sha256, out }), /skills outside engine-guide and asset-gen: level-gen/);
    assert.equal(existsSync(out), false);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}));

test("a skill whose frontmatter name differs from its folder is refused, and the error names the folder and the name", () => withBuild(async () => {
  const work = mkdtempSync(join(tmpdir(), "godogen-release-name-"));
  try {
    const { releaseFile, sha256 } = releaseFileOf(work, (src) => {
      writeFileSync(join(src, "skills", "engine-guide", "SKILL.md"), "---\nname: engine-guides\ndescription: Wrong name.\n---\n");
    });
    const out = join(work, "out");
    assert.throws(() => buildRelease({ releaseFile, sha256, out }), /skill folder engine-guide has frontmatter name engine-guides/);
    assert.equal(existsSync(out), false);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}));

test("a release file without LICENSE.md at its top is refused", () => withBuild(async () => {
  const work = mkdtempSync(join(tmpdir(), "godogen-release-license-"));
  try {
    const { releaseFile, sha256 } = releaseFileOf(work, (src) => rmSync(join(src, "LICENSE.md")));
    const out = join(work, "out");
    assert.throws(() => buildRelease({ releaseFile, sha256, out }), /holds no LICENSE\.md at its top/);
    assert.equal(existsSync(out), false);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}));

test("the build removes the maker folder of an earlier build, so no stale file stays", () => withBuild(({ releaseFile, sha256, out }) => {
  mkdirSync(join(out, "plugin", ".claude", "skills", "gone"), { recursive: true });
  writeFileSync(join(out, "plugin", ".claude", "skills", "gone", "SKILL.md"), "---\nname: gone\ndescription: Earlier.\n---\n");
  buildRelease({ releaseFile, sha256, out });
  assert.equal(existsSync(join(out, "plugin", ".claude", "skills", "gone")), false, "an earlier skill is still in the maker folder");
}));

const SOULS = [["godogen", "claude"], ["godogen-codex", "codex"]];

// Writes a soul folder with the two souls of agents/ and the replaced files of change, and returns it.
function soulFolder(work, change = {}) {
  const folder = join(work, "souls");
  mkdirSync(folder, { recursive: true });
  for (const [soul] of SOULS) writeFileSync(join(folder, `${soul}.md`), readFileSync(join(here, "..", "agents", `${soul}.md`)));
  for (const [file, text] of Object.entries(change)) {
    if (text === null) rmSync(join(folder, file));
    else writeFileSync(join(folder, file), text);
  }
  return folder;
}

test("the build writes each soul unchanged under .claude/agents/godogen/ of the maker folder", () => withBuild(({ releaseFile, sha256, out }) => {
  buildRelease({ releaseFile, sha256, out });
  for (const [soul] of SOULS) {
    assert.equal(readFileSync(join(out, "plugin", ".claude", "agents", "godogen", `${soul}.md`), "utf8"), readFileSync(join(here, "..", "agents", `${soul}.md`), "utf8"), soul);
  }
}));

test("maker/godogen.js is one file with no import, and its group() lists the two souls with their CLIs", () => withBuild(async ({ releaseFile, sha256, out }) => {
  buildRelease({ releaseFile, sha256, out });
  const file = join(out, "maker", "godogen.js");
  const source = readFileSync(file, "utf8");
  assert.doesNotMatch(source, /^\s*import\s/m, "the group module imports a module");
  assert.doesNotMatch(source, /import\(/, "the group module imports a module dynamically");
  const { group } = await import(pathToFileURL(file).href);
  const built = await group();
  assert.deepEqual(built.agents, SOULS.map(([soul, cli]) => ({ name: soul, path: `.claude/agents/godogen/${soul}.md`, cli })));
  for (const agent of built.agents) assert.ok(existsSync(join(out, built.plugin, agent.path)), `${agent.path} names no file`);
}));

test("the build refuses a soul folder without a soul file, names the file and writes no file", () => withBuild(({ work, releaseFile, sha256, out }) => {
  const agentsDir = soulFolder(work, { "godogen-codex.md": null });
  assert.throws(() => buildRelease({ releaseFile, sha256, out, agentsDir }), /must hold exactly the souls godogen-codex\.md, godogen\.md, found godogen\.md/);
  assert.equal(existsSync(out), false, "a refused build wrote the output folder");
}));

test("the build refuses a soul that preloads a skill the release does not carry, and names the file and the skill", () => withBuild(({ work, releaseFile, sha256, out }) => {
  const agentsDir = soulFolder(work, { "godogen.md": "---\nname: godogen\ndescription: Bad soul.\nskills:\n  - engine-guide\n  - level-gen\n---\nBody.\n" });
  assert.throws(() => buildRelease({ releaseFile, sha256, out, agentsDir }), /godogen\.md: skill level-gen is not a carried skill/);
  assert.equal(existsSync(out), false);
}));

test("the build refuses a claude soul that does not preload both skills, and a codex soul that preloads any", () => withBuild(({ work, releaseFile, sha256, out }) => {
  const one = soulFolder(work, { "godogen.md": "---\nname: godogen\ndescription: Soul.\nskills:\n  - engine-guide\n---\nBody.\n" });
  assert.throws(() => buildRelease({ releaseFile, sha256, out, agentsDir: one }), /godogen\.md: skills must be engine-guide, asset-gen, found engine-guide/);
  rmSync(one, { recursive: true });
  const codex = soulFolder(work, { "godogen-codex.md": "---\nname: godogen-codex\ndescription: Soul.\nskills:\n  - engine-guide\n---\nBody.\n" });
  assert.throws(() => buildRelease({ releaseFile, sha256, out, agentsDir: codex }), /godogen-codex\.md: a codex soul preloads no skill/);
  assert.equal(existsSync(out), false);
}));

test("the build refuses a soul whose name differs from its file or that has no description", () => withBuild(({ work, releaseFile, sha256, out }) => {
  const named = soulFolder(work, { "godogen.md": "---\nname: godot\ndescription: Soul.\nskills:\n  - engine-guide\n  - asset-gen\n---\nBody.\n" });
  assert.throws(() => buildRelease({ releaseFile, sha256, out, agentsDir: named }), /godogen\.md: name godot must equal godogen/);
  rmSync(named, { recursive: true });
  const bare = soulFolder(work, { "godogen-codex.md": "---\nname: godogen-codex\n---\nBody.\n" });
  assert.throws(() => buildRelease({ releaseFile, sha256, out, agentsDir: bare }), /godogen-codex\.md: description is missing/);
  assert.equal(existsSync(out), false);
}));

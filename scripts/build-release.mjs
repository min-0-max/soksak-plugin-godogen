#!/usr/bin/env node
// Builds the maker folder of the godogen group from the htdt/godogen release file pinned in release/upstream.json
// (docs/group.md#maker-folder):
//   plugin/.claude/skills/<skill>/    engine-guide and asset-gen, copied with every file and its mode, unchanged
//   plugin/.agents/skills/<skill>/    the same files, which a codex session reads from $HOME/.agents/skills/
//   plugin/.claude-plugin/plugin.json the manifest that --plugin-dir reads
//   plugin/LICENSE.md                 the license of the release file
// The release file must equal its sha256 pin before anything is extracted. Every check runs before the first write, so a refused
// build writes no file. The build reads no other network address.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// The two skills of the release, in the order of the upstream README.
export const SKILLS = ["engine-guide", "asset-gen"];
// The skill folders of the maker folder: Claude Code reads .claude/skills/ through --add-dir, codex reads .agents/skills/ of $HOME.
const SKILL_ROOTS = [".claude/skills", ".agents/skills"];

// frontmatterOf returns the lines between the two --- lines of a Markdown file, or an error that names the file when it has none.
function frontmatterOf(file) {
  const lines = readFileSync(file, "utf8").split("\n");
  const end = lines[0] === "---" ? lines.indexOf("---", 1) : -1;
  if (end < 0) throw new Error(`${file} has no frontmatter`);
  return lines.slice(1, end);
}

// frontmatterName returns the name of a skill frontmatter, a plain scalar on its own line.
function frontmatterName(file) {
  const line = frontmatterOf(file).find((item) => item.startsWith("name:"));
  if (line === undefined) throw new Error(`${file} has no name in its frontmatter`);
  return line.slice("name:".length).trim();
}

// checkSource checks the extracted release folder: LICENSE.md at its top, and skills/ holding exactly the two skills, each with a
// SKILL.md whose name equals its folder.
function checkSource(source, releaseFile) {
  if (!existsSync(join(source, "LICENSE.md"))) throw new Error(`release file holds no LICENSE.md at its top: ${releaseFile}`);
  const skillsRoot = join(source, "skills");
  if (!existsSync(skillsRoot)) throw new Error(`release file holds no skills folder: ${releaseFile}`);
  const found = readdirSync(skillsRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  const extra = found.filter((name) => !SKILLS.includes(name)).sort();
  if (extra.length > 0) throw new Error(`release file holds skills outside ${SKILLS.join(" and ")}: ${extra.join(", ")}`);
  for (const skill of SKILLS) {
    const file = join(skillsRoot, skill, "SKILL.md");
    if (!existsSync(file)) throw new Error(`release file holds no skill ${skill} with a SKILL.md: ${releaseFile}`);
    const named = frontmatterName(file);
    if (named !== skill) throw new Error(`skill folder ${skill} has frontmatter name ${named}`);
  }
}

// buildRelease checks the release file and writes the maker folder under out.
export function buildRelease({ releaseFile, sha256, out }) {
  const digest = createHash("sha256").update(readFileSync(releaseFile)).digest("hex");
  if (digest !== sha256) throw new Error(`release file sha256 ${digest} does not match the pinned ${sha256}: ${releaseFile}`);

  const work = mkdtempSync(join(tmpdir(), "godogen-release-"));
  try {
    execFileSync("tar", ["-xzpf", releaseFile, "-C", work]);
    const top = readdirSync(work);
    if (top.length !== 1) throw new Error(`release file must hold one top folder, found: ${top.join(", ")}`);
    const source = join(work, top[0]);
    checkSource(source, releaseFile);

    // The maker folder of an earlier build is removed after every check passed, so no file of an earlier build stays.
    const maker = join(out, "plugin");
    rmSync(maker, { recursive: true, force: true });
    for (const root of SKILL_ROOTS) {
      for (const skill of SKILLS) {
        cpSync(join(source, "skills", skill), join(maker, root, skill), { recursive: true, verbatimSymlinks: true });
      }
    }
    mkdirSync(join(maker, ".claude-plugin"), { recursive: true });
    writeFileSync(join(maker, ".claude-plugin", "plugin.json"), `${JSON.stringify({
      name: "godogen",
      description: "The Godogen skills engine-guide and asset-gen, loaded by the godogen maker group.",
      license: "MIT",
    }, null, 2)}\n`);
    cpSync(join(source, "LICENSE.md"), join(maker, "LICENSE.md"));
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 2) {
    if (!argv[i].startsWith("--") || argv[i + 1] === undefined) throw new Error("usage: build-release.mjs [--release-file <file>] [--out <folder>]");
    args[argv[i].slice(2)] = argv[i + 1];
  }
  return args;
}

async function main(argv) {
  const args = parseArgs(argv);
  const pin = JSON.parse(readFileSync(join(ROOT, "release", "upstream.json"), "utf8"));
  const out = args.out ?? ROOT;
  if (args["release-file"]) {
    buildRelease({ releaseFile: args["release-file"], sha256: pin.sha256, out });
    return;
  }
  const response = await fetch(pin.url);
  if (!response.ok) throw new Error(`fetch ${pin.url}: HTTP ${response.status}`);
  // The fetched release file is removed after the build, on every path.
  const folder = mkdtempSync(join(tmpdir(), "godogen-release-file-"));
  try {
    const releaseFile = join(folder, `${basename(pin.url)}.tar.gz`);
    writeFileSync(releaseFile, Buffer.from(await response.arrayBuffer()));
    buildRelease({ releaseFile, sha256: pin.sha256, out });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

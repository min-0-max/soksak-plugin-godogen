// Packs the plugin with pnpm pack and checks the packed release: it holds plugin.json, the surface folder ui/, the group module
// maker/ and the maker folder plugin/, and no source, test or document file.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("the packed release holds plugin.json, ui/, maker/ and plugin/, and no source or test file", () => {
  const out = mkdtempSync(join(tmpdir(), "godogen-pack-"));
  try {
    const packed = execFileSync("pnpm", ["--config.verify-deps-before-run=false", "pack", "--pack-destination", out], { cwd: root, encoding: "utf8" }).trim().split("\n").pop();
    const files = execFileSync("tar", ["-tzf", packed], { encoding: "utf8" }).trim().split("\n").filter((entry) => !entry.endsWith("/"));
    for (const file of [
      "package/plugin.json",
      "package/ui/godogen.html",
      "package/maker/godogen.js",
      "package/plugin/.claude/skills/engine-guide/SKILL.md",
      "package/plugin/.agents/skills/asset-gen/SKILL.md",
      "package/plugin/.claude/agents/godogen/godogen.md",
      "package/plugin/LICENSE.md",
    ]) assert.ok(files.includes(file), `the release holds no ${file}`);
    assert.equal(files.some((entry) => entry.startsWith("package/plugin/.claude-plugin/")), false, "the release holds a plugin manifest");
    const forbidden = files.filter((entry) => /^package\/(src|scripts|test|docs|release|agents|node_modules)\//.test(entry));
    assert.deepEqual(forbidden, [], "the release holds source or test files");
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

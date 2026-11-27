// Checks the two souls of the group with literal expectations: the table of docs/group.md#souls, the frontmatter of each definition,
// the rule of the upstream README on the first paid generation call, and the agents of the built group module.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
// The order of the table of docs/group.md#souls, with each soul's CLI and preloaded skills.
const SOULS = [
  ["godogen", "claude", ["engine-guide", "asset-gen"]],
  ["godogen-codex", "codex", []],
];

// Reads the frontmatter block: the scalar fields and the block list of skills.
function frontmatter(text) {
  const lines = text.split("\n");
  assert.equal(lines[0], "---", "the definition has no frontmatter");
  const end = lines.indexOf("---", 1);
  assert.ok(end > 0, "the frontmatter is not closed");
  const block = lines.slice(1, end);
  const field = (key) => block.find((item) => item.startsWith(`${key}:`))?.slice(key.length + 1).trim();
  const at = block.indexOf("skills:");
  const skills = at < 0 ? [] : block.slice(at + 1).filter((item) => item.startsWith("  - ")).map((item) => item.slice(4).trim());
  return { name: field("name"), description: field("description"), skills, body: lines.slice(end + 1).join("\n") };
}

test("agents/ holds exactly the two soul definitions of the table", () => {
  assert.deepEqual(readdirSync(new URL("agents/", root)).sort(), ["godogen-codex.md", "godogen.md"]);
});

test("each soul names itself, has a description without angle brackets, and preloads exactly the skills of the table", () => {
  for (const [soul, , skills] of SOULS) {
    const definition = frontmatter(read(`agents/${soul}.md`));
    assert.equal(definition.name, soul);
    assert.ok(definition.description, `${soul} has no description`);
    assert.doesNotMatch(definition.description, /[<>]/, `${soul} description has an angle bracket`);
    assert.deepEqual(definition.skills, skills, `${soul} skills`);
  }
});

test("each soul states the rule of the upstream README: ask the person before the first paid generation call when the request sets no spend", () => {
  for (const [soul] of SOULS) {
    assert.match(frontmatter(read(`agents/${soul}.md`)).body, /When the request sets no spend, ask the person before the first paid generation call\./, soul);
  }
});

test("each soul loads the skills from its session and installs no copy into the project", () => {
  for (const [soul] of SOULS) {
    assert.match(frontmatter(read(`agents/${soul}.md`)).body, /Do not install the skills into the project with npx skills or a copy\./, soul);
  }
});

test("the built group lists the souls in the order of the table, godogen first, each with its CLI", async () => {
  assert.ok(existsSync(new URL("maker/godogen.js", root)), "maker/godogen.js is not built");
  const { group } = await import(pathToFileURL(new URL("maker/godogen.js", root).pathname).href);
  assert.deepEqual((await group()).agents, SOULS.map(([soul, cli]) => ({ name: soul, path: `.claude/agents/godogen/${soul}.md`, cli })));
});

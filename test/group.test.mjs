// Checks the group module with literal expectations: the group object that src/group.js builds from the data module, and the refusals
// of the group contract (docs/group.md#group-object, agents docs/spec/makers.md).
import assert from "node:assert/strict";
import test from "node:test";
import { groupFrom } from "../src/group.js";

const CLAUDE = { name: "godogen", path: ".claude/agents/godogen/godogen.md", cli: "claude" };
const CODEX = { name: "godogen-codex", path: ".claude/agents/godogen/godogen-codex.md", cli: "codex" };

function index(overrides = {}) {
  return { agents: [CLAUDE, CODEX], ...overrides };
}

test("the group object has the exact members of docs/group.md#group-object", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(groupFrom(index()))), {
    id: "godogen",
    name: "godogen",
    plugin: "plugin",
    clis: ["claude", "codex"],
    agents: [CLAUDE, CODEX],
    variables: { GODOGEN_PLUGIN: "{plugin}" },
    folders: [],
    rules: ["Load the godogen skills from this session; do not install them into the project with npx skills or a copy."],
  });
});

test("the group object and its members are frozen, so a caller cannot change the group it receives", () => {
  const group = groupFrom(index());
  for (const value of [group, group.agents, group.clis, group.variables, group.folders, group.rules, group.agents[0]]) assert.equal(Object.isFrozen(value), true);
});

test("the group refuses a data member other than agents, and names the member and the module", () => {
  assert.throws(() => groupFrom(index({ skills: [] })), /maker\/godogen\.js: skills is not a member of the data module/);
});

test("the group refuses an agent path outside .claude/agents of the maker folder, and names the agent field", () => {
  for (const path of [".godogen/agent.md", ".claude/agents/../godogen.md", "/abs/.claude/agents/godogen.md", ".claude/agents/godogen.txt", ".agents/skills/engine-guide/SKILL.md"]) {
    assert.throws(() => groupFrom(index({ agents: [{ ...CLAUDE, path }] })), /agents\[0\]\.path .* is not a Markdown file under \.claude\/agents\/ of the maker folder/, path);
  }
});

test("the group refuses an agent whose cli is not claude or codex, and an agent without a name", () => {
  assert.throws(() => groupFrom(index({ agents: [{ ...CLAUDE, cli: "gemini" }] })), /agents\[0\]\.cli must be claude or codex/);
  assert.throws(() => groupFrom(index({ agents: [{ ...CLAUDE, name: "" }] })), /agents\[0\]\.name/);
});

test("the group refuses an agent member outside name, path and cli", () => {
  assert.throws(() => groupFrom(index({ agents: [{ ...CLAUDE, port: 8080 }] })), /agents\[0\]\.port is not a member of a godogen agent/);
});

test("the group has no HOME variable, which the agents plugin sets to the maker folder for a codex session", () => {
  assert.equal(Object.hasOwn(groupFrom(index()).variables, "HOME"), false);
});

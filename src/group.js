// The godogen group of the agents.makers interface (agents docs/spec/makers.md). The release build writes maker/godogen.js: the
// constant DATA with the agents of the group, then this text, then group(), which returns groupFrom(DATA). The agents plugin imports
// that one module and calls group() for each connected item. Core grants the page of the providing plugin only the contributed
// module file (core docs/spec/plugins.md), so the built module imports nothing.

// The maker folder of the release, relative to the installed folder of the plugin: a claude session loads it with --plugin-dir and
// --add-dir, and a codex session reads its .agents/skills/ with HOME set to it.
const PLUGIN = "plugin";
// The CLIs of the souls (docs/group.md#souls).
const CLIS = ["claude", "codex"];
// GODOGEN_PLUGIN names the maker folder, which a soul uses to name a script of a skill by its full path.
const VARIABLES = { GODOGEN_PLUGIN: "{plugin}" };
// The project folder that the capture recipes of engine-guide write, the one folder outside the game files that the skills write by
// default (docs/group.md#group-object).
const FOLDERS = ["screenshots/"];
// The rule that the room appends to each soul prompt.
const RULES = ["Load the godogen skills from this session; do not install them into the project with npx skills or a copy."];
const AGENT_MEMBERS = ["name", "path", "cli"];

// Builds the group object from a data module namespace with the member agents.
export function groupFrom(index) {
  if (!isObject(index)) fail("module", "must export agents");
  const unknown = Object.keys(index).find((key) => key !== "agents");
  if (unknown !== undefined) fail(unknown, "is not a member of the data module");
  return Object.freeze({
    id: "godogen",
    name: "godogen",
    plugin: PLUGIN,
    clis: Object.freeze([...CLIS]),
    agents: Object.freeze(checkAgents(index)),
    variables: Object.freeze({ ...VARIABLES }),
    folders: Object.freeze([...FOLDERS]),
    rules: Object.freeze([...RULES]),
  });
}

function fail(field, reason) {
  throw new Error(`maker/godogen.js: ${field} ${reason}`);
}

// Each agent names its definition file in the maker folder under .claude/agents/ and its CLI.
function checkAgents(index) {
  if (!Array.isArray(index.agents)) fail("agents", "must be an array");
  return index.agents.map((agent, i) => {
    const field = `agents[${i}]`;
    if (!isObject(agent)) fail(field, "must be an object");
    const extra = Object.keys(agent).find((key) => !AGENT_MEMBERS.includes(key));
    if (extra !== undefined) fail(`${field}.${extra}`, "is not a member of a godogen agent");
    if (typeof agent.name !== "string" || agent.name === "") fail(`${field}.name`, "must be a non-empty string");
    if (typeof agent.path !== "string" || !agent.path.startsWith(".claude/agents/") || !agent.path.endsWith(".md") || !hasPlainSegments(agent.path)) {
      fail(`${field}.path`, `${String(agent.path)} is not a Markdown file under .claude/agents/ of the maker folder`);
    }
    if (!CLIS.includes(agent.cli)) fail(`${field}.cli`, "must be claude or codex");
    return Object.freeze({ name: agent.name, path: agent.path, cli: agent.cli });
  });
}

function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// A path is relative, has no empty, . or .. segment and no leading slash.
function hasPlainSegments(value) {
  return !value.startsWith("/") && value.split("/").every((segment) => segment !== "" && segment !== "." && segment !== "..");
}

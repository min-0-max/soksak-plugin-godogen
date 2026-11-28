// The request of the surface (docs/group.md#surface, checklist D8): the start of the leader soul session of the group godogen in the project
// of the window, with the request text as its first message. agents.session.start is a command of the agents plugin, which this plugin lists
// in its dependencies, so the view runs it under its owner (core docs/spec/native-surfaces.md#view-surfaces).

export const GROUP = "godogen";
export const START = "agents.session.start";

// The params of agents.session.start for a request text, or an error for an empty text. The leader of the group is the target, because
// no definition is named (agents docs/spec/definitions.md#soul-sessions); agents refuses a text with CR or LF.
export function startParams(text, root) {
  if (typeof text !== "string") throw new Error("request must be a text");
  if (text.trim() === "") throw new Error("request must not be empty");
  if (typeof root !== "string" || root === "") throw new Error("the window has no project");
  return { group: GROUP, project: root, message: text };
}

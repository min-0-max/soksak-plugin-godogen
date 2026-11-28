// The regeneration of an asset (docs/group.md#surface, checklist D12): a selected asset of the gallery and a changed prompt go to the
// running soul session that the surface started as one message, through agents.session.send of the agents plugin (agents
// docs/spec/definitions.md). The soul generates the asset again in its one session.

export const SEND = "agents.session.send";

// The message for an asset of the gallery and a prompt. A project asset is named by its path in the project; an asset of the asset
// folder is named by its path in the folder, and its new file goes into the asset path of the project, because the asset folder is
// read in place (docs/group.md#surface). agents refuses a text with CR or LF, so the prompt is refused before the send.
export function regenerateText(asset, prompt, folder) {
  if (typeof prompt !== "string") throw new Error("prompt must be a text");
  if (prompt.trim() === "") throw new Error("prompt must not be empty");
  if (/[\r\n]/.test(prompt)) throw new Error("prompt must not contain CR or LF");
  if (asset.source === "project") return `Generate the asset ${asset.path} of the project again with this prompt: ${prompt}`;
  return `Generate the asset ${folder.replace(/\/+$/, "")}/${asset.path} of the asset folder again into the asset path of the project with this prompt: ${prompt}`;
}

// The value of the status godogen.regenerate for the session state of the surface and the selected asset: ready only while the
// started session runs and an asset is selected, else the reason.
export function regenerateState(session, selected) {
  if (session.state !== "running") return { selected, ready: false, reason: "no soul session runs" };
  if (selected === null) return { selected, ready: false, reason: "no asset is selected" };
  return { selected, ready: true };
}

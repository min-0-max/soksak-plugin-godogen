// Checks the regeneration of an asset (docs/group.md#surface, checklist D12): a selected asset and a changed prompt go to the running
// soul session that the surface started as one message through agents.session.send; with no running session or no selected asset the
// control is disabled and the status godogen.regenerate names the reason.
import assert from "node:assert/strict";
import test from "node:test";
import { regenerateState, regenerateText } from "../ui/regenerate.js";
import { manifest, openPage, settle } from "./fixtures/page.mjs";

const folder = (name) => ({ name, directory: true, modified: 1 });
const file = (name, modified) => ({ name, directory: false, modified });

test("regenerateText names the project asset by its project path and the folder asset by its path in the asset folder", () => {
  assert.equal(regenerateText({ source: "project", path: "assets/hero.png" }, "a red knight", "~/godogen-assets"),
    "Generate the asset assets/hero.png of the project again with this prompt: a red knight");
  assert.equal(regenerateText({ source: "folder", path: "pack/coin.wav" }, "a softer coin", "~/godogen-assets/"),
    "Generate the asset ~/godogen-assets/pack/coin.wav of the asset folder again into the asset path of the project with this prompt: a softer coin");
});

test("regenerateText refuses an empty prompt and a prompt with CR or LF", () => {
  const asset = { source: "project", path: "assets/hero.png" };
  assert.throws(() => regenerateText(asset, "  ", "~/a"), /prompt must not be empty/);
  assert.throws(() => regenerateText(asset, "a\nb", "~/a"), /prompt must not contain CR or LF/);
  assert.throws(() => regenerateText(asset, 3, "~/a"), /prompt must be a text/);
});

test("regenerateState is ready only for a selected asset and a running session, and names the reason otherwise", () => {
  const asset = { source: "project", path: "assets/hero.png" };
  assert.deepEqual(regenerateState({ state: "running", session: "s1" }, asset), { selected: asset, ready: true });
  assert.deepEqual(regenerateState({ state: "none" }, asset), { selected: asset, ready: false, reason: "no soul session runs" });
  assert.deepEqual(regenerateState({ state: "ended", session: "s1" }, null), { selected: null, ready: false, reason: "no soul session runs" });
  assert.deepEqual(regenerateState({ state: "running", session: "s1" }, null), { selected: null, ready: false, reason: "no asset is selected" });
});

test("plugin.json declares the regeneration commands, its status and its elements", () => {
  const names = (kind) => manifest.exposes[kind].map((entry) => entry.name);
  assert.ok(["godogen.asset.select", "godogen.asset.regenerate"].every((name) => names("commands").includes(name)));
  assert.ok(names("status").includes("godogen.regenerate"));
  assert.ok(["godogen.regenerate.text", "godogen.regenerate.start"].every((name) => names("element").includes(name)));
});

test("a click on a row selects the asset; the control stays disabled until the started session runs, then sends the prompt", async () => {
  const { view, status, sends } = await openPage({
    folders: { "": [folder("assets")], assets: [file("hero.png", 4)] },
    grantFolders: { "": [folder("pack")], pack: [file("coin.wav", 3)] },
  });
  const document = view.window.document;
  const send = document.querySelector("#godogen-regenerate");
  assert.equal(send.disabled, true);
  assert.deepEqual(await status("godogen.regenerate"), { selected: null, ready: false, reason: "no soul session runs" });
  document.querySelector('#godogen-assets > li[data-source="folder"]').click();
  await settle(view);
  assert.equal(document.querySelector('#godogen-assets > li[data-source="folder"]').getAttribute("aria-selected"), "true");
  assert.deepEqual(await status("godogen.regenerate"), { selected: { source: "folder", path: "pack/coin.wav" }, ready: false, reason: "no soul session runs" });
  assert.equal(send.disabled, true);
  document.querySelector("input").value = "a game";
  document.querySelector("button").click();
  await settle(view);
  assert.equal(send.disabled, false);
  document.querySelector("#godogen-regenerate-text").value = "a softer coin";
  send.click();
  await settle(view);
  assert.deepEqual(sends, [{ session: "s1", text: "Generate the asset ~/godogen-assets/pack/coin.wav of the asset folder again into the asset path of the project with this prompt: a softer coin" }]);
  await view.change.status("agents.session.status", [{ session: "s1", state: "ended" }]);
  await settle(view);
  assert.equal(send.disabled, true);
  assert.deepEqual(view.observed.errors, []);
  await view.close();
});

test("a regeneration without a running session is refused through the error display and sends nothing", async () => {
  const { view, sends, command } = await openPage({ folders: { "": [folder("assets")], assets: [file("hero.png", 4)] } });
  await assert.rejects(command("godogen.asset.regenerate", { prompt: "a red knight" }), /no soul session runs/);
  await assert.rejects(command("godogen.asset.select", { source: "project", path: "assets/none.png" }), /asset project assets\/none.png is not in the gallery/);
  assert.deepEqual(sends, []);
  await view.close();
});

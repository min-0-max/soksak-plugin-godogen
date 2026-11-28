// Checks the asset listing of the surface page (docs/group.md#surface, checklists D10-2 to D10-4) in the view test host: the page lists assets/ and
// src/assets/ of the project through its files sidecar session, watches every listed folder, reports the assets in the status
// godogen.assets, and lists again on each change message of a watched folder, without a timer.
import assert from "node:assert/strict";
import test from "node:test";
import { FILES, SURFACE, openPage, settle } from "./fixtures/page.mjs";

const folder = (name) => ({ name, directory: true, modified: 1 });
const file = (name, modified) => ({ name, directory: false, modified });
const PROJECT = {
  "": [folder("assets"), folder("src"), file("project.godot", 1)],
  assets: [folder("sprites"), file("hero.png", 4)],
  "assets/sprites": [file("tile.png", 2)],
  src: [file("main.gd", 1)],
};

test("plugin.json declares the status godogen.assets", async () => {
  const { manifest } = await import("./fixtures/page.mjs");
  assert.ok(manifest.exposes.status.some((entry) => entry.name === "godogen.assets"));
});

test("the page lists the asset folders of the project, watches them and reports the assets newest first", async () => {
  const { view, status, requests } = await openPage({ folders: { ...PROJECT } });
  assert.deepEqual(requests.filter((body) => body.operation === "list" && !body.id.startsWith("godogen-grant-")).map((body) => body.path), ["", "assets", "assets/sprites", "src"]);
  assert.deepEqual(requests.filter((body) => body.operation === "watch").map((body) => body.paths), [["", "assets", "assets/sprites", "src"]]);
  assert.deepEqual(await status("godogen.assets"), { assets: [
    { source: "project", path: "assets/hero.png", kind: "image", modified: 4 },
    { source: "project", path: "assets/sprites/tile.png", kind: "image", modified: 2 },
  ] });
  assert.deepEqual(view.observed.errors, []);
  assert.deepEqual(view.observed.timers, []);
  await view.close();
});

test("a change message of a watched folder lists the folders again and reports the new asset", async () => {
  const { view, status, folders } = await openPage({ folders: { ...PROJECT } });
  folders.src = [folder("assets"), file("main.gd", 1)];
  folders["src/assets"] = [file("jump.ogg", 9)];
  view.sidecarMessage(FILES, SURFACE, { body: { changed: "src" } });
  await settle(view);
  assert.deepEqual((await status("godogen.assets")).assets.map((asset) => asset.path), ["src/assets/jump.ogg", "assets/hero.png", "assets/sprites/tile.png"]);
  assert.deepEqual(view.observed.errors, []);
  await view.close();
});

test("a refused listing goes through the error display with the folder and its error", async () => {
  const { view } = await openPage({ folders: { "": [folder("assets")] } });
  assert.equal(view.observed.errors.length, 1);
  assert.match(JSON.stringify(view.observed.errors[0]), /godogen\.assets.*assets: lstat assets: no such file or directory/);
  await view.close();
});

test("the page lists the asset folder of the settings at its start and at each change of the setting, and reports its assets", async () => {
  const { view, status, requests, grantFolders } = await openPage({
    folders: { ...PROJECT },
    grantFolders: { "": [folder("pack"), file("coin.wav", 6)], pack: [file("tree.glb", 3)] },
  });
  const grantLists = () => requests.filter((body) => body.operation === "list" && body.id.startsWith("godogen-grant-")).map((body) => body.path);
  assert.deepEqual(grantLists(), ["", "pack"]);
  assert.deepEqual((await status("godogen.assets")).assets.map(({ source, path }) => `${source} ${path}`),
    ["folder coin.wav", "project assets/hero.png", "folder pack/tree.glb", "project assets/sprites/tile.png"]);
  // A grant request holds no watch, so the page sends none for the asset folder.
  assert.ok(requests.filter((body) => body.operation === "watch").every((body) => body.id.startsWith("godogen-") && !body.id.startsWith("godogen-grant-")));
  grantFolders[""] = [file("coin.wav", 6), file("gem.png", 8)];
  await view.change.settings({ assetFolder: "~/other-assets" });
  await settle(view);
  assert.deepEqual(grantLists(), ["", "pack", ""]);
  assert.deepEqual((await status("godogen.assets")).assets.map(({ source, path }) => `${source} ${path}`),
    ["folder gem.png", "folder coin.wav", "project assets/hero.png", "project assets/sprites/tile.png"]);
  assert.deepEqual(view.observed.errors, []);
  await view.close();
});

// The gallery draws one row per asset with its kind and its path, in the order of the status godogen.assets (checklist D10-4). The kind
// text is the word of docs/group.ko.md for the kind.
const rowTexts = (view) => [...view.window.document.querySelectorAll("#godogen-assets > li")]
  .map((row) => `${row.dataset.source} ${row.dataset.kind} ${row.querySelector(".kind").textContent} ${row.querySelector(".path").textContent}`);

test("the page draws one row per asset with its kind and its path, newest first, and draws the rows again at each listing", async () => {
  const { view, folders } = await openPage({ folders: { ...PROJECT }, grantFolders: { "": [file("coin.wav", 3)] } });
  assert.deepEqual(rowTexts(view), ["project image 그림 assets/hero.png", "folder audio 소리 coin.wav", "project image 그림 assets/sprites/tile.png"]);
  folders.assets = [folder("sprites"), file("hero.png", 4), file("boss.glb", 7)];
  view.sidecarMessage(FILES, SURFACE, { body: { changed: "assets" } });
  await settle(view);
  assert.deepEqual(rowTexts(view), ["project model 3D assets/boss.glb", "project image 그림 assets/hero.png", "folder audio 소리 coin.wav", "project image 그림 assets/sprites/tile.png"]);
  assert.deepEqual(view.observed.errors, []);
  await view.close();
});

test("plugin.json declares the element godogen.assets.list, the list of the gallery", async () => {
  const { manifest } = await import("./fixtures/page.mjs");
  assert.ok(manifest.exposes.element.some((entry) => entry.name === "godogen.assets.list"));
});

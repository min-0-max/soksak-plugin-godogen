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
  // The last listing of the root is the walk of the capture folders (checklist D11-2), which finds no screenshots folder.
  assert.deepEqual(requests.filter((body) => body.operation === "list" && body.grant === undefined).map((body) => body.path), ["", "assets", "assets/sprites", "src", ""]);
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
  const grantLists = () => requests.filter((body) => body.operation === "list" && body.grant === "assetFolder").map((body) => body.path);
  assert.deepEqual(grantLists(), ["", "pack"]);
  assert.deepEqual((await status("godogen.assets")).assets.map(({ source, path }) => `${source} ${path}`),
    ["folder coin.wav", "project assets/hero.png", "folder pack/tree.glb", "project assets/sprites/tile.png"]);
  // A grant request holds no watch, so the page sends none for the asset folder.
  assert.ok(requests.filter((body) => body.operation === "watch").every((body) => body.grant === undefined));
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

// The preview of a row (checklist D10-5): a row of an image, audio or video reads its bytes through readBytes when it enters the view, with
// the grant for a row of the asset folder, and shows them in an img, audio or video element. jsdom lays nothing out, so the layout gives
// each row a rectangle by its index, 40 pixels high, in a view 100 pixels high; a scroll moves the rows by the scroll offset.
function rowLayout() {
  const state = { offset: 0 };
  const rect = (element) => {
    const index = element.tagName === "LI" ? [...element.parentElement.children].indexOf(element) : -1;
    const top = index < 0 ? 0 : index * 40 - state.offset;
    return { x: 0, y: top, left: 0, top, width: 300, height: 40, right: 300, bottom: top + 40 };
  };
  return { state, layout: { width: 300, height: 100, rect } };
}
const previewOf = (view, path) => {
  const preview = view.window.document.querySelector(`#godogen-assets > li[data-path="${path}"] .preview`);
  return preview === null ? null : `${preview.tagName.toLowerCase()} ${preview.getAttribute("src")}`;
};

test("a row of an image, audio or video reads its preview when it enters the view, and a model row reads none", async () => {
  const { state, layout } = rowLayout();
  const { view, requests } = await openPage({
    layout,
    folders: { "": [folder("assets")], assets: [file("e.png", 9), file("d.glb", 8), file("c.ogg", 7), file("b.mp4", 6), file("a.webp", 5)] },
    bytes: { "assets/e.png": "UE5H", "assets/c.ogg": "T2dn", "assets/b.mp4": "AAAA", "assets/a.webp": "UklG" },
  });
  const reads = () => requests.filter((body) => body.operation === "readBytes").map((body) => body.path);
  // The rows at the indexes 0 to 2 touch the view of 100 pixels; the rows at 3 and 4 start below it.
  assert.deepEqual(reads(), ["assets/e.png", "assets/c.ogg"]);
  assert.equal(previewOf(view, "assets/e.png"), "img data:image/png;base64,UE5H");
  assert.equal(previewOf(view, "assets/d.glb"), null);
  assert.equal(previewOf(view, "assets/c.ogg"), "audio data:audio/ogg;base64,T2dn");
  assert.equal(previewOf(view, "assets/b.mp4"), "video null");
  state.offset = 100;
  view.window.document.dispatchEvent(new view.window.Event("scroll"));
  await settle(view);
  assert.deepEqual(reads(), ["assets/e.png", "assets/c.ogg", "assets/b.mp4", "assets/a.webp"]);
  assert.equal(previewOf(view, "assets/b.mp4"), "video data:video/mp4;base64,AAAA");
  assert.equal(previewOf(view, "assets/a.webp"), "img data:image/webp;base64,UklG");
  // A row that read its preview reads it once: a scroll back reads nothing again.
  state.offset = 0;
  view.window.document.dispatchEvent(new view.window.Event("scroll"));
  await settle(view);
  assert.equal(reads().length, 4);
  assert.deepEqual(view.observed.errors, []);
  await view.close();
});

test("a row of the asset folder reads its preview through the grant, and a refused read goes through the error display", async () => {
  const { layout } = rowLayout();
  const { view, requests } = await openPage({
    layout,
    folders: { "": [folder("assets")], assets: [file("gone.png", 2)] },
    // The listing names gone.png, and the file is gone when the row reads it.
    gone: ["assets/gone.png"],
    grantFolders: { "": [file("coin.png", 3)] },
    grantBytes: { "coin.png": "iVBO" },
  });
  const reads = requests.filter((body) => body.operation === "readBytes").map(({ path, grant }) => `${grant ?? "project"} ${path}`);
  assert.deepEqual(reads, ["assetFolder coin.png", "project assets/gone.png"]);
  assert.equal(previewOf(view, "coin.png"), "img data:image/png;base64,iVBO");
  assert.deepEqual(view.observed.errors, ["surface tab-1 godogen.assets: readBytes assets/gone.png: not a regular file: assets/gone.png"]);
  await view.close();
});

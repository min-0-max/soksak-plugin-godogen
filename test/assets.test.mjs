// Checks the asset model of the surface (docs/group.md#surface, checklist D10-1): the kinds of the asset files by their extension, and the
// order newest first of the files that the files sidecar lists in the asset folders.
import assert from "node:assert/strict";
import test from "node:test";
import { ASSET_KINDS, assetRows } from "../ui/assets.js";

const listing = (entries) => ({ id: "1", entries });
const file = (name, modified) => ({ name, directory: false, modified });

test("the asset kinds name the extensions of the images, audio, video and 3D files", () => {
  assert.deepEqual(ASSET_KINDS, {
    image: ["png", "jpg", "jpeg", "webp", "gif", "svg"],
    audio: ["wav", "ogg", "mp3"],
    video: ["mp4", "webm"],
    model: ["glb", "gltf", "obj", "fbx"],
  });
});

test("assetRows lists the assets of every folder newest first with the path and the kind of each, and leaves out folders and other files", () => {
  const rows = assetRows([
    { folder: "assets", reply: listing([
      { name: "sprites", directory: true, modified: 9 },
      file("hero.PNG", 1), file("jump.ogg", 4), file("notes.txt", 8), file("level.glb", 3),
    ]) },
    { folder: "assets/sprites", reply: listing([file("intro.webm", 2), file("tile.jpeg", 5)]) },
  ]);
  assert.deepEqual(rows, [
    { path: "assets/sprites/tile.jpeg", kind: "image", modified: 5 },
    { path: "assets/jump.ogg", kind: "audio", modified: 4 },
    { path: "assets/level.glb", kind: "model", modified: 3 },
    { path: "assets/sprites/intro.webm", kind: "video", modified: 2 },
    { path: "assets/hero.PNG", kind: "image", modified: 1 },
  ]);
});

test("assetRows orders assets of the same time by path, so the order is the same on each listing", () => {
  const rows = assetRows([{ folder: "assets", reply: listing([file("b.png", 7), file("a.png", 7)]) }]);
  assert.deepEqual(rows.map((row) => row.path), ["assets/a.png", "assets/b.png"]);
});

test("assetRows lists no asset of a folder that is absent", () => {
  assert.deepEqual(assetRows([{ folder: "src/assets", reply: null }]), []);
});

test("assetRows refuses a reply with an error, without entries, or with an entry without an integer modified time", () => {
  assert.throws(() => assetRows([{ folder: "assets", reply: { id: "1", error: "permission denied" } }]), /assets: permission denied/);
  assert.throws(() => assetRows([{ folder: "assets", reply: { id: "1" } }]), /files sidecar list reply of assets has no entries/);
  assert.throws(() => assetRows([{ folder: "assets", reply: listing([{ name: "a.png", directory: false }]) }]), /entry assets\/a\.png has no integer modified time/);
});

// Checks the asset model of the surface (docs/group.md#surface, checklist D10-1): the kinds of the asset files by their extension, and the
// order newest first of the files that the files sidecar lists in the asset folders.
import assert from "node:assert/strict";
import test from "node:test";
import { ASSET_KINDS, assetRows, galleryRows, listAssetFolders, listFolderTree } from "../ui/assets.js";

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

// The replies of the files sidecar list for each path of a project, as literal values: a path that the table does not hold is not
// requested by the walk, so a request of such a path fails the test.
const projectList = (table) => {
  const listed = [];
  const list = async (path) => {
    listed.push(path);
    if (!Object.hasOwn(table, path)) throw new Error(`the walk listed ${JSON.stringify(path)}, which the project does not hold`);
    return listing(table[path]);
  };
  return { list, listed };
};
const folder = (name) => ({ name, directory: true, modified: 1 });

test("listAssetFolders lists assets/ and src/assets/ with every folder below them, and names the folders to watch", async () => {
  const { list, listed } = projectList({
    "": [folder("assets"), folder("src"), file("project.godot", 1)],
    assets: [folder("sprites"), file("hero.png", 4)],
    "assets/sprites": [file("tile.png", 2)],
    src: [folder("assets"), file("main.gd", 1)],
    "src/assets": [file("jump.ogg", 3)],
  });
  const { listings, watched } = await listAssetFolders(list);
  assert.deepEqual(listed, ["", "assets", "assets/sprites", "src", "src/assets"]);
  assert.deepEqual(assetRows(listings).map((row) => row.path), ["assets/hero.png", "src/assets/jump.ogg", "assets/sprites/tile.png"]);
  // The root and src are watched too, so an asset folder that is created later is listed at the next change.
  assert.deepEqual(watched, ["", "assets", "assets/sprites", "src", "src/assets"]);
});

test("listAssetFolders lists no folder that the project does not hold, and watches the root and src to see one created", async () => {
  const { list, listed } = projectList({ "": [folder("src"), file("index.html", 1)], src: [file("main.js", 1)] });
  const { listings, watched } = await listAssetFolders(list);
  assert.deepEqual(listed, ["", "src"]);
  assert.deepEqual(assetRows(listings), []);
  assert.deepEqual(watched, ["", "src"]);
});

test("listAssetFolders fails with the error of a refused listing, naming the folder", async () => {
  const list = async (path) => (path === "" ? listing([folder("assets")]) : { id: "1", error: "permission denied" });
  await assert.rejects(listAssetFolders(list), /assets: permission denied/);
});

test("listFolderTree lists a folder with every folder below it and names each listed folder", async () => {
  const { list, listed } = projectList({ "": [folder("pack"), file("a.png", 3)], pack: [file("b.ogg", 5)] });
  const { listings, watched } = await listFolderTree(list);
  assert.deepEqual(listed, ["", "pack"]);
  assert.deepEqual(watched, ["", "pack"]);
  assert.deepEqual(assetRows(listings).map((row) => row.path), ["pack/b.ogg", "a.png"]);
});

test("galleryRows merges the assets of the project and of the asset folder newest first, each with its source", () => {
  const project = [{ path: "assets/hero.png", kind: "image", modified: 4 }];
  const folder = [{ path: "pack/b.ogg", kind: "audio", modified: 5 }, { path: "a.png", kind: "image", modified: 3 }];
  assert.deepEqual(galleryRows(project, folder), [
    { source: "folder", path: "pack/b.ogg", kind: "audio", modified: 5 },
    { source: "project", path: "assets/hero.png", kind: "image", modified: 4 },
    { source: "folder", path: "a.png", kind: "image", modified: 3 },
  ]);
});

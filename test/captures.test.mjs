// Checks the capture model of the surface (docs/group.md#surface, checklist D11): the folders that the capture recipes of engine-guide
// write, and the order newest first of the frames and videos that the files sidecar lists in them.
import assert from "node:assert/strict";
import test from "node:test";
import { CAPTURE_FOLDERS, captureRows, listCaptureFolders } from "../ui/captures.js";

const listing = (entries) => ({ id: "1", entries });

test("the capture folders are the result folders of the Godot and Bevy recipes of engine-guide", () => {
  assert.deepEqual(CAPTURE_FOLDERS, ["screenshots/result", "screenshots/result/0"]);
});

test("captureRows lists the frames and videos of both folders newest first, with the path and the kind of each", () => {
  const rows = captureRows([
    { folder: "screenshots/result", reply: listing([
      { name: "0", directory: true, modified: 1700000009000 },
      { name: "frame00000001.png", directory: false, modified: 1700000001000 },
      { name: "video.mp4", directory: false, modified: 1700000003000 },
      { name: "notes.txt", directory: false, modified: 1700000008000 },
    ]) },
    { folder: "screenshots/result/0", reply: listing([
      { name: "frame00001.png", directory: false, modified: 1700000002000 },
    ]) },
  ]);
  assert.deepEqual(rows, [
    { path: "screenshots/result/video.mp4", kind: "video", modified: 1700000003000 },
    { path: "screenshots/result/0/frame00001.png", kind: "image", modified: 1700000002000 },
    { path: "screenshots/result/frame00000001.png", kind: "image", modified: 1700000001000 },
  ]);
});

test("captureRows orders captures of the same time by path, so the order is the same on each listing", () => {
  const rows = captureRows([{ folder: "screenshots/result", reply: listing([
    { name: "frame2.png", directory: false, modified: 5 },
    { name: "frame1.png", directory: false, modified: 5 },
  ]) }]);
  assert.deepEqual(rows.map((row) => row.path), ["screenshots/result/frame1.png", "screenshots/result/frame2.png"]);
});

test("captureRows lists no capture of a folder that is absent", () => {
  assert.deepEqual(captureRows([{ folder: "screenshots/result", reply: null }]), []);
});

test("captureRows refuses a reply with an error, without entries, or with an entry without an integer modified time", () => {
  assert.throws(() => captureRows([{ folder: "screenshots/result", reply: { id: "1", error: "permission denied" } }]),
    /screenshots\/result: permission denied/);
  assert.throws(() => captureRows([{ folder: "screenshots/result", reply: { id: "1" } }]),
    /files sidecar list reply of screenshots\/result has no entries/);
  assert.throws(() => captureRows([{ folder: "screenshots/result", reply: listing([{ name: "frame.png", directory: false }]) }]),
    /entry screenshots\/result\/frame.png has no integer modified time/);
});

// A list function over a table of folders, which records each listed path; a path that the table does not hold is refused as the files
// sidecar refuses a missing folder.
function tableList(table) {
  const listed = [];
  const list = async (path) => {
    listed.push(path);
    return Object.hasOwn(table, path) ? { id: "1", entries: table[path] } : { id: "1", error: `lstat ${path}: no such file or directory` };
  };
  return { list, listed };
}
const dir = (name) => ({ name, directory: true, modified: 1 });
const png = (name, modified) => ({ name, directory: false, modified });

test("listCaptureFolders lists the capture folders that the project holds, descending only into folders that their parents name", async () => {
  const { list, listed } = tableList({
    "": [dir("screenshots")], screenshots: [dir("result")], "screenshots/result": [dir("0"), png("frame1.png", 3)], "screenshots/result/0": [png("frame2.png", 4)],
  });
  const { listings, watched } = await listCaptureFolders(list);
  assert.deepEqual(listed, ["", "screenshots", "screenshots/result", "screenshots/result/0"]);
  assert.deepEqual(watched, ["", "screenshots", "screenshots/result", "screenshots/result/0"]);
  assert.deepEqual(captureRows(listings).map((row) => row.path), ["screenshots/result/0/frame2.png", "screenshots/result/frame1.png"]);
});

test("listCaptureFolders lists nothing below a folder that the project does not hold, and watches its parents", async () => {
  const { list, listed } = tableList({ "": [dir("screenshots")], screenshots: [] });
  const { listings, watched } = await listCaptureFolders(list);
  assert.deepEqual(listed, ["", "screenshots"]);
  assert.deepEqual(watched, ["", "screenshots"]);
  assert.deepEqual(listings, []);
});

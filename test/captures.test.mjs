// Checks the capture model of the surface (docs/group.md#surface, checklist D11): the folders that the capture recipes of engine-guide
// write, and the order newest first of the frames and videos that the files sidecar lists in them.
import assert from "node:assert/strict";
import test from "node:test";
import { CAPTURE_FOLDERS, captureRows } from "../ui/captures.js";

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

// Checks the capture list of the surface page (docs/group.md#surface, checklist D11-2) in the view test host: the page lists the capture
// folders of the project with the asset folders, watches both in one watch request, reports the captures in the status godogen.captures,
// and draws a row with a preview of each frame and video, which it reads when the row enters the view.
import assert from "node:assert/strict";
import test from "node:test";
import { FILES, SURFACE, manifest, openPage, settle } from "./fixtures/page.mjs";

const folder = (name) => ({ name, directory: true, modified: 1 });
const file = (name, modified) => ({ name, directory: false, modified });
const PROJECT = {
  "": [folder("assets"), folder("screenshots")],
  assets: [file("hero.png", 2)],
  screenshots: [folder("result")],
  "screenshots/result": [file("frame1.png", 5), file("video.mp4", 6)],
};
const rowTexts = (view) => [...view.window.document.querySelectorAll("#godogen-captures > li")]
  .map((row) => `${row.querySelector(".kind").textContent} ${row.querySelector(".path").textContent} ${row.querySelector(".preview")?.getAttribute("src")}`);

test("plugin.json declares the status godogen.captures and the element godogen.captures.list", () => {
  assert.ok(manifest.exposes.status.some((entry) => entry.name === "godogen.captures"));
  assert.ok(manifest.exposes.element.some((entry) => entry.name === "godogen.captures.list"));
});

test("the page lists the captures newest first with their previews and watches the capture and asset folders in one request", async () => {
  const { view, status, requests } = await openPage({ folders: { ...PROJECT }, bytes: { "screenshots/result/frame1.png": "UE5H" } });
  // One listing round lists each folder once (checklist D11-3).
  assert.deepEqual(requests.filter((body) => body.operation === "list" && body.grant === undefined).map((body) => body.path),
    ["", "assets", "screenshots", "screenshots/result"]);
  assert.deepEqual(requests.filter((body) => body.operation === "watch").map((body) => body.paths),
    [["", "assets", "screenshots", "screenshots/result"]]);
  assert.deepEqual(await status("godogen.captures"), { captures: [
    { path: "screenshots/result/video.mp4", kind: "video", modified: 6 },
    { path: "screenshots/result/frame1.png", kind: "image", modified: 5 },
  ] });
  assert.deepEqual(rowTexts(view), [
    "영상 screenshots/result/video.mp4 data:video/mp4;base64,AAAA",
    "그림 screenshots/result/frame1.png data:image/png;base64,UE5H",
  ]);
  assert.deepEqual(view.observed.errors, []);
  await view.close();
});

test("a change message of a capture folder lists the captures again", async () => {
  const { view, status, folders } = await openPage({ folders: { ...PROJECT } });
  folders["screenshots/result"] = [file("frame1.png", 5), file("video.mp4", 6), file("frame2.png", 7)];
  view.sidecarMessage(FILES, SURFACE, { body: { changed: "screenshots/result" } });
  await settle(view);
  assert.deepEqual((await status("godogen.captures")).captures.map((row) => row.path),
    ["screenshots/result/frame2.png", "screenshots/result/video.mp4", "screenshots/result/frame1.png"]);
  assert.deepEqual(view.observed.errors, []);
  await view.close();
});

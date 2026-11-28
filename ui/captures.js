// The capture model of the surface (docs/group.md#surface, checklist D11). The capture recipes of engine-guide write their frames and
// video under screenshots/result/ for Godot (godot.md lines 60 to 62, godot-gdscript.md lines 68 to 70) and under screenshots/result/0/
// for Bevy (bevy.md lines 41 to 44). The browser engines capture into a folder that the session chooses, which no recipe names.

import { listedRows, walker } from "./assets.js";

export const CAPTURE_FOLDERS = ["screenshots/result", "screenshots/result/0"];

// The kind of a capture by the extension that the recipes write: frames are PNG and videos are MP4.
const KINDS = [[/\.png$/, "image"], [/\.mp4$/, "video"]];
const captureKind = (name) => KINDS.find(([pattern]) => pattern.test(name))?.[1];

// The captures of the listed folders, newest first, and by path for the same time (listedRows of the asset model).
export const captureRows = (listings) => listedRows(listings, captureKind);

// Lists the capture folders that the project holds. The walk lists the root and descends along screenshots/result/0, into a folder only
// when its parent names it, so a missing folder is never requested. Returns {listings, watched} as listAssetFolders of the asset model
// does: the listings of the capture folders, and every listed folder to watch, so a capture folder that is created later shows at the
// next change.
export async function listCaptureFolders(list) {
  const walk = walker(list);
  let reply = await walk.read("");
  let path = "";
  for (const name of CAPTURE_FOLDERS.at(-1).split("/")) {
    if (!walk.folders(reply).has(name)) break;
    path = path === "" ? name : `${path}/${name}`;
    reply = await walk.read(path);
    if (CAPTURE_FOLDERS.includes(path)) walk.listings.push({ folder: path, reply });
  }
  return { listings: walk.listings, watched: walk.watched };
}

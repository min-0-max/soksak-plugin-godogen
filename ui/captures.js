// The capture model of the surface (docs/group.md#surface, checklist D11). The capture recipes of engine-guide write their frames and
// video under screenshots/result/ for Godot (godot.md lines 60 to 62, godot-gdscript.md lines 68 to 70) and under screenshots/result/0/
// for Bevy (bevy.md lines 41 to 44). The browser engines capture into a folder that the session chooses, which no recipe names.

import { listedRows } from "./assets.js";

export const CAPTURE_FOLDERS = ["screenshots/result", "screenshots/result/0"];

// The kind of a capture by the extension that the recipes write: frames are PNG and videos are MP4.
const KINDS = [[/\.png$/, "image"], [/\.mp4$/, "video"]];
const captureKind = (name) => KINDS.find(([pattern]) => pattern.test(name))?.[1];

// The captures of the listed folders, newest first, and by path for the same time (listedRows of the asset model).
export const captureRows = (listings) => listedRows(listings, captureKind);

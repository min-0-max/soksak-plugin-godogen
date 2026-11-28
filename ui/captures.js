// The capture model of the surface (docs/group.md#surface, checklist D11). The capture recipes of engine-guide write their frames and
// video under screenshots/result/ for Godot (godot.md lines 60 to 62, godot-gdscript.md lines 68 to 70) and under screenshots/result/0/
// for Bevy (bevy.md lines 41 to 44). The browser engines capture into a folder that the session chooses, which no recipe names.

export const CAPTURE_FOLDERS = ["screenshots/result", "screenshots/result/0"];

// The kind of a capture by the extension that the recipes write: frames are PNG and videos are MP4.
const KINDS = [[/\.png$/, "image"], [/\.mp4$/, "video"]];

// The captures of the listed folders, newest first, and by path for the same time. listings holds {folder, reply}: reply is the
// reply of the files sidecar to the list of the folder, or null for a folder that is absent. A reply with an error, without entries
// or with an entry without an integer modified time is refused with an error that names the folder or the entry.
export function captureRows(listings) {
  const rows = [];
  for (const { folder, reply } of listings) {
    if (reply === null) continue;
    if (typeof reply?.error === "string") throw new Error(`${folder}: ${reply.error}`);
    if (!Array.isArray(reply?.entries)) throw new Error(`files sidecar list reply of ${folder} has no entries`);
    for (const entry of reply.entries) {
      if (entry.directory === true) continue;
      const kind = KINDS.find(([pattern]) => pattern.test(entry.name))?.[1];
      if (kind === undefined) continue;
      const path = `${folder}/${entry.name}`;
      if (!Number.isInteger(entry.modified)) throw new Error(`entry ${path} has no integer modified time`);
      rows.push({ path, kind, modified: entry.modified });
    }
  }
  return rows.sort((a, b) => b.modified - a.modified || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

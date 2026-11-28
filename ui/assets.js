// The asset model of the surface (docs/group.md#surface, checklist D10). The gallery lists the image, audio, video and 3D files of the
// asset folders by their kind, newest first.

// The kinds of the assets by their extension, compared without case.
export const ASSET_KINDS = {
  image: ["png", "jpg", "jpeg", "webp", "gif", "svg"],
  audio: ["wav", "ogg", "mp3"],
  video: ["mp4", "webm"],
  model: ["glb", "gltf", "obj", "fbx"],
};

const KIND_OF = new Map(Object.entries(ASSET_KINDS).flatMap(([kind, extensions]) => extensions.map((extension) => [extension, kind])));

// The kind of a file name by its extension, or undefined for a file of no asset kind.
export const assetKind = (name) => KIND_OF.get(/\.([^./]+)$/.exec(name)?.[1].toLowerCase());

// The files of the listed folders whose kind kindOf names, newest first, and by path for the same time. listings holds {folder, reply}:
// reply is the reply of the files sidecar to the list of the folder, or null for a folder that is absent. A reply with an error, without
// entries or with an entry without an integer modified time is refused with an error that names the folder or the entry.
export function listedRows(listings, kindOf) {
  const rows = [];
  for (const { folder, reply } of listings) {
    if (reply === null) continue;
    if (typeof reply?.error === "string") throw new Error(`${folder}: ${reply.error}`);
    if (!Array.isArray(reply?.entries)) throw new Error(`files sidecar list reply of ${folder} has no entries`);
    for (const entry of reply.entries) {
      if (entry.directory === true) continue;
      const kind = kindOf(entry.name);
      if (kind === undefined) continue;
      const path = `${folder}/${entry.name}`;
      if (!Number.isInteger(entry.modified)) throw new Error(`entry ${path} has no integer modified time`);
      rows.push({ path, kind, modified: entry.modified });
    }
  }
  return rows.sort((a, b) => b.modified - a.modified || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

// The assets of the listed folders, newest first (listedRows).
export const assetRows = (listings) => listedRows(listings, assetKind);

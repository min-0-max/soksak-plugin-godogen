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

// The asset folders of a project: the engines load the assets of a game from assets/ or src/assets/ (docs/group.md#group-object).
export const PROJECT_ASSET_FOLDERS = ["assets", "src/assets"];

// Lists the asset folders of the project with every folder below them, through list(path), which answers the reply of the files sidecar
// list for a path relative to the project. A folder that the project does not hold is not listed: the walk lists the root and src, and
// descends only into a folder that their entries name. Returns {listings, watched}: the listings of the asset folders in the form of
// assetRows, and the folders to watch, which include the root and src, so an asset folder that is created later shows at the next change.
// A refused listing fails the walk with its error and the folder.
export async function listAssetFolders(list) {
  const listings = [];
  const watched = [];
  const read = async (path) => {
    const reply = await list(path);
    if (typeof reply?.error === "string") throw new Error(`${path === "" ? "the project" : path}: ${reply.error}`);
    if (!Array.isArray(reply?.entries)) throw new Error(`files sidecar list reply of ${path === "" ? "the project" : path} has no entries`);
    watched.push(path);
    return reply;
  };
  const folders = (reply) => new Set(reply.entries.filter((entry) => entry.directory === true).map((entry) => entry.name));
  const walk = async (path) => {
    const reply = await read(path);
    listings.push({ folder: path, reply });
    for (const name of folders(reply)) await walk(`${path}/${name}`);
  };
  const root = folders(await read(""));
  if (root.has("assets")) await walk("assets");
  if (root.has("src") && folders(await read("src")).has("assets")) await walk("src/assets");
  return { listings, watched };
}

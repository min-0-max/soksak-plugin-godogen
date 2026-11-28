// The godogen surface page (docs/group.md#surface). The functions of the surface are added by the checklist items D8 to D13; this
// module holds the view bridge, the one error display path of the page and the request of D8.
import { createExpose } from "@soksak/plugin-api";
import { createViewBridge } from "@soksak/plugin-api/view";
import { assetRows, galleryRows, listAssetFolders, listFolderTree, previewType } from "./assets.js";
import { captureRows, listCaptureFolders } from "./captures.js";
import { SEND, regenerateState, regenerateText } from "./regenerate.js";
import { END, SESSIONS, START, sessionState, startParams } from "./request.js";

const REQUEST_START = "godogen.request.start";
const REQUEST_STATUS = "godogen.request";
const WHERE = "godogen.request";
const SESSION_STOP = "godogen.session.stop";
const SESSION_STATUS = "godogen.session";
// The text of each state of the session line.
const STATE_TEXT = { none: "", running: "실행 중", ended: "끝남" };
const FILES = "@soksak/sidecar-files";
const ASSETS_STATUS = "godogen.assets";
const CAPTURES_STATUS = "godogen.captures";
// The global folder setting of the gallery, which the files sidecar reads through the folder grant of plugin.json.
const ASSET_FOLDER = "assetFolder";
// The text of each asset kind in a row of the gallery, the words of docs/group.ko.md.
const KIND_TEXT = { image: "그림", audio: "소리", video: "영상", model: "3D" };
const ASSET_SELECT = "godogen.asset.select";
const ASSET_REGENERATE = "godogen.asset.regenerate";
const REGENERATE_STATUS = "godogen.regenerate";

// Errors of this page go through the one display path of the view: the bridge writes each one to the application log.
const bridge = createViewBridge({
  handler: window.webkit.messageHandlers["sok-view"],
  report: (event) => {
    if (event.kind === "open-calls") return;
    showError(event.where ?? "godogen", event.text ?? event.kind);
  },
});

function showError(where, error) {
  const text = error instanceof Error ? error.message : String(error);
  bridge.runtime.error(where, text).catch((failure) => console.error(`godogen could not write an error: ${failure}`));
}

const start = window.sokSurface;
if (start === null || typeof start !== "object") throw new Error("the godogen surface has no start values: window.sokSurface is missing");

// The state of the request, which the status godogen.request reports to each watcher.
let request = { state: "idle" };
const watchers = new Set();
function setRequest(value) {
  request = value;
  for (const watcher of watchers) watcher(request);
  showSession();
}

// The session that this surface started and the last value of agents.session.status.
let sessions = null;
let session = { state: "none" };
const sessionWatchers = new Set();
function showSession() {
  try {
    session = sessionState(request.session ?? null, sessions);
  } catch (error) {
    showError("godogen.session", error);
    return;
  }
  stateLine.textContent = STATE_TEXT[session.state];
  stop.disabled = session.state !== "running";
  for (const watcher of sessionWatchers) watcher(session);
  showRegenerate();
}

// The selected asset of the gallery, {source, path} or null, and the value of the status godogen.regenerate.
let selected = null;
let regenerate = { selected: null, ready: false, reason: "no soul session runs" };
const regenerateWatchers = new Set();
const sameAsset = (a, b) => a !== null && b !== null && a.source === b.source && a.path === b.path;
function showRegenerate() {
  regenerate = regenerateState(session, selected);
  regenerateButton.disabled = !regenerate.ready;
  for (const row of gallery.children) row.setAttribute("aria-selected", String(sameAsset(selected, { source: row.dataset.source, path: row.dataset.path })));
  for (const watcher of regenerateWatchers) watcher(regenerate);
}

// The command godogen.asset.select {source, path}: selects an asset that the gallery lists.
function selectAsset({ source, path }) {
  const asset = assets.find((row) => row.source === source && row.path === path);
  if (asset === undefined) throw new Error(`asset ${source} ${path} is not in the gallery`);
  selected = { source, path };
  showRegenerate();
  return null;
}

// The command godogen.asset.regenerate {prompt}: sends the selected asset and the prompt to the running session as one message.
async function regenerateAsset({ prompt }) {
  if (!regenerate.ready) throw new Error(regenerate.reason);
  const text = regenerateText(selected, prompt, folderValue);
  await bridge.calls.request(SEND, { session: session.session, text });
  return null;
}

// The command godogen.session.stop: ends the running session that this surface started.
async function stopSession() {
  if (session.state !== "running") throw new Error("no started soul session runs");
  await bridge.calls.request(END, { session: session.session });
  return null;
}

// The command godogen.request.start {text}: starts the leader soul session with the text as its first message. A refused start keeps
// its text in the status and fails the command with it.
async function startRequest({ text }) {
  const params = startParams(text, start.project?.root);
  setRequest({ state: "starting" });
  try {
    const { session } = await bridge.calls.request(START, params);
    setRequest({ state: "started", session });
    return { session };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    setRequest({ state: "refused", error: reason });
    throw error;
  }
}

// The requests of this page to the files sidecar, by request id. The session of the page is its surface, whose root is the project.
const files = bridge.runtime.sidecar(FILES);
const waiting = new Map();
let nextRequest = 0;
// A request with a grant reads the asset folder instead of the project (core docs/spec/sidecars.md#folder-grant).
function filesRequest(operation, params, grant) {
  const id = `godogen-${++nextRequest}`;
  const reply = new Promise((resolve) => waiting.set(id, resolve));
  const sent = grant === undefined ? files.send(start.surface, { operation, id, ...params }, []) : files.send(start.surface, { operation, id, ...params }, [], { grant });
  return sent.then(() => reply, (error) => { waiting.delete(id); throw error; });
}

// The assets of the gallery, which the status godogen.assets reports to each watcher, and the listing that keeps them current: a change
// message of a watched folder lists again, and a change during a listing lists once more after it, so no change is lost.
let projectAssets = [];
let folderAssets = [];
let assets = [];
const assetWatchers = new Set();
// Draws the rows of a list again: the rows of the earlier drawing are no longer observed, and each new row with a preview is.
function drawRows(list, rows) {
  for (const row of list.children) previewObserver.unobserve(row);
  list.replaceChildren(...rows);
  for (const row of rows) if (row.querySelector(".preview") !== null) previewObserver.observe(row);
  // A preview of an asset or a capture that the listings no longer hold is forgotten.
  const listed = new Set([...assets, ...captures].map(previewKey));
  for (const key of previews.keys()) if (!listed.has(key)) previews.delete(key);
}
function showAssets() {
  assets = galleryRows(projectAssets, folderAssets);
  drawRows(gallery, assets.map(assetRow));
  // A selected asset that the listing no longer holds is no longer selected.
  if (selected !== null && !assets.some((row) => sameAsset(selected, row))) selected = null;
  showRegenerate();
  for (const watcher of assetWatchers) watcher(assets);
}
// The captures of the project, newest first, which the status godogen.captures reports; a capture is a project file, so its row reads
// its preview without a grant.
let captures = [];
const captureWatchers = new Set();
function showCaptures() {
  drawRows(captureList, captures.map((capture) => mediaRow({ source: "project", ...capture })));
  for (const watcher of captureWatchers) watcher(captures);
}

// The project is listed for its asset folders and its capture folders, and one watch request watches the folders of both, because a
// watch request replaces the watched paths of the session (files sidecar docs/spec/files.md).
let listing = null;
let listAgain = false;
async function listProjectAssets() {
  // One round lists each folder once: both walks start at the root, and the second walk reads the reply of the first (checklist D11-3).
  const round = new Map();
  const list = (path) => {
    if (!round.has(path)) round.set(path, filesRequest("list", { path }));
    return round.get(path);
  };
  const found = await listAssetFolders(list);
  const shot = await listCaptureFolders(list);
  const reply = await filesRequest("watch", { paths: [...new Set([...found.watched, ...shot.watched])] });
  if (typeof reply?.error === "string") throw new Error(`watch: ${reply.error}`);
  projectAssets = assetRows(found.listings);
  captures = captureRows(shot.listings);
  showAssets();
  showCaptures();
}

// The asset folder is listed at the start of the page and at each change of its setting: a grant request holds no watch, so a change
// inside the folder shows at the next listing (core docs/spec/sidecars.md#folder-grant).
let folderValue;
async function listFolderAssets() {
  const { listings } = await listFolderTree((path) => filesRequest("list", { path }, ASSET_FOLDER));
  folderAssets = assetRows(listings);
  showAssets();
}
function onSettings(settings) {
  const value = settings?.[ASSET_FOLDER];
  if (value === folderValue) return;
  folderValue = value;
  listFolderAssets().catch((error) => showError(ASSETS_STATUS, error));
}
function refreshAssets() {
  if (listing !== null) {
    listAgain = true;
    return;
  }
  listing = listProjectAssets().catch((error) => showError(ASSETS_STATUS, error)).finally(() => {
    listing = null;
    if (listAgain) {
      listAgain = false;
      refreshAssets();
    }
  });
}

// A message of the files sidecar is the reply of a request, a change of a watched folder, or the failure of the watch.
function onFilesMessage(body) {
  if (body === null || typeof body !== "object") return showError(ASSETS_STATUS, "files sidecar message must be an object");
  if (Object.hasOwn(body, "changed")) return refreshAssets();
  if (!Object.hasOwn(body, "id")) return showError(ASSETS_STATUS, `files sidecar watch failed: ${body.error ?? "a message without id"}`);
  const resolve = waiting.get(body.id);
  if (resolve === undefined) return showError(ASSETS_STATUS, `files sidecar replied to unknown request ${body.id}`);
  waiting.delete(body.id);
  resolve(body);
}

// The previews of the gallery, by source, path and modification time, so a drawing of the rows again reads no preview twice: each holds
// the data address of the bytes, or the pending read. The bytes stay base64 as readBytes answers them, so the page decodes nothing.
const previews = new Map();
const previewKey = (asset) => `${asset.source}\n${asset.path}\n${asset.modified}`;
const previewElement = { image: "img", audio: "audio", video: "video" };
function showPreview(element, asset) {
  const key = previewKey(asset);
  let preview = previews.get(key);
  if (preview === undefined) {
    const read = filesRequest("readBytes", { path: asset.path }, asset.source === "folder" ? ASSET_FOLDER : undefined).then((reply) => {
      if (typeof reply?.error === "string") throw new Error(`readBytes ${asset.path}: ${reply.error}`);
      if (typeof reply?.data !== "string") throw new Error(`readBytes ${asset.path}: the reply has no data`);
      return `data:${previewType(asset.path)};base64,${reply.data}`;
    });
    preview = read;
    previews.set(key, preview);
    // A refused read is reported once and read again at the next listing that draws the row.
    read.catch(() => previews.delete(key));
  }
  Promise.resolve(preview).then((address) => { element.src = address; }, (error) => showError(ASSETS_STATUS, error));
}
// A row with a preview is observed until it enters the view, and its preview is read then (IntersectionObserver).
const previewObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    previewObserver.unobserve(entry.target);
    const row = entry.target;
    showPreview(row.querySelector(".preview"), rowItems.get(row));
  }
});

// The asset or capture of each drawn row, which the preview of the row reads.
const rowItems = new WeakMap();
// One row of the gallery or of the capture list: the preview of an image, audio or video, the kind and the path of the item; the row names
// its source, its kind and its path.
function mediaRow(item) {
  const row = document.createElement("li");
  rowItems.set(row, item);
  row.dataset.source = item.source;
  row.dataset.kind = item.kind;
  row.dataset.path = item.path;
  const kind = document.createElement("span");
  kind.className = "kind";
  kind.textContent = KIND_TEXT[item.kind];
  const path = document.createElement("span");
  path.className = "path";
  path.textContent = item.path;
  if (previewType(item.path) !== undefined && previewElement[item.kind] !== undefined) {
    const preview = document.createElement(previewElement[item.kind]);
    preview.className = "preview";
    if (item.kind !== "image") preview.controls = true;
    row.append(preview);
  }
  row.append(kind, " ", path);
  return row;
}

// A row of the gallery is a row whose click selects its asset (godogen.asset.select).
function assetRow(asset) {
  const row = mediaRow(asset);
  exposure.mark(row, ASSET_SELECT, { source: asset.source, path: asset.path }).catch((error) => showError(REGENERATE_STATUS, error));
  return row;
}

const root = document.getElementById("godogen");
const field = document.createElement("input");
field.type = "text";
field.setAttribute("aria-label", "요청");
const button = document.createElement("button");
button.type = "button";
button.textContent = "시작";
const stateLine = document.createElement("p");
const stop = document.createElement("button");
stop.type = "button";
stop.textContent = "멈춤";
stop.disabled = true;
const gallery = document.createElement("ul");
gallery.id = "godogen-assets";
gallery.setAttribute("aria-label", "자원");
const regenerateField = document.createElement("input");
regenerateField.type = "text";
regenerateField.id = "godogen-regenerate-text";
regenerateField.setAttribute("aria-label", "prompt");
const regenerateButton = document.createElement("button");
regenerateButton.type = "button";
regenerateButton.id = "godogen-regenerate";
regenerateButton.textContent = "다시 생성";
regenerateButton.disabled = true;
const captureList = document.createElement("ul");
captureList.id = "godogen-captures";
captureList.setAttribute("aria-label", "캡처");
root.append(field, button, stateLine, stop, gallery, regenerateField, regenerateButton, captureList);

// The exposure port of the page: commands are registered through the command layer of the view bridge, so a command registration of the
// exposure sends nothing; statuses and elements go through bridge.exposure.register.
const exposure = createExpose({
  register: (kind, name) => kind === "command" ? Promise.resolve() : bridge.exposure.register(kind, name).then(() => undefined),
  onRequest: (answer) => bridge.runtime.native.on("exposure-request", answer),
  reply: bridge.exposure.reply,
  changed: bridge.exposure.changed,
  report: (text) => showError(WHERE, String(text)),
}, () => start.declarations);
const refused = (error) => showError(WHERE, error);
const params = () => ({ text: field.value });

await Promise.all([
  exposure.command(REQUEST_START, startRequest), bridge.commands.register(REQUEST_START, startRequest),
  exposure.status(REQUEST_STATUS, () => request, (listener) => { watchers.add(listener); return () => { watchers.delete(listener); }; }),
  exposure.element("godogen.request.text", field),
  exposure.element("godogen.request.start", button),
  exposure.bind(field, REQUEST_START, params, { event: "keydown", when: (event) => event.key === "Enter", failed: refused }),
  exposure.bind(button, REQUEST_START, params, { failed: refused }),
  exposure.command(SESSION_STOP, stopSession), bridge.commands.register(SESSION_STOP, stopSession),
  exposure.status(SESSION_STATUS, () => session, (listener) => { sessionWatchers.add(listener); return () => { sessionWatchers.delete(listener); }; }),
  exposure.element("godogen.session.state", stateLine),
  exposure.element("godogen.session.stop", stop),
  exposure.bind(stop, SESSION_STOP, {}, { failed: (error) => showError("godogen.session", error) }),
  exposure.element("godogen.assets.list", gallery),
  exposure.delegate(gallery, { failed: (error) => showError(REGENERATE_STATUS, error) }),
  exposure.command(ASSET_SELECT, selectAsset), bridge.commands.register(ASSET_SELECT, selectAsset),
  exposure.command(ASSET_REGENERATE, regenerateAsset), bridge.commands.register(ASSET_REGENERATE, regenerateAsset),
  exposure.status(REGENERATE_STATUS, () => regenerate, (listener) => { regenerateWatchers.add(listener); return () => { regenerateWatchers.delete(listener); }; }),
  exposure.element("godogen.regenerate.text", regenerateField),
  exposure.element("godogen.captures.list", captureList),
  exposure.element("godogen.regenerate.start", regenerateButton),
  exposure.bind(regenerateField, ASSET_REGENERATE, () => ({ prompt: regenerateField.value }), { event: "keydown", when: (event) => event.key === "Enter", failed: (error) => showError(REGENERATE_STATUS, error) }),
  exposure.bind(regenerateButton, ASSET_REGENERATE, () => ({ prompt: regenerateField.value }), { failed: (error) => showError(REGENERATE_STATUS, error) }),
]).catch(refused);
bridge.runtime.status.watch(SESSIONS, (value) => { sessions = value; showSession(); });
await exposure.status(ASSETS_STATUS, () => ({ assets }), (listener) => {
  const watcher = () => listener({ assets });
  assetWatchers.add(watcher);
  return () => { assetWatchers.delete(watcher); };
}).catch(refused);
await exposure.status(CAPTURES_STATUS, () => ({ captures }), (listener) => {
  const watcher = () => listener({ captures });
  captureWatchers.add(watcher);
  return () => { captureWatchers.delete(watcher); };
}).catch(refused);
// Without a project the page has no files session, so it lists no project asset.
if (start.project?.root) {
  await files.on(start.surface, onFilesMessage);
  await files.onFailure(start.surface, (reason) => showError(ASSETS_STATUS, `files sidecar failed: ${reason}`));
  refreshAssets();
  await bridge.runtime.settings.on(onSettings);
  onSettings(await bridge.runtime.settings.read());
}

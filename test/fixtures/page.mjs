// Opens the godogen surface page in the view test host of the plugin interface. The agents dependency answers agents.session.start
// with the session s1 and records each start, end and send. The files sidecar answers each list request from a table of the project folders,
// as literal replies, and each watch request with success; the replies reach the page as the messages of its files session.
import { readFileSync } from "node:fs";
import { openView, turn } from "@soksak/plugin-api/testing";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
export const manifest = JSON.parse(read("plugin.json"));
export const FILES = "@soksak/sidecar-files";
export const SURFACE = "tab-1";

// Lets the calls of the page and the replies of the host settle.
export async function settle(view) {
  for (let step = 0; step < 10; step += 1) await turn();
  await view.settled();
}

// folders maps a path of the project to its entries {name, directory, modified}, and grantFolders a path of the asset folder of the
// settings; a path that a table does not hold answers the error of the files sidecar for a missing entry. bytes and grantBytes map a path
// to the base64 bytes that readBytes answers; a file that a folder table lists and a bytes table does not name answers the bytes "AAAA", and gone names the
// project paths that readBytes refuses as gone after their listing. The view test host records the grant of each send, the setting key of a request that reads
// through a folder grant, so each recorded request carries the grant of its send. layout is the layout of the view test host.
export async function openPage({ answer = () => ({ session: "s1" }), folders = { "": [] }, grantFolders = { "": [] }, bytes = {}, grantBytes = {}, gone = [],
  settings = { assetFolder: "~/godogen-assets" }, layout = {} } = {}) {
  const starts = [];
  const ends = [];
  const sends = [];
  const replies = [];
  const requests = [];
  let view = null;
  const filesReply = (body, grant) => {
    requests.push({ ...body, grant });
    if (body.operation === "watch") return { id: body.id };
    if (body.operation === "readBytes") {
      const files = grant === "assetFolder" ? grantBytes : bytes;
      if (grant === undefined && gone.includes(body.path)) return { id: body.id, error: `not a regular file: ${body.path}` };
      if (Object.hasOwn(files, body.path)) return { id: body.id, data: files[body.path], version: "v" };
      const slash = body.path.lastIndexOf("/");
      const entries = (grant === "assetFolder" ? grantFolders : folders)[slash < 0 ? "" : body.path.slice(0, slash)] ?? [];
      if (entries.some((entry) => entry.name === body.path.slice(slash + 1) && entry.directory === false)) return { id: body.id, data: "AAAA", version: "v" };
      return { id: body.id, error: `not a regular file: ${body.path}` };
    }
    if (body.operation !== "list") return { id: body.id, error: `the test sidecar does not serve ${body.operation}` };
    const table = grant === "assetFolder" ? grantFolders : folders;
    if (!Object.hasOwn(table, body.path)) return { id: body.id, error: `lstat ${body.path}: no such file or directory` };
    return { id: body.id, entries: table[body.path] };
  };
  view = await openView("godogen", {
    start: { surface: SURFACE, params: null, project: { id: "p-1", root: "/work" } },
    declarations: manifest.exposes,
    html: read("ui/godogen.html"),
    page: "ui/godogen.html",
    layout,
    host: {
      surface: SURFACE,
      declarations: manifest.exposes,
      project: { id: "p-1", root: "/work" },
      dependencies: {
        "@soksak/plugin-agents": { plugin: "agents", commands: [{ name: "agents.session.start" }, { name: "agents.session.end" }, { name: "agents.session.send" }], status: [{ name: "agents.session.status" }] },
      },
      statuses: { "agents.session.status": [] },
      settings,
      sidecars: [FILES],
      // The reply of a request is a message of the session, which the sidecar sends after it accepted the request.
      // The host records each send before it calls this function, so the grant of the send is the grant of the last recorded send of the id.
      sidecar: { [FILES]: (body) => {
        const { grant } = view.observed.sidecar.findLast((entry) => entry.body?.id === body.id);
        queueMicrotask(() => view.sidecarMessage(FILES, SURFACE, { body: filesReply(body, grant) }));
        return null;
      } },
      // The page answers each exposure request of the host through exposureReply; registered and changed have no answer of their own.
      native: { exposureReply: (payload) => { replies.push(payload); return null; }, registered: () => null, changed: () => null },
      commands: {
        "agents.session.start": (params) => { starts.push(params); return answer(params); },
        "agents.session.end": (params) => { ends.push(params); return null; },
        "agents.session.send": (params) => { sends.push(params); return null; },
      },
    },
  });
  await view.load(new URL("../../ui/godogen.js", import.meta.url));
  await settle(view);
  // The value of the exposed status name, read through the exposure request status.get that the host forwards to the page.
  let requestId = 0;
  const status = async (name) => {
    const id = `r${++requestId}`;
    await view.push("exposure-request", { id, method: "status.get", params: { name } });
    await settle(view);
    const reply = replies.find((entry) => entry.id === id);
    if (reply === undefined) throw new Error(`status.get ${name} got no reply`);
    if (reply.error !== undefined) throw new Error(`status.get ${name}: ${JSON.stringify(reply.error)}`);
    return reply.result;
  };
  // The result of a command of the page, run through the exposure request command.run that the host forwards to the page; a refused
  // command rejects with the text of its error.
  const command = async (name, params) => {
    const id = `r${++requestId}`;
    await view.push("exposure-request", { id, method: "command.run", params: { name, params } });
    await settle(view);
    const reply = replies.find((entry) => entry.id === id);
    if (reply === undefined) throw new Error(`command.run ${name} got no reply`);
    if (reply.error !== undefined) throw new Error(`command.run ${name}: ${JSON.stringify(reply.error)}`);
    return reply.result;
  };
  return { view, starts, ends, sends, status, command, requests, folders, grantFolders };
}

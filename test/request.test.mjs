// Checks the request function of the surface (docs/group.md#surface, checklist D8) in the view test host of the plugin interface: the
// text field and the start button run godogen.request.start, which starts the leader soul session of the group in the project of the
// window through agents.session.start with the request as its first message, and the status godogen.request reports the state.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { openView, turn } from "@soksak/plugin-api/testing";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const manifest = JSON.parse(read("plugin.json"));
const names = (kind) => (manifest.exposes?.[kind] ?? []).map((entry) => entry.name);

test("plugin.json declares the start command, the request status and the two request elements", () => {
  for (const name of ["godogen.request.start"]) assert.ok(names("commands").includes(name), name);
  assert.ok(names("status").includes("godogen.request"));
  for (const name of ["godogen.request.text", "godogen.request.start"]) assert.ok(names("element").includes(name), name);
});

// Opens the page with an agents dependency whose agents.session.start answers the session s1, and records each start.
async function openPage(answer = () => ({ session: "s1" })) {
  const starts = [];
  const ends = [];
  const replies = [];
  const view = await openView("godogen", {
    start: { surface: "tab-1", params: null, project: { id: "p-1", root: "/work" } },
    declarations: manifest.exposes,
    html: read("ui/godogen.html"),
    page: "ui/godogen.html",
    host: {
      surface: "tab-1",
      declarations: manifest.exposes,
      project: { id: "p-1", root: "/work" },
      dependencies: {
        "@soksak/plugin-agents": { plugin: "agents", commands: [{ name: "agents.session.start" }, { name: "agents.session.end" }], status: [{ name: "agents.session.status" }] },
      },
      statuses: { "agents.session.status": [] },
      // The page answers each exposure request of the host through exposureReply; registered and changed have no answer of their own.
      native: { exposureReply: (payload) => { replies.push(payload); return null; }, registered: () => null, changed: () => null },
      commands: {
        "agents.session.start": (params) => { starts.push(params); return answer(params); },
        "agents.session.end": (params) => { ends.push(params); return null; },
      },
    },
  });
  await view.load(new URL("../ui/godogen.js", import.meta.url));
  for (let step = 0; step < 10; step += 1) await turn();
  await view.settled();
  // The value of the exposed status name, read through the exposure request status.get that the host forwards to the page.
  let requestId = 0;
  const status = async (name) => {
    const id = `r${++requestId}`;
    await view.push("exposure-request", { id, method: "status.get", params: { name } });
    for (let step = 0; step < 10; step += 1) await turn();
    await view.settled();
    const reply = replies.find((entry) => entry.id === id);
    if (reply === undefined) throw new Error(`status.get ${name} got no reply`);
    if (reply.error !== undefined) throw new Error(`status.get ${name}: ${JSON.stringify(reply.error)}`);
    return reply.result;
  };
  return { view, starts, ends, status };
}

test("the start button sends the request as the first message of the leader soul session of godogen in the project of the window", async () => {
  const { view, starts, status } = await openPage();
  assert.deepEqual(await status("godogen.request"), { state: "idle" });
  const document = view.window.document;
  const field = document.querySelector("input");
  const button = document.querySelector("button");
  field.value = "make a platformer with a cat";
  button.click();
  for (let step = 0; step < 10; step += 1) await turn();
  await view.settled();
  assert.deepEqual(starts, [{ group: "godogen", project: "/work", message: "make a platformer with a cat" }]);
  assert.deepEqual(await status("godogen.request"), { state: "started", session: "s1" });
  assert.deepEqual(view.observed.errors, []);
  await view.close();
});

test("an empty request is refused through the error display and starts no session", async () => {
  const { view, starts, status } = await openPage();
  await assert.rejects(view.request("godogen.request.start", { text: "  " }), /request must not be empty/);
  view.window.document.querySelector("button").click();
  for (let step = 0; step < 10; step += 1) await turn();
  await view.settled();
  assert.deepEqual(starts, []);
  assert.deepEqual(view.observed.errors, ["surface tab-1 godogen.request: request must not be empty"]);
  assert.deepEqual(await status("godogen.request"), { state: "idle" });
  await view.close();
});

test("a refused start reports its text through the error display and the status", async () => {
  const { view, status } = await openPage(() => { throw new Error("group godogen has no leader"); });
  view.window.document.querySelector("input").value = "a game";
  view.window.document.querySelector("button").click();
  for (let step = 0; step < 10; step += 1) await turn();
  await view.settled();
  assert.equal(view.observed.errors.length, 1);
  assert.match(view.observed.errors[0], /^surface tab-1 godogen\.request: .*group godogen has no leader/);
  assert.deepEqual(await status("godogen.request"), { state: "refused", error: (await status("godogen.request")).error });
  assert.match((await status("godogen.request")).error, /group godogen has no leader/);
  await view.close();
});

// D9: the session state comes from agents.session.status, for the session that this page started only, and the stop button runs
// godogen.session.stop, which ends that session with agents.session.end.
test("the surface shows the state of the session that it started and stops it through agents.session.end", async () => {
  const { view, ends, status } = await openPage();
  const stop = view.window.document.querySelectorAll("button")[1];
  assert.deepEqual(await status("godogen.session"), { state: "none" });
  assert.equal(stop.disabled, true);
  view.window.document.querySelector("input").value = "a game";
  view.window.document.querySelector("button").click();
  for (let step = 0; step < 10; step += 1) await turn();
  await view.settled();
  // A session of another group is listed by agents too; the page names only its own.
  await view.change.status("agents.session.status", [{ session: "other", state: "running" }, { session: "s1", state: "running" }]);
  assert.deepEqual(await status("godogen.session"), { state: "running", session: "s1" });
  assert.equal(stop.disabled, false);
  stop.click();
  for (let step = 0; step < 10; step += 1) await turn();
  await view.settled();
  assert.deepEqual(ends, [{ session: "s1" }]);
  await view.change.status("agents.session.status", [{ session: "other", state: "running" }, { session: "s1", state: "ended" }]);
  assert.deepEqual(await status("godogen.session"), { state: "ended", session: "s1" });
  assert.equal(stop.disabled, true);
  assert.deepEqual(view.observed.errors, []);
  await view.close();
});

test("plugin.json declares the stop command and the session status and the stop element", () => {
  assert.ok(names("commands").includes("godogen.session.stop"));
  assert.ok(names("status").includes("godogen.session"));
  assert.ok(names("element").includes("godogen.session.stop"));
});

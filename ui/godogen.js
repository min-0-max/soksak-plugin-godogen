// The godogen surface page (docs/group.md#surface). The functions of the surface are added by the checklist items D8 to D13; this
// module holds the view bridge, the one error display path of the page and the request of D8.
import { createExpose } from "@soksak/plugin-api";
import { createViewBridge } from "@soksak/plugin-api/view";
import { END, SESSIONS, START, sessionState, startParams } from "./request.js";

const REQUEST_START = "godogen.request.start";
const REQUEST_STATUS = "godogen.request";
const WHERE = "godogen.request";
const SESSION_STOP = "godogen.session.stop";
const SESSION_STATUS = "godogen.session";
// The text of each state of the session line.
const STATE_TEXT = { none: "", running: "실행 중", ended: "끝남" };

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
root.append(field, button, stateLine, stop);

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
]).catch(refused);
bridge.runtime.status.watch(SESSIONS, (value) => { sessions = value; showSession(); });

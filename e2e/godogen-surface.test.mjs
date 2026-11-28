// The window check of the godogen group (checklist D17): in a project window of an application whose plugins make check-app installed
// from releases into a disposable configuration directory, the souls section of agents (agents.definitions) lists the group godogen with
// its two souls and godogen as its leader, the godogen surface opens in a tab, and a request of the surface starts the leader soul
// session. Every wait ends on a status, and no timer judges the check.
// The started session runs the claude CLI of the soul, which reads the HOME of the application, so the check refuses to run while HOME is
// the home folder of the user: the application and the check run with a disposable HOME.
import assert from "node:assert/strict";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir, userInfo } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { APPS, open } from "@soksak/window-check/app.mjs";
import { cardSidebar, fresh } from "@soksak/window-check/start.mjs";

const SECTIONS = ["agents.running", "agents.definitions"];
const GROUP = "godogen";
// The souls of the group (docs/group.md#souls); the first is the leader of a new group.
const SOULS = ["godogen", "godogen-codex"];
const LEADER_STAR = "⭐";
const REQUEST = "A window check of the godogen surface: answer with one word and build nothing.";
const LIMIT = 300000;

/** The surface id of a section: `<space id>/<sidebar id>/<section id>`, found among the surfaces that core.surfaces lists. */
async function sectionSurface(s, sidebar, section) {
  const surfaces = await s.get("core.surfaces");
  const found = surfaces.map((item) => item.surface).filter((surface) => surface.endsWith(`/${sidebar}/${section}`));
  assert.equal(found.length, 1, `section ${section} of sidebar ${sidebar} has ${found.length} surfaces: ${JSON.stringify(found)}`);
  return found[0];
}

/** The items of an element that a surface drew, from exposure.snapshot. */
async function itemsOf(s, surface, name) {
  const snapshot = await s.request("exposure.snapshot");
  const group = snapshot.groups.find((entry) => entry.owner === "surface" && entry.surface === surface);
  assert.ok(group, `exposure.snapshot has no group of the surface ${surface}`);
  return group.element.find((entry) => entry.name === name)?.items ?? [];
}

for (const app of Object.values(APPS)) {
  test(`${app.name}: agents lists the godogen group and a request of the godogen surface starts its leader soul session`, { timeout: LIMIT }, async (t) => {
    assert.notEqual(process.env.HOME, userInfo().homedir, "the check runs with a disposable HOME: a soul session must not read the home folder of the user");
    const s = await open(t, app);
    await fresh(s, {});

    const root = realpathSync(mkdtempSync(join(tmpdir(), "soksak-godogen-surface-")));
    s.cleanup(() => rmSync(root, { recursive: true, force: true }));
    let window = null;
    let surface = null;
    s.cleanupSteps(
      async () => {
        if (window === null || surface === null) return;
        const session = await window.get("godogen.session", surface);
        if (session.state !== "running") return;
        await window.run("godogen.session.stop", {}, surface);
        await window.until("godogen.session", (value) => value?.state === "ended", "the soul session of the check did not end", { surface });
      },
      async () => {
        for (const entry of await s.get("host.windows")) {
          if (entry.window !== s.window) await s.on(entry.window).close();
        }
        await s.windows(1, "the check left an extra window");
      },
      async () => {
        for (const project of await s.get("core.projects")) {
          if (project.root === root) await s.run("core.project.close", { id: project.id });
        }
        await s.run("core.projects.flush");
      },
    );

    // The project window holds a card with the sidebar of agents, whose souls section lists the group of the installed maker.
    await s.run("core.settings.set", { patch: { projectOpening: "windows" }, scope: "common" });
    await s.run("core.project.open", { root, color: "#7db4ff" });
    window = s.on((await s.windows(2, "the project window did not open")).find((entry) => entry.window !== s.window).window);
    const focused = (await window.get("core.grid")).cards.find((card) => card.focused);
    assert.ok(focused, "the project window has no focused card");
    await window.run("core.card.add-tab", { card: focused.id, plugin: "agents" });
    const [sidebar] = await cardSidebar(window, { plugin: "agents", sections: SECTIONS });
    const souls = await sectionSurface(window, sidebar, "agents.definitions");
    await window.until("agents.groups", (value) => Array.isArray(value) && value.includes(GROUP), `the souls section did not list the group ${GROUP}`, { surface: souls });

    // The tree shows the group row and one row per soul; the star marks the leader.
    const rows = (await itemsOf(window, souls, "agents.definitions.row")).map((item) => item.text.trim().split(/\s+/)[0]);
    assert.deepEqual(rows.filter((text) => [GROUP, ...SOULS].includes(text)), [GROUP, ...SOULS], `the souls section rows are ${JSON.stringify(rows)}`);
    const stars = (await itemsOf(window, souls, "agents.definitions.leader")).filter((item) => item.text.includes(LEADER_STAR));
    assert.deepEqual(stars.map((item) => item.params), [{ group: GROUP, id: SOULS[0] }]);

    // The godogen surface opens in a new card beside it, and its request starts the leader soul session.
    ({ tab: surface } = await window.run("core.layout.open", { card: focused.id, plugin: "godogen", side: "right" }));
    await window.until("godogen.session", (value) => value?.state === "none", "the godogen surface did not report its session state", { surface });
    const { session } = await window.run("godogen.request.start", { text: REQUEST }, surface);
    await window.until("godogen.session", (value) => value?.state === "running" && value.session === session, `the session ${session} did not run`, { surface });
    await window.until("agents.session.status", (value) => Array.isArray(value) && value.some((entry) => entry.session === session && entry.state === "running"),
      `agents did not list the session ${session} as running`, { surface: souls });
  });
}

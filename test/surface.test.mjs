// Checks the surface page of plugin.json with literal expectations: the page is a file of the release, it loads its module from the
// plugin, holds no inline script, and its modules start no timer (docs/group.md#surface).
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const manifest = JSON.parse(read("plugin.json"));

test("the surface page is a relative path inside the plugin, loads its module from the plugin and holds no inline script", () => {
  const page = manifest.surface.composition.page;
  assert.match(page, /^ui\/[a-z0-9-]+\.html$/);
  const html = read(page);
  assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)/i, "the page holds an inline script");
  assert.match(html, /<script type="module" src="\.\/godogen\.js"><\/script>/);
});

test("the page modules hold no timer, polling interval or timeout: the page updates from events only", () => {
  const TIMERS = /\b(?:setInterval|setTimeout|setImmediate|requestAnimationFrame|requestIdleCallback)\s*\(/;
  for (const file of readdirSync(new URL("../ui/", import.meta.url)).filter((name) => name.endsWith(".js"))) {
    assert.doesNotMatch(read(`ui/${file}`), TIMERS, `ui/${file} starts a timer`);
  }
});

// The asset folder of the settings is read in place: the page never copies it, or any file, into the project. A file that the soul
// chooses for the game is copied by the soul session (docs/group.md#surface).
test("the page sends no write, writeBytes or createFolder request to the files sidecar, so selecting a folder writes nothing into the project", () => {
  const WRITES = /operation:\s*["'](?:write|writeBytes|createFolder)["']/;
  for (const file of readdirSync(new URL("../ui/", import.meta.url)).filter((name) => name.endsWith(".js"))) {
    assert.doesNotMatch(read(`ui/${file}`), WRITES, `ui/${file} writes through the files sidecar`);
  }
});

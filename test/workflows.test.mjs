// Checks the workflows of the plugin against the workflows of the moai plugin (checklist D16): the build machine reads the
// build-machine lines of a workflow and skips the job that a line names. A plugin is built and packed by its release workflow and runs
// only inside the application, so the CI workflow skips the build and both workflows skip the smoke run.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const workflow = (name) => readFileSync(new URL(`../.github/workflows/${name}`, import.meta.url), "utf8").split("\n");
const SKIP_BUILD = "# build-machine: skip build reason=the release workflow builds and packs the plugin";
const SKIP_SMOKE = "# build-machine: skip smoke reason=a plugin runs only inside the application; the core window checks start it";

test("the CI workflow skips the build and the smoke run of the build machine", () => {
  const lines = workflow("ci.yml");
  assert.ok(lines.includes(SKIP_BUILD));
  assert.ok(lines.includes(SKIP_SMOKE));
});

test("the release workflow skips the smoke run of the build machine", () => {
  assert.ok(workflow("release.yml").includes(SKIP_SMOKE));
});

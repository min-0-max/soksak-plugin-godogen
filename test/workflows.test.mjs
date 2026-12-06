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

// A person starts the release (gh workflow run release.yml --ref main), and a push to main runs only ci.yml; the release runs
// ci.yml as its checks and the release gate of the kit (core docs/spec/plugins.md).
test("a person starts the release, and a push to main runs only the checks", { timeout: 1000 }, () => {
  const release = workflow("release.yml").join("\n");
  assert.match(release, /^on:\n {2}workflow_dispatch:\n(?! )/m, "release.yml must start only on workflow_dispatch");
  assert.doesNotMatch(release, /^ {2}push:/m, "release.yml must not start on a push");
  assert.match(release, /^\s*uses: \.\/\.github\/workflows\/ci\.yml$/m, "release.yml must run ci.yml as its checks");
  assert.match(release, /sok-check release package\.json docs\/features\.md/, "release.yml must run the release gate");
  const ci = workflow("ci.yml").join("\n");
  assert.match(ci, /^on:\n {2}push:\n {4}branches: \[main\]\n {2}workflow_call:\n {2}pull_request:\n/m, "ci.yml must run on a push to main, a pull request and release.yml");
  assert.match(ci, /github\.event_name == 'push' && github\.event\.before/, "the pushed range step must run only on a push or a pull request");
});

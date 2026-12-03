// Checks plugin.json with the validation of the core plugin specification (@soksak/plugin-api validateManifest), and the release
// files of package.json with validateReleaseFiles, as the application validates them when it installs the release.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { validateManifest, validateReleaseFiles } from "@soksak/plugin-api";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const manifest = JSON.parse(read("plugin.json"));
const pkg = JSON.parse(read("package.json"));

test("plugin.json satisfies the manifest format of the core plugin specification", () => {
  assert.doesNotThrow(() => validateManifest(manifest));
});

test("plugin.json names the agents plugin and the files sidecar as its dependencies", () => {
  assert.deepEqual(manifest.dependencies, { "@soksak/plugin-agents": ">=0.0.5", "@soksak/sidecar-files": ">=0.0.12" });
});

test("plugin.json contributes one godogen group to agents.makers, with its module inside the plugin", () => {
  assert.deepEqual(manifest.contributes, {
    "agents.makers": [{ id: "godogen", name: "godogen", range: "^0.0.1", module: "maker/godogen.js" }],
  });
});

test("plugin.json shows the godogen surface as a view of its own page, with a mark and an icon of SVG elements", () => {
  assert.deepEqual(manifest.surface, { composition: { kind: "view", page: "ui/godogen.html" } });
  assert.equal(manifest.mark, "godogen");
  assert.equal(typeof manifest.icon, "string");
  assert.notEqual(manifest.icon.trim(), "");
  // The icon holds SVG elements only: the view box and the root element belong to the surface, and no script or event attribute is allowed.
  assert.doesNotMatch(manifest.icon, /<svg|<script|\son[a-z]+=/i);
  assert.ok(existsSync(new URL(`../${manifest.surface.composition.page}`, import.meta.url)), "the surface page does not exist");
});

test("the release lists plugin.json, the surface folder ui and the maker folders maker and plugin, and no other file", () => {
  assert.deepEqual(validateReleaseFiles(pkg), ["plugin.json", "ui", "maker", "plugin"]);
});

// The asset folder of the gallery is a global Folder setting that the files sidecar reads through a folder grant (checklist D10-3,
// core docs/spec/sidecars.md#folder-grant).
test("plugin.json declares the global folder setting assetFolder and the folder grant of the files sidecar for it", () => {
  const items = manifest.settings.flatMap((page) => page.sections.flatMap((section) => section.items));
  assert.deepEqual(items.find((item) => item.key === "assetFolder"), {
    component: "Folder", label: "자원 폴더", key: "assetFolder", scope: "global", default: "~/godogen-assets", command: "core.settings.choose-folder",
    description: "갤러리가 프로젝트의 자원과 함께 보이는 폴더. 그 자리에서 읽고 프로젝트로 복사하지 않는다.",
  });
  assert.deepEqual(manifest.grants, [{ sidecar: "@soksak/sidecar-files", setting: "assetFolder" }]);
});

# Changelog

[한국어](CHANGELOG.ko.md)

## Unreleased

- D27: A push to main and a pull request start no workflow; a person runs the checks with `gh workflow run ci.yml -R min-0-max/soksak-plugin-godogen --ref main`, and a release runs them through `release.yml`.
- D26: A push to main runs only the checks; a person starts a release with `gh workflow run release.yml -R min-0-max/soksak-plugin-godogen --ref main`.
- D16: Version 0.0.1 is released.
- D25: The tests that start the claude and codex programs run in `make check-cli-sessions`, not in `make test` of CI.
- D24: The pre-push hook checks every commit of the first push, when the checkout has no `origin/main`.
- D22: `@soksak/plugin-api` and `@soksak/window-check` come from core v0.0.61, and `jsdom` is a development dependency.
- D23: The engines range of the plugin is `^0.0.61`, because core v0.0.60 refuses a manifest with the member `maker` that the plugin declares, and 0.0.61 is the first core release that reads it.
- D21: The window check's install fixture serves the registry build's GitHub releases API from the kit github-stub, so the build reads no network. The import needs kit 0.0.20, which the plugin pin moves to at the release.
- D20: The document links that name a core spec point to core on GitHub, and `sok-check docs` passes with the current kit.
- D17: `make check-app` runs the check file with a disposable HOME folder under the work folder, because the check refuses to run while HOME is the home folder of the user.
- D17: `make check-app` runs the mygo application, the one in the sok bundle beside SOK, through SOKSAK_APP=mygo and SOKSAK_BINARY_MYGO, because the window checks open each application that these variables name and fail without them.
- D19: The package.json repository field is https://github.com/min-0-max/soksak-plugin-godogen, the form that the registry requires.

## 0.0.1

- D11-3: One listing round of the project lists each folder once; the walks of the asset and capture folders share the listing of the root.
- D11-2: The surface lists the frames and videos of the capture folders of the project newest first in the element `godogen.captures.list` with their previews, reports them in the status `godogen.captures`, and watches the capture folders with the asset folders.
- D10-5: A gallery row of an image, audio or video reads its bytes through `readBytes` when it enters the view, with the grant for a row of the asset folder, and shows its preview.
- D17: The window check `e2e/godogen-surface.test.mjs` and `make check-app` install the plugins from releases into a disposable configuration directory and check that agents lists the group godogen with its two souls and its leader, and that a request of the godogen surface starts the leader soul session; `@soksak/window-check` is a development dependency.
- D16: The CI and release workflows carry the build-machine lines of the moai plugin, which skip the build and the smoke run that a plugin does not have.
- D12: A click on a gallery row selects its asset, and the regenerate button sends the asset and the prompt to the running soul session that the surface started through `agents.session.send`; the status `godogen.regenerate` names the selection and why the button is disabled.
- D10-4: The surface draws the gallery as the element `godogen.assets.list`, one row per asset with the word of its kind and its path, newest first.
- D10-3: The global Folder setting `assetFolder` (자원 폴더, `~/godogen-assets` by default) and its folder grant of the files sidecar are declared; the surface lists that folder through the grant at its start and at each change of the settings, and the gallery rows name their source.
- D10-2: The surface lists `assets/` and `src/assets/` of the project with the folders below them through its files sidecar session, watches every listed folder, lists again on each change, and reports the assets in the status `godogen.assets`.
- D10-1: The asset model `ui/assets.js` lists the image, audio, video and 3D files of the files sidecar listings by their kind, newest first, and the capture model uses the same listing.
- D9: The surface shows the state of the soul session that it started, from `agents.session.status`, as the status `godogen.session`, and its stop button ends that session through `agents.session.end`.
- D8: The surface draws a request field and a start button bound to `godogen.request.start`, which starts the leader soul session of `godogen` through `agents.session.start` with the request as its first message; the status `godogen.request` reports the state, and an empty request is refused through the error display.
- D11-1: `ui/captures.js` lists the PNG frames and MP4 videos of `screenshots/result` and `screenshots/result/0`, the result folders of the capture recipes, newest first by the `modified` time of the files sidecar `list`.
- F1250-6: `plugin.json` declares `maker` as `soksak`, the publisher of the release organisation.
- Adds the repository: the manifest, the pin of the Godogen source, the design of the group and the surface, and the checklist (D1).
- Adds the release build, which checks the pinned release file and copies engine-guide and asset-gen unchanged into the skill folders of Claude Code and codex (D2).
- Adds the souls godogen of claude and godogen-codex of codex, and the group module maker/godogen.js, which the build writes after it checks each soul (D3).
- Adds the mark and the icon that the surface requires, the surface page with its error display, and the manifest and pack tests (D4).
- The group names screenshots/, the folder that the capture recipes of engine-guide write (D6).
- Adds the isolation test of a claude and a codex soul session, and removes the plugin manifest from the maker folder, because codex listed the skills with its name as a namespace (D5).
- Links the documents of the agents plugin in its repository soksak-app/plugin-agents (D18).
- Adds make check-session, which runs one godogen soul session with a model request in disposable folders with the token of the keychain item soksak-soul-check (D15, held).
- Records that the asset folder of the settings is read in place and never copied into the project, and checks that the page writes nothing through the files sidecar (D10, held).
- The soul session check passes a live run: the session reads engine-guide and html.md and writes index.html only inside the project (D15).

# Sources and licenses

[한국어](sources.ko.md)

## Godogen skills

- Source: [htdt/godogen](https://github.com/htdt/godogen), MIT, copyright Alex Ermolov. The repository has no release tag, so `release/upstream.json` pins the commit of its default branch and the sha256 of the codeload release file of that commit.
- The release build copies `skills/engine-guide/` and `skills/asset-gen/` unchanged, with every file, and carries `LICENSE.md` into the maker folder. No upstream file is changed.
- A new upstream commit is taken by changing the pin and running the tests; the checklist names the pinned commit's date.

## Surface

- The surface of this plugin is written for the soksak plugin interface. Its functions follow the web interface of [DocDamage/godogenwithui](https://github.com/DocDamage/godogenwithui) (`ui/app.py`, `ui/index.html`, MIT, the license of the Godogen fork that it extends), which drives the earlier Godogen pipeline through a local Flask server. No file of that repository is copied; each function of the surface names the route of `ui/app.py` that it follows, and the functions that the current Godogen has no data for are recorded in [features](../features.md) with the reason.
- The asset library of that repository (`assets/`, third-party packs under their own licenses) is not carried. A person chooses an asset folder of their own in the settings of the plugin.

## Rule

A fork is the last choice. A rule of an upstream file is restated in plugin code only when no upstream command returns its result, and the code names the upstream file.

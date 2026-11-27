# Sources and licenses

[한국어](sources.ko.md)

## Godogen skills

- Source: [htdt/godogen](https://github.com/htdt/godogen), MIT, copyright Alex Ermolov. The repository has no release tag, so `release/upstream.json` pins the commit of its default branch and the sha256 of the codeload release file of that commit.
- The release build copies `skills/engine-guide/` and `skills/asset-gen/` unchanged, with every file, and carries `LICENSE.md` into the maker folder. No upstream file is changed.
- A new upstream commit is taken by changing the pin and running the tests; the checklist names the pinned commit's date.

## Surface

- The surface of this plugin is designed in this repository for the soksak plugin interface.
- The asset folder is a setting of this plugin: a person names a folder of their own assets, which the surface reads in place ([surface](../group.md#surface)).

## Rule

A fork is the last choice. A rule of an upstream file is restated in plugin code only when no upstream command returns its result, and the code names the upstream file.

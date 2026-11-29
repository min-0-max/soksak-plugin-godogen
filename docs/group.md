# godogen group and surface

[한국어](group.ko.md)

The godogen group is the maker group that this plugin contributes to the extension point `agents.makers` of the agents plugin ([maker groups](https://github.com/soksak-app/plugin-agents/blob/main/docs/spec/makers.md)). Its souls run the two Godogen skills of [sources and licenses](spec/sources.md). The surface of the plugin starts a request for a soul and shows what the souls made in the project.

## Maker folder

The release build `scripts/build-release.mjs` (`make build`) reads the pin of `release/upstream.json`, refuses a release file whose sha256 differs from the pin, and writes before nothing else is changed:

- `plugin/.claude/skills/engine-guide/` and `plugin/.claude/skills/asset-gen/`, each with every file of the release, unchanged. A Claude Code session loads them with `--add-dir` under their own names.
- `plugin/.agents/skills/engine-guide/` and `plugin/.agents/skills/asset-gen/`, the same files, which a codex session reads from `$HOME/.agents/skills/` with `HOME` set to the maker folder.
- `plugin/.claude/agents/godogen/<soul>.md`, the souls of `agents/<soul>.md`.
- `plugin/LICENSE.md`, the license of the release.
- `maker/godogen.js`, the group module: the source `src/group.js` with the data of the souls, one file with no import.

The maker folder holds no plugin manifest `.claude-plugin/plugin.json`. The group has no hooks and no `bin/` folder for `--plugin-dir` to register, and codex names each skill below a plugin manifest with the plugin name, so with a manifest a codex session lists `godogen:engine-guide` in place of `engine-guide` (measured with codex 0.171.0, whose `codex-rs/ext/skills/src/loader/namespace.rs` takes the namespace from the nearest `.codex-plugin`, `.claude-plugin` or `.cursor-plugin` manifest above a skill). Claude Code 2.1.332 started with `--plugin-dir` of the maker folder without a manifest loads no plugin, reports no error, and loads the skills and souls through `--add-dir`.

No file of the maker folder is written into a project: a session reads the skills from the maker folder, so the project receives no `.agents/skills/` or `.claude/skills/` copy, as `npx skills add` would make.

## Souls

| Soul | CLI | Work | Preloaded skills |
|---|---|---|---|
| `godogen` | `claude` | builds the game, video or interactive page that the request describes, chooses the engine with the person, and generates the assets within the spend the person sets | `engine-guide`, `asset-gen` |
| `godogen-codex` | `codex` | the same work in a codex session, which reads the skills of `.agents/skills/` | none; codex loads the skills that the task calls for |

`godogen` is the first member and the leader of a new group. The souls state the rule of the upstream README that the agent asks the person before the first paid generation call when the request sets no spend.

## Group object

- `id` and `name`: `godogen`; `plugin`: `plugin`.
- `clis`: `claude` and `codex`.
- `agents`: the two souls in the order of the table, with `path` `.claude/agents/godogen/<soul>.md` and their `cli`.
- `variables`: `{"GODOGEN_PLUGIN": "{plugin}"}`, and the API key variables of [keys](#keys) once that item is complete.
- `folders`: `["screenshots/"]`, the one folder outside the game files that the skills write by default: the capture recipes of `engine-guide` write their frames and video under `screenshots/result/` (`godot.md` line 60, `godot-gdscript.md` line 68, `bevy.md` line 41 of the pinned release). The other writes are game files or paths that the session chooses: the engines load the assets from `assets/` or `src/assets/` of the game, the scripts of `asset-gen` write only the path of their `-o` (`asset_gen.py` lines 138, 299 and 348), a batch keeps its state in `<jobs>.batch.json` next to the jobs file that the session writes (`asset_gen.py` line 189), the browser engines capture into a folder that the session chooses, and the checkout of godogen_assets is outside the project.
- `rules`: `Load the godogen skills from this session; do not install them into the project with npx skills or a copy.`

## Keys

Paid generation reads `OPENAI_API_KEY`, `XAI_API_KEY`, `GEMINI_API_KEY` or `GOOGLE_API_KEY`, and `TRIPO_API_KEY` from the environment of the session. A key is a secret of the person: it is entered once in the settings of the plugin, which core draws from the declarations of `plugin.json`, and reaches only the environment of a godogen soul session. The way a plugin setting that is a secret reaches the environment of a soul session is a contract of core and of the agents plugin; checklist D7 reads it before any key is handled, and no key is written into a project, a log or a record.

The free local generators of [godogen_assets](https://github.com/htdt/godogen_assets) need an NVIDIA GPU, so a macOS session uses Blender and the paid APIs; the skills state this, and the plugin adds no rule for it.

## Surface

`ui/godogen.html` is the surface page. It draws its own controls, connects each control to a declared command through the shared binder, and reports each visible state as a status. It reads the project through the files sidecar.

| Function | What it does |
|---|---|
| Request | A text field and a start button send the request to the leader soul of the group in the project of the window: the surface starts the soul session through the declared commands of the agents plugin and sends the request as its first message. |
| Session | The surface shows the state of the soul session from its declared status and stops it through the declared stop command; the output of the session is the terminal tab of the soul. |
| Assets | A gallery lists the image, audio, video and 3D files of the project, newest first, with a preview of images, audio and video and a row for each other file; the asset folder of the settings is a second source. |
| Captures | The screenshots and videos that the capture recipes of `engine-guide` write, newest first. |
| Regenerate | A selected asset and a changed prompt go to the running soul as a message, so the one session generates the asset again. |
| Spend | The costs that `asset_gen.py` reports, when it records them in the project (checklist D13). |

The asset folder of the settings is read in place and never copied into the project as a whole. Only a file that the soul chooses for the game is copied, one file at a time, into the asset path of the project, and the copy carries the license file of the folder that it came from, when that folder holds one. The surface page sends no write request to the files sidecar. Reason: an asset folder of a person holds packs whose licenses forbid redistribution, and a project is published with its game.

The asset folder is the global Folder setting `assetFolder`, `~/godogen-assets` by default, and `plugin.json` grants the files sidecar that folder (core `https://github.com/soksak-app/core/blob/main/docs/spec/sidecars.md#folder-grant`). A grant request holds no watch, so the page lists the folder at its start and at each change of the settings, and a file that is added to the folder shows at the next listing. The asset folders of the project are watched, and the page lists them again at each change message.

A click on a row of the gallery selects its asset (`godogen.asset.select`). The regenerate button sends the selected asset and the text of the prompt field to the soul session that the surface started, as one message through `agents.session.send`: `Generate the asset <path> of the project again with this prompt: <prompt>` for a project asset, and `Generate the asset <folder>/<path> of the asset folder again into the asset path of the project with this prompt: <prompt>` for an asset of the asset folder, whose new file goes into the project because the folder is read in place. The status `godogen.regenerate` names the selected asset, and while no started session runs or no asset is selected it names that reason and the button is disabled. An empty prompt and a prompt with CR or LF are refused before the send.


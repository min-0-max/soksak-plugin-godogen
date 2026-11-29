# godogen group과 surface

[English](group.md)

godogen group은 이 plugin이 agents plugin의 확장 지점 `agents.makers`에 제공하는 메이커 group이다([maker groups](https://github.com/soksak-app/plugin-agents/blob/main/docs/spec/makers.md)). 혼은 [원천과 라이선스](spec/sources.ko.md)의 두 Godogen skill을 실행한다. plugin의 surface는 혼에게 요청을 시작하고, 혼이 프로젝트에 만든 것을 보여 준다.

## 메이커 폴더

release build `scripts/build-release.mjs`(`make build`)는 `release/upstream.json`의 pin을 읽고, sha256이 pin과 다른 release 파일을 거부한다. 다른 것을 바꾸기 전에 다음을 쓴다.

- `plugin/.claude/skills/engine-guide/`와 `plugin/.claude/skills/asset-gen/`. 각각 release의 모든 파일을 바꾸지 않고 담는다. Claude Code 세션은 `--add-dir`로 이 skill을 자기 이름으로 불러온다.
- `plugin/.agents/skills/engine-guide/`와 `plugin/.agents/skills/asset-gen/`. 같은 파일이며, codex 세션은 `HOME`을 메이커 폴더로 두고 `$HOME/.agents/skills/`에서 읽는다.
- `plugin/.claude/agents/godogen/<soul>.md`. `agents/<soul>.md`의 혼이다.
- release의 라이선스인 `plugin/LICENSE.md`.
- `maker/godogen.js`. group module이며, 원천 `src/group.js`와 혼의 데이터를 담은 import 없는 한 파일이다.

메이커 폴더는 plugin manifest `.claude-plugin/plugin.json`을 담지 않는다. group에는 `--plugin-dir`가 등록할 hook과 `bin/` 폴더가 없고, codex는 plugin manifest 아래의 각 skill에 plugin 이름을 붙인다. 그래서 manifest가 있으면 codex 세션은 `engine-guide` 대신 `godogen:engine-guide`를 나열한다(codex 0.171.0으로 측정했으며, 그 `codex-rs/ext/skills/src/loader/namespace.rs`는 skill 위에서 가장 가까운 `.codex-plugin`, `.claude-plugin`, `.cursor-plugin` manifest에서 namespace를 정한다). manifest 없는 메이커 폴더의 `--plugin-dir`로 시작한 Claude Code 2.1.332는 plugin을 불러오지 않고 오류도 보고하지 않으며, `--add-dir`로 skill과 혼을 불러온다.

메이커 폴더의 파일은 프로젝트에 쓰지 않는다. 세션이 메이커 폴더에서 skill을 읽으므로, 프로젝트에는 `npx skills add`가 만드는 `.agents/skills/`나 `.claude/skills/` 복사본이 생기지 않는다.

## 혼

| 혼 | CLI | 일 | 미리 불러오는 skill |
|---|---|---|---|
| `godogen` | `claude` | 요청이 설명하는 게임, 영상, 대화형 페이지를 만들고, 사람과 engine을 정하고, 사람이 정한 비용 안에서 자원을 생성한다 | `engine-guide`, `asset-gen` |
| `godogen-codex` | `codex` | 같은 일을 codex 세션에서 한다. 이 세션은 `.agents/skills/`의 skill을 읽는다 | 없음. codex는 작업이 부르는 skill을 불러온다 |

`godogen`이 첫 멤버이자 새 group의 leader다. 혼은 upstream README의 규칙을 적는다. 요청이 비용을 정하지 않으면 agent는 첫 유료 생성 호출 전에 사람에게 묻는다.

## Group 객체

- `id`와 `name`: `godogen`. `plugin`: `plugin`.
- `clis`: `claude`와 `codex`.
- `agents`: 표 순서의 두 혼. `path`는 `.claude/agents/godogen/<soul>.md`이고 각자의 `cli`를 가진다.
- `variables`: `{"GODOGEN_PLUGIN": "{plugin}"}`. [key](#key) 항목이 끝나면 API key 변수도 담는다.
- `folders`: `["screenshots/"]`. skill이 기본으로 쓰는, 게임 파일 밖의 유일한 폴더다. `engine-guide`의 capture 방법은 frame과 영상을 `screenshots/result/` 아래에 쓴다(pin한 release의 `godot.md` 60번 줄, `godot-gdscript.md` 68번 줄, `bevy.md` 41번 줄). 그 밖의 쓰기는 게임 파일이거나 세션이 고르는 경로다. engine은 게임의 `assets/`나 `src/assets/`에서 자원을 불러오고, `asset-gen`의 script는 `-o`의 경로에만 쓴다(`asset_gen.py` 138, 299, 348번 줄). batch는 세션이 쓰는 jobs 파일 옆의 `<jobs>.batch.json`에 상태를 둔다(`asset_gen.py` 189번 줄). 브라우저 engine은 세션이 고르는 폴더에 capture하고, godogen_assets의 checkout은 프로젝트 밖에 있다.
- `rules`: `Load the godogen skills from this session; do not install them into the project with npx skills or a copy.`

## Key

유료 생성은 세션 환경의 `OPENAI_API_KEY`, `XAI_API_KEY`, `GEMINI_API_KEY` 또는 `GOOGLE_API_KEY`, `TRIPO_API_KEY`를 읽는다. key는 사람의 비밀이다. plugin 설정에서 한 번 입력하고(core가 `plugin.json` 선언으로 그린다), godogen 혼 세션의 환경에만 전달된다. 비밀인 plugin 설정이 혼 세션 환경에 전달되는 방식은 core와 agents plugin의 계약이다. checklist D7은 key를 다루기 전에 그 계약을 읽는다. key는 프로젝트, log, 기록에 쓰지 않는다.

[godogen_assets](https://github.com/htdt/godogen_assets)의 무료 로컬 생성기는 NVIDIA GPU가 필요하다. 그래서 macOS 세션은 Blender와 유료 API를 쓴다. skill이 이를 적고 있으므로 plugin은 규칙을 더하지 않는다.

## Surface

`ui/godogen.html`이 surface 페이지다. 자기 control을 직접 그리고, 각 control을 공통 binder로 선언된 command에 연결하고, 보이는 상태마다 status를 보고한다. 프로젝트는 files sidecar로 읽는다.

| 기능 | 하는 일 |
|---|---|
| 요청 | 입력 칸과 시작 버튼이 요청을 창 프로젝트에 있는 group의 leader 혼에게 보낸다. surface는 agents plugin의 선언된 command로 혼 세션을 시작하고, 요청을 첫 메시지로 보낸다. |
| 세션 | surface는 혼 세션의 상태를 선언된 status로 보여 주고, 선언된 stop command로 세션을 멈춘다. 세션의 출력은 혼의 terminal tab이다. |
| 자원 | 목록이 프로젝트의 그림, 소리, 영상, 3D 파일을 최신순으로 보여 준다. 그림, 소리, 영상은 미리 보기를, 그 밖의 파일은 행을 보인다. 설정의 자원 폴더가 두 번째 원천이다. |
| 캡처 | `engine-guide`의 capture 방법이 쓰는 screenshot과 영상을 최신순으로 보여 준다. |
| 다시 생성 | 고른 자원과 바꾼 prompt를 실행 중인 혼에게 메시지로 보내, 한 세션이 그 자원을 다시 생성한다. |
| 비용 | `asset_gen.py`가 보고하는 비용을, 프로젝트에 기록할 때 보여 준다(checklist D13). |

설정의 자원 폴더는 제자리에서 읽고, 통째로 프로젝트에 복사하지 않는다. 혼이 게임에 쓰려고 고른 파일만 한 번에 하나씩 프로젝트의 자원 경로로 복사하며, 그 파일이 온 폴더에 라이선스 파일이 있으면 그 복사본에 라이선스 파일을 함께 둔다. surface 페이지는 files sidecar에 쓰기 요청을 보내지 않는다. 이유: 사람의 자원 폴더에는 재배포를 금지하는 라이선스의 pack이 있고, 프로젝트는 게임과 함께 공개된다.

자원 폴더는 global Folder 설정 `assetFolder`이며 기본값은 `~/godogen-assets`이고, `plugin.json`이 files sidecar에 그 폴더의 grant를 준다(core `https://github.com/soksak-app/core/blob/main/docs/spec/sidecars.md#folder-grant`). grant 요청은 watch를 두지 않으므로, 페이지는 시작할 때와 설정이 바뀔 때마다 그 폴더를 나열하고, 폴더에 더한 파일은 다음 나열에 보인다. 프로젝트의 자원 폴더는 watch하며, 페이지는 변화 메시지마다 다시 나열한다.

갤러리의 행을 클릭하면 그 자원을 고른다(`godogen.asset.select`). 다시 생성 버튼은 고른 자원과 prompt 칸의 글을 surface가 연 혼 session에 `agents.session.send`로 한 메시지로 보낸다. 프로젝트 자원은 `Generate the asset <path> of the project again with this prompt: <prompt>`이고, 자원 폴더의 자원은 `Generate the asset <folder>/<path> of the asset folder again into the asset path of the project with this prompt: <prompt>`이다. 자원 폴더는 제자리에서 읽으므로 그 새 파일은 프로젝트에 둔다. status `godogen.regenerate`는 고른 자원을 적고, 연 session이 실행 중이 아니거나 고른 자원이 없으면 그 이유를 적으며 버튼은 비활성이다. 빈 prompt와 CR이나 LF를 담은 prompt는 보내기 전에 거부한다.


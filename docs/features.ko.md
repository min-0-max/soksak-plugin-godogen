# 기능

[English](features.md)

이 저장소의 checklist다. 상태는 `[ ]` 대기, `[~]` 진행, `[o]` 완료, `[!]` 보류, `[-]` 닫힘이다. 각 항목은 입력, 동작, 기대 결과를 적고, 완료한 항목의 결과는 Red와 Green 증거를 적는다.

- [o] D1 — P0: 저장소는 manifest, package 선언, Godogen 원천의 pin(2026-11-21의 기본 branch commit에 있는 `htdt/godogen`, codeload release 파일과 sha256), 라이선스, group과 surface의 설계(`docs/group.md`), 원천(`docs/spec/sources.md`), 이 checklist를 담는다. 결과: `make check`가 통과한다.
- [ ] D2 — P0: release build는 pin한 release 파일로 `docs/group.md#maker-folder`의 메이커 폴더를 쓴다. 입력: release 파일, 또는 test의 upstream 구조 fixture release 파일. 기대: sha256이 pin과 다른 release 파일은 무엇을 풀기 전에 거부한다. `engine-guide`와 `asset-gen`은 mode와 함께 바이트 그대로 `.claude/skills/`와 `.agents/skills/`에 복사한다. `LICENSE.md`를 옮긴다. 그 밖의 upstream 파일은 복사하지 않는다. 거부한 build는 파일을 쓰지 않는다. fixture로 Red를 먼저 본다.
- [ ] D3 — P0: 두 혼과 group module. 입력: `agents/godogen.md`(frontmatter `name`, `description`, `engine-guide`와 `asset-gen`을 담은 `skills`), `agents/godogen-codex.md`, `src/group.js`. 기대: `maker/godogen.js`는 아무것도 import하지 않고 `group()`을 내보낸다. 그 객체는 `docs/group.md#group-object`와 정확히 같으며, `clis`는 `claude`와 `codex`, 혼은 순서대로 각자의 `cli`를 가지고, 규칙 줄을 담는다. build가 찾지 못하는 혼 파일이나 미리 불러오는 skill 이름은 그 파일과 이름을 적어 build를 거부한다.
- [ ] D4 — P0: `plugin.json`은 surface와 제공 항목을 담은 채 `@soksak/plugin-api`의 `validateManifest`를 통과한다. `make pack`이 쓴 release의 파일은 `validateReleaseFiles`를 통과하고 `plugin.json`, `ui/`, `maker/`, `plugin/`을 담는다.
- [ ] D5 — P0: agents plugin이 각 혼을 시작하는 방식으로 시작한 세션은 메이커 폴더에서 skill을 기본 이름으로 불러오고, 프로젝트 밖에 아무것도 쓰지 않는다. 입력: 메이커 폴더의 `--plugin-dir`와 `--add-dir`를 준 `claude`, `HOME`을 메이커 폴더로 둔 `codex`. 각자 일회용 설정 폴더와 프로젝트를 쓴다. 기대: claude init은 `engine-guide`, `asset-gen`, 혼 `godogen`을 나열한다. codex 세션은 두 skill을 나열한다(model 요청 없이 codex가 skill을 보고하는 방법을 측정해 기록한다). 메이커 폴더와 사람의 설정 폴더는 실행 전후 바이트가 같다.
- [ ] D6 — P1: group은 skill이 쓰는 프로젝트 폴더를 적는다. 입력: skill 본문과 `asset-gen/scripts/`. 동작: skill과 script가 기본으로 쓰는 모든 경로(자원, 캡처, batch 파일, `.godogen_assets`)를 측정한다. 기대: `folders`는 요청의 게임 파일이 아닌 폴더를, 그 폴더를 쓰는 upstream 파일의 줄과 함께 나열한다. `docs/group.md`와 group test가 그 목록을 적는다.
- [ ] D7 — P0: API key는 godogen 혼 세션의 환경에만 전달된다. 입력: core의 설정과 비밀 계약(`docs/spec/settings.md`, `docs/spec/plugins.md`), agents plugin의 정의와 launch 계약. 동작: key를 다루기 전에 둘 다 읽는다. 기대: plugin은 key 설정을 선언된 형식의 비밀로 선언하고, 혼 세션은 환경에서 그 값을 받는다. key는 프로젝트, log, 기록에 쓰지 않는다. 비밀 설정이 세션 환경에 전달되는 선언된 경로가 없으면, 그 발견을 원인으로, core나 agents 항목을 재개 조건으로 적어 보류하고, key를 위한 다른 것은 만들지 않는다.
- [ ] D8 — P0: surface 페이지 `ui/godogen.html`은 `docs/group.md#surface`의 요청 기능을 그린다. 기대: 입력 칸과 시작 버튼은 각각 공통 binder로 `plugin.json`의 선언된 command에 연결된 element다. 시작 command는 agents plugin의 선언된 command로 창 프로젝트에서 group의 leader 혼 세션을 열고, 요청 글을 첫 메시지로 보낸다. 빈 요청은 오류 표시 경로로 오류를 보이며 거부한다. 페이지 상태는 선언된 status다. moai 페이지 test 형식으로, plugin interface의 페이지 test로 Red/Green을 본다.
- [ ] D9 — P0: surface는 혼 세션의 상태를 보여 주고 세션을 멈춘다. 기대: 상태는 agents plugin의 선언된 status에서 온다. stop control은 그 선언된 stop command를 실행한다. 페이지는 이 group이 아닌 세션을 가리키지 않는다.
- [ ] D10 — P1: 자원 목록. 입력: files sidecar로 읽은 프로젝트 파일과 plugin의 자원 폴더 설정. 기대: 그림, 소리, 영상, 3D 파일을 종류별로 최신순으로 나열하고, 그림, 소리, 영상은 미리 보기를, 그 밖의 파일은 행을 보인다. 폴더가 바뀌면 polling 없이 files sidecar의 event로 그 변화를 나열한다. 설정은 `plugin.json`에 선언하고 core가 그린다.
- [ ] D11 — P1: 캡처. 입력: `engine-guide` 본문에서 읽은 capture 방법의 screenshot과 영상 경로. 기대: surface는 이를 최신순으로 나열하고 미리 보인다. 경로는 upstream 줄과 함께 적는다.
- [ ] D12 — P1: 자원 다시 생성. 기대: 고른 자원과 바꾼 prompt를 선언된 message command로 실행 중인 leader 혼에게 한 메시지로 보낸다. 실행 중인 혼이 없으면 control은 비활성이고 status가 이유를 적는다.
- [ ] D13 — P2: 생성 비용. 동작: `asset_gen.py`가 계산한 비용을 프로젝트에 기록하는지 읽는다. 기대: 기록하면 surface가 합계와 항목을 보여 준다. 기록하지 않으면 그것을 보이는 upstream 줄과 함께 항목을 닫는다.
- [ ] D14 — P2: 현재 쓰임이 없는 이전 pipeline의 route를 하나씩 이유와 함께 닫는다. `PLAN.md` 단계 진행, system library, runner와 model 선택, 폴더와 파일 선택기, 일시 정지, tray launcher, Android 내보내기다(닫기 전에 `engine-guide`가 Android 내보내기를 다루는지 확인한다).
- [ ] D15 — P0: model 요청을 하는 혼 세션이 일회용 프로젝트에서 작은 게임을 만든다. 입력: 로컬 검사 `make check-session`. 이 검사는 keychain 항목 `soksak-soul-check`에서 token을 읽어 세션 환경에만 넘긴다. 기대: 세션은 `engine-guide`를 읽고 engine을 고르고 프로젝트 안에만 프로젝트 파일을 쓴다. 메이커 폴더와 사람의 설정은 실행 전후 바이트가 같다. 항목이 없으면 검사는 거부하고 그 항목을 저장하는 명령을 적는다.
- [ ] D16 — P1: CI와 release는 moai plugin과 같이 실행하고, 첫 push는 success로 끝난다.
- [ ] D17 — P1: 애플리케이션에서 agents plugin이 group을 나열하고 surface가 열린다. 입력: 일회용 애플리케이션 데이터 폴더에 이 폴더로 설치한 plugin. 기대: 혼 섹션에 `godogen`과 두 혼이 보이고 `godogen`이 leader다. godogen surface가 tab으로 열리고, 요청이 leader 혼 세션을 시작한다.

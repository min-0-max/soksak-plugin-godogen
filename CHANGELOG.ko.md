# Changelog

[English](CHANGELOG.md)

## Unreleased

- D27: main push와 pull request는 workflow를 시작하지 않는다. 사람이 `gh workflow run ci.yml -R min-0-max/soksak-plugin-godogen --ref main`으로 검사를 실행하고, release는 `release.yml`을 통해 그 검사를 실행한다.
- D26: main push는 검사만 실행한다. 사람이 `gh workflow run release.yml -R min-0-max/soksak-plugin-godogen --ref main`으로 release를 시작한다.
- D16: version 0.0.1가 릴리즈됐다.
- D25: claude와 codex program을 시작하는 시험은 CI의 `make test`가 아니라 `make check-cli-sessions`에서 실행한다.
- D24: checkout에 `origin/main`이 없는 첫 push에서 pre-push hook이 모든 commit을 검사한다.
- D22: `@soksak/plugin-api`와 `@soksak/window-check`는 core v0.0.61에서 오고, `jsdom`은 개발 dependency다.
- D23: plugin의 engines 범위는 `^0.0.61`이다. core v0.0.60은 plugin이 선언한 `maker` 항목을 가진 manifest를 거부하고, 0.0.61이 이를 읽는 첫 core release이기 때문이다.
- D21: window check의 install fixture가 registry build의 GitHub releases API를 kit github-stub으로 제공한다. import에는 kit 0.0.20이 필요하며, plugin pin은 release 때 0.0.20으로 올라간다.
- D20: core spec을 가리키는 문서 link가 GitHub의 core 문서를 가리키며, 현재 kit에서 `sok-check docs`가 통과한다.
- D17: `make check-app`은 검사 file을 work folder 아래의 일회용 HOME 폴더로 실행한다. 검사는 HOME이 사용자의 home 폴더이면 실행을 거부하기 때문이다.
- D17: `make check-app`은 SOK와 같은 bundle에 있는 mygo application을 SOKSAK_APP=mygo와 SOKSAK_BINARY_MYGO로 실행한다. window 검사는 이 변수가 이름 붙인 application을 열고, 변수가 없으면 실패하기 때문이다.
- D19: package.json의 repository 필드는 registry가 요구하는 https://github.com/min-0-max/soksak-plugin-godogen 형식이다.

## 0.0.1

- D11-3: 프로젝트를 나열하는 한 round는 폴더마다 한 번 나열한다. 자원 폴더와 capture 폴더 나열이 root의 나열을 함께 쓴다.
- D11-2: surface가 프로젝트 capture 폴더의 frame과 영상을 최신순으로 element `godogen.captures.list`에 미리보기와 함께 그리고, status `godogen.captures`로 알리며, capture 폴더를 자원 폴더와 함께 watch한다.
- D10-5: 그림, 소리, 영상의 갤러리 행은 보이는 영역에 들어올 때 `readBytes`로 byte를 읽고, 자원 폴더의 행은 grant로 읽으며, 미리보기를 보인다.
- D17: window check `e2e/godogen-surface.test.mjs`와 `make check-app`이 plugin을 release에서 일회용 configuration directory에 설치하고, agents가 group godogen을 두 혼과 leader와 함께 나열하는지, godogen surface의 요청이 leader 혼 session을 시작하는지 검사한다. `@soksak/window-check`는 development dependency이다.
- D16: CI와 release workflow가 moai plugin의 build-machine 줄을 가진다. 이 줄은 plugin에 없는 build와 smoke 실행을 건너뛴다.
- D12: 갤러리 행을 클릭하면 그 자원을 고르고, 다시 생성 버튼이 자원과 prompt를 surface가 연 실행 중인 혼 session에 `agents.session.send`로 보낸다. status `godogen.regenerate`가 고른 자원과 버튼이 비활성인 이유를 적는다.
- D10-4: surface가 갤러리를 element `godogen.assets.list`로 그린다. 자원마다 종류의 낱말과 경로를 가진 행을 최신순으로 그린다.
- D10-3: global Folder 설정 `assetFolder`(자원 폴더, 기본값 `~/godogen-assets`)와 그 files sidecar folder grant를 선언한다. surface가 시작할 때와 설정이 바뀔 때마다 grant로 그 폴더를 나열하고, 갤러리 행이 원천을 이름 붙인다.
- D10-2: surface가 files sidecar session으로 프로젝트의 `assets/`와 `src/assets/`를 그 아래 폴더와 함께 나열하고, 나열한 폴더를 모두 watch하며, 변화마다 다시 나열하고, 자원을 status `godogen.assets`로 알린다.
- D10-1: 자원 model `ui/assets.js`가 files sidecar 나열의 그림, 소리, 영상, 3D 파일을 종류별로 최신순으로 나열하고, capture model도 같은 나열을 쓴다.
- D9: surface가 자기가 시작한 혼 세션의 상태를 `agents.session.status`에서 읽어 status `godogen.session`으로 보이고, stop 버튼이 `agents.session.end`로 그 세션을 끝낸다.
- D8: surface가 `godogen.request.start`에 연결한 요청 입력 칸과 시작 버튼을 그린다. command는 `agents.session.start`로 `godogen`의 leader 혼 세션을 요청을 첫 메시지로 하여 시작한다. status `godogen.request`가 상태를 알리고, 빈 요청은 오류 표시로 거부한다.
- D11-1: `ui/captures.js`는 capture recipe의 결과 폴더 `screenshots/result`와 `screenshots/result/0`의 PNG frame과 MP4 video를 files sidecar `list`의 `modified` 시각으로 최신순으로 나열한다.
- F1250-6: `plugin.json`이 `maker`를 `soksak`으로 선언한다. 배포 조직의 publisher다.
- 저장소를 추가한다. manifest, Godogen 원천의 pin, group과 surface의 설계, checklist를 담는다(D1).
- release build를 추가한다. pin한 release 파일을 검사하고 engine-guide와 asset-gen을 바꾸지 않고 Claude Code와 codex의 skill 폴더에 복사한다(D2).
- claude의 혼 godogen과 codex의 혼 godogen-codex, 그리고 build가 각 혼을 검사한 뒤 쓰는 group module maker/godogen.js를 추가한다(D3).
- surface가 요구하는 mark와 icon, 오류 표시를 담은 surface 페이지, manifest와 pack test를 추가한다(D4).
- group은 engine-guide의 capture 방법이 쓰는 폴더 screenshots/를 적는다(D6).
- claude와 codex 혼 세션의 격리 test를 추가하고, codex가 manifest의 이름을 namespace로 붙여 skill을 나열했으므로 메이커 폴더에서 plugin manifest를 뺀다(D5).
- agents plugin 문서를 그 저장소 soksak-app/plugin-agents로 연결한다(D18).
- make check-session을 추가한다. keychain 항목 soksak-soul-check의 token으로 일회용 폴더에서 model 요청을 하는 godogen 혼 세션 하나를 실행한다(D15, 보류).
- 설정의 자원 폴더는 제자리에서 읽고 프로젝트에 복사하지 않는다고 기록하고, 페이지가 files sidecar로 아무것도 쓰지 않는지 검사한다(D10, 보류).
- 혼 세션 검사가 실제 실행을 통과한다. 세션은 engine-guide와 html.md를 읽고 프로젝트 안에만 index.html을 쓴다(D15).

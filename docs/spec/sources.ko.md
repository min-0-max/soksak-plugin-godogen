# 원천과 라이선스

[English](sources.md)

## Godogen skill

- 원천: [htdt/godogen](https://github.com/htdt/godogen), MIT, 저작권 Alex Ermolov. 이 저장소에는 release tag가 없으므로, `release/upstream.json`은 기본 branch의 commit과 그 commit의 codeload release 파일 sha256을 pin한다.
- release build는 `skills/engine-guide/`와 `skills/asset-gen/`을 모든 파일과 함께 바꾸지 않고 복사하고, `LICENSE.md`를 메이커 폴더로 옮긴다. upstream 파일은 바꾸지 않는다.
- 새 upstream commit은 pin을 바꾸고 test를 실행해서 받는다. checklist는 pin한 commit의 날짜를 적는다.

## Surface

- 이 plugin의 surface는 soksak plugin interface로 작성한다. 그 기능은 [DocDamage/godogenwithui](https://github.com/DocDamage/godogenwithui)의 웹 interface(`ui/app.py`, `ui/index.html`, MIT, 그 저장소가 확장한 Godogen fork의 라이선스)를 따른다. 그 interface는 로컬 Flask server로 이전 Godogen pipeline을 실행한다. 그 저장소의 파일은 복사하지 않는다. surface의 각 기능은 따르는 `ui/app.py`의 route를 적고, 현재 Godogen에 데이터가 없는 기능은 이유와 함께 [기능](../features.ko.md)에 기록한다.
- 그 저장소의 자원 목록(`assets/`, 각자의 라이선스를 가진 외부 pack)은 옮기지 않는다. 사람은 plugin 설정에서 자기 자원 폴더를 고른다.

## 규칙

fork는 마지막 선택이다. upstream 파일의 규칙은 그 결과를 돌려주는 upstream command가 없을 때만 plugin 코드에 다시 쓰고, 그 코드는 upstream 파일을 적는다.

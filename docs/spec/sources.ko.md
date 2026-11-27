# 원천과 라이선스

[English](sources.md)

## Godogen skill

- 원천: [htdt/godogen](https://github.com/htdt/godogen), MIT, 저작권 Alex Ermolov. 이 저장소에는 release tag가 없으므로, `release/upstream.json`은 기본 branch의 commit과 그 commit의 codeload release 파일 sha256을 pin한다.
- release build는 `skills/engine-guide/`와 `skills/asset-gen/`을 모든 파일과 함께 바꾸지 않고 복사하고, `LICENSE.md`를 메이커 폴더로 옮긴다. upstream 파일은 바꾸지 않는다.
- 새 upstream commit은 pin을 바꾸고 test를 실행해서 받는다. checklist는 pin한 commit의 날짜를 적는다.

## Surface

- 이 plugin의 surface는 이 저장소에서 soksak plugin interface에 맞춰 설계한다.
- 자원 폴더는 이 plugin의 설정이다. 사람은 자기 자원 폴더를 지정하고, surface는 그 폴더를 제자리에서 읽는다([surface](../group.ko.md#surface)).

## 규칙

fork는 마지막 선택이다. upstream 파일의 규칙은 그 결과를 돌려주는 upstream command가 없을 때만 plugin 코드에 다시 쓰고, 그 코드는 upstream 파일을 적는다.

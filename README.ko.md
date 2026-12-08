# godogen plugin

[English](README.md)

이 plugin은 agents plugin에 godogen 혼을 제공한다. 혼은 [Godogen](https://github.com/htdt/godogen)의 두 skill인 `engine-guide`와 `asset-gen`으로 게임, 영상, 대화형 페이지를 만드는 세션이다. 이 plugin의 surface는 혼에게 요청을 시작하고, 프로젝트의 자원과 캡처를 보여 준다.

## 시작

```bash
make install
make test
make check
```

## 문서

- [Group과 surface](docs/group.ko.md)
- [원천과 라이선스](docs/spec/sources.ko.md)
- [기능](docs/features.ko.md)

## Release

`main` push와 pull request는 workflow를 실행하지 않는다. 사람이 `gh workflow run ci.yml -R min-0-max/soksak-plugin-godogen --ref main`으로 `.github/workflows/ci.yml`의 검사를 실행하고, release는 `release.yml`을 통해 그 검사를 실행한다. 사람이 로컬에서 확인한 뒤 `gh workflow run release.yml -R min-0-max/soksak-plugin-godogen --ref main`으로 release를 시작한다. 그 run은 같은 검사를 실행하고, kit의 release gate는 원격에 tag가 없을 때만 `package.json`이 선언한 version을 release한다.

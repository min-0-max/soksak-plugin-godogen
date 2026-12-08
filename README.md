# godogen plugin

[한국어](README.ko.md)

This plugin contributes the godogen souls to the agents plugin: sessions that build games, videos and interactive pages with the two skills of [Godogen](https://github.com/htdt/godogen), `engine-guide` and `asset-gen`. Its surface starts a request for a soul, and shows the assets and the captures of the project.

## Start

```bash
make install
make test
make check
```

## Documents

- [Group and surface](docs/group.md)
- [Sources and licenses](docs/spec/sources.md)
- [Features](docs/features.md)

## Release

A push to `main` and a pull request run no workflow: a person runs the checks of `.github/workflows/ci.yml` with `gh workflow run ci.yml -R min-0-max/soksak-plugin-godogen --ref main`, and a release runs them through `release.yml`. A person starts a release after verifying it locally with `gh workflow run release.yml -R min-0-max/soksak-plugin-godogen --ref main`; the run runs the same checks, and the release gate of the kit releases the version that `package.json` declares only when the remote has no tag of it.

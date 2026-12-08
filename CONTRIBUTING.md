# Git workflow

```mermaid
gitGraph
  commit id: "chore: start"
  branch develop
  branch feat/terraform-nodes
  commit id: "feat: add nodes"
  checkout develop
  merge feat/terraform-nodes
  checkout main
  merge develop tag: "v0.1.0"
```

- `main` is the stable version. Only `develop` or `hotfix/*` can be merged into it.
- `develop` collects finished work.
- Each task gets its own branch from `develop`: `feat/`, `fix/`, `docs/`, `ci/`, `chore/`, `refactor/`, `test/` or `build/`.
- `main` and `develop` only accept pull requests with a green pipeline. The rules are in [`.github/rulesets`](.github/rulesets/protected-branches.json).
- Commits follow [Conventional Commits](https://www.conventionalcommits.org): `feat(terraform): add k3s nodes`.

Enable the local hooks once per clone (needs [gitleaks](https://github.com/gitleaks/gitleaks)):

```bash
git config core.hooksPath .githooks
```

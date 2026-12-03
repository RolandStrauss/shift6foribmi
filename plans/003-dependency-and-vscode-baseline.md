# Plan 003: Replace packaging dependencies and align VS Code typings

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If a STOP condition occurs, stop and report instead of improvising. When done, update this plan's row in `plans/README.md`.
>
> **Drift check (run first)**: `git diff --stat 0f1c08c..HEAD -- package.json package-lock.json docs/DEVELOPMENT.md docs/TESTING.md README.md src .vscode-test.mjs`
> If an in-scope file changed, compare the live code and lockfile with the excerpts below. Any mismatch is a STOP condition.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: MED
- **Depends on**: `plans/001-regression-verification-baseline.md`
- **Category**: migration
- **Planned at**: commit `0f1c08c`, 2026-12-03

## Why this matters

The extension has no runtime npm dependencies, but its packaging graph contains 7 high and 3 moderate audit advisories. The lockfile uses the deprecated `vsce` package for VSIX packaging.

The extension also declares VS Code `^1.85.0` while compiling against locked `@types/vscode` 1.105.0. That mismatch can allow newer API usage to compile while failing on the documented minimum VS Code version.

## Current state

- `package.json:115` uses `"vsce": "^2.15.0"`.
- `package-lock.json` resolves `vsce` 2.15.0 and marks it deprecated in favor of `@vscode/vsce`.
- `vsce` pulls packaging-time dependencies including `glob`, `minimatch`, `markdown-it`, `linkify-it`, `tmp`, `typed-rest-client`, `underscore`, `xml2js`, and related transitive packages.
- `npm audit --package-lock-only --audit-level=high` at audit time reported:
  - 7 high vulnerabilities;
  - 3 moderate vulnerabilities;
  - findings in development/packaging dependencies.
- `package.json:12` declares `"vscode": "^1.85.0"`.
- `package-lock.json:19-25` resolves `@types/vscode` 1.105.0 because the manifest uses `^1.85.0`.
- Current runtime API use is confined to `workspace.getConfiguration`, document text/range APIs, `TextEdit`, and provider registration.

## Commands you will need

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Install locked dependencies | `npm ci` | exit 0 |
| Replace package tooling | npm commands in Step 1 | exit 0 |
| Audit dependency graph | `npm audit --audit-level=high` | exit 0, zero high/moderate findings |
| Audit runtime graph | `npm audit --omit=dev --audit-level=high` | exit 0, zero runtime findings |
| Typecheck | `npm run typecheck` | exit 0, no diagnostics |
| Rule tests | `npm run test:rules` | `Rule tests passed.` |
| Extension tests | `npm run test:extension` | all pass |
| Package | `npx @vscode/vsce package --no-rewrite-relative-links --out shift6foribmi-local.vsix` | VSIX created successfully |

The generated VSIX is ignored. Delete the specific generated file after inspection.

## Scope

**In scope**:

- `package.json`
- `package-lock.json`
- `docs/DEVELOPMENT.md`
- `docs/TESTING.md`
- `.vscode-test.mjs` only if minimum-version configuration is needed
- `.github/workflows/` only if plan 004 has not yet created the workflow; otherwise out of scope

**Out of scope**:

- Runtime extension dependencies; none should be added.
- `npm audit fix --force`.
- Broad dependency upgrades unrelated to the packaging tool or VS Code type baseline.
- Formatter behavior and VS Code engine raising.

## Git workflow

- Branch: `advisor/003-packaging-dependency-baseline`
- Use conventional imperative messages matching the repository, for example `Migrate VSIX packaging tool`.
- Do not push or open a pull request unless the operator explicitly asks.

## Steps

### Step 1: Replace the deprecated packaging package

Run:

```powershell
npm uninstall --save-dev vsce
npm install --save-dev @vscode/vsce
```

Do not hand-edit dependency entries or integrity fields.

Confirm `package.json` no longer names `vsce`, names `@vscode/vsce`, and still exposes no runtime dependencies.

**Verify**: `npm ls @vscode/vsce vsce` → `@vscode/vsce` is present and the deprecated `vsce` package is absent.

### Step 2: Pin typings to the supported minimum

Pin `@types/vscode` to the exact minimum engine release:

```powershell
npm install --save-dev --save-exact @types/vscode@1.85.0
```

Confirm the resulting manifest entry is exactly `1.85.0`, not a caret range.

**Verify**: `npm run typecheck` → exit 0. If it reports an API absent in 1.85.0, stop and report the exact API usage.

### Step 3: Resolve audit findings conservatively

Run:

```powershell
npm audit --audit-level=high
npm audit --omit=dev --audit-level=high
```

If non-forced lockfile updates can resolve remaining findings without changing direct major packages, run `npm audit fix` once and review every manifest/lock change.

Do not run `npm audit fix --force`. Do not add `overrides` unless a direct vulnerable package has no safe packaging-tool release.

**Verify**: both audit commands exit 0 with zero high/moderate findings. If no safe current `@vscode/vsce` graph exists, STOP.

### Step 4: Add minimum-version extension-host coverage

Extend `.vscode-test.mjs` from plan 001 to accept a `VSCODE_VERSION` environment variable, defaulting to `stable`.

Configure the extension-host tests to use that version.

Run the suite once for `stable` and once for `1.85.0`. Use the shell-appropriate environment-variable syntax on the executor's platform; Windows PowerShell uses `$env:VSCODE_VERSION`.

**Verify**: `npm run test:extension` passes with both `VSCODE_VERSION=stable` and `VSCODE_VERSION=1.85.0`.

### Step 5: Update packaging commands

In `docs/DEVELOPMENT.md` and `docs/TESTING.md`, replace obsolete `vsce` invocations with the scoped package command:

```powershell
npx @vscode/vsce package --no-rewrite-relative-links --out shift6foribmi-local.vsix
```

Keep the existing README image-path inspection.

Do not alter release-version policy.

**Verify**: search all tracked docs for `npx -y vsce` and the package name `vsce`; expect no obsolete command/package references.

### Step 6: Package and inspect

Run typecheck, rule tests, extension tests at both versions, and package the VSIX.

Inspect the generated archive with the existing tar command or an equivalent read-only archive command to confirm the packaged README retains the relative demo image path.

Delete the exact generated `shift6foribmi-local.vsix` after inspection.

**Verify**:

```powershell
npm run typecheck
npm run test:rules
npm run test:extension
npx @vscode/vsce package --no-rewrite-relative-links --out shift6foribmi-local.vsix
```

All commands exit 0 and the package succeeds.

## Test plan

- Compile against the exact VS Code 1.85.0 type definitions.
- Run extension-host tests on VS Code 1.85.0.
- Run extension-host tests on stable VS Code.
- Re-run rule tests and package creation.
- Verify the README image path survives packaging.

## Done criteria

- [ ] Deprecated `vsce` is absent.
- [ ] `@vscode/vsce` is the packaging dependency.
- [ ] `@types/vscode` is exactly `1.85.0`.
- [ ] `npm audit --audit-level=high` reports zero high/moderate vulnerabilities.
- [ ] Runtime audit reports zero vulnerabilities.
- [ ] Extension tests pass on VS Code 1.85.0 and stable.
- [ ] Typecheck, rule tests, and VSIX packaging pass.
- [ ] Obsolete packaging commands are removed from docs.
- [ ] No generated VSIX remains.
- [ ] No files outside the in-scope list are modified.
- [ ] The status row in `plans/README.md` is updated.

## STOP conditions

Stop and report if:

- The 1.85 type definitions reject code that currently depends on a newer API.
- `@vscode/vsce` has unresolved high/moderate audit findings after its supported non-forced updates.
- A safe migration requires a major Node.js version that the repository has not declared or CI cannot run.
- Resolving audit debt requires `npm audit fix --force`, undocumented overrides, or suppressing the audit.

## Maintenance notes

- Keep the `@types/vscode` major/minor aligned with `engines.vscode`.
- Treat the lockfile audit as part of release review because VSIX packaging dependencies are not runtime dependencies but execute trusted release tooling.
- When raising the minimum VS Code version, update the engine, exact typings, and minimum extension-host test together.


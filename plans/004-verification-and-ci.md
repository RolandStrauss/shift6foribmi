# Plan 004: Add a unified verification gate and CI workflow

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If a STOP condition occurs, stop and report instead of improvising. When done, update this plan's row in `plans/README.md`.
>
> **Drift check (run first)**: `git diff --stat 0f1c08c..HEAD -- package.json package-lock.json .github/workflows scripts/pre-commit-check.js docs/DEVELOPMENT.md docs/TESTING.md`
> If any in-scope file changed, compare the live files with the excerpts below. Any mismatch is a STOP condition.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: `plans/001-regression-verification-baseline.md`, `plans/002-tokenizer-correctness.md`, `plans/003-dependency-and-vscode-baseline.md`
- **Category**: dx
- **Planned at**: commit `0f1c08c`, 2026-12-03

## Why this matters

The repository exposes separate typecheck and rule-test scripts but has no CI workflow. Extension-host tests added by earlier plans would otherwise remain easy to skip.

A single command gives local contributors and CI one authoritative verification path.

## Current state

- `package.json` defines `compile`, `typecheck`, and `test:rules`.
- Plans 001–003 add `test:extension` and minimum/stable VS Code extension-host support.
- `scripts/pre-commit-check.js` intentionally runs only `npm run --silent typecheck`; keep that fast guard unchanged.
- `.github/` contains issue templates but no workflow.
- `docs/DEVELOPMENT.md` and `docs/TESTING.md` list commands separately.

## Commands you will need

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Install locked dependencies | `npm ci` | exit 0 |
| Unified verification | `npm run verify` | all component commands exit 0 |
| Typecheck | `npm run typecheck` | exit 0 |
| Rule tests | `npm run test:rules` | `Rule tests passed.` |
| Extension-host tests | `npm run test:extension` | all tests pass |

## Scope

**In scope**:

- `package.json`
- `.github/workflows/ci.yml`
- `docs/DEVELOPMENT.md`
- `docs/TESTING.md`

**Out of scope**:

- `scripts/pre-commit-check.js`; it remains the fast typecheck-only local hook.
- Release, publishing, marketplace credentials, and deployment workflows.
- Branch protection configuration; this plan cannot create a remote repository setting.
- Package dependency changes; plan 003 owns those.

## Git workflow

- Branch: `advisor/004-verification-ci`
- Use a commit such as `Add formatter verification CI`.
- Do not change remote branch protection, push, or open a pull request unless the operator explicitly asks.

## Steps

### Step 1: Add the unified local command

Add a package script:

```json
"verify": "npm run typecheck && npm run test:rules && npm run test:extension"
```

Keep `test:rules` and `test:extension` independently runnable. Do not remove `compile`.

**Verify**: `npm run verify` → exit 0 and includes all three phases.

### Step 2: Add pull-request and push CI

Create `.github/workflows/ci.yml`.

The workflow must:

1. trigger on `push` and `pull_request`;
2. run on Ubuntu;
3. check out the repository;
4. set up Node.js 20 or the minimum Node version required by the final `@vscode/vsce` package, whichever is higher;
5. enable npm cache;
6. run `npm ci`;
7. run `npm run verify` under `xvfb-run -a`.

Do not add a publish step, release credentials, or broad write permissions. Set repository token permissions to read-only if the workflow declares permissions.

**Verify**: parse/read the YAML and confirm each listed step exists exactly once. Do not rely on visual indentation judgment.

### Step 3: Cover the minimum VS Code version in CI

Use the `VSCODE_VERSION` support added by plan 003.

Run the extension-host portion on:

- `1.85.0`;
- `stable`.

Keep typecheck and rule tests from running redundantly for each editor version. A clear pattern is:

1. one shared `npm ci`;
2. one typecheck step;
3. one rule-test step;
4. a matrix or two explicit extension-host steps for both VS Code versions.

If this conflicts with the unified command, allow `verify` to cover stable locally while CI explicitly runs the minimum version as an extra test.

**Verify**: the workflow names both versions and invokes the same extension-host test command with the corresponding environment value.

### Step 4: Add the audit gate

Add a read-only audit step after `npm ci`:

```powershell
npm audit --audit-level=high
```

Do not add `npm audit fix` to CI because CI must never rewrite the manifest or lockfile.

If plan 003 intentionally leaves a moderate advisory, revise only to the approved policy documented in that plan. Default remains high and moderate failure.

**Verify**: the workflow contains a non-mutating `npm audit --audit-level=high`.

### Step 5: Update developer commands

In `docs/DEVELOPMENT.md` and `docs/TESTING.md`, document:

```powershell
npm ci
npm run verify
```

as the complete local verification command. Keep focused commands documented for rapid iteration.

Do not document CI as a prerequisite for local work.

**Verify**: both docs mention `npm run verify`; the optional pre-commit section still describes typecheck-only behavior.

### Step 6: Run local verification

Run `npm run verify` after all prior steps.

**Verify**: exit 0 with typecheck, rule tests, stable extension-host tests, and no hidden failures.

## Test plan

- Local `npm run verify`.
- CI YAML syntax review with an available YAML parser if one is installed.
- Confirm minimum and stable VS Code invocations are distinct.
- Confirm audit runs without fixing dependencies.

## Done criteria

- [ ] `npm run verify` runs typecheck, rule tests, and extension-host tests.
- [ ] `.github/workflows/ci.yml` triggers on push and pull request.
- [ ] CI installs from the lockfile.
- [ ] CI tests VS Code 1.85.0 and stable.
- [ ] CI runs `npm audit --audit-level=high` read-only.
- [ ] Documentation names the unified command.
- [ ] The typecheck-only pre-commit guard remains unchanged.
- [ ] `npm run verify` exits 0.
- [ ] No release or write-capability steps were added.
- [ ] The status row in `plans/README.md` is updated.

## STOP conditions

Stop and report if:

- Extension-host tests cannot run headlessly on the planned Node/VS Code combination.
- CI needs credentials, elevated repository permissions, or a self-hosted runner.
- The final package tooling requires a Node major version incompatible with supported developer environments.
- A workflow parser reports invalid YAML.

## Maintenance notes

- Keep `verify` aligned whenever a new test layer is added.
- Add release workflows separately; this workflow is intentionally verification-only.
- If branch protection is enabled, require this workflow after its job name is stable.


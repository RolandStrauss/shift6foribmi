# Plan 006: Spike a golden-file formatter regression corpus

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If a STOP condition occurs, stop and report instead of improvising. This is a bounded spike: establish a maintainable proof of concept and recommendation, not a migration of all 164 existing cases. When done, update this plan's row in `plans/README.md`.
>
> **Drift check (run first)**: `git diff --stat 0f1c08c..HEAD -- package.json package-lock.json tsconfig.json .gitignore src/scripts/rule-tests.ts src/scripts/rule-tests/fixtures docs/exec-sql-scope.md docs/TESTING.md`
> If any in-scope file changed, compare the live harness and scope matrix before proceeding. Any mismatch is a STOP condition.

## Status

- **Priority**: P2
- **Effort**: M–L
- **Risk**: MED
- **Depends on**: `plans/001-regression-verification-baseline.md`, `plans/005-exec-sql-support-contract.md`
- **Category**: direction
- **Planned at**: commit `0f1c08c`, 2026-12-03

## Why this matters

The current suite stores expected formatting as selected substrings in TypeScript. It catches narrow rules but gives reviewers weak visibility into complete output drift.

The testing guide already proposes golden-file snapshots. A small, dependency-free corpus can test the idea before converting many cases.

## Current state

- `src/scripts/rule-tests.ts` compiles and runs `Case` objects from `src/scripts/rule-tests/cases/`.
- Plan 001 adds optional `expectedOutput` support for exact strings.
- `.gitignore` ignores `*.rpgle` and `*.sqlrpgle`, so standard source fixtures with those extensions will be untracked.
- `docs/TESTING.md` explicitly names future golden-file tests for sample inputs/outputs.
- Plan 005 classifies which Exec SQL variants are implemented and exact-tested.
- TypeScript uses strict CommonJS and ES2020.

## Commands you will need

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Install if `@types/node` is missing | `npm install --save-dev @types/node` | exit 0 |
| Rule tests | `npm run test:rules` | `Rule tests passed.` |
| Typecheck | `npm run typecheck` | exit 0, no diagnostics |
| Dependency audit | `npm audit --audit-level=high` | no new high/moderate finding |

## Scope

**In scope**:

- `src/scripts/rule-tests.ts`
- `src/scripts/rule-tests/fixtures/**`
- `src/scripts/rule-tests/types.ts` if a fixture type is needed
- `docs/TESTING.md`
- `package.json`
- `package-lock.json` only if a direct `@types/node` dependency is required
- `plans/README.md` status update

**Out of scope**:

- Migrating all existing `Case` modules.
- Changing formatter behavior to make a new fixture pass.
- Adding a third-party snapshot/golden framework.
- Tracking files with extensions ignored by `.gitignore`.
- Converting docs or public samples into fixtures automatically.

## Git workflow

- Branch: `advisor/006-golden-file-spike`
- Use a commit such as `Add golden formatter fixture spike`.
- Do not push or open a pull request unless the operator explicitly asks.

## Steps

### Step 1: Define a small fixture contract

Use this structure:

```text
src/scripts/rule-tests/fixtures/
  <kebab-case-name>/
    input.txt
    expected.txt
    config.json       # optional
```

Use `.txt` because the repository's `.gitignore` excludes RPGLE source extensions.

Define:

- `input.txt` as raw source;
- `expected.txt` as complete formatted output;
- `config.json` as an optional subset of `Shift6ConfigInput`;
- LF line endings in all fixtures;
- no trailing unrelated spaces.

Document the contract in `docs/TESTING.md`.

**Verify**: all fixture file names use the defined pattern and are not ignored by `git check-ignore`.

### Step 2: Add dependency-free fixture loading

In `src/scripts/rule-tests.ts`, load fixture directories with Node standard-library file APIs.

For each fixture:

1. read `input.txt`;
2. parse optional `config.json` as `Shift6ConfigInput`;
3. run the existing formatter pipeline;
4. compare the complete result with `expected.txt`.

Report the fixture name and first differing line on failure.

Do not add a snapshot library. If TypeScript lacks direct Node type definitions, install `@types/node` as a development dependency and do not weaken `strict`.

**Verify**: `npm run typecheck` → exit 0.

### Step 3: Seed six representative fixtures

Use evidence from plans 001, 002, and 005 to select six fixtures:

1. inline statement splitting and nested indentation;
2. comment alignment before block content;
3. dropped/duplicate empty-string declaration restoration;
4. double-quoted SQL identifier containing `//`;
5. one exact-tested SQL construct from plan 005;
6. one malformed or partial construct that preserves all input tokens.

Every `expected.txt` must be manually reviewed against formatter intent. Do not generate it once and accept it blindly.

Prefer fixtures that demonstrate token preservation, not cosmetic whitespace alone.

**Verify**: `npm run test:rules` → `Rule tests passed.` and the suite reports six fixture cases.

### Step 4: Prove fixtures catch real drift

Temporarily make one harmless one-character change to an `expected.txt` file.

Run `npm run test:rules` and confirm the failure names:

- the fixture;
- the line number;
- expected text;
- actual text.

Restore the expected file before proceeding. Do not leave the deliberate failure in the branch.

**Verify**: first run fails as designed; restored run ends with `Rule tests passed.`

### Step 5: Record a conversion recommendation

Add a short "Golden fixtures" section to `docs/TESTING.md` describing:

- when to use a fixture instead of a TypeScript `Case`;
- how reviewers update expected files;
- why the spike did not migrate all 164 cases;
- the next recommended conversion order: token-preservation, SQL, continuation, and configuration cases.

Do not claim the existing suite is fully migrated.

**Verify**: the section includes usage, review, scope limit, and conversion order.

### Step 6: Verify the spike

Run:

```powershell
npm run typecheck
npm run test:rules
npm audit --audit-level=high
git status --short
```

Expected:

- typecheck and tests pass;
- audit introduces no new high/moderate finding;
- only in-scope files are modified;
- all six fixture input/output pairs are tracked.

## Test plan

- Six complete formatter outputs.
- A fixture with optional configuration.
- Readable first-difference diagnostics.
- Proof that one-character drift fails.
- No snapshot dependency added.

## Done criteria

- [ ] A documented fixture convention exists.
- [ ] Six complete input/output fixture pairs exist.
- [ ] Fixtures use tracked `.txt` extensions.
- [ ] The existing rule runner discovers and executes fixtures automatically.
- [ ] Failure output identifies fixture, line, expected, and actual.
- [ ] One deliberate drift was proved to fail and then restored.
- [ ] `npm run typecheck` exits 0.
- [ ] `npm run test:rules` exits 0.
- [ ] Dependency audit does not regress.
- [ ] All existing TypeScript cases still run.
- [ ] No files outside the in-scope list are modified.
- [ ] The status row in `plans/README.md` is updated.

## STOP conditions

Stop and report if:

- Loading fixtures requires a runtime dependency or major test-runner rewrite.
- A fixture expectation reveals current token loss instead of representing an intended contract.
- The repository cannot track a proposed fixture path under ignore rules.
- The six-fixture spike needs formatter behavior changes; log those as separate findings rather than changing behavior in this spike.

## Maintenance notes

- Prefer fixtures when the user-visible complete output matters.
- Keep small TypeScript cases for narrow helper-level assertions.
- Do not update expected files mechanically; review each changed line for token preservation.
- Revisit full migration only after the spike has shown acceptable review noise and runtime cost.

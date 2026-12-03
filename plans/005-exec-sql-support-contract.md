# Plan 005: Define the Exec SQL support contract

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If a STOP condition occurs, stop and report instead of improvising. When done, update this plan's row in `plans/README.md`.
>
> **Drift check (run first)**: `git diff --stat 0f1c08c..HEAD -- docs/exec-sql-scope.md docs/TESTING.md README.md src/format/preprocess/exec-sql src/scripts/rule-tests/cases`
> If any in-scope file changed, compare the live matrix evidence before proceeding. Any mismatch is a STOP condition.

## Status

- **Priority**: P2
- **Effort**: S–M
- **Risk**: LOW
- **Depends on**: none
- **Category**: direction
- **Planned at**: commit `0f1c08c`, 2026-12-03

## Why this matters

The project publicly claims structured Exec SQL formatting and documents a broad "full statement coverage target." Users cannot tell which statements are implemented, regression-tested, partially formatted, or target-only.

A support matrix converts that roadmap into an honest product contract and gives future changes a clear test target.

## Current state

- `docs/exec-sql-scope.md` says it defines the full statement coverage target.
- The document lists DML, DDL, cursor, diagnostics, transactions, dynamic SQL, connection, precompile, combinators, DB2 i clauses, expressions, and functions.
- `src/format/preprocess/exec-sql/formatters/index.ts` dispatches supported statement classes.
- Specialized formatter modules exist for SELECT, DML, CTEs, cursor statements, DDL, values, merge, prepare, and miscellaneous SQL.
- `src/scripts/rule-tests/cases/` contains many `exec-sql-*.ts` cases, but the scope document does not say which scope entries each case protects.
- `docs/TESTING.md` says SQL coverage is tracked with matching rule-test cases; the evidence is not linked or machine-readable.

## Commands you will need

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Typecheck | `npm run typecheck` | exit 0 |
| Rule tests | `npm run test:rules` | `Rule tests passed.` |
| Verify test files for a term | `Get-ChildItem ... | Select-String <term>` | matching cases are listed; no error |

No formatter behavior change is expected.

## Scope

**In scope**:

- `docs/exec-sql-scope.md`
- `docs/TESTING.md`
- `README.md`
- `README.de.md` only if it contains the same Exec SQL claim that needs synchronized qualification
- Read-only inspection of `src/format/preprocess/exec-sql/**`
- Read-only inspection of `src/scripts/rule-tests/cases/exec-sql-*.ts`

**Out of scope**:

- Adding or changing SQL formatting behavior.
- Promising compiler-valid output for statements that have not been validated.
- Turning every target-only item into an implementation task.
- Creating a machine-generated dashboard unless the repository already adopts such tooling.

## Git workflow

- Branch: `advisor/005-exec-sql-contract`
- Use a docs commit such as `Document Exec SQL support levels`.
- Do not push or open a pull request unless the operator explicitly asks.

## Steps

### Step 1: Define unambiguous support levels

At the top of `docs/exec-sql-scope.md`, define:

- **Implemented**: a dispatcher and formatter path handles the statement shape.
- **Regression-tested**: at least one rule case asserts behavior for the statement.
- **Exact-tested**: a case compares complete formatter output.
- **Partial**: only documented variants are handled.
- **Target-only**: listed scope with no confirmed formatter/test path.

Do not use "supported" as a substitute for these levels.

**Verify**: all five definitions appear once and are phrased as factual repository states.

### Step 2: Inventory formatter dispatch and test evidence

Read every module under `src/format/preprocess/exec-sql/formatters/` and every `exec-sql-*.ts` rule case.

Build a matrix row for each major item currently in `docs/exec-sql-scope.md`. Each row must include:

- statement/category;
- implementation status;
- regression-test status;
- exact-test status;
- one formatter file;
- one representative test file, or `none found`.

Do not infer implementation from the same keyword appearing incidentally in a helper. Trace from `formatters/index.ts` dispatch to the actual module.

**Verify**: every heading/item from the original scope appears in the matrix exactly once.

### Step 3: Record known limits rather than broad guarantees

For partial and target-only rows, add one short limitation:

- missing statement variant;
- generic fallback only;
- no exact output test;
- no formatter branch.

Keep limitations evidence-based. Do not turn this task into a bug hunt or speculative compiler-compatibility claim.

**Verify**: every `Partial` and `Target-only` row has a non-empty limitation.

### Step 4: Link the public feature claim

In `README.md` and `README.de.md`, qualify the Exec SQL feature with a link to `docs/exec-sql-scope.md`.

If only one language version currently carries the feature claim, update only that file.

Suggested meaning, not exact wording: structured formatting is available for the statement/variant matrix, while target-only rows are not claims of support.

**Verify**: each README Exec SQL section links to the scope matrix and does not claim universal SQL coverage.

### Step 5: Reconcile the testing guide

Update `docs/TESTING.md` to say:

- how to find representative rule cases;
- that exact-tested rows are complete-output assertions;
- that changing an implementation status requires updating the matrix and tests in the same change.

**Verify**: `docs/TESTING.md` names the support matrix and the exact-test distinction.

### Step 6: Run documentation-safe verification

Run typecheck and rule tests to ensure no documentation edit accidentally altered executable files.

**Verify**: `npm run typecheck` and `npm run test:rules` exit 0.

## Test plan

This is a direction/documentation plan; no new formatter behavior is expected.

- Inventory completeness: every original scope item has a row.
- Evidence traceability: every Implemented row names a formatter module.
- Test traceability: every Regression-tested row names a case.
- Claim alignment: README no longer implies unsupported universal coverage.

## Done criteria

- [ ] `docs/exec-sql-scope.md` defines all support levels.
- [ ] Every original scope item has one matrix row.
- [ ] Implemented rows identify a formatter path.
- [ ] Tested rows identify a rule case.
- [ ] Partial and target-only rows state a concrete limit.
- [ ] README claims link to the matrix.
- [ ] `docs/TESTING.md` explains the evidence requirements.
- [ ] Typecheck and rule tests pass.
- [ ] No executable formatter behavior changed.
- [ ] The status row in `plans/README.md` is updated.

## STOP conditions

Stop and report if:

- An original scope item cannot be mapped to either a formatter path or target-only status after reading dispatch and tests.
- A README or test claim is contradicted by code and the contradiction cannot be stated from repository evidence alone.
- Completing the matrix reveals that a formatter claim requires IBM i/compiler validation unavailable in this environment; mark it unverified rather than guessing.

## Maintenance notes

- Update the matrix whenever an Exec SQL formatter or test is added.
- Treat target-only as roadmap language, not a shipped guarantee.
- Exact-tested rows offer the best seed candidates for plan 006's golden fixtures.


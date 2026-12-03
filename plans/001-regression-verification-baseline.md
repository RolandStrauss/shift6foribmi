# Plan 001: Establish exact-output and extension-host regression coverage

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If a STOP condition occurs, stop and report instead of improvising. When done, update this plan's row in `plans/README.md`.
>
> **Drift check (run first)**: `git diff --stat 0f1c08c..HEAD -- src/scripts/rule-tests.ts src/scripts/rule-tests/types.ts src/scripts/rule-tests/cases package.json package-lock.json src/extension.ts src/test .vscode-test.mjs docs/DEVELOPMENT.md docs/TESTING.md`
> If any in-scope file changed, compare the live code with the excerpts below. Any mismatch is a STOP condition.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: LOW
- **Depends on**: none
- **Category**: tests
- **Planned at**: commit `0f1c08c`, 2026-12-03

## Why this matters

The rule suite currently checks selected substrings. It can pass when the formatter drops, duplicates, or reorders unrelated tokens in the same document.

The extension provider also has no test for registration, full-document replacement, or returning no edit for an unchanged document. This baseline must exist before tokenizer or dependency changes land.

## Current state

- `src/scripts/rule-tests.ts` runs every `Case` through `preprocessDocument`, `formatCore`, and `postProcessBlankLines`.
- Its assertions are substring-only:

```ts
function assertIncludes(name: string, output: string, expected: string): void {
  if (!output.includes(expected)) {
    throw new Error(`Case "${name}" expected to include "${expected}"`);
  }
}
```

- `src/scripts/rule-tests/types.ts` defines:

```ts
export interface Case {
  name: string;
  input: string;
  mustInclude: string[];
  mustExclude?: string[];
  config?: Shift6ConfigInput;
}
```

- There are about 164 test case files under `src/scripts/rule-tests/cases/`.
- `src/extension.ts:8-27` formats the whole document through a VS Code provider and returns one replacement edit or no edit.
- `package.json` exposes `test:rules` as `npm run compile && node out/scripts/rule-tests.js`.
- TypeScript uses strict mode, CommonJS modules, and ES2020. Existing tests use small custom assertion functions rather than a test framework.

## Commands you will need

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Install locked dependencies | `npm ci` | exit 0 |
| Typecheck | `npm run typecheck` | exit 0, no diagnostics |
| Rule tests | `npm run test:rules` | output ends with `Rule tests passed.` |
| Extension-host tests | `npm run test:extension` | all extension-host tests pass |

`npm ci` may mutate `node_modules`, which is ignored. Do not alter source dependencies manually beyond the package manager commands described here.

## Scope

**In scope**:

- `package.json`
- `package-lock.json`
- `.vscode-test.mjs`
- `src/scripts/rule-tests.ts`
- `src/scripts/rule-tests/types.ts`
- `src/scripts/rule-tests/cases/inline-statement-split.ts`
- `src/scripts/rule-tests/cases/comment-indent-following.ts`
- `src/scripts/rule-tests/cases/exec-sql-xmltable-namespaces.ts`
- `src/test/suite/index.ts`
- `src/test/suite/extension.test.ts`
- `src/test/runTest.ts` only if the selected official VS Code test runner requires it
- `docs/DEVELOPMENT.md`
- `docs/TESTING.md`

**Out of scope**:

- Formatter behavior outside test assertions and provider export exposure required by the extension test.
- Converting the whole test suite to exact output; plan 006 owns the broader golden-file direction.
- Any dependency remediation beyond adding the extension-host test tooling.
- CI workflow creation; plan 004 owns CI.
- Packaging dependency upgrades; plan 003 owns those.

## Git workflow

- Branch: `advisor/001-regression-verification-baseline`
- Follow the repository's imperative commit style, for example `Fix exec sql formatting regressions`.
- Do not push or open a pull request unless the operator explicitly asks.

## Steps

### Step 1: Add exact-output support to rule cases

In `src/scripts/rule-tests/types.ts`, add an optional `expectedOutput?: string` property.

In `src/scripts/rule-tests.ts`, add an equality assertion that compares the complete output to `expectedOutput` when present. Preserve the current `mustInclude` and `mustExclude` assertions so existing cases remain valid.

Do not replace substring assertions for all existing cases.

**Verify**: `npm run typecheck` → exit 0.

### Step 2: Convert representative stable cases to exact output

Add `expectedOutput` to these three cases:

- `inline-statement-split.ts`
- `comment-indent-following.ts`
- `exec-sql-xmltable-namespaces.ts`

The expected output must be derived from the documented formatter contract:

- `**free` remains in column 1.
- Default base indentation is six spaces.
- Inline statements become separate lines.
- `if` content receives the configured two-space block indent.
- SQL text and double-quoted identifiers are preserved.

Run the formatter once while authoring the expectation, then review every changed line manually. Do not encode unexpected token loss as an expected result.

The first case's exact output must contain:

```text
      a = 1;
      b = 2;
      if a = 1;
        b = 3;
      endif;
```

**Verify**: `npm run test:rules` → `Rule tests passed.`

### Step 3: Add the official extension-host test harness

Use the official `@vscode/test-cli` package. Add it as a development dependency through npm, not by hand-editing the manifest or lockfile:

```powershell
npm install --save-dev @vscode/test-cli
```

Create `.vscode-test.mjs` at the repository root. Configure:

- the compiled extension under test from this repository;
- the `src/test/suite/index.ts` entry point;
- a headless-compatible VS Code test version;
- no network-dependent test fixtures.

If the installed package's documented configuration shape differs from the public examples, stop and report the mismatch rather than guessing.

Add:

```json
"test:extension": "vscode-test"
```

to `package.json`.

**Verify**: `npm run typecheck` → exit 0.

### Step 4: Test the registered formatter end to end

Create `src/test/suite/extension.test.ts`.

Exercise VS Code's registered formatting provider, not a copied formatter call:

1. Open an untitled `rpgle` document containing `**FREE\na=1; b=2;`.
2. Invoke `vscode.executeFormatDocumentProvider` for that document.
3. Assert exactly one edit is returned.
4. Apply the edit to a test-side copy and assert the result equals the exact expected formatting.
5. Open a correctly formatted document and assert the provider returns zero edits.

Create the suite bootstrap required by the installed official test runner. Match strict TypeScript conventions and avoid `any`.

**Verify**: `npm run test:extension` → all tests pass, including the two formatter cases.

### Step 5: Reconcile development and testing documentation

Update `docs/DEVELOPMENT.md` and `docs/TESTING.md`:

- name `npm run test:extension` as the extension-host verification command;
- explain that `expectedOutput` compares complete formatted text while `mustInclude` and `mustExclude` remain focused checks;
- state that registered-provider tests run headlessly through `@vscode/test-cli`;
- remove or clarify any statement that extension behavior is manual-only;
- keep focused `typecheck` and `test:rules` commands for fast iteration.

Do not duplicate the full setup procedure across both files. Put project commands and debugging flow in `docs/DEVELOPMENT.md`; put test layers and assertion guidance in `docs/TESTING.md`.

**Verify**: Search both files for `test:extension`, `expectedOutput`, and stale manual-only language. All three new concepts appear where intended, and no contradictory manual-only claim remains.

### Step 6: Verify the combined baseline

Run typecheck, rule tests, and extension-host tests.

**Verify**:

```powershell
npm run typecheck
npm run test:rules
npm run test:extension
```

All commands exit 0. The rule suite ends with `Rule tests passed.`

## Test plan

- Exact complete output for statement splitting.
- Exact complete output for comment indentation.
- Exact complete output for embedded SQL containing a double-quoted identifier.
- Extension-host registration and formatting.
- No-op behavior for already formatted text.

Use the existing `Case` modules as the exact-output pattern and the official VS Code runner as the integration pattern.

## Done criteria

- [ ] `Case` supports optional exact output without removing current substring checks.
- [ ] At least three current cases compare complete output.
- [ ] `npm run test:extension` runs without manual editor actions.
- [ ] The extension-host test uses the registered provider.
- [ ] `npm run typecheck` exits 0.
- [ ] `npm run test:rules` exits 0.
- [ ] `npm run test:extension` exits 0.
- [ ] Development and testing docs describe exact-output and extension-host verification without duplicate procedures.
- [ ] No files outside the in-scope list are modified.
- [ ] The status row in `plans/README.md` is updated.

## STOP conditions

Stop and report if:

- An exact expected output differs because the current formatter clearly loses a token; do not bless that output.
- The official test runner requires a dependency or project shape not described by its installed package documentation.
- Testing the registered provider requires exporting internal formatter functions or changing runtime behavior beyond test visibility.
- Any verification command fails twice after a reasonable, scoped fix.

## Maintenance notes

- Use `expectedOutput` for regressions where token preservation or order matters.
- Keep substring cases for focused rule checks where unrelated layout is intentionally flexible.
- Future extension activation or language-selector changes should update the extension-host test.
- Keep test infrastructure dependency-free beyond the official VS Code test runner; a custom test framework is not justified.


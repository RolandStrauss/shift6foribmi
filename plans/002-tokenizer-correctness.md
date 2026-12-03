# Plan 002: Fix quote and numeric token classification

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If a STOP condition occurs, stop and report instead of improvising. When done, update this plan's row in `plans/README.md`.
>
> **Drift check (run first)**: `git diff --stat 0f1c08c..HEAD -- src/format/tokenize src/format/context src/format/rules/runner.ts src/scripts/rule-tests.ts src/scripts/rule-tests/cases`
> If an in-scope file changed, compare the live code with the excerpts below. Any mismatch is a STOP condition.

## Status

- **Priority**: P1
- **Effort**: S–M
- **Risk**: MED
- **Depends on**: `plans/001-regression-verification-baseline.md`
- **Category**: bug
- **Planned at**: commit `0f1c08c`, 2026-12-03

## Why this matters

The tokenizer controls comment boundaries, keywords, statement endings, and continuation context. Two classification defects can produce incorrect indentation and structural context.

A valid double-quoted SQL identifier containing `//` is treated as starting an RPG comment. Numeric-leading tokens also enter the word path because digits are accepted by `WORD_CHARS`, making the `number` branch unreachable.

## Current state

- `src/format/tokenize/tokenize-line.ts` currently recognizes comments before strings and recognizes only single-quoted strings:

```ts
if (ch === '/' && line[i + 1] === '/') {
  commentIndex = i;
  pushToken('comment', i, line.length);
  break;
}

if (ch === "'") {
```

- The same file defines `WORD_CHARS = /[A-Za-z0-9_#$@-]/` and checks that pattern before `NUMBER_CHARS`.
- `src/format/context/line-info.ts` trusts `commentIndex` and builds `upperNoComment` from the source before that index.
- `src/format/context/line-flags.ts` uses word tokens to identify the leading keyword and punctuation tokens to decide whether a statement ended with `;`.
- The shared scanner in `src/format/utils/string-scan/scan.ts` already treats both `'` and `"` as quote delimiters and supports doubled quote escapes. Match that convention.

## Commands you will need

| Purpose | Command | Expected on success |
|---------|---------|---------------------|
| Typecheck | `npm run typecheck` | exit 0, no diagnostics |
| Rule tests | `npm run test:rules` | `Rule tests passed.` |
| Extension-host tests | `npm run test:extension` | all tests pass |

## Scope

**In scope**:

- `src/format/tokenize/tokenize-line.ts`
- `src/scripts/rule-tests.ts`
- `src/scripts/rule-tests/cases/` for tokenizer regression cases

**Out of scope**:

- SQL formatter behavior unrelated to preserving double-quoted identifiers.
- General RPG grammar expansion.
- Operator normalization, indentation algorithms, or continuation wrapping beyond effects proven by tokenizer tests.
- Changes to the shared scanner in `src/format/utils/string-scan/scan.ts` unless the STOP condition is reached.

## Git workflow

- Branch: `advisor/002-tokenizer-correctness`
- Prefer a commit such as `Fix tokenizer quote and number handling`.
- Do not push or open a pull request unless the operator explicitly asks.

## Steps

### Step 1: Add failing tokenizer assertions

Add direct tests in `src/scripts/rule-tests.ts` using the public tokenizer export from `src/format/tokenize/index.ts`.

Test:

1. `exec sql select "a//b" as "quoted//name" from t;` has:
   - `commentIndex === null`;
   - one string token for each complete double-quoted identifier;
   - a punctuation token for the final `;`.
2. `if count = 12;` emits `12` as a token with `type === 'number'`.
3. `if item12 = -3.5;` preserves:
   - `item12` as a word;
   - `-` as an operator;
   - numeric content in number tokens;
   - no accidental split of the identifier.
4. Doubled quotes in a double-quoted identifier do not terminate the identifier early.

Use explicit equality assertions. Do not add a new test framework.

**Verify**: `npm run test:rules` fails specifically on the double-quote and numeric assertions at this point.

### Step 2: Make string scanning precede comment recognition

In `src/format/tokenize/tokenize-line.ts`, scan both quote delimiters, matching the existing shared-scanner convention:

- recognize `'` and `"`;
- treat doubled delimiters as escaped content;
- consume the complete quoted segment;
- emit one `string` token;
- only test for `//` after confirming the current position is outside a quoted segment.

Keep the existing token positions (`start`, `end`) source-accurate.

Do not rewrite or normalize the quoted content.

**Verify**: `npm run test:rules` still fails only on numeric-token assertions; quote assertions pass.

### Step 3: Fix numeric token detection without splitting identifiers

Define the numeric-start rule explicitly:

- a digit starts a numeric token;
- a leading letter, `_`, `$`, `#`, `@`, or `%` follows the existing word/built-in behavior;
- digits and decimal separators remain valid inside a number token;
- digits inside a word remain part of that word;
- preserve the existing treatment of `-` as an operator.

Refactor the character predicates so the word branch cannot consume a token that starts with a digit.

Do not add scientific notation or RPG grammar outside the currently supported numeric literals unless an existing rule requires it.

**Verify**: `npm run test:rules` → `Rule tests passed.`

### Step 4: Add an end-to-end SQL preservation case

Add one rule case under `src/scripts/rule-tests/cases/` for multiline embedded SQL containing:

- a double-quoted identifier with `//` in its content;
- an ordinary single-quoted literal;
- a semicolon on the final SQL line.

Use the exact-output support from plan 001. Assert the double-quoted identifier and `//` survive in place and that `end-exec;` remains after the SQL block.

**Verify**: `npm run test:rules` → all rule tests pass.

### Step 5: Run all verification

**Verify**:

```powershell
npm run typecheck
npm run test:rules
npm run test:extension
```

All commands exit 0.

## Test plan

- Double-quoted identifiers containing `//`.
- Doubled delimiter escaping inside double quotes.
- Digits at token start.
- Digits inside identifiers.
- Signed decimal numeric content.
- Full embedded SQL output preservation.

## Done criteria

- [ ] Comments are recognized only outside single- and double-quoted segments.
- [ ] `NUMBER_CHARS` is reachable for digit-leading tokens.
- [ ] Alphanumeric identifiers such as `item12` remain words.
- [ ] Exact-output and direct-token tests cover the regression.
- [ ] `npm run typecheck`, `npm run test:rules`, and `npm run test:extension` exit 0.
- [ ] No files outside the in-scope list are modified.
- [ ] The status row in `plans/README.md` is updated.

## STOP conditions

Stop and report if:

- Existing RPG tests show that double quotes are intentionally tokenized differently for a documented language construct.
- Correct numeric classification changes unrelated formatting beyond the tested token/context behavior.
- The fix requires broad SQL grammar changes rather than localized tokenization.
- A verification command fails twice after a scoped correction.

## Maintenance notes

- Keep tokenizer quote rules aligned with `src/format/utils/string-scan/scan.ts`.
- Any new quote syntax or token type must get a direct tokenizer test and at least one formatter-level case.
- Do not make `commentIndex` consumers independently rescan quote syntax; fix the shared tokenizer instead.


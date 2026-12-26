# Agent Instructions Index

Canonical engineering rules for coding agents in sorene. Read the relevant file before changing code.

| File | Scope |
| --- | --- |
| [ui.md](ui.md) | UI, routing entry points, styling, forms, client state |
| [state.md](state.md) | Redux Toolkit store structure, actions/reducers/slices/selectors, persistence |
| [api.md](api.md) | Client HTTP modules, fetch usage, response envelopes, auth cookies |
| [backend.md](backend.md) | Services, repositories, auth, integrations, security, testing, environment |
| [shared-ui-components.md](shared-ui-components.md) | Shared component inventory and creation/modification standards |

Scoped rules next to the code extend this directory: `src/app/AGENTS.md`, `src/backend/AGENTS.md`, `src/frontend/AGENTS.md`, `src/common/AGENTS.md`.

Precedence: nearest `AGENTS.md` → `agents/*.md` → `docs/*.md` → existing code conventions.

Detailed background: `docs/architecture.md`, `docs/tree-structure.md`, `docs/security.md`, `docs/testing.md`, `docs/models.md`.

## Rules for every change

**Code**

- Keep layers strict; fix architectural violations in files you touch.
- Write the least code that solves the task. No speculative options, abstractions or layers.
- Follow existing patterns before inventing new ones.
- No comments that restate the code. Comment only a non-obvious _why_. No commented-out code.
- JSDoc: one line, only where the name doesn't say enough.
- Files stay under 800 lines; split by responsibility before crossing it.
- Don't touch unrelated code: no drive-by refactors, renames or reformatting.
- No new files, dependencies, docs or examples unless the task needs them or you were asked.
- Preserve user-facing behaviour unless a change is necessary and documented.
- Don't suppress TypeScript/lint errors to make a build pass; don't weaken security to make tests pass.
- If a change alters behaviour a doc describes, update the doc in the same change.
- When a requirement is unclear or contradicts the docs, ask instead of inventing.

**Writing (replies, docs, PRs, commits)**

- Short. Lead with the result; no preamble, recap or restating the question.
- Bullets over paragraphs; no headings in short answers.
- Docs say only what the reader needs.
- Never use the em dash character (U+2014) anywhere: code, comments, docs, UI copy, replies, PRs or commits. Use a hyphen, comma, colon or split the sentence.

**Verify**

```bash
yarn typecheck
yarn lint
yarn test
yarn build
```

Report actual results. Do not claim a check passed without running it.

Use `yarn dev` for live reload while iterating. `yarn start` serves the built `.next` output only; run `yarn build` and restart it after changes.

For UI changes, also verify the rendered layout per [ui.md](ui.md) (stacked, wrapped-row or grid control layout, label/helper spacing, no overlap) and update colocated tests when shared component layout classes change.

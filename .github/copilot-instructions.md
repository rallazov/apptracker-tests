<!-- Copilot instructions for AI coding agents working in this repo -->
# AppTracker E2E Tests — Agent Guidance

This project is a small Playwright-based end-to-end test repository focused on the `Today` page of the AppTracker frontend. The goal of this file is to provide focused, actionable guidance so an AI coding agent can be productive immediately.

- **Key idea / architecture:** Tests run against the frontend with network-layer mocking. Tests do not require a real backend because they intercept `GET /auth/status`, `GET /work-items` and `PATCH|DELETE /work-items/{id}` using Playwright's `page.route` and return mocked responses. Helpers live in `tests/helpers.ts` and construct deterministic seed data with `baseWorkItem`, `isoMidnight`, and `mockWorkItemsResponse`.

- **Run / build workflow:**
  - Install deps: `npm install`
  - Install Playwright browsers: `npm run install:browsers`
  - Run tests (pointed at local frontend): `BASE_URL=http://localhost:3000 npm test`
  - Other scripts: `npm run test:headed`, `npm run test:ui` (see `package.json`).

- **Config conventions:**
  - `playwright.config.ts` sets `testDir: './tests'`, `baseURL` from `process.env.BASE_URL` (default `http://localhost:3000`), reporters (`list` + `html`) and retries in CI (`retries: process.env.CI ? 2 : 0`).
  - Tracing, screenshots, and video are enabled selectively (`trace: 'on-first-retry'`, `screenshot: 'only-on-failure'`, `video: 'retain-on-failure'`). Respect these when adding tests.

- **Selectors & UI patterns used by tests (concrete examples):**
  - Column lookup: tests use a heading role lookup and then anchor to a surrounding `.glass-card` container (see `getColumn` in `tests/today.spec.ts`). Prefer using roles + nearest container over brittle class names.
  - Item IDs: tests reference items by `#today-item-<ITEM_ID>` (e.g. `#today-item-WI_1`) — keep this pattern if adding custom test fixtures.
  - Test IDs: the Done button action uses `data-testid='TODAY_ACTION_DONE'`. Use `getByTestId` where available.

- **Network mocking patterns to follow (from `tests/helpers.ts`):**
  - Use `page.route('**/work-items**', ...)` to handle list endpoints and `page.route('**/work-items/*', ...)` for single-item actions.
  - For unhandled routes always call `route.fallback()` to allow real network traffic if intended.
  - For list endpoints, return the full `mockWorkItemsResponse(items)` shape: `{ items, total, page, size }`.

- **Test data helpers:**
  - Use `baseWorkItem(overrides)` to create consistent items; it fills timestamps and common fields.
  - Use `isoMidnight(daysFromToday)` to produce stable date strings for due-date-related buckets.

- **Files and docs to read when editing or extending tests:**
  - `tests/helpers.ts` — primary place to construct mocked data and route handlers.
  - `tests/today.spec.ts` — canonical example of how tests structure mocks, page navigation, and assertions.
  - `playwright.config.ts` — global timeouts, reporters, and `use` defaults.
  - `docs/TODAY_TEST_CASES.txt` and `docs/PAGES_TEST_MATRIX.txt` — test case ideas and mapping matrix.

- **Project-specific conventions & tips:**
  - Tests aim to be resilient to backend changes by mocking at the browser network layer — prefer adding or updating `page.route` mocks rather than stubbing internal application APIs.
  - Keyboard interactions are tested (e.g., `page.keyboard.press('j')` + `Enter` opens the drawer). Keep keyboard-focused flows in the test suite.
  - Prefer role and test-id based lookups (`getByRole`, `getByTestId`) over brittle CSS selectors.

- **When adding new tests or helpers:**
  - Copy the mocking pattern in `helpers.ts` (seed map + `route.fulfill` + `route.fallback`).
  - Add small, focused assertions similar to those in `today.spec.ts` (visibility of items, counts, text presence).
  - Keep tests deterministic by using `baseWorkItem` and `isoMidnight` for dates.

- **Common pitfalls to avoid:**
  - Do not assume backend state — tests rely on mocks. If you need to test integration with a real backend, add explicit instructions and do not modify existing mock routes by default.
  - Avoid relying on non-unique class names; follow the `getColumn` pattern when locating columns.

If anything in this file is unclear or you want more examples (for example, a new test template or a mock helper for a new endpoint), tell me which area to expand and I will iterate.

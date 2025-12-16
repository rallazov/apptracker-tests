APPTRACKER E2E TESTS (Playwright)

What this is
- A small, separate test repo focused on end-to-end UX regression tests.
- It is designed to work even while your backend is changing: tests mock the /work-items API at the browser-network layer.

Why Playwright (instead of Selenium)
- Much more reliable for modern React apps (auto-waiting, better selectors)
- Fast local debugging (UI mode, trace viewer)
- Works great with AI-generated tests

Prerequisites
- Node 18+ recommended
- Your AppTracker frontend running locally

How to run
1) In your main app repo:
   - cd frontend
   - npm install
   - npm start
   - Confirm the app opens at http://localhost:3000/today

2) In this test repo:
   - npm install
   - npm run install:browsers
   - BASE_URL=http://localhost:3000 npm test

What’s covered right now
- tests/today.spec.ts
  - bucket placement rules
  - single-item Done action
  - bulk selection + bulk Done
  - keyboard open drawer (j + Enter)

Docs (test cases you can extend)
- docs/TODAY_TEST_CASES.txt
- docs/PAGES_TEST_MATRIX.txt

Notes
- These tests assume the Today page route exists at /today.
- The tests intercept:
  - GET /auth/status
  - GET /work-items
  - PATCH /work-items/{id}

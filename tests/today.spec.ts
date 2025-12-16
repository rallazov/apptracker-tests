import { test, expect, type Page } from '@playwright/test';
import { baseWorkItem, isoMidnight, mockWorkItemsResponse, WorkItem } from './helpers';

const mockAuthConnected = async (page: Page) => {
  await page.route('**/auth/status', async (route, request) => {
    if (request.method() !== 'GET') return route.fallback();
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'connected',
        connectedEmail: 'user@example.com',
        is_auto_sync_enabled: false,
        sync_status: 'IDLE',
        last_synced_at: null,
        sync_error: null
      })
    });
  });
};

const mockWorkItemsApi = async (page: Page, seedItems: WorkItem[]) => {
  const itemsById = new Map<string, WorkItem>(seedItems.map((it) => [it.id, it]));

  await page.route('**/work-items**', async (route, request) => {
    const url = new URL(request.url());
    const path = url.pathname;

    // Only handle the canonical list endpoint: /work-items
    if (!path.endsWith('/work-items')) return route.fallback();

    if (request.method() === 'GET') {
      const items = Array.from(itemsById.values());
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockWorkItemsResponse(items))
      });
    }

    return route.fallback();
  });

  await page.route('**/work-items/*', async (route, request) => {
    const url = new URL(request.url());
    const parts = url.pathname.split('/');
    const id = parts[parts.length - 1];

    if (request.method() === 'PATCH') {
      const patch = (request.postDataJSON() || {}) as Partial<WorkItem>;
      const current = itemsById.get(id);
      if (!current) {
        return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ detail: 'Not found' }) });
      }
      const updated = { ...current, ...patch } as WorkItem;
      itemsById.set(id, updated);
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(updated) });
    }

    if (request.method() === 'DELETE') {
      itemsById.delete(id);
      return route.fulfill({ status: 204, body: '' });
    }

    return route.fallback();
  });
};

const getColumn = (page: Page, title: string) => {
  // The column "card" is the closest .glass-card container around the column heading.
  return page
    .getByRole('heading', { name: title, exact: true })
    .locator('xpath=ancestor::div[contains(@class,"glass-card")]')
    .first();
};

test.describe('Today page', () => {
  test('buckets items correctly (Now / Next / New / Waiting) and hides snoozed+done', async ({ page }) => {
    const items: WorkItem[] = [
      // TRIAGE -> New
      baseWorkItem({ id: 'WI_TRIAGE', state: 'TRIAGE', needs_action: true, title: 'Triage item' }),

      // needs_action true -> Now
      baseWorkItem({ id: 'WI_NEEDS_ACTION', state: 'ACTIVE', needs_action: true, title: 'Needs action item' }),

      // overdue due_date -> Now
      baseWorkItem({ id: 'WI_OVERDUE', state: 'ACTIVE', due_date: isoMidnight(-2), needs_action: false, title: 'Overdue item' }),

      // due within 7 days -> Next
      baseWorkItem({ id: 'WI_DUE_SOON', state: 'ACTIVE', due_date: isoMidnight(3), needs_action: false, title: 'Due soon item' }),

      // far future due -> Waiting
      baseWorkItem({ id: 'WI_DUE_LATER', state: 'ACTIVE', due_date: isoMidnight(21), needs_action: false, title: 'Due later item' }),

      // no due, no needs_action -> Waiting
      baseWorkItem({ id: 'WI_NO_DUE', state: 'ACTIVE', needs_action: false, title: 'No due item' }),

      // snoozed until tomorrow -> hidden
      baseWorkItem({ id: 'WI_SNOOZED', state: 'ACTIVE', snoozed_until: isoMidnight(1), needs_action: true, title: 'Snoozed item' }),

      // DONE -> hidden
      baseWorkItem({ id: 'WI_DONE', state: 'DONE', needs_action: false, title: 'Done item' })
    ];

    await mockAuthConnected(page);
    await mockWorkItemsApi(page, items);

    await page.goto('/today');

    const nowCol = getColumn(page, 'Now');
    const nextCol = getColumn(page, 'Next');
    const newCol = getColumn(page, 'New');
    const waitingCol = getColumn(page, 'Waiting');

    await expect(nowCol.locator('#today-item-WI_NEEDS_ACTION')).toBeVisible();
    await expect(nowCol.locator('#today-item-WI_OVERDUE')).toBeVisible();

    await expect(nextCol.locator('#today-item-WI_DUE_SOON')).toBeVisible();

    await expect(newCol.locator('#today-item-WI_TRIAGE')).toBeVisible();

    await expect(waitingCol.locator('#today-item-WI_DUE_LATER')).toBeVisible();
    await expect(waitingCol.locator('#today-item-WI_NO_DUE')).toBeVisible();

    await expect(page.locator('#today-item-WI_SNOOZED')).toHaveCount(0);
    await expect(page.locator('#today-item-WI_DONE')).toHaveCount(0);
  });

  test('row action: Done removes item from board', async ({ page }) => {
    const items: WorkItem[] = [
      baseWorkItem({ id: 'WI_1', state: 'ACTIVE', needs_action: true, title: 'Needs action item' })
    ];

    await mockAuthConnected(page);
    await mockWorkItemsApi(page, items);

    await page.goto('/today');

    // Click the item-specific Done button (data-testid exists)
    await page.getByTestId('TODAY_ACTION_DONE').click();

    // Item should disappear after the PATCH response updates local state
    await expect(page.locator('#today-item-WI_1')).toHaveCount(0);
  });

  test('bulk selection + bulk done clears multiple items', async ({ page }) => {
    const items: WorkItem[] = [
      baseWorkItem({ id: 'WI_A', state: 'ACTIVE', needs_action: true, title: 'Item A' }),
      baseWorkItem({ id: 'WI_B', state: 'ACTIVE', needs_action: true, title: 'Item B' })
    ];

    await mockAuthConnected(page);
    await mockWorkItemsApi(page, items);

    await page.goto('/today');

    // Ctrl-click selects (normal click only focuses)
    await page.click('#today-item-WI_A', { modifiers: ['Control'] });
    await page.click('#today-item-WI_B', { modifiers: ['Control'] });

    await expect(page.getByText('2 selected')).toBeVisible();

    await page.getByRole('button', { name: 'Done' }).click();

    await expect(page.locator('#today-item-WI_A')).toHaveCount(0);
    await expect(page.locator('#today-item-WI_B')).toHaveCount(0);

    await expect(page.getByText('2 selected')).toHaveCount(0);
  });

  test('keyboard: j then Enter opens the drawer', async ({ page }) => {
    const items: WorkItem[] = [
      baseWorkItem({ id: 'WI_K', state: 'ACTIVE', needs_action: true, title: 'Keyboard item' })
    ];

    await mockAuthConnected(page);
    await mockWorkItemsApi(page, items);

    await page.goto('/today');

    await page.keyboard.press('j');
    await page.keyboard.press('Enter');

    // Drawer should open and show its "Quick Actions" section
    await expect(page.getByText('Quick Actions')).toBeVisible();
  });
});

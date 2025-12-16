export type WorkItem = {
  id: string;
  type?: string;
  domain?: string;
  state?: string;
  title?: string | null;
  summary?: string | null;
  tags?: string[];
  company: string;
  job_title: string;
  status: string;
  applied_at: string;
  needs_action?: boolean;
  snoozed_until?: string | null;
  due_date?: string | null;
  last_activity_at?: string | null;
};

export const isoMidnight = (daysFromToday: number) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + daysFromToday);
  return d.toISOString().slice(0, 10) + 'T00:00:00';
};

export const baseWorkItem = (overrides: Partial<WorkItem>): WorkItem => {
  const nowIso = new Date().toISOString();
  return {
    id: overrides.id || 'WI_BASE',
    type: overrides.type ?? 'TASK',
    domain: overrides.domain ?? 'general',
    state: overrides.state ?? 'ACTIVE',
    title: overrides.title ?? overrides.job_title ?? 'Test item',
    company: overrides.company ?? 'Acme',
    job_title: overrides.job_title ?? 'Ops',
    status: overrides.status ?? 'Unknown',
    applied_at: overrides.applied_at ?? nowIso,
    needs_action: overrides.needs_action ?? false,
    snoozed_until: overrides.snoozed_until ?? null,
    due_date: overrides.due_date ?? null,
    last_activity_at: overrides.last_activity_at ?? nowIso,
    ...overrides
  };
};

export const mockWorkItemsResponse = (items: WorkItem[]) => ({
  items,
  total: items.length,
  page: 1,
  size: items.length
});

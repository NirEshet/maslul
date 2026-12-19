import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { validateAppData, SCHEMA_VERSION } from '../data/schema';
import { parseBackup, toBackupJSON } from '../data/backup';
import { MemoryAdapter } from '../data/storage';
import { goalProgress, monthProgress, syncProgressHistory, upcomingTasks, yearProgress } from '../logic/progress';
import { compliance, streak, toggleCompletion } from '../logic/habits';
import { yearTotals, savingsGoalPct } from '../logic/finance';
import { deleteGoal, moveTask, saveTask, setTaskStatus, toggleMilestone } from '../logic/actions';
import { monthGrid, weekStart, yearElapsedPct, focusMonth } from '../logic/dates';
import type { Habit } from '../domain/models';

describe('demo seed data', () => {
  const d = createSeedData();
  it('contains 8 yearly goals across the 4 life areas', () => {
    expect(d.goals).toHaveLength(8);
    expect(new Set(d.goals.map((g) => g.area))).toEqual(new Set(['career', 'business', 'finance', 'personal']));
  });
  it('marks uncertain events as tentative and never confirmed', () => {
    const by = (s: string) => d.events.find((e) => e.name.includes(s))!;
    expect(by('אביב').tentative).toBe(false);
    expect(by('אביב').startDate).toBe('2027-04-14');
    expect(by('אביב').endDate).toBe('2027-05-01');
    expect(by('סופ"ש').tentative).toBe(true);
    expect(by('קורס קיץ').tentative).toBe(true);
    expect(by('סופ"ש').status).not.toBe('confirmed');
  });
  it('has 6 initial habits and 12 month plans', () => {
    expect(d.habits).toHaveLength(6);
    expect(d.months).toHaveLength(12);
    expect(d.finance.months).toHaveLength(12);
  });
  it('passes schema validation', () => {
    expect(validateAppData(d).ok).toBe(true);
  });
});

describe('goal progress', () => {
  it('auto mode counts milestones and linked tasks, ignoring postponed', () => {
    let d = createSeedData();
    const g = d.goals[0]; // 4 milestones + 1 linked task
    expect(goalProgress(g, d.tasks)).toBe(0);
    d = toggleMilestone(d, g.id, g.milestones[0].id);
    const task = d.tasks.find((t) => t.goalId === g.id)!;
    d = setTaskStatus(d, task.id, 'done');
    expect(goalProgress(d.goals[0], d.tasks)).toBe(40); // 2 of 5
    d = setTaskStatus(d, task.id, 'postponed');
    expect(goalProgress(d.goals[0], d.tasks)).toBe(25); // 1 of 4
  });
  it('linking progress moves goal from not_started to in_progress', () => {
    let d = createSeedData();
    const task = d.tasks.find((t) => t.goalId)!;
    d = setTaskStatus(d, task.id, 'done');
    expect(d.goals.find((g) => g.id === task.goalId)!.status).toBe('in_progress');
  });
  it('completed goal = 100, paused goals excluded from year index', () => {
    const d = createSeedData();
    d.goals[0].status = 'completed';
    expect(goalProgress(d.goals[0], d.tasks)).toBe(100);
    d.goals.slice(1).forEach((g) => (g.status = 'paused'));
    expect(yearProgress(d)).toBe(100);
  });
  it('records one history point per day', () => {
    let d = createSeedData();
    const g = d.goals[0];
    d = toggleMilestone(d, g.id, g.milestones[0].id);
    d = syncProgressHistory(d, '2027-01-05');
    d = toggleMilestone(d, g.id, g.milestones[1].id);
    d = syncProgressHistory(d, '2027-01-05');
    expect(d.goals[0].progressHistory).toEqual([{ date: '2027-01-05', value: 40 }]);
    d = toggleMilestone(d, g.id, g.milestones[2].id);
    d = syncProgressHistory(d, '2027-01-06');
    expect(d.goals[0].progressHistory).toHaveLength(2);
  });
  it('deleting a goal keeps its tasks but unlinks them', () => {
    let d = createSeedData();
    const g = d.goals[0];
    const before = d.tasks.length;
    d = deleteGoal(d, g.id);
    expect(d.tasks).toHaveLength(before);
    expect(d.tasks.some((t) => t.goalId === g.id)).toBe(false);
  });
});

describe('tasks', () => {
  it('monthly execution index excludes postponed', () => {
    let d = createSeedData();
    const jan = d.tasks.filter((t) => t.month === 1);
    d = setTaskStatus(d, jan[0].id, 'done');
    d = setTaskStatus(d, jan[1].id, 'postponed');
    const p = monthProgress(d.tasks, 1);
    expect(p.total).toBe(jan.length - 1);
    expect(p.done).toBe(1);
  });
  it('reorders tasks within a month', () => {
    let d = createSeedData();
    const jan = d.tasks.filter((t) => t.month === 1).sort((a, b) => a.order - b.order);
    d = moveTask(d, jan[1].id, -1);
    const after = d.tasks.filter((t) => t.month === 1).sort((a, b) => a.order - b.order);
    expect(after[0].id).toBe(jan[1].id);
    expect(moveTask(d, after[0].id, -1)).toBe(d); // can't move above first
  });
  it('sets and clears completedAt', () => {
    let d = createSeedData();
    const t = d.tasks[0];
    d = setTaskStatus(d, t.id, 'done');
    expect(d.tasks[0].completedAt).toBeTruthy();
    d = saveTask(d, { ...d.tasks[0], status: 'todo' });
    expect(d.tasks.find((x) => x.id === t.id)!.completedAt).toBeUndefined();
  });
  it('upcoming tasks include overdue and next 14 days, sorted', () => {
    const d = createSeedData();
    const up = upcomingTasks(d.tasks, '2027-01-12');
    expect(up.map((t) => t.dueDate)).toEqual(['2027-01-05', '2027-01-10', '2027-01-20', '2027-01-25']);
  });
});

describe('habits', () => {
  const base: Habit = {
    id: 'h', name: 'x', description: '', frequency: 'daily', days: [0, 1, 2, 3, 4], weeklyTarget: 3,
    startDate: '2027-01-03', completions: [], createdAt: '',
  };
  it('daily compliance counts only scheduled days, today only if done', () => {
    // 2027-01-03 is Sunday. Sun-Thu scheduled.
    let h = base;
    for (const d of ['2027-01-03', '2027-01-04', '2027-01-05']) h = toggleCompletion(h, d);
    // today Thursday 01-07: due Sun..Wed = 4 (Thu not done → not counted), done 3
    expect(compliance(h, '2027-01-07')).toBe(75);
    expect(streak(h, '2027-01-07')).toBe(0); // Wed missed
    h = toggleCompletion(h, '2027-01-06');
    expect(streak(h, '2027-01-07')).toBe(4);
    // Friday/Saturday not scheduled – streak survives the weekend
    h = toggleCompletion(h, '2027-01-07');
    expect(streak(h, '2027-01-10')).toBe(5);
  });
  it('weekly habit: week counts when target met', () => {
    let h: Habit = { ...base, frequency: 'weekly', weeklyTarget: 2, days: [] };
    for (const d of ['2027-01-03', '2027-01-05', '2027-01-11', '2027-01-12']) h = toggleCompletion(h, d);
    expect(streak(h, '2027-01-14')).toBe(2);
    expect(compliance(h, '2027-01-14')).toBe(100);
    expect(compliance(h, '2027-01-25')).toBe(67); // third week missed
  });
  it('returns null before start', () => {
    expect(compliance(base, '2026-12-16')).toBeNull();
  });
});

describe('finance', () => {
  it('totals and savings goal', () => {
    const d = createSeedData();
    d.finance.months[0] = { ...d.finance.months[0], income: 10000, sideIncome: 1000, expenses: 7000, savings: 2000, investments: 1000 };
    const t = yearTotals(d.finance.months);
    expect(t.net).toBe(4000);
    expect(t.savingsRate).toBe(27);
    expect(savingsGoalPct(d.finance.months, 30000)).toBe(10);
  });
});

describe('dates', () => {
  it('builds a Sunday-first grid for April 2027', () => {
    const g = monthGrid(4);
    expect(g[0][4]).toBe('2027-04-01'); // April 1 2027 is Thursday
    expect(g.flat().filter(Boolean)).toHaveLength(30);
  });
  it('week starts on Sunday', () => {
    expect(weekStart('2027-01-07')).toBe('2027-01-03');
  });
  it('year elapsed and focus month around the year', () => {
    expect(yearElapsedPct('2026-12-16')).toBe(0);
    expect(focusMonth('2026-12-16')).toBe(1);
    expect(focusMonth('2027-06-10')).toBe(6);
    expect(yearElapsedPct('2028-01-01')).toBe(100);
  });
});

describe('backup & validation', () => {
  it('round-trips through export/import', () => {
    const d = createSeedData();
    const res = parseBackup(toBackupJSON(d));
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.data.goals).toHaveLength(d.goals.length);
  });
  it('rejects invalid JSON, wrong shapes and future schema', () => {
    expect(parseBackup('not json').ok).toBe(false);
    expect(parseBackup('{"goals": 5}').ok).toBe(false);
    const d = createSeedData();
    const bad = { ...d, goals: [{ ...d.goals[0], status: 'weird' }] };
    const r = validateAppData(bad);
    expect(r.ok).toBe(false);
    expect(validateAppData({ ...d, schemaVersion: SCHEMA_VERSION + 1 }).ok).toBe(false);
  });
  it('rejects event ending before it starts', () => {
    const d = createSeedData();
    d.events[0].endDate = '2027-01-01';
    expect(validateAppData(d).ok).toBe(false);
  });
  it('storage adapter contract (memory adapter)', async () => {
    const s = new MemoryAdapter();
    expect(await s.load()).toBeNull();
    const d = createSeedData();
    await s.save(d);
    expect(validateAppData(await s.load()).ok).toBe(true);
    await s.clear();
    expect(await s.load()).toBeNull();
  });
});

describe('editions & migration', () => {
  it('migrates v1 data to v2 with year, areas and onboarded', () => {
    const d = createSeedData() as unknown as Record<string, unknown>;
    const p = { ...(d.profile as Record<string, unknown>) };
    delete p.year; delete p.areas; delete p.onboarded;
    const v1 = { ...d, schemaVersion: 1, profile: p };
    const r = validateAppData(v1);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.profile.year).toBe(2027);
      expect(r.data.profile.areas).toHaveLength(4);
      expect(r.data.profile.onboarded).toBe(true);
    }
  });
  it('blank product data is valid and requires onboarding', async () => {
    const { createBlankData, defaultPlanYear } = await import('../data/seed');
    const b = createBlankData(2028);
    expect(validateAppData(b).ok).toBe(true);
    expect(b.profile.onboarded).toBe(false);
    expect(b.goals).toHaveLength(0);
    expect(defaultPlanYear(new Date(2026, 11, 16))).toBe(2027);
    expect(defaultPlanYear(new Date(2026, 3, 1))).toBe(2026);
  });
});

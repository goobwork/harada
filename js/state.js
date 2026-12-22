// Reactive application store backed by StorageAdapter
import { LocalStorageAdapter, validateImportPayload } from "./storage.js";
import { createEmptyAppState, createBlankGoal, getDateKey, uid } from "./domain.js";

const adapter = new LocalStorageAdapter();
const listeners = new Set();

let state = loadInitialState();

function loadInitialState() {
  const saved = adapter.load();
  if (!saved || !Array.isArray(saved.goals)) {
    return createEmptyAppState();
  }
  return {
    schemaVersion: 1,
    activeGoalId: saved.activeGoalId || (saved.goals[0]?.id ?? null),
    activeTab: saved.activeTab || "today",
    goals: saved.goals
  };
}

function persistAndNotify() {
  adapter.save(state);
  for (const fn of listeners) fn(state);
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getState() {
  return state;
}

export function getActiveGoal() {
  if (!state.goals.length) return null;
  const found = state.goals.find((g) => g.id === state.activeGoalId && !g.archived);
  if (found) return found;
  const firstActive = state.goals.find((g) => !g.archived) || state.goals[0];
  state.activeGoalId = firstActive ? firstActive.id : null;
  return firstActive || null;
}

export function setActiveTab(tab) {
  state = { ...state, activeTab: tab };
  persistAndNotify();
}

export function startNewGoal() {
  const goal = createBlankGoal();
  state = {
    ...state,
    activeGoalId: goal.id,
    goals: [...state.goals, goal]
  };
  persistAndNotify();
  return goal;
}

export function switchGoal(goalId) {
  if (!state.goals.some((g) => g.id === goalId)) return;
  state = { ...state, activeGoalId: goalId, activeTab: "today" };
  persistAndNotify();
}

export function archiveGoal(goalId) {
  const goals = state.goals.map((g) => (g.id === goalId ? { ...g, archived: !g.archived } : g));
  let activeGoalId = state.activeGoalId;
  const active = goals.find((g) => g.id === activeGoalId && !g.archived);
  if (!active) {
    const next = goals.find((g) => !g.archived) || goals[0];
    activeGoalId = next ? next.id : null;
  }
  state = { ...state, goals, activeGoalId };
  persistAndNotify();
}

export function deleteGoal(goalId) {
  const goals = state.goals.filter((g) => g.id !== goalId);
  const next = goals.find((g) => !g.archived) || goals[0] || null;
  state = {
    ...state,
    goals,
    activeGoalId: next ? next.id : null
  };
  persistAndNotify();
}

export function updateActiveGoal(mutator, { silent = false } = {}) {
  const active = getActiveGoal();
  if (!active) return;
  const clone = structuredClone(active);
  mutator(clone);
  state = {
    ...state,
    goals: state.goals.map((g) => (g.id === clone.id ? clone : g))
  };
  if (silent) {
    adapter.save(state);
  } else {
    persistAndNotify();
  }
}

export function toggleActionCompletion(actionId, dateKey = getDateKey()) {
  updateActiveGoal((goal) => {
    let targetAction = null;
    for (const p of goal.pillars) {
      const found = p.actions.find((a) => a.id === actionId);
      if (found) {
        targetAction = found;
        break;
      }
    }
    if (!targetAction) return;

    if (!goal.completions[dateKey]) goal.completions[dateKey] = {};
    if (targetAction.category === "milestone") {
      const next = !targetAction.milestoneDone;
      targetAction.milestoneDone = next;
      goal.completions[dateKey][actionId] = next;
    } else {
      const next = !goal.completions[dateKey][actionId];
      if (next) {
        goal.completions[dateKey][actionId] = true;
      } else {
        delete goal.completions[dateKey][actionId];
      }
    }
  });
}

export function saveJournalEntry(entry) {
  updateActiveGoal((goal) => {
    const idx = goal.journal.findIndex((j) => j.id === entry.id || j.dateKey === entry.dateKey);
    const record = {
      id: entry.id || uid("jrn"),
      dateKey: entry.dateKey || getDateKey(),
      accomplished: entry.accomplished || "",
      failed: entry.failed || "",
      prevented: entry.prevented || "",
      obstacles: Array.isArray(entry.obstacles) ? entry.obstacles : [],
      learned: entry.learned || "",
      improve: entry.improve || "",
      updatedAt: new Date().toISOString()
    };
    if (idx >= 0) {
      goal.journal[idx] = record;
    } else {
      goal.journal.unshift(record);
    }
  });
}

export function addProgressLog(value, note = "", dateKey = getDateKey()) {
  updateActiveGoal((goal) => {
    goal.progressLogs.push({
      id: uid("prog"),
      dateKey,
      value: String(value).trim(),
      note: note.trim()
    });
  });
}

export function exportPersonalData() {
  return JSON.stringify({
    app: "HARADA",
    exportedAt: new Date().toISOString(),
    schemaVersion: 1,
    data: state
  }, null, 2);
}

export function importPersonalData(jsonString) {
  try {
    const parsed = JSON.parse(jsonString);
    const check = validateImportPayload(parsed);
    if (!check.ok) return check;
    const imported = check.state;
    state = {
      schemaVersion: 1,
      activeGoalId: imported.activeGoalId || (imported.goals[0]?.id ?? null),
      activeTab: "today",
      goals: imported.goals
    };
    persistAndNotify();
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not parse JSON file." };
  }
}

export function resetAllData() {
  adapter.clear();
  state = createEmptyAppState();
  for (const fn of listeners) fn(state);
}
